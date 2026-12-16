from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models
from django.utils import timezone


class UserManager(BaseUserManager['User']):
    """Custom manager using email as the unique login identifier."""

    def create_user(self, email: str, password: str | None = None, **extra_fields) -> 'User':
        if not email:
            raise ValueError('An email address is required.')
        normalized = self.normalize_email(email).strip().lower()
        user = self.model(email=normalized, **extra_fields)
        if password:
            user.set_password(password)
        else:
            user.set_unusable_password()
        user.save(using=self._db)
        return user

    def create_superuser(self, email: str, password: str, **extra_fields) -> 'User':
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('email_verified', True)
        extra_fields.setdefault('role', 'Regional Operations Director')
        if not extra_fields.get('is_staff'):
            raise ValueError('Superuser must have is_staff=True.')
        if not extra_fields.get('is_superuser'):
            raise ValueError('Superuser must have is_superuser=True.')
        return self.create_user(email=email, password=password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    """Application user storing local and Google OAuth identities in MySQL."""

    AUTH_LOCAL = 'local'
    AUTH_GOOGLE = 'google'
    AUTH_PROVIDERS = [
        (AUTH_LOCAL, 'Local Password'),
        (AUTH_GOOGLE, 'Google OAuth'),
    ]

    email = models.EmailField(unique=True, max_length=254)
    google_sub = models.CharField(max_length=255, unique=True, null=True, blank=True)
    full_name = models.CharField(max_length=120, blank=True, default='')
    phone = models.CharField(max_length=20, blank=True, default='')
    role = models.CharField(max_length=60, default='Logistics Coordinator')
    branch = models.CharField(max_length=120, blank=True, default='Mumbai Central Hub (BR-01)')
    avatar_url = models.URLField(max_length=500, blank=True, default='')
    auth_provider = models.CharField(max_length=20, choices=AUTH_PROVIDERS, default=AUTH_LOCAL)
    email_verified = models.BooleanField(default=False)

    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    date_joined = models.DateTimeField(default=timezone.now)

    objects = UserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['full_name']

    class Meta:
        db_table = 'users'
        ordering = ['-date_joined']

    def __str__(self) -> str:
        return f'{self.full_name or self.email} ({self.email})'
