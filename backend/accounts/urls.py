from django.urls import path
from rest_framework_simplejwt.views import TokenVerifyView
from .views import (
    CookieTokenRefreshView,
    DatabaseHealthCheckView,
    GoogleAuthView,
    HealthCheckView,
    LoginView,
    LogoutView,
    MeView,
    RegisterView,
)

urlpatterns = [
    path('auth/google/', GoogleAuthView.as_view(), name='auth-google'),
    path('auth/login/', LoginView.as_view(), name='auth-login'),
    path('auth/register/', RegisterView.as_view(), name='auth-register'),
    path('auth/token/refresh/', CookieTokenRefreshView.as_view(), name='token-refresh'),
    path('auth/token/verify/', TokenVerifyView.as_view(), name='token-verify'),
    path('auth/logout/', LogoutView.as_view(), name='auth-logout'),
    path('auth/me/', MeView.as_view(), name='auth-me'),
    path('health/', HealthCheckView.as_view(), name='health'),
    path('health/database/', DatabaseHealthCheckView.as_view(), name='health-database'),
]
