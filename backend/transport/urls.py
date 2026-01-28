from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r"departments", views.DepartmentViewSet)
router.register(r"users", views.UserViewSet)
router.register(r"vehicle-types", views.VehicleTypeViewSet)
router.register(r"vehicles", views.VehicleViewSet)
router.register(r"vehicle-documents", views.VehicleDocumentViewSet)
router.register(r"drivers", views.DriverViewSet)
router.register(r"requests", views.TransportRequestViewSet, basename="request")
router.register(r"approvals", views.ApprovalViewSet, basename="approval")
router.register(r"trips", views.TripViewSet)
router.register(r"gps-logs", views.GPSLogViewSet)
router.register(r"fuel-logs", views.FuelLogViewSet)
router.register(r"maintenance", views.MaintenanceRecordViewSet)
router.register(r"notifications", views.NotificationViewSet, basename="notification")
router.register(r"audit-logs", views.AuditLogViewSet)

urlpatterns = [
    # Auth endpoints
    path("auth/login/", views.LoginView.as_view(), name="login"),
    path("auth/register/", views.RegisterView.as_view(), name="register"),
    path("auth/logout/", views.LogoutView.as_view(), name="logout"),
    path("auth/profile/", views.ProfileView.as_view(), name="profile"),
    path("auth/change-password/", views.ChangePasswordView.as_view(), name="change-password"),
    path("auth/refresh/", views.RefreshTokenView.as_view(), name="token-refresh"),
    
    # Dashboard
    path("dashboard/", views.DashboardView.as_view(), name="dashboard"),
    
    # Router URLs
    path("", include(router.urls)),
]
