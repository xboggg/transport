from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import (
    User, Department, VehicleType, Vehicle, VehicleDocument,
    Driver, TransportRequest, RequestApproval, Trip,
    GPSLog, FuelLog, MaintenanceRecord, Notification, AuditLog, SystemSetting
)


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ["email", "full_name", "role", "department", "is_active"]
    list_filter = ["role", "department", "is_active"]
    search_fields = ["email", "first_name", "last_name", "staff_id"]
    ordering = ["email"]
    
    fieldsets = (
        (None, {"fields": ("email", "password")}),
        ("Personal Info", {"fields": ("first_name", "last_name", "phone", "staff_id")}),
        ("Organization", {"fields": ("department", "supervisor", "role")}),
        ("Permissions", {"fields": ("is_active", "is_staff", "is_superuser", "groups", "user_permissions")}),
    )
    
    add_fieldsets = (
        (None, {
            "classes": ("wide",),
            "fields": ("email", "first_name", "last_name", "password1", "password2", "role"),
        }),
    )


@admin.register(Department)
class DepartmentAdmin(admin.ModelAdmin):
    list_display = ["name", "code", "head", "is_active"]
    list_filter = ["is_active"]
    search_fields = ["name", "code"]


@admin.register(VehicleType)
class VehicleTypeAdmin(admin.ModelAdmin):
    list_display = ["name", "is_active"]
    list_filter = ["is_active"]


@admin.register(Vehicle)
class VehicleAdmin(admin.ModelAdmin):
    list_display = ["plate_number", "make", "model", "vehicle_type", "status", "assigned_driver"]
    list_filter = ["status", "vehicle_type", "fuel_type"]
    search_fields = ["plate_number", "make", "model"]


@admin.register(VehicleDocument)
class VehicleDocumentAdmin(admin.ModelAdmin):
    list_display = ["vehicle", "document_type", "expiry_date", "is_current"]
    list_filter = ["document_type", "is_current"]
    search_fields = ["vehicle__plate_number", "document_number"]


@admin.register(Driver)
class DriverAdmin(admin.ModelAdmin):
    list_display = ["user", "license_number", "license_class", "status", "is_active"]
    list_filter = ["status", "license_class", "is_active"]
    search_fields = ["user__first_name", "user__last_name", "license_number"]


@admin.register(TransportRequest)
class TransportRequestAdmin(admin.ModelAdmin):
    list_display = ["request_number", "requester", "destination", "travel_date", "status", "priority"]
    list_filter = ["status", "priority", "department"]
    search_fields = ["request_number", "destination", "requester__email"]
    date_hierarchy = "travel_date"


@admin.register(RequestApproval)
class RequestApprovalAdmin(admin.ModelAdmin):
    list_display = ["request", "approver", "approval_level", "action", "created_at"]
    list_filter = ["action", "approval_level"]


@admin.register(Trip)
class TripAdmin(admin.ModelAdmin):
    list_display = ["trip_number", "request", "vehicle", "driver", "status"]
    list_filter = ["status"]
    search_fields = ["trip_number", "vehicle__plate_number"]


@admin.register(GPSLog)
class GPSLogAdmin(admin.ModelAdmin):
    list_display = ["vehicle", "latitude", "longitude", "speed", "timestamp"]
    list_filter = ["vehicle"]
    date_hierarchy = "timestamp"


@admin.register(FuelLog)
class FuelLogAdmin(admin.ModelAdmin):
    list_display = ["vehicle", "quantity_liters", "cost", "filled_at"]
    list_filter = ["vehicle"]
    date_hierarchy = "filled_at"


@admin.register(MaintenanceRecord)
class MaintenanceRecordAdmin(admin.ModelAdmin):
    list_display = ["vehicle", "maintenance_type", "status", "scheduled_date"]
    list_filter = ["status", "maintenance_type"]
    date_hierarchy = "scheduled_date"


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ["user", "title", "notification_type", "is_read", "created_at"]
    list_filter = ["notification_type", "is_read"]


@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    list_display = ["user", "action", "entity_type", "entity_id", "created_at"]
    list_filter = ["action", "entity_type"]
    date_hierarchy = "created_at"


@admin.register(SystemSetting)
class SystemSettingAdmin(admin.ModelAdmin):
    list_display = ["key", "value", "updated_at"]
    search_fields = ["key"]
