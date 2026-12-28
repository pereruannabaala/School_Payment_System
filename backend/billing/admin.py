from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import User, School, Student, FeeTransaction, OfficialReceipt

@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ("username", "email", "role", "school", "is_staff")
    list_filter = ("role", "is_staff", "school")
    fieldsets = BaseUserAdmin.fieldsets + (
        ("SmartPay Role & School", {"fields": ("role", "school")}),
    )
    add_fieldsets = BaseUserAdmin.add_fieldsets + (
        ("SmartPay Role & School", {"fields": ("role", "school")}),
    )

@admin.register(School)
class SchoolAdmin(admin.ModelAdmin):
    list_display = ("name", "code", "mpesa_paybill", "settlement_bank_name", "is_verified")
    list_filter = ("is_verified",)
    search_fields = ("name", "code", "mpesa_paybill")


@admin.register(Student)
class StudentAdmin(admin.ModelAdmin):
    list_display = ("admission_number", "full_name", "school", "grade_level", "fee_balance")
    list_filter = ("school", "grade_level")
    search_fields = ("admission_number", "full_name")


@admin.register(FeeTransaction)
class FeeTransactionAdmin(admin.ModelAdmin):
    list_display = ("id", "student", "school", "amount", "channel", "status", "provider_receipt_no", "created_at")
    list_filter = ("status", "channel", "school")
    search_fields = ("provider_receipt_no", "checkout_request_id", "student__admission_number")


@admin.register(OfficialReceipt)
class OfficialReceiptAdmin(admin.ModelAdmin):
    list_display = ("receipt_number", "transaction", "balance_before", "balance_after", "issued_at")
    search_fields = ("receipt_number", "verification_hash")