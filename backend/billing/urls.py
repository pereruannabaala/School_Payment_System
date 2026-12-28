from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    SchoolListView,
    StudentLookupView,
    InitiatePaymentView,
    PaymentWebhookView,
    CustomLoginView,
    SchoolAdminDashboardView,
    SchoolStudentUploadCSVView,
    FounderConsoleView,
    FounderVerifySchoolView,
)

urlpatterns = [
    # Public Parent Portal
    path("schools/", SchoolListView.as_view(), name="school-list"),
    path("students/lookup/", StudentLookupView.as_view(), name="student-lookup"),
    path("payments/initiate/", InitiatePaymentView.as_view(), name="initiate-payment"),
    path("payments/webhook/", PaymentWebhookView.as_view(), name="payment-webhook"),

    # JWT Auth
    path("auth/login/", CustomLoginView.as_view(), name="jwt-login"),
    path("auth/refresh/", TokenRefreshView.as_view(), name="jwt-refresh"),

    # School Admin Portal
    path("school-admin/dashboard/", SchoolAdminDashboardView.as_view(), name="school-admin-dashboard"),
    path("school-admin/students/upload-csv/", SchoolStudentUploadCSVView.as_view(), name="student-upload-csv"),

    # Founder Console
    path("founder/console/", FounderConsoleView.as_view(), name="founder-console"),
    path("founder/schools/<int:school_id>/verify/", FounderVerifySchoolView.as_view(), name="founder-verify-school"),
]