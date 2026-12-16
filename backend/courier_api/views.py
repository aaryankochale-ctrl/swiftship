from django.db.models import Avg, Count, Sum
from django.utils import timezone
from rest_framework import filters, permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import (
    Branch,
    Complaint,
    Courier,
    Customer,
    DeliveryRecord,
    DeliveryStaff,
    Employee,
    Feedback,
    InsuranceRecord,
    Payment,
    RouteRecord,
    Shipment,
    TrackingRecord,
    Vehicle,
)
from .permissions import IsAdminUserStrict, IsOwnerOrStaff, IsStaffOrReadOnly, is_admin_user
from .serializers import (
    BranchSerializer,
    ComplaintSerializer,
    CourierSerializer,
    CustomerSerializer,
    DeliveryRecordSerializer,
    DeliveryStaffSerializer,
    EmployeeSerializer,
    FeedbackSerializer,
    InsuranceRecordSerializer,
    PaymentSerializer,
    RouteRecordSerializer,
    ShipmentSerializer,
    TrackingRecordSerializer,
    VehicleSerializer,
)


class OwnerScopedModelViewSet(viewsets.ModelViewSet):
    """Enforce row-level ownership scoping for user-owned models (prevents IDOR)."""

    permission_classes = [IsOwnerOrStaff]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    owner_filter_path = 'owner'

    def get_queryset(self):
        qs = super().get_queryset()
        if is_admin_user(self.request.user):
            return qs
        return qs.filter(**{self.owner_filter_path: self.request.user})


class CustomerViewSet(OwnerScopedModelViewSet):
    queryset = Customer.objects.all()
    serializer_class = CustomerSerializer
    search_fields = ['id', 'name', 'email', 'phone', 'address']
    ordering_fields = ['id', 'name', 'email']

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class EmployeeViewSet(viewsets.ModelViewSet):
    queryset = Employee.objects.all()
    serializer_class = EmployeeSerializer
    permission_classes = [IsAdminUserStrict]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['id', 'name', 'designation']
    ordering_fields = ['id', 'name', 'salary', 'joining_date']


class BranchViewSet(viewsets.ModelViewSet):
    queryset = Branch.objects.all()
    serializer_class = BranchSerializer
    permission_classes = [IsStaffOrReadOnly]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['id', 'name', 'city', 'state', 'pincode']
    ordering_fields = ['id', 'name', 'city']


class CourierViewSet(OwnerScopedModelViewSet):
    queryset = Courier.objects.select_related('sender', 'receiver').all()
    serializer_class = CourierSerializer
    search_fields = ['id', 'sender__name', 'receiver__name']
    ordering_fields = ['id', 'booking_date', 'weight']

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class ShipmentViewSet(OwnerScopedModelViewSet):
    queryset = Shipment.objects.select_related('courier').all()
    serializer_class = ShipmentSerializer
    owner_filter_path = 'courier__owner'
    search_fields = ['id', 'courier__id', 'source_city', 'destination_city']
    ordering_fields = ['id', 'delivery_date', 'source_city', 'destination_city']


class PaymentViewSet(OwnerScopedModelViewSet):
    queryset = Payment.objects.select_related('courier').all()
    serializer_class = PaymentSerializer
    owner_filter_path = 'courier__owner'
    search_fields = ['id', 'courier__id', 'payment_mode']
    ordering_fields = ['id', 'amount', 'payment_date']


class VehicleViewSet(viewsets.ModelViewSet):
    queryset = Vehicle.objects.all()
    serializer_class = VehicleSerializer
    permission_classes = [IsStaffOrReadOnly]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['id', 'vehicle_number', 'vehicle_type', 'fuel_type']
    ordering_fields = ['id', 'capacity', 'vehicle_type']


class DeliveryStaffViewSet(viewsets.ModelViewSet):
    queryset = DeliveryStaff.objects.select_related('branch').all()
    serializer_class = DeliveryStaffSerializer
    permission_classes = [IsStaffOrReadOnly]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['id', 'name', 'phone', 'availability', 'branch__city']
    ordering_fields = ['id', 'name', 'availability']


class TrackingRecordViewSet(OwnerScopedModelViewSet):
    queryset = TrackingRecord.objects.select_related('courier').all()
    serializer_class = TrackingRecordSerializer
    owner_filter_path = 'courier__owner'
    search_fields = ['id', 'courier__id', 'current_location', 'status']
    ordering_fields = ['id', 'update_time', 'status']


class DeliveryRecordViewSet(OwnerScopedModelViewSet):
    queryset = DeliveryRecord.objects.select_related('courier', 'staff').all()
    serializer_class = DeliveryRecordSerializer
    owner_filter_path = 'courier__owner'
    search_fields = ['id', 'courier__id', 'staff__name', 'delivery_status']
    ordering_fields = ['id', 'delivery_date', 'delivery_status']


class ComplaintViewSet(OwnerScopedModelViewSet):
    queryset = Complaint.objects.select_related('customer', 'courier').all()
    serializer_class = ComplaintSerializer
    search_fields = ['id', 'customer__name', 'courier__id', 'complaint']
    ordering_fields = ['id', 'complaint_date']

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class FeedbackViewSet(OwnerScopedModelViewSet):
    queryset = Feedback.objects.select_related('customer', 'courier').all()
    serializer_class = FeedbackSerializer
    search_fields = ['id', 'customer__name', 'courier__id', 'comments']
    ordering_fields = ['id', 'rating']

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class RouteRecordViewSet(OwnerScopedModelViewSet):
    queryset = RouteRecord.objects.select_related('courier').all()
    serializer_class = RouteRecordSerializer
    owner_filter_path = 'courier__owner'
    search_fields = ['id', 'courier__id', 'source_city', 'destination_city']
    ordering_fields = ['id', 'distance']


class InsuranceRecordViewSet(OwnerScopedModelViewSet):
    queryset = InsuranceRecord.objects.select_related('courier').all()
    serializer_class = InsuranceRecordSerializer
    owner_filter_path = 'courier__owner'
    search_fields = ['id', 'courier__id', 'insurance_company', 'insurance_status']
    ordering_fields = ['id', 'insurance_amount', 'insurance_status']


class TrackingAdvanceView(APIView):
    """Advance or log a milestone event for a courier the caller owns (or is staff)."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, courier_id: str):
        courier = Courier.objects.filter(id=courier_id).first()
        if courier is None:
            return Response({'detail': 'Courier not found.'}, status=status.HTTP_404_NOT_FOUND)
        if not is_admin_user(request.user) and courier.owner_id != request.user.id:
            return Response(
                {'detail': 'You do not have permission to update tracking for this courier.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        status_val = request.data.get('status', 'In Transit')
        location_val = request.data.get('currentLocation', '').strip()
        if not location_val:
            return Response({'currentLocation': ['Location is required.']}, status=status.HTTP_400_BAD_REQUEST)

        payload = {
            'courierId': courier.id,
            'currentLocation': location_val,
            'status': status_val,
            'updateTime': request.data.get('updateTime') or timezone.localtime().strftime('%Y-%m-%d %H:%M'),
        }
        serializer = TrackingRecordSerializer(data=payload, context={'request': request})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class DashboardSummaryView(APIView):
    """Return scoped KPI counts and totals for the SwiftShip dashboard."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        admin = is_admin_user(user)

        couriers_qs = Courier.objects.all() if admin else Courier.objects.filter(owner=user)
        customers_qs = Customer.objects.all() if admin else Customer.objects.filter(owner=user)
        payments_qs = Payment.objects.all() if admin else Payment.objects.filter(courier__owner=user)
        tracking_qs = TrackingRecord.objects.all() if admin else TrackingRecord.objects.filter(courier__owner=user)
        feedback_qs = Feedback.objects.all() if admin else Feedback.objects.filter(owner=user)
        complaints_qs = Complaint.objects.all() if admin else Complaint.objects.filter(owner=user)

        payment_sum = payments_qs.aggregate(total=Sum('amount'))['total'] or 0
        avg_rating = feedback_qs.aggregate(avg=Avg('rating'))['avg'] or 0
        stage_counts = list(tracking_qs.values('status').annotate(count=Count('id')))

        return Response(
            {
                'scope': 'global' if admin else 'user',
                'totals': {
                    'customers': customers_qs.count(),
                    'couriers': couriers_qs.count(),
                    'branches': Branch.objects.count(),
                    'vehicles': Vehicle.objects.count(),
                    'revenueInr': float(payment_sum),
                    'complaints': complaints_qs.count(),
                    'averageRating': round(float(avg_rating), 2),
                },
                'trackingStages': stage_counts,
            },
            status=status.HTTP_200_OK,
        )


class BootstrapDatabaseView(APIView):
    """Return the authenticated caller's scoped 14-table payload matching DatabaseState."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        admin = is_admin_user(user)

        customers = Customer.objects.all() if admin else Customer.objects.filter(owner=user)
        couriers = Courier.objects.all() if admin else Courier.objects.filter(owner=user)
        shipments = Shipment.objects.all() if admin else Shipment.objects.filter(courier__owner=user)
        payments = Payment.objects.all() if admin else Payment.objects.filter(courier__owner=user)
        tracking = TrackingRecord.objects.all() if admin else TrackingRecord.objects.filter(courier__owner=user)
        deliveries = DeliveryRecord.objects.all() if admin else DeliveryRecord.objects.filter(courier__owner=user)
        complaints = Complaint.objects.all() if admin else Complaint.objects.filter(owner=user)
        feedback = Feedback.objects.all() if admin else Feedback.objects.filter(owner=user)
        routes = RouteRecord.objects.all() if admin else RouteRecord.objects.filter(courier__owner=user)
        insurance = InsuranceRecord.objects.all() if admin else InsuranceRecord.objects.filter(courier__owner=user)
        employees = Employee.objects.all() if admin else Employee.objects.none()

        return Response(
            {
                'customers': CustomerSerializer(customers, many=True).data,
                'employees': EmployeeSerializer(employees, many=True).data,
                'branches': BranchSerializer(Branch.objects.all(), many=True).data,
                'couriers': CourierSerializer(couriers, many=True).data,
                'shipments': ShipmentSerializer(shipments, many=True).data,
                'payments': PaymentSerializer(payments, many=True).data,
                'vehicles': VehicleSerializer(Vehicle.objects.all(), many=True).data,
                'deliveryStaff': DeliveryStaffSerializer(DeliveryStaff.objects.all(), many=True).data,
                'tracking': TrackingRecordSerializer(tracking, many=True).data,
                'deliveries': DeliveryRecordSerializer(deliveries, many=True).data,
                'complaints': ComplaintSerializer(complaints, many=True).data,
                'feedback': FeedbackSerializer(feedback, many=True).data,
                'routes': RouteRecordSerializer(routes, many=True).data,
                'insurance': InsuranceRecordSerializer(insurance, many=True).data,
            },
            status=status.HTTP_200_OK,
        )
