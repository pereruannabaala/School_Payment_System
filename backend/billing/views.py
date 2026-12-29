import csv
import hashlib
import io
import uuid
from decimal import Decimal, InvalidOperation

from django.db import transaction
from django.db.models import Count, Sum
from django.utils import timezone
from rest_framework import status
from rest_framework.parsers import MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import FeeTransaction, OfficialReceipt, School, Student
from .permissions import IsFounder, IsSchoolAdmin
from .serializers import (
    CustomTokenObtainPairSerializer,
    SchoolSerializer,
    StudentSerializer,
)


def _build_verification_hash(
    receipt_no: str,
    tx_id,
    provider_receipt: str,
    balance_after: Decimal,
) -> str:
    raw_sig = f"{receipt_no}:{tx_id}:{provider_receipt}:{balance_after}"
    return hashlib.sha256(raw_sig.encode("utf-8")).hexdigest()


# ==========================================
# 1. PUBLIC PARENT PORTAL ENDPOINTS
# ==========================================

class SchoolListView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        verified_schools = School.objects.filter(is_verified=True).order_by("name")
        return Response(SchoolSerializer(verified_schools, many=True).data)


class StudentLookupView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        school_id = request.query_params.get("school_id")
        admission_number = (request.query_params.get("admission_number") or "").strip()

        if not school_id or not admission_number:
            return Response(
                {"error": "Both school_id and admission_number are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            student = Student.objects.select_related("school").get(
                school_id=school_id,
                school__is_verified=True,
                admission_number__iexact=admission_number,
            )
        except Student.DoesNotExist:
            return Response(
                {"error": "Student not found or school is not verified."},
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response({
            "student": StudentSerializer(student).data,
            "settlement": {
                "school_name": student.school.name,
                "mpesa_paybill": student.school.mpesa_paybill,
                "settlement_bank_name": student.school.settlement_bank_name,
                "settlement_account_number": student.school.settlement_account_number,
                "is_verified": student.school.is_verified,
            },
        })


class InitiatePaymentView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        student_id = request.data.get("student_id")
        payer_phone = (request.data.get("payer_phone") or "").strip()
        channel = request.data.get("channel", "MPESA_STK")

        try:
            amount = Decimal(str(request.data.get("amount", "0")))
        except (InvalidOperation, TypeError):
            return Response({"error": "Invalid amount."}, status=status.HTTP_400_BAD_REQUEST)

        if amount <= 0:
            return Response(
                {"error": "Payment amount must be greater than zero."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            student = Student.objects.select_related("school").get(
                id=student_id,
                school__is_verified=True,
            )
        except Student.DoesNotExist:
            return Response(
                {"error": "Verified student record not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        checkout_id = f"ws_CO_{uuid.uuid4().hex[:16]}"
        tx = FeeTransaction.objects.create(
            student=student,
            school=student.school,
            amount=amount,
            channel=channel,
            payer_phone=payer_phone,
            checkout_request_id=checkout_id,
            status="PENDING",
        )

        return Response({
            "message": "Payment initiated. Awaiting confirmation.",
            "transaction_id": str(tx.id),
            "checkout_request_id": checkout_id,
            "amount": tx.amount,
            "status": tx.status,
        }, status=status.HTTP_201_CREATED)


class PaymentWebhookView(APIView):
    permission_classes = [AllowAny]

    @transaction.atomic
    def post(self, request):
        checkout_id = (request.data.get("checkout_request_id") or "").strip()
        if not checkout_id:
            return Response(
                {"error": "checkout_request_id is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        provider_receipt = (
            request.data.get("provider_receipt_no")
            or f"Q{uuid.uuid4().hex[:9].upper()}"
        )
        success = bool(request.data.get("success", True))

        try:
            tx = (
                FeeTransaction.objects.select_for_update()
                .select_related("student", "school")
                .get(checkout_request_id=checkout_id)
            )
        except FeeTransaction.DoesNotExist:
            return Response(
                {"error": "Transaction not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        # Idempotency guard: never credit the same transaction twice
        if tx.status == "COMPLETED":
            receipt = OfficialReceipt.objects.filter(transaction=tx).first()
            return Response({
                "message": "Transaction already settled.",
                "receipt_number": receipt.receipt_number if receipt else None,
                "provider_receipt_no": tx.provider_receipt_no,
                "balance_after": tx.student.fee_balance,
                "verification_hash": receipt.verification_hash if receipt else None,
            })

        if not success:
            tx.status = "FAILED"
            tx.save(update_fields=["status"])
            return Response(
                {"message": "Transaction marked as failed."},
                status=status.HTTP_200_OK,
            )

        student = Student.objects.select_for_update().get(id=tx.student_id)
        balance_before = student.fee_balance
        balance_after = max(Decimal("0.00"), balance_before - tx.amount)

        student.fee_balance = balance_after
        student.save(update_fields=["fee_balance"])

        tx.status = "COMPLETED"
        tx.provider_receipt_no = provider_receipt
        tx.completed_at = timezone.now()
        tx.save(update_fields=["status", "provider_receipt_no", "completed_at"])

        tx_suffix = str(tx.id).replace("-", "")[:8].upper()
        receipt_no = f"RCP-{timezone.now().strftime('%Y%m%d')}-{tx_suffix}"
        verification_hash = _build_verification_hash(
            receipt_no=receipt_no,
            tx_id=tx.id,
            provider_receipt=provider_receipt,
            balance_after=balance_after,
        )

        receipt, _ = OfficialReceipt.objects.get_or_create(
            transaction=tx,
            defaults={
                "receipt_number": receipt_no,
                "balance_before": balance_before,
                "balance_after": balance_after,
                "verification_hash": verification_hash,
            },
        )

        return Response({
            "message": "Payment settled and receipt issued.",
            "receipt_number": receipt.receipt_number,
            "provider_receipt_no": tx.provider_receipt_no,
            "balance_before": receipt.balance_before,
            "balance_after": receipt.balance_after,
            "verification_hash": receipt.verification_hash,
        })


# ==========================================
# 2. JWT AUTHENTICATION
# ==========================================

class CustomLoginView(TokenObtainPairView):
    permission_classes = [AllowAny]
    serializer_class = CustomTokenObtainPairSerializer


# ==========================================
# 3. SCHOOL ADMIN PORTAL
# ==========================================

class SchoolAdminDashboardView(APIView):
    permission_classes = [IsSchoolAdmin]

    def get(self, request):
        school = request.user.school
        students = Student.objects.filter(school=school).order_by("admission_number")
        transactions = (
            FeeTransaction.objects.filter(school=school)
            .select_related("student")
            .order_by("-created_at")[:50]
        )

        total_collected = (
            FeeTransaction.objects.filter(school=school, status="COMPLETED")
            .aggregate(total=Sum("amount"))["total"]
            or Decimal("0.00")
        )
        total_outstanding = (
            students.aggregate(total=Sum("fee_balance"))["total"]
            or Decimal("0.00")
        )

        return Response({
            "school": SchoolSerializer(school).data,
            "metrics": {
                "student_count": students.count(),
                "total_collected": total_collected,
                "total_outstanding": total_outstanding,
            },
            "students": StudentSerializer(students, many=True).data,
            "transactions": [
                {
                    "id": str(tx.id),
                    "admission_number": tx.student.admission_number,
                    "student_name": tx.student.full_name,
                    "amount": tx.amount,
                    "channel": tx.channel,
                    "status": tx.status,
                    "provider_receipt_no": tx.provider_receipt_no,
                    "created_at": tx.created_at,
                }
                for tx in transactions
            ],
        })


class SchoolStudentUploadCSVView(APIView):
    permission_classes = [IsSchoolAdmin]
    parser_classes = [MultiPartParser]

    def post(self, request):
        csv_file = request.FILES.get("file")
        if not csv_file:
            return Response(
                {"error": "No CSV file uploaded."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        decoded = csv_file.read().decode("utf-8-sig")
        reader = csv.DictReader(io.StringIO(decoded))
        school = request.user.school
        created_count, updated_count, errors = 0, 0, []

        for row_num, row in enumerate(reader, start=2):
            adm = (row.get("admission_number") or "").strip()
            name = (row.get("full_name") or "").strip()
            if not adm or not name:
                errors.append(f"Row {row_num}: Missing admission_number or full_name.")
                continue

            try:
                billed = Decimal(str(row.get("total_fee_billed", "0")).strip() or "0")
                balance = Decimal(str(row.get("fee_balance", "0")).strip() or "0")
            except InvalidOperation:
                errors.append(f"Row {row_num}: Invalid currency format for {adm}.")
                continue

            _, created = Student.objects.update_or_create(
                school=school,
                admission_number=adm,
                defaults={
                    "full_name": name,
                    "grade_level": (row.get("grade_level") or "").strip(),
                    "guardian_phone": (row.get("guardian_phone") or "").strip(),
                    "total_fee_billed": billed,
                    "fee_balance": balance,
                },
            )
            if created:
                created_count += 1
            else:
                updated_count += 1

        return Response({
            "created": created_count,
            "updated": updated_count,
            "errors": errors,
        })


# ==========================================
# 4. FOUNDER CONSOLE
# ==========================================

class FounderConsoleView(APIView):
    permission_classes = [IsFounder]

    def get(self, request):
        schools = School.objects.annotate(
            student_count=Count("students", distinct=True),
        ).order_by("is_verified", "name")

        platform_volume = (
            FeeTransaction.objects.filter(status="COMPLETED")
            .aggregate(total=Sum("amount"))["total"]
            or Decimal("0.00")
        )

        return Response({
            "platform_metrics": {
                "total_schools": schools.count(),
                "verified_schools": schools.filter(is_verified=True).count(),
                "pending_verification": schools.filter(is_verified=False).count(),
                "total_settled_volume": platform_volume,
            },
            "schools": [
                {
                    "id": str(s.id),
                    "name": s.name,
                    "code": s.code,
                    "mpesa_paybill": s.mpesa_paybill,
                    "settlement_bank_name": s.settlement_bank_name,
                    "settlement_account_number": s.settlement_account_number,
                    "is_verified": s.is_verified,
                    "student_count": s.student_count,
                }
                for s in schools
            ],
        })

    def post(self, request):
        serializer = SchoolSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        school = serializer.save()
        return Response(SchoolSerializer(school).data, status=status.HTTP_201_CREATED)


class FounderVerifySchoolView(APIView):
    permission_classes = [IsFounder]

    def patch(self, request, school_id):
        try:
            school = School.objects.get(id=school_id)
        except School.DoesNotExist:
            return Response(
                {"error": "School not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        school.is_verified = bool(request.data.get("is_verified", not school.is_verified))
        school.save(update_fields=["is_verified"])
        return Response(SchoolSerializer(school).data)