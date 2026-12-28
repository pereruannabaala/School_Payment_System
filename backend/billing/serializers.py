
from rest_framework import serializers
from .models import School, Student, OfficialReceipt
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

class SchoolSerializer(serializers.ModelSerializer):
    class Meta:
        model = School
        fields = [
            "id", "name", "code", "mpesa_paybill",
            "settlement_bank_name", "settlement_account_number", "is_verified",
        ]


class StudentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Student
        fields = [
            "id", "school", "admission_number", "full_name",
            "grade_level", "guardian_phone", "total_fee_billed", "fee_balance",
        ]


class ReceiptSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source="transaction.student.full_name", read_only=True)
    admission_number = serializers.CharField(source="transaction.student.admission_number", read_only=True)
    school_name = serializers.CharField(source="transaction.school.name", read_only=True)
    paybill = serializers.CharField(source="transaction.school.mpesa_paybill", read_only=True)
    amount_paid = serializers.DecimalField(
        source="transaction.amount", max_digits=10, decimal_places=2, read_only=True
    )
    provider_ref = serializers.CharField(source="transaction.provider_receipt_no", read_only=True)

    class Meta:
        model = OfficialReceipt
        fields = [
            "receipt_number", "verification_hash", "issued_at",
            "school_name", "paybill", "student_name", "admission_number",
            "amount_paid", "balance_before", "balance_after", "provider_ref",
        ]


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["role"] = "FOUNDER" if user.is_superuser else user.role
        token["school_id"] = str(user.school_id) if user.school_id else None
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = {
            "id": str(self.user.id),
            "username": self.user.username,
            "role": "FOUNDER" if self.user.is_superuser else self.user.role,
            "school_id": str(self.user.school_id) if self.user.school_id else None,
        }
        return data