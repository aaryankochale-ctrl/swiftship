import re
from rest_framework import serializers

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
from .permissions import is_admin_user


def _generate_next_id(model, prefix: str, start: int = 1001) -> str:
    """Generate sequential prefixed string IDs (e.g. CUST-1001, SWF-8001)."""
    pattern = re.compile(rf'^{re.escape(prefix)}-(\d+)$')
    highest = start - 1
    for existing_id in model.objects.values_list('id', flat=True):
        match = pattern.match(str(existing_id))
        if match:
            highest = max(highest, int(match.group(1)))
    return f'{prefix}-{highest + 1}'


class BaseIdMixin(serializers.ModelSerializer):
    """Allow client-supplied IDs or auto-generate prefixed IDs on create."""

    id_prefix: str = 'REC'
    id_start: int = 1001

    id = serializers.CharField(max_length=32, required=False)

    def create(self, validated_data):
        if not validated_data.get('id'):
            validated_data['id'] = _generate_next_id(self.Meta.model, self.id_prefix, self.id_start)
        return super().create(validated_data)


class CustomerSerializer(BaseIdMixin):
    id_prefix = 'CUST'
    id_start = 1001

    class Meta:
        model = Customer
        fields = ['id', 'name', 'phone', 'email', 'address']


class EmployeeSerializer(BaseIdMixin):
    id_prefix = 'EMP'
    id_start = 201
    salary = serializers.DecimalField(max_digits=12, decimal_places=2, coerce_to_string=False)
    joiningDate = serializers.DateField(source='joining_date')

    class Meta:
        model = Employee
        fields = ['id', 'name', 'designation', 'salary', 'joiningDate']


class BranchSerializer(BaseIdMixin):
    id_prefix = 'BR'
    id_start = 1

    class Meta:
        model = Branch
        fields = ['id', 'name', 'city', 'state', 'pincode']


class CourierSerializer(BaseIdMixin):
    id_prefix = 'SWF'
    id_start = 8001
    senderId = serializers.PrimaryKeyRelatedField(queryset=Customer.objects.all(), source='sender')
    receiverId = serializers.PrimaryKeyRelatedField(queryset=Customer.objects.all(), source='receiver')
    bookingDate = serializers.DateField(source='booking_date')

    class Meta:
        model = Courier
        fields = ['id', 'senderId', 'receiverId', 'bookingDate', 'weight']

    def validate(self, attrs):
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        sender = attrs.get('sender', getattr(self.instance, 'sender', None))
        receiver = attrs.get('receiver', getattr(self.instance, 'receiver', None))
        if sender and receiver and sender.id == receiver.id:
            raise serializers.ValidationError({'receiverId': 'Receiver cannot be the same as sender.'})
        if user and not is_admin_user(user):
            if sender and sender.owner_id != user.id:
                raise serializers.ValidationError({'senderId': 'You can only dispatch from your own customer profiles.'})
        return attrs


class CourierChildValidationMixin:
    """Ensure non-staff users can attach child records only to couriers they own."""

    def validate_courier_ownership(self, courier: Courier):
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if user and not is_admin_user(user) and courier.owner_id != user.id:
            raise serializers.ValidationError('You do not have permission to access this courier record.')
        return courier


class ShipmentSerializer(CourierChildValidationMixin, BaseIdMixin):
    id_prefix = 'SHP'
    id_start = 5001
    courierId = serializers.PrimaryKeyRelatedField(queryset=Courier.objects.all(), source='courier')
    sourceCity = serializers.CharField(source='source_city', max_length=60)
    destinationCity = serializers.CharField(source='destination_city', max_length=60)
    deliveryDate = serializers.DateField(source='delivery_date')

    class Meta:
        model = Shipment
        fields = ['id', 'courierId', 'sourceCity', 'destinationCity', 'deliveryDate']

    def validate(self, attrs):
        courier = attrs.get('courier', getattr(self.instance, 'courier', None))
        if courier:
            self.validate_courier_ownership(courier)
        return attrs


class PaymentSerializer(CourierChildValidationMixin, BaseIdMixin):
    id_prefix = 'PAY'
    id_start = 9001
    courierId = serializers.PrimaryKeyRelatedField(queryset=Courier.objects.all(), source='courier')
    amount = serializers.DecimalField(max_digits=12, decimal_places=2, coerce_to_string=False)
    paymentDate = serializers.DateField(source='payment_date')
    paymentMode = serializers.ChoiceField(
        choices=Payment.PAYMENT_MODES,
        source='payment_mode',
        default='Cash',
    )

    class Meta:
        model = Payment
        fields = ['id', 'courierId', 'amount', 'paymentDate', 'paymentMode']

    def validate(self, attrs):
        courier = attrs.get('courier', getattr(self.instance, 'courier', None))
        if courier:
            self.validate_courier_ownership(courier)
        return attrs


class VehicleSerializer(BaseIdMixin):
    id_prefix = 'VEH'
    id_start = 301
    vehicleNumber = serializers.CharField(source='vehicle_number', max_length=25)
    vehicleType = serializers.ChoiceField(choices=Vehicle.VEHICLE_TYPES, source='vehicle_type')
    fuelType = serializers.ChoiceField(choices=Vehicle.FUEL_TYPES, source='fuel_type')

    class Meta:
        model = Vehicle
        fields = ['id', 'vehicleNumber', 'vehicleType', 'capacity', 'fuelType']


class DeliveryStaffSerializer(BaseIdMixin):
    id_prefix = 'STF'
    id_start = 401
    branchId = serializers.PrimaryKeyRelatedField(queryset=Branch.objects.all(), source='branch')

    class Meta:
        model = DeliveryStaff
        fields = ['id', 'name', 'phone', 'branchId', 'availability']


class TrackingRecordSerializer(CourierChildValidationMixin, BaseIdMixin):
    id_prefix = 'TRK'
    id_start = 6001
    courierId = serializers.PrimaryKeyRelatedField(queryset=Courier.objects.all(), source='courier')
    currentLocation = serializers.CharField(source='current_location', max_length=120)
    updateTime = serializers.DateTimeField(
        source='update_time',
        format='%Y-%m-%d %H:%M',
        input_formats=['%Y-%m-%d %H:%M', '%Y-%m-%d %H:%M:%S', 'iso-8601'],
    )

    class Meta:
        model = TrackingRecord
        fields = ['id', 'courierId', 'currentLocation', 'status', 'updateTime']

    def validate(self, attrs):
        courier = attrs.get('courier', getattr(self.instance, 'courier', None))
        if courier:
            self.validate_courier_ownership(courier)
        return attrs


class DeliveryRecordSerializer(CourierChildValidationMixin, BaseIdMixin):
    id_prefix = 'DLV'
    id_start = 7001
    courierId = serializers.PrimaryKeyRelatedField(queryset=Courier.objects.all(), source='courier')
    staffId = serializers.PrimaryKeyRelatedField(queryset=DeliveryStaff.objects.all(), source='staff')
    deliveryStatus = serializers.ChoiceField(
        choices=DeliveryRecord.STATUS_CHOICES,
        source='delivery_status',
        default='Scheduled',
    )
    deliveryDate = serializers.DateField(source='delivery_date')

    class Meta:
        model = DeliveryRecord
        fields = ['id', 'courierId', 'staffId', 'deliveryStatus', 'deliveryDate']

    def validate(self, attrs):
        courier = attrs.get('courier', getattr(self.instance, 'courier', None))
        if courier:
            self.validate_courier_ownership(courier)
        return attrs


class ComplaintSerializer(CourierChildValidationMixin, BaseIdMixin):
    id_prefix = 'CMP'
    id_start = 3001
    customerId = serializers.PrimaryKeyRelatedField(queryset=Customer.objects.all(), source='customer')
    courierId = serializers.PrimaryKeyRelatedField(queryset=Courier.objects.all(), source='courier')
    complaintDate = serializers.DateField(source='complaint_date')

    class Meta:
        model = Complaint
        fields = ['id', 'customerId', 'courierId', 'complaint', 'complaintDate']

    def validate(self, attrs):
        courier = attrs.get('courier', getattr(self.instance, 'courier', None))
        if courier:
            self.validate_courier_ownership(courier)
        return attrs


class FeedbackSerializer(CourierChildValidationMixin, BaseIdMixin):
    id_prefix = 'FBK'
    id_start = 2001
    customerId = serializers.PrimaryKeyRelatedField(queryset=Customer.objects.all(), source='customer')
    courierId = serializers.PrimaryKeyRelatedField(queryset=Courier.objects.all(), source='courier')

    class Meta:
        model = Feedback
        fields = ['id', 'customerId', 'courierId', 'rating', 'comments']

    def validate(self, attrs):
        courier = attrs.get('courier', getattr(self.instance, 'courier', None))
        if courier:
            self.validate_courier_ownership(courier)
        return attrs


class RouteRecordSerializer(CourierChildValidationMixin, BaseIdMixin):
    id_prefix = 'RTE'
    id_start = 101
    courierId = serializers.PrimaryKeyRelatedField(queryset=Courier.objects.all(), source='courier')
    sourceCity = serializers.CharField(source='source_city', max_length=60)
    destinationCity = serializers.CharField(source='destination_city', max_length=60)

    class Meta:
        model = RouteRecord
        fields = ['id', 'courierId', 'sourceCity', 'destinationCity', 'distance']

    def validate(self, attrs):
        courier = attrs.get('courier', getattr(self.instance, 'courier', None))
        if courier:
            self.validate_courier_ownership(courier)
        return attrs


class InsuranceRecordSerializer(CourierChildValidationMixin, BaseIdMixin):
    id_prefix = 'INS'
    id_start = 501
    courierId = serializers.PrimaryKeyRelatedField(queryset=Courier.objects.all(), source='courier')
    insuranceCompany = serializers.CharField(source='insurance_company', max_length=100)
    insuranceAmount = serializers.DecimalField(
        max_digits=12, decimal_places=2, coerce_to_string=False, source='insurance_amount'
    )
    insuranceStatus = serializers.ChoiceField(
        choices=InsuranceRecord.STATUS_CHOICES,
        source='insurance_status',
        default='Active',
    )

    class Meta:
        model = InsuranceRecord
        fields = ['id', 'courierId', 'insuranceCompany', 'insuranceAmount', 'insuranceStatus']

    def validate(self, attrs):
        courier = attrs.get('courier', getattr(self.instance, 'courier', None))
        if courier:
            self.validate_courier_ownership(courier)
        return attrs
