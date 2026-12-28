from rest_framework.permissions import BasePermission


class IsFounder(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and (request.user.is_superuser or request.user.role == "FOUNDER")
        )


class IsSchoolAdmin(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == "SCHOOL_ADMIN"
            and request.user.school_id is not None
        )