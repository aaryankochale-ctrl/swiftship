from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    ordering = ('-date_joined',)
    list_display = ('email', 'full_name', 'role', 'auth_provider', 'email_verified', 'is_staff')
    search_fields = ('email', 'full_name', 'google_sub')
    fieldsets = (
        (None, {'fields': ('email', 'password')}),
        ('Profile & OAuth', {'fields': ('full_name', 'phone', 'role', 'branch', 'avatar_url', 'google_sub', 'auth_provider', 'email_verified')}),
        ('Permissions', {'fields': ('is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions')}),
        ('Dates', {'fields': ('last_login', 'date_joined')}),
    )
    add_fieldsets = (
        (None, {'classes': ('wide',), 'fields': ('email', 'full_name', 'password1', 'password2')}),
    )
