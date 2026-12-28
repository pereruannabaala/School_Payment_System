import uuid
from decimal import Decimal
from django.db import models
from django.contrib.auth.models import AbstractUser


class User(AbstractUser):
    class Role(models.TextChoices):
        FOUNDER = "FOUNDER", "Founder / Super Admin"
        SCHOOL_ADMIN = "SCHOOL_ADMIN", "School Bursar / Admin"

    role = models.CharField(max_length=20, choices=Role.choices, default=Role.SCHOOL_ADMIN)
    school = models.ForeignKey(
        "School", on_delete=models.SET_NULL, null=True, blank=True, related_name="admins"
    )


class School(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=150, unique=True)
    code = models.CharField(max_length=20, unique=True)  # e.g., "GVA-01"
    # Locked settlement details — never editable by parents
    mpesa_paybill = models.CharField(max_length=20)
    settlement_bank_name = models.CharField(max_length=100)
    settlement_account_number = models.CharField(max_length=50)
    is_verified = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} ({self.mpesa_paybill})"


class Student(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    school = models.ForeignKey(School, on_delete=models.CASCADE, related_name="students")
    admission_number = models.CharField(max_length=30)  # e.g., "STU-101"
    full_name = models.CharField(max_length=150)
    grade_level = models.CharField(max_length=50)
    guardian_phone = models.CharField(max_length=20)  # Format: 2547XXXXXXXX
    total_fee_billed = models.DecimalField(max_digits=10, decimal_places=2)
    fee_balance = models.DecimalField(max_digits=10, decimal_places=2)

    class Meta:
        # Prevents duplicate student IDs within the same school
        unique_together = ("school", "admission_number")
        indexes = [
            models.Index(fields=["school", "admission_number"]),
        ]

    def __str__(self):
        return f"{self.admission_number} - {self.full_name}"


class FeeTransaction(models.Model):
    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending Confirmation"
        COMPLETED = "COMPLETED", "Completed"
        FAILED = "FAILED", "Failed"

    class Channel(models.TextChoices):
        MPESA_STK = "MPESA_STK", "M-Pesa STK Push"
        CARD = "CARD", "Card Payment"
        BANK_SLIP = "BANK_SLIP", "Manual Bank Slip / Cheque"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    student = models.ForeignKey(Student, on_delete=models.PROTECT, related_name="transactions")
    school = models.ForeignKey(School, on_delete=models.PROTECT, related_name="transactions")
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    channel = models.CharField(max_length=20, choices=Channel.choices, default=Channel.MPESA_STK)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    payer_phone = models.CharField(max_length=20, blank=True)

    # Daraja / Gateway idempotency keys
    checkout_request_id = models.CharField(max_length=100, unique=True, null=True, blank=True)
    provider_receipt_no = models.CharField(max_length=100, unique=True, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)


class OfficialReceipt(models.Model):
    receipt_number = models.CharField(max_length=32, unique=True)  # e.g., "RCP-2026-88412"
    transaction = models.OneToOneField(
        FeeTransaction, on_delete=models.PROTECT, related_name="receipt"
    )
    balance_before = models.DecimalField(max_digits=10, decimal_places=2)
    balance_after = models.DecimalField(max_digits=10, decimal_places=2)
    verification_hash = models.UUIDField(default=uuid.uuid4, unique=True)  # Encoded into QR
    issued_at = models.DateTimeField(auto_now_add=True)