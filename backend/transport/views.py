from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from django.utils import timezone
from django.db.models import Q, Count
from django.shortcuts import get_object_or_404

from .models import (
    User, Department, VehicleType, Vehicle, VehicleDocument,
    Driver, TransportRequest, RequestApproval, Trip,
    GPSLog, FuelLog, MaintenanceRecord, Notification, AuditLog
)
from .serializers import (
    UserSerializer, UserCreateSerializer, DriverCreateSerializer, LoginSerializer,
    ChangePasswordSerializer, DepartmentSerializer,
    VehicleTypeSerializer, VehicleSerializer, VehicleListSerializer,
    VehicleDocumentSerializer, DriverSerializer, DriverListSerializer,
    TransportRequestSerializer, TransportRequestCreateSerializer,
    TransportRequestListSerializer, RequestApprovalSerializer,
    TripSerializer, TripAssignSerializer, TripUpdateSerializer,
    GPSLogSerializer, GPSLogCreateSerializer, FuelLogSerializer,
    MaintenanceRecordSerializer, NotificationSerializer, AuditLogSerializer
)


class IsAdminOrTransportOfficer(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.role in ["admin", "transport_officer", "fleet_manager"]


class IsSupervisorOrAbove(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.role in ["admin", "supervisor", "transport_officer", "fleet_manager"]


# Auth Views
class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        
        refresh = RefreshToken.for_user(user)
        
        # Log the login
        AuditLog.objects.create(
            user=user,
            action="login",
            entity_type="User",
            entity_id=str(user.id),
            ip_address=request.META.get("REMOTE_ADDR")
        )
        
        return Response({
            "access": str(refresh.access_token),
            "refresh": str(refresh),
            "user": UserSerializer(user).data
        })


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = UserCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        
        refresh = RefreshToken.for_user(user)
        
        return Response({
            "access": str(refresh.access_token),
            "refresh": str(refresh),
            "user": UserSerializer(user).data
        }, status=status.HTTP_201_CREATED)


class LogoutView(APIView):
    def post(self, request):
        try:
            refresh_token = request.data.get("refresh")
            token = RefreshToken(refresh_token)
            token.blacklist()
            
            AuditLog.objects.create(
                user=request.user,
                action="logout",
                entity_type="User",
                entity_id=str(request.user.id)
            )
            
            return Response({"detail": "Logged out successfully"})
        except Exception:
            return Response({"detail": "Invalid token"}, status=status.HTTP_400_BAD_REQUEST)


class ProfileView(APIView):
    def get(self, request):
        return Response(UserSerializer(request.user).data)

    def patch(self, request):
        serializer = UserSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class ChangePasswordView(APIView):
    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        if not request.user.check_password(serializer.validated_data["old_password"]):
            return Response(
                {"old_password": "Wrong password"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        request.user.set_password(serializer.validated_data["new_password"])
        request.user.save()
        
        return Response({"detail": "Password changed successfully"})


class RefreshTokenView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        try:
            refresh = RefreshToken(request.data.get("refresh"))
            return Response({"access": str(refresh.access_token)})
        except Exception:
            return Response(
                {"detail": "Invalid refresh token"},
                status=status.HTTP_401_UNAUTHORIZED
            )


# Department ViewSet
class DepartmentViewSet(viewsets.ModelViewSet):
    queryset = Department.objects.all()
    serializer_class = DepartmentSerializer
    
    def get_permissions(self):
        if self.action in ["create", "update", "partial_update", "destroy"]:
            return [permissions.IsAdminUser()]
        return [permissions.IsAuthenticated()]


# User ViewSet (Admin)
class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAdminUser]
    filterset_fields = ["role", "department", "is_active"]
    search_fields = ["email", "first_name", "last_name", "staff_id"]

    @action(detail=True, methods=["post"])
    def activate(self, request, pk=None):
        user = self.get_object()
        user.is_active = True
        user.save()
        return Response({"detail": "User activated"})

    @action(detail=True, methods=["post"])
    def deactivate(self, request, pk=None):
        user = self.get_object()
        user.is_active = False
        user.save()
        return Response({"detail": "User deactivated"})


# Vehicle Type ViewSet
class VehicleTypeViewSet(viewsets.ModelViewSet):
    queryset = VehicleType.objects.filter(is_active=True)
    serializer_class = VehicleTypeSerializer
    permission_classes = [IsAdminOrTransportOfficer]


# Vehicle ViewSet
class VehicleViewSet(viewsets.ModelViewSet):
    queryset = Vehicle.objects.all()
    filterset_fields = ["status", "vehicle_type", "fuel_type", "is_active"]
    search_fields = ["plate_number", "make", "model"]

    def get_serializer_class(self):
        if self.action == "list":
            return VehicleListSerializer
        return VehicleSerializer

    def get_permissions(self):
        if self.action in ["create", "update", "partial_update", "destroy"]:
            return [IsAdminOrTransportOfficer()]
        return [permissions.IsAuthenticated()]

    @action(detail=False)
    def available(self, request):
        """Get vehicles available for assignment"""
        date = request.query_params.get("date")
        vehicles = Vehicle.objects.filter(status="available", is_active=True)
        
        if date:
            # Exclude vehicles with trips on that date
            busy_vehicles = Trip.objects.filter(
                request__travel_date=date,
                status__in=["scheduled", "driver_assigned", "started"]
            ).values_list("vehicle_id", flat=True)
            vehicles = vehicles.exclude(id__in=busy_vehicles)
        
        serializer = VehicleListSerializer(vehicles, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=["post"])
    def update_mileage(self, request, pk=None):
        vehicle = self.get_object()
        mileage = request.data.get("mileage")
        if mileage and int(mileage) > vehicle.current_mileage:
            vehicle.current_mileage = int(mileage)
            vehicle.save()
            return Response({"detail": "Mileage updated"})
        return Response(
            {"detail": "Invalid mileage"},
            status=status.HTTP_400_BAD_REQUEST
        )


# Vehicle Document ViewSet
class VehicleDocumentViewSet(viewsets.ModelViewSet):
    queryset = VehicleDocument.objects.all()
    serializer_class = VehicleDocumentSerializer
    permission_classes = [IsAdminOrTransportOfficer]
    filterset_fields = ["vehicle", "document_type", "is_current"]

    @action(detail=False)
    def expiring_soon(self, request):
        """Get documents expiring within 30 days"""
        from datetime import timedelta
        threshold = timezone.now().date() + timedelta(days=30)
        docs = VehicleDocument.objects.filter(
            expiry_date__lte=threshold,
            is_current=True
        ).order_by("expiry_date")
        serializer = self.get_serializer(docs, many=True)
        return Response(serializer.data)


# Driver ViewSet
class DriverViewSet(viewsets.ModelViewSet):
    queryset = Driver.objects.all()
    filterset_fields = ["status", "license_class", "is_active"]
    search_fields = ["user__first_name", "user__last_name", "license_number"]

    def get_serializer_class(self):
        if self.action == "list":
            return DriverListSerializer
        if self.action == "create":
            return DriverCreateSerializer
        return DriverSerializer

    def get_permissions(self):
        if self.action in ["create", "update", "partial_update", "destroy"]:
            return [IsAdminOrTransportOfficer()]
        return [permissions.IsAuthenticated()]

    @action(detail=False)
    def available(self, request):
        date = request.query_params.get("date")
        drivers = Driver.objects.filter(status="available", is_active=True)
        
        if date:
            busy_drivers = Trip.objects.filter(
                request__travel_date=date,
                status__in=["scheduled", "driver_assigned", "started"]
            ).values_list("driver_id", flat=True)
            drivers = drivers.exclude(id__in=busy_drivers)
        
        serializer = DriverListSerializer(drivers, many=True)
        return Response(serializer.data)


# Transport Request ViewSet
class TransportRequestViewSet(viewsets.ModelViewSet):
    filterset_fields = ["status", "priority", "travel_date", "department"]
    search_fields = ["request_number", "destination", "purpose"]
    ordering_fields = ["travel_date", "created_at", "priority"]

    def get_queryset(self):
        user = self.request.user
        if user.role in ["admin", "transport_officer", "fleet_manager"]:
            return TransportRequest.objects.all()
        elif user.role == "supervisor":
            return TransportRequest.objects.filter(
                Q(requester=user) | Q(requester__supervisor=user)
            )
        return TransportRequest.objects.filter(requester=user)

    def get_serializer_class(self):
        if self.action == "list":
            return TransportRequestListSerializer
        if self.action == "create":
            return TransportRequestCreateSerializer
        return TransportRequestSerializer

    def perform_create(self, serializer):
        user = self.request.user
        request_obj = serializer.save(
            requester=user,
            department=user.department
        )
        return request_obj

    @action(detail=False)
    def my_requests(self, request):
        requests = TransportRequest.objects.filter(requester=request.user)
        serializer = TransportRequestListSerializer(requests, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=["post"])
    def submit(self, request, pk=None):
        req = self.get_object()
        if req.status != "draft":
            return Response(
                {"detail": "Request already submitted"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Get department head as first-level approver
        department = req.requester.department
        if not department:
            return Response(
                {"detail": "No department assigned to your profile. Contact admin."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        supervisor = department.head
        if not supervisor:
            return Response(
                {"detail": "No supervisor assigned to your department. Contact admin."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        req.status = "pending_supervisor"
        req.current_approver = supervisor
        req.approval_level = 1
        req.submitted_at = timezone.now()
        req.save()
        
        Notification.objects.create(
            user=supervisor,
            notification_type="approval_required",
            title="Transport Request Pending Approval",
            message=f"New transport request {req.request_number} from {req.requester.full_name} requires your approval.",
            link=f"/requests/{req.id}"
        )
        
        return Response(TransportRequestSerializer(req).data)

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        req = self.get_object()
        if req.status in ["completed", "cancelled"]:
            return Response(
                {"detail": "Cannot cancel this request"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        req.status = "cancelled"
        req.cancelled_at = timezone.now()
        req.cancellation_reason = request.data.get("reason", "")
        req.save()
        
        return Response(TransportRequestSerializer(req).data)


# Approval ViewSet
class ApprovalViewSet(viewsets.ViewSet):
    permission_classes = [IsSupervisorOrAbove]

    def list(self, request):
        pending = TransportRequest.objects.filter(
            current_approver=request.user,
            status__in=["pending_supervisor", "pending_transport"]
        )
        serializer = TransportRequestListSerializer(pending, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        req = get_object_or_404(TransportRequest, pk=pk)

        if req.current_approver != request.user:
            return Response(
                {"detail": "Not authorized to approve"},
                status=status.HTTP_403_FORBIDDEN
            )

        RequestApproval.objects.create(
            request=req,
            approver=request.user,
            approval_level=req.approval_level,
            action="approved",
            comments=request.data.get("comments", "")
        )

        if req.approval_level == 1:
            transport_officers = User.objects.filter(
                role="transport_officer",
                is_active=True
            ).first()

            if transport_officers:
                req.status = "pending_transport"
                req.current_approver = transport_officers
                req.approval_level = 2

                Notification.objects.create(
                    user=transport_officers,
                    notification_type="approval_required",
                    title="Transport Request Ready for Assignment",
                    message=f"Request {req.request_number} has been approved by supervisor.",
                    link=f"/requests/{req.id}"
                )
            else:
                req.status = "approved"
                req.approved_at = timezone.now()
                req.current_approver = None
        else:
            req.status = "approved"
            req.approved_at = timezone.now()
            req.current_approver = None

        req.save()

        Notification.objects.create(
            user=req.requester,
            notification_type="request_approved",
            title="Transport Request Approved",
            message=f"Your request {req.request_number} has been approved.",
            link=f"/my-requests/{req.id}"
        )

        return Response(TransportRequestSerializer(req).data)

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        req = get_object_or_404(TransportRequest, pk=pk)

        if req.current_approver != request.user:
            return Response(
                {"detail": "Not authorized to reject"},
                status=status.HTTP_403_FORBIDDEN
            )

        reason = request.data.get("reason", "")
        if not reason:
            return Response(
                {"detail": "Rejection reason is required"},
                status=status.HTTP_400_BAD_REQUEST
            )

        RequestApproval.objects.create(
            request=req,
            approver=request.user,
            approval_level=req.approval_level,
            action="rejected",
            comments=reason
        )

        req.status = "rejected"
        req.rejected_at = timezone.now()
        req.rejection_reason = reason
        req.current_approver = None
        req.save()

        Notification.objects.create(
            user=req.requester,
            notification_type="request_rejected",
            title="Transport Request Rejected",
            message=f"Your request {req.request_number} has been rejected. Reason: {reason}",
            link=f"/my-requests/{req.id}"
        )

        return Response(TransportRequestSerializer(req).data)


# Trip ViewSet
class TripViewSet(viewsets.ModelViewSet):
    queryset = Trip.objects.all()
    serializer_class = TripSerializer
    filterset_fields = ["status", "vehicle", "driver"]
    search_fields = ["trip_number", "request__destination"]

    def get_permissions(self):
        if self.action in ["create", "assign"]:
            return [IsAdminOrTransportOfficer()]
        return [permissions.IsAuthenticated()]

    @action(detail=False, methods=["post"])
    def assign(self, request):
        serializer = TripAssignSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        req = get_object_or_404(TransportRequest, pk=serializer.validated_data["request_id"])
        vehicle = get_object_or_404(Vehicle, pk=serializer.validated_data["vehicle_id"])
        driver = get_object_or_404(Driver, pk=serializer.validated_data["driver_id"])

        if req.status != "approved":
            return Response(
                {"detail": "Request not approved"},
                status=status.HTTP_400_BAD_REQUEST
            )

        trip = Trip.objects.create(
            request=req,
            vehicle=vehicle,
            driver=driver,
            assigned_by=request.user
        )

        req.status = "assigned"
        req.save()

        driver.status = "on_trip"
        driver.save()

        vehicle.status = "in_use"
        vehicle.save()

        Notification.objects.create(
            user=req.requester,
            notification_type="trip_assigned",
            title="Driver Assigned",
            message=f"Vehicle {vehicle.plate_number} with driver {driver.user.full_name} has been assigned.",
            link=f"/my-requests/{req.id}"
        )

        Notification.objects.create(
            user=driver.user,
            notification_type="trip_assigned",
            title="New Trip Assignment",
            message=f"You have been assigned to trip {trip.trip_number} to {req.destination}.",
            link=f"/my-trips/{trip.id}"
        )

        return Response(TripSerializer(trip).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    def start(self, request, pk=None):
        trip = self.get_object()

        if trip.status not in ["scheduled", "driver_assigned"]:
            return Response(
                {"detail": "Trip cannot be started"},
                status=status.HTTP_400_BAD_REQUEST
            )

        trip.status = "started"
        trip.started_at = timezone.now()
        trip.actual_departure = timezone.now()
        trip.start_mileage = request.data.get("start_mileage")
        trip.save()

        trip.request.status = "in_progress"
        trip.request.save()

        return Response(TripSerializer(trip).data)

    @action(detail=True, methods=["post"])
    def complete(self, request, pk=None):
        trip = self.get_object()

        if trip.status != "started":
            return Response(
                {"detail": "Trip not in progress"},
                status=status.HTTP_400_BAD_REQUEST
            )

        trip.status = "completed"
        trip.completed_at = timezone.now()
        trip.actual_arrival = timezone.now()
        trip.end_mileage = request.data.get("end_mileage")
        trip.driver_notes = request.data.get("driver_notes", "")
        trip.save()

        trip.request.status = "completed"
        trip.request.save()

        trip.driver.status = "available"
        trip.driver.save()

        trip.vehicle.status = "available"
        if trip.end_mileage:
            trip.vehicle.current_mileage = trip.end_mileage
        trip.vehicle.save()

        return Response(TripSerializer(trip).data)

    @action(detail=False)
    def my_trips(self, request):
        if hasattr(request.user, "driver_profile"):
            trips = Trip.objects.filter(driver=request.user.driver_profile)
        else:
            trips = Trip.objects.filter(request__requester=request.user)
        serializer = TripSerializer(trips, many=True)
        return Response(serializer.data)


# GPS Log ViewSet
class GPSLogViewSet(viewsets.ModelViewSet):
    queryset = GPSLog.objects.all()
    serializer_class = GPSLogSerializer
    filterset_fields = ["vehicle", "trip"]

    def get_serializer_class(self):
        if self.action == "create":
            return GPSLogCreateSerializer
        return GPSLogSerializer

    @action(detail=False)
    def latest(self, request):
        vehicle_id = request.query_params.get("vehicle")
        if vehicle_id:
            log = GPSLog.objects.filter(vehicle_id=vehicle_id).first()
            if log:
                return Response(GPSLogSerializer(log).data)
        return Response({"detail": "No GPS data found"}, status=status.HTTP_404_NOT_FOUND)

    @action(detail=False)
    def track(self, request):
        vehicle_id = request.query_params.get("vehicle")
        trip_id = request.query_params.get("trip")

        logs = GPSLog.objects.all()
        if vehicle_id:
            logs = logs.filter(vehicle_id=vehicle_id)
        if trip_id:
            logs = logs.filter(trip_id=trip_id)

        logs = logs.order_by("-timestamp")[:100]
        serializer = GPSLogSerializer(logs, many=True)
        return Response(serializer.data)


# Fuel Log ViewSet
class FuelLogViewSet(viewsets.ModelViewSet):
    queryset = FuelLog.objects.all()
    serializer_class = FuelLogSerializer
    filterset_fields = ["vehicle", "driver", "trip"]

    def perform_create(self, serializer):
        serializer.save()
        fuel_log = serializer.instance
        if fuel_log.odometer_reading:
            fuel_log.vehicle.current_mileage = fuel_log.odometer_reading
            fuel_log.vehicle.save()


# Maintenance ViewSet
class MaintenanceRecordViewSet(viewsets.ModelViewSet):
    queryset = MaintenanceRecord.objects.all()
    serializer_class = MaintenanceRecordSerializer
    permission_classes = [IsAdminOrTransportOfficer]
    filterset_fields = ["vehicle", "maintenance_type", "status"]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    @action(detail=False)
    def upcoming(self, request):
        from datetime import timedelta
        threshold = timezone.now().date() + timedelta(days=30)
        records = MaintenanceRecord.objects.filter(
            scheduled_date__lte=threshold,
            status="scheduled"
        ).order_by("scheduled_date")
        serializer = self.get_serializer(records, many=True)
        return Response(serializer.data)


# Notification ViewSet
class NotificationViewSet(viewsets.ModelViewSet):
    serializer_class = NotificationSerializer

    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user)

    @action(detail=True, methods=["post"])
    def read(self, request, pk=None):
        notification = self.get_object()
        notification.is_read = True
        notification.save()
        return Response({"detail": "Marked as read"})

    @action(detail=False, methods=["post"])
    def read_all(self, request):
        Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
        return Response({"detail": "All marked as read"})


# Dashboard Stats View
class DashboardView(APIView):
    def get(self, request):
        user = request.user
        today = timezone.now().date()

        if user.role in ["admin", "transport_officer", "fleet_manager"]:
            stats = {
                "total_vehicles": Vehicle.objects.filter(is_active=True).count(),
                "available_vehicles": Vehicle.objects.filter(status="available", is_active=True).count(),
                "total_drivers": Driver.objects.filter(is_active=True).count(),
                "available_drivers": Driver.objects.filter(status="available", is_active=True).count(),
                "pending_requests": TransportRequest.objects.filter(status__in=["pending_supervisor", "pending_transport"]).count(),
                "todays_trips": Trip.objects.filter(request__travel_date=today).count(),
                "active_trips": Trip.objects.filter(status="started").count(),
            }
        elif user.role == "supervisor":
            stats = {
                "pending_approvals": TransportRequest.objects.filter(current_approver=user).count(),
                "team_requests": TransportRequest.objects.filter(requester__supervisor=user).count(),
                "my_requests": TransportRequest.objects.filter(requester=user).count(),
            }
        elif user.role == "driver":
            driver = getattr(user, "driver_profile", None)
            if driver:
                stats = {
                    "assigned_trips": Trip.objects.filter(driver=driver, status__in=["scheduled", "driver_assigned"]).count(),
                    "active_trip": Trip.objects.filter(driver=driver, status="started").exists(),
                    "completed_trips": Trip.objects.filter(driver=driver, status="completed").count(),
                }
            else:
                stats = {}
        else:
            stats = {
                "my_requests": TransportRequest.objects.filter(requester=user).count(),
                "pending_requests": TransportRequest.objects.filter(requester=user, status__in=["pending_supervisor", "pending_transport"]).count(),
                "approved_requests": TransportRequest.objects.filter(requester=user, status="approved").count(),
            }

        return Response(stats)


# Audit Log ViewSet (Admin only)
class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = AuditLog.objects.all()
    serializer_class = AuditLogSerializer
    permission_classes = [permissions.IsAdminUser]
    filterset_fields = ["action", "entity_type", "user"]
    search_fields = ["entity_id"]

