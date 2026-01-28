from rest_framework import serializers
from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from .models import (
    User, Department, VehicleType, Vehicle, VehicleDocument,
    Driver, TransportRequest, RequestApproval, Trip,
    GPSLog, FuelLog, MaintenanceRecord, Notification, AuditLog
)


# User Serializers
class DepartmentSerializer(serializers.ModelSerializer):
    head_name = serializers.CharField(source='head.full_name', read_only=True)
    
    class Meta:
        model = Department
        fields = ['id', 'name', 'code', 'head', 'head_name', 'is_active']


class UserSerializer(serializers.ModelSerializer):
    department_name = serializers.CharField(source='department.name', read_only=True)
    supervisor_name = serializers.CharField(source='supervisor.full_name', read_only=True)

    class Meta:
        model = User
        fields = [
            'id', 'email', 'first_name', 'last_name', 'full_name',
            'phone', 'staff_id', 'department', 'department_name',
            'role', 'supervisor', 'supervisor_name', 'is_available',
            'is_active', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']


class UserCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, validators=[validate_password])
    password_confirm = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = [
            'email', 'password', 'password_confirm', 'first_name',
            'last_name', 'phone', 'department', 'role'
        ]

    def validate(self, attrs):
        if attrs['password'] != attrs.pop('password_confirm'):
            raise serializers.ValidationError({'password': 'Passwords do not match'})
        return attrs

    def create(self, validated_data):
        user = User.objects.create_user(**validated_data)
        return user


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        user = authenticate(username=attrs['email'], password=attrs['password'])
        if not user:
            raise serializers.ValidationError('Invalid credentials')
        if not user.is_active:
            raise serializers.ValidationError('Account is disabled')
        attrs['user'] = user
        return attrs


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, validators=[validate_password])
    new_password_confirm = serializers.CharField(write_only=True)

    def validate(self, attrs):
        if attrs['new_password'] != attrs['new_password_confirm']:
            raise serializers.ValidationError({'new_password': 'Passwords do not match'})
        return attrs


# Vehicle Serializers
class VehicleTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = VehicleType
        fields = ['id', 'name', 'description', 'is_active']


class VehicleDocumentSerializer(serializers.ModelSerializer):
    is_expired = serializers.BooleanField(read_only=True)
    days_until_expiry = serializers.IntegerField(read_only=True)

    class Meta:
        model = VehicleDocument
        fields = [
            'id', 'vehicle', 'document_type', 'document_number',
            'issue_date', 'expiry_date', 'file', 'notes',
            'is_current', 'is_expired', 'days_until_expiry', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']


class VehicleSerializer(serializers.ModelSerializer):
    vehicle_type_name = serializers.CharField(source='vehicle_type.name', read_only=True)
    assigned_driver_name = serializers.CharField(source='assigned_driver.user.full_name', read_only=True)
    documents = VehicleDocumentSerializer(many=True, read_only=True)

    class Meta:
        model = Vehicle
        fields = [
            'id', 'plate_number', 'make', 'model', 'year',
            'vehicle_type', 'vehicle_type_name', 'color', 'capacity',
            'fuel_type', 'current_mileage', 'status',
            'assigned_driver', 'assigned_driver_name',
            'gps_device_id', 'vin_number', 'engine_number',
            'image', 'notes', 'is_active', 'documents',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class VehicleListSerializer(serializers.ModelSerializer):
    vehicle_type_name = serializers.CharField(source='vehicle_type.name', read_only=True)

    class Meta:
        model = Vehicle
        fields = [
            'id', 'plate_number', 'make', 'model', 'year',
            'vehicle_type_name', 'capacity', 'status', 'is_active'
        ]


# Driver Serializers
class DriverSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    user_id = serializers.UUIDField(write_only=True)
    is_license_expired = serializers.BooleanField(read_only=True)

    class Meta:
        model = Driver
        fields = [
            'id', 'user', 'user_id', 'license_number', 'license_class',
            'license_expiry', 'license_image', 'status',
            'years_of_experience', 'emergency_contact_name',
            'emergency_contact_phone', 'notes', 'is_active',
            'is_license_expired', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class DriverListSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source='user.full_name', read_only=True)
    phone = serializers.CharField(source='user.phone', read_only=True)

    class Meta:
        model = Driver
        fields = [
            'id', 'name', 'phone', 'license_number',
            'license_class', 'status', 'is_active'
        ]


# Transport Request Serializers
class RequestApprovalSerializer(serializers.ModelSerializer):
    approver_name = serializers.CharField(source="approver.full_name", read_only=True)

    class Meta:
        model = RequestApproval
        fields = [
            "id", "request", "approver", "approver_name",
            "approval_level", "action", "comments", "created_at"
        ]
        read_only_fields = ["id", "created_at"]


class TransportRequestSerializer(serializers.ModelSerializer):
    requester_name = serializers.CharField(source="requester.full_name", read_only=True)
    department_name = serializers.CharField(source="department.name", read_only=True)
    current_approver_name = serializers.CharField(source="current_approver.full_name", read_only=True)
    approvals = RequestApprovalSerializer(many=True, read_only=True)

    class Meta:
        model = TransportRequest
        fields = [
            "id", "request_number", "requester", "requester_name",
            "department", "department_name", "purpose", "destination",
            "pickup_location", "travel_date", "departure_time", "return_time",
            "trip_type", "passengers_count", "passenger_names",
            "priority", "requires_overnight", "estimated_distance_km",
            "special_requirements", "status", "current_approver",
            "current_approver_name", "approval_level",
            "submitted_at", "approved_at", "rejected_at", "cancelled_at",
            "rejection_reason", "cancellation_reason",
            "approvals", "created_at", "updated_at"
        ]
        read_only_fields = [
            "id", "request_number", "requester", "status",
            "current_approver", "approval_level",
            "submitted_at", "approved_at", "rejected_at", "cancelled_at",
            "created_at", "updated_at"
        ]


class TransportRequestCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = TransportRequest
        fields = [
            "purpose", "destination", "pickup_location",
            "travel_date", "departure_time", "return_time",
            "trip_type", "passengers_count", "passenger_names",
            "priority", "requires_overnight", "estimated_distance_km",
            "special_requirements"
        ]


class TransportRequestListSerializer(serializers.ModelSerializer):
    requester_name = serializers.CharField(source="requester.full_name", read_only=True)
    department_name = serializers.CharField(source="department.name", read_only=True)

    class Meta:
        model = TransportRequest
        fields = [
            "id", "request_number", "requester_name", "department_name",
            "destination", "travel_date", "departure_time",
            "priority", "status", "created_at"
        ]


# Trip Serializers
class TripSerializer(serializers.ModelSerializer):
    request = TransportRequestSerializer(read_only=True)
    vehicle = VehicleListSerializer(read_only=True)
    driver = DriverListSerializer(read_only=True)
    assigned_by_name = serializers.CharField(source="assigned_by.full_name", read_only=True)
    total_distance = serializers.IntegerField(read_only=True)

    class Meta:
        model = Trip
        fields = [
            "id", "trip_number", "request", "vehicle", "driver",
            "assigned_by", "assigned_by_name", "status",
            "actual_departure", "actual_arrival",
            "start_mileage", "end_mileage", "total_distance",
            "driver_notes", "issues_reported",
            "assigned_at", "started_at", "completed_at"
        ]
        read_only_fields = ["id", "trip_number", "assigned_at"]


class TripAssignSerializer(serializers.Serializer):
    request_id = serializers.UUIDField()
    vehicle_id = serializers.UUIDField()
    driver_id = serializers.UUIDField()


class TripUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Trip
        fields = [
            "actual_departure", "actual_arrival",
            "start_mileage", "end_mileage",
            "driver_notes", "issues_reported"
        ]


# GPS Log Serializers
class GPSLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = GPSLog
        fields = [
            "id", "vehicle", "trip", "latitude", "longitude",
            "speed", "heading", "altitude", "accuracy",
            "ignition_on", "timestamp", "created_at"
        ]
        read_only_fields = ["id", "created_at"]


class GPSLogCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = GPSLog
        fields = [
            "vehicle", "trip", "latitude", "longitude",
            "speed", "heading", "altitude", "accuracy",
            "ignition_on", "timestamp"
        ]


# Fuel Log Serializers
class FuelLogSerializer(serializers.ModelSerializer):
    vehicle_plate = serializers.CharField(source="vehicle.plate_number", read_only=True)
    driver_name = serializers.CharField(source="driver.user.full_name", read_only=True)

    class Meta:
        model = FuelLog
        fields = [
            "id", "vehicle", "vehicle_plate", "trip",
            "driver", "driver_name", "quantity_liters", "cost",
            "price_per_liter", "odometer_reading", "fuel_station",
            "receipt_number", "receipt_image", "filled_at",
            "notes", "created_at"
        ]
        read_only_fields = ["id", "created_at"]


# Maintenance Serializers
class MaintenanceRecordSerializer(serializers.ModelSerializer):
    vehicle_plate = serializers.CharField(source="vehicle.plate_number", read_only=True)
    created_by_name = serializers.CharField(source="created_by.full_name", read_only=True)

    class Meta:
        model = MaintenanceRecord
        fields = [
            "id", "vehicle", "vehicle_plate", "maintenance_type",
            "description", "status", "scheduled_date", "completed_date",
            "cost", "vendor", "odometer_at_service", "next_service_mileage",
            "parts_replaced", "notes", "created_by", "created_by_name",
            "created_at", "updated_at"
        ]
        read_only_fields = ["id", "created_by", "created_at", "updated_at"]


# Notification Serializer
class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = [
            "id", "notification_type", "title", "message",
            "link", "is_read", "created_at"
        ]
        read_only_fields = ["id", "created_at"]


# Audit Log Serializer
class AuditLogSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source="user.full_name", read_only=True)

    class Meta:
        model = AuditLog
        fields = [
            "id", "user", "user_name", "action", "entity_type",
            "entity_id", "old_values", "new_values",
            "ip_address", "created_at"
        ]


# Driver Creation Serializer (creates user + driver together)
class DriverCreateSerializer(serializers.Serializer):
    # User fields
    email = serializers.EmailField()
    first_name = serializers.CharField(max_length=100)
    last_name = serializers.CharField(max_length=100)
    phone = serializers.CharField(max_length=20, required=False, allow_blank=True)
    
    # Driver fields
    license_number = serializers.CharField(max_length=50)
    license_class = serializers.CharField(max_length=5, default='B')
    license_expiry = serializers.DateField()
    date_of_birth = serializers.DateField(required=False, allow_null=True)
    years_of_experience = serializers.IntegerField(default=0)
    status = serializers.CharField(default='available')
    
    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError('A user with this email already exists.')
        return value
    
    def validate_license_number(self, value):
        if Driver.objects.filter(license_number=value).exists():
            raise serializers.ValidationError('A driver with this license number already exists.')
        return value
    
    def create(self, validated_data):
        import secrets
        import string
        
        # Generate a random password
        password = ''.join(secrets.choice(string.ascii_letters + string.digits) for _ in range(12))
        
        # Create user
        user = User.objects.create_user(
            email=validated_data['email'],
            password=password,
            first_name=validated_data['first_name'],
            last_name=validated_data['last_name'],
            phone=validated_data.get('phone', ''),
            role='driver'
        )
        
        # Create driver
        driver = Driver.objects.create(
            user=user,
            license_number=validated_data['license_number'],
            license_class=validated_data.get('license_class', 'B'),
            license_expiry=validated_data['license_expiry'],
            years_of_experience=validated_data.get('years_of_experience', 0),
            status=validated_data.get('status', 'available')
        )
        
        # TODO: Send email with login credentials
        
        return driver
