from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    BootstrapDatabaseView,
    BranchViewSet,
    ComplaintViewSet,
    CourierViewSet,
    CustomerViewSet,
    DashboardSummaryView,
    DeliveryRecordViewSet,
    DeliveryStaffViewSet,
    EmployeeViewSet,
    FeedbackViewSet,
    InsuranceRecordViewSet,
    PaymentViewSet,
    RouteRecordViewSet,
    ShipmentViewSet,
    TrackingAdvanceView,
    TrackingRecordViewSet,
    VehicleViewSet,
)

router = DefaultRouter()
router.register(r'customers', CustomerViewSet, basename='customer')
router.register(r'employees', EmployeeViewSet, basename='employee')
router.register(r'branches', BranchViewSet, basename='branch')
router.register(r'couriers', CourierViewSet, basename='courier')
router.register(r'shipments', ShipmentViewSet, basename='shipment')
router.register(r'payments', PaymentViewSet, basename='payment')
router.register(r'vehicles', VehicleViewSet, basename='vehicle')
router.register(r'delivery-staff', DeliveryStaffViewSet, basename='delivery-staff')
router.register(r'tracking', TrackingRecordViewSet, basename='tracking')
router.register(r'deliveries', DeliveryRecordViewSet, basename='delivery')
router.register(r'complaints', ComplaintViewSet, basename='complaint')
router.register(r'feedback', FeedbackViewSet, basename='feedback')
router.register(r'routes', RouteRecordViewSet, basename='route')
router.register(r'insurance', InsuranceRecordViewSet, basename='insurance')

urlpatterns = [
    path('dashboard/summary/', DashboardSummaryView.as_view(), name='dashboard-summary'),
    path('bootstrap/', BootstrapDatabaseView.as_view(), name='bootstrap-database'),
    path('couriers/<str:courier_id>/track/', TrackingAdvanceView.as_view(), name='courier-track-advance'),
    path('', include(router.urls)),
]
