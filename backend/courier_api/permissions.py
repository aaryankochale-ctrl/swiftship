from rest_framework import permissions


def is_admin_user(user) -> bool:
    """Return True if user is authenticated staff or superuser."""
    return bool(user and user.is_authenticated and (user.is_staff or user.is_superuser))


class IsStaffOrReadOnly(permissions.BasePermission):
    """Allow authenticated users to read master records; only staff can mutate them."""

    def has_permission(self, request, view) -> bool:
        if not request.user or not request.user.is_authenticated:
            return False
        if request.method in permissions.SAFE_METHODS:
            return True
        return is_admin_user(request.user)


class IsAdminUserStrict(permissions.BasePermission):
    """Restrict employee payroll and administrative records strictly to staff/admin users."""

    def has_permission(self, request, view) -> bool:
        return is_admin_user(request.user)


class IsOwnerOrStaff(permissions.BasePermission):
    """Object-level ownership enforcement preventing IDOR across user-owned records."""

    def has_permission(self, request, view) -> bool:
        return bool(request.user and request.user.is_authenticated)

    def has_object_permission(self, request, view, obj) -> bool:
        if is_admin_user(request.user):
            return True
        owner_id = getattr(obj, 'owner_id', None)
        if owner_id is not None:
            return owner_id == request.user.id
        courier = getattr(obj, 'courier', None)
        if courier is not None:
            return courier.owner_id == request.user.id
        return False
