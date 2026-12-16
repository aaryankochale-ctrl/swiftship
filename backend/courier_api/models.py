from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class Customer(models.Model):
    """Registered parcel senders and receivers mapped to MySQL table `customers`."""

    id = models.CharField(primary_key=True, max_length=32, db_column='customer_id')
    name = models.CharField(max_length=100, db_column='customer_name')
    phone = models.CharField(max_length=25)
    email = models.EmailField(max_length=120, unique=True)
    address = models.CharField(max_length=255)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='customers',
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'customers'
        ordering = ['id']

    def __str__(self) -> str:
        return f'{self.id} — {self.name}'


class Employee(models.Model):
    """Hub and administrative staff mapped to MySQL table `employees`."""

    id = models.CharField(primary_key=True, max_length=32, db_column='employee_id')
    name = models.CharField(max_length=100, unique=True, db_column='employee_name')
    designation = models.CharField(max_length=80)
    salary = models.DecimalField(max_digits=12, decimal_places=2)
    joining_date = models.DateField()

    class Meta:
        db_table = 'employees'
        ordering = ['id']

    def __str__(self) -> str:
        return f'{self.id} — {self.name}'


class Branch(models.Model):
    """Regional courier hubs mapped to MySQL table `branches`."""

    id = models.CharField(primary_key=True, max_length=32, db_column='branch_id')
    name = models.CharField(max_length=100, db_column='branch_name')
    city = models.CharField(max_length=60)
    state = models.CharField(max_length=60)
    pincode = models.CharField(max_length=12)

    class Meta:
        db_table = 'branches'
        ordering = ['id']
        verbose_name_plural = 'Branches'

    def __str__(self) -> str:
        return f'{self.id} — {self.name}'


class Courier(models.Model):
    """Parcel booking linking sender, receiver, date, and weight in `couriers`."""

    id = models.CharField(primary_key=True, max_length=32, db_column='courier_id')
    sender = models.ForeignKey(
        Customer,
        on_delete=models.PROTECT,
        related_name='sent_couriers',
        db_column='sender_id',
    )
    receiver = models.ForeignKey(
        Customer,
        on_delete=models.PROTECT,
        related_name='received_couriers',
        db_column='receiver_id',
    )
    booking_date = models.DateField()
    weight = models.FloatField(validators=[MinValueValidator(0.01)])
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='couriers',
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'couriers'
        ordering = ['-booking_date', 'id']

    def __str__(self) -> str:
        return f'{self.id} ({self.sender_id} -> {self.receiver_id})'


class Shipment(models.Model):
    """Source-to-destination corridor and scheduled delivery date in `shipments`."""

    id = models.CharField(primary_key=True, max_length=32, db_column='shipment_id')
    courier = models.ForeignKey(
        Courier,
        on_delete=models.CASCADE,
        related_name='shipments',
        db_column='courier_id',
    )
    source_city = models.CharField(max_length=60)
    destination_city = models.CharField(max_length=60)
    delivery_date = models.DateField()

    class Meta:
        db_table = 'shipments'
        ordering = ['id']

    def __str__(self) -> str:
        return f'{self.id}: {self.source_city} -> {self.destination_city}'


class Payment(models.Model):
    """Billing transaction linked to a courier in `payments`."""

    PAYMENT_MODES = [
        ('UPI', 'UPI'),
        ('Card', 'Card'),
        ('Cash', 'Cash'),
        ('Cash on Delivery', 'Cash on Delivery'),
        ('Net Banking', 'Net Banking'),
        ('Corporate Account', 'Corporate Account'),
        ('Corporate Wallet', 'Corporate Wallet'),
    ]

    id = models.CharField(primary_key=True, max_length=32, db_column='payment_id')
    courier = models.ForeignKey(
        Courier,
        on_delete=models.CASCADE,
        related_name='payments',
        db_column='courier_id',
    )
    amount = models.DecimalField(max_digits=12, decimal_places=2, validators=[MinValueValidator(0)])
    payment_date = models.DateField()
    payment_mode = models.CharField(max_length=30, choices=PAYMENT_MODES, default='Cash')

    class Meta:
        db_table = 'payments'
        ordering = ['-payment_date', 'id']

    def __str__(self) -> str:
        return f'{self.id} — INR {self.amount} ({self.payment_mode})'


class Vehicle(models.Model):
    """Transport fleet record mapped to `vehicles`."""

    VEHICLE_TYPES = [
        ('Cargo Van', 'Cargo Van'),
        ('Mini Truck', 'Mini Truck'),
        ('Two-Wheeler', 'Two-Wheeler'),
        ('Container Truck', 'Container Truck'),
        ('Van', 'Van'),
        ('Truck', 'Truck'),
        ('Mini-Van', 'Mini-Van'),
        ('Heavy Container', 'Heavy Container'),
    ]
    FUEL_TYPES = [
        ('Diesel', 'Diesel'),
        ('Petrol', 'Petrol'),
        ('CNG', 'CNG'),
        ('Electric', 'Electric'),
    ]

    id = models.CharField(primary_key=True, max_length=32, db_column='vehicle_id')
    vehicle_number = models.CharField(max_length=25, unique=True)
    vehicle_type = models.CharField(max_length=50, choices=VEHICLE_TYPES)
    capacity = models.FloatField(validators=[MinValueValidator(1)])
    fuel_type = models.CharField(max_length=30, choices=FUEL_TYPES)

    class Meta:
        db_table = 'vehicles'
        ordering = ['id']

    def __str__(self) -> str:
        return f'{self.vehicle_number} ({self.vehicle_type})'


class DeliveryStaff(models.Model):
    """Field delivery personnel assigned to a branch in `delivery_staff`."""

    AVAILABILITY_CHOICES = [
        ('Available', 'Available'),
        ('On Delivery', 'On Delivery'),
        ('Off Duty', 'Off Duty'),
    ]

    id = models.CharField(primary_key=True, max_length=32, db_column='staff_id')
    name = models.CharField(max_length=100, db_column='staff_name')
    phone = models.CharField(max_length=25)
    branch = models.ForeignKey(
        Branch,
        on_delete=models.PROTECT,
        related_name='staff_members',
        db_column='branch_id',
    )
    availability = models.CharField(max_length=30, choices=AVAILABILITY_CHOICES, default='Available')

    class Meta:
        db_table = 'delivery_staff'
        ordering = ['id']
        verbose_name_plural = 'Delivery staff'

    def __str__(self) -> str:
        return f'{self.id} — {self.name} ({self.availability})'


class TrackingRecord(models.Model):
    """Live milestone location and stage per courier in `tracking`."""

    STAGES = [
        ('Booking Confirmed', 'Booking Confirmed'),
        ('Picked Up', 'Picked Up'),
        ('Order Placed', 'Order Placed'),
        ('Dispatched', 'Dispatched'),
        ('In Transit', 'In Transit'),
        ('Arrived at Destination', 'Arrived at Destination'),
        ('Out for Delivery', 'Out for Delivery'),
        ('Delivered', 'Delivered'),
    ]

    id = models.CharField(primary_key=True, max_length=32, db_column='tracking_id')
    courier = models.ForeignKey(
        Courier,
        on_delete=models.CASCADE,
        related_name='tracking_events',
        db_column='courier_id',
    )
    current_location = models.CharField(max_length=120)
    status = models.CharField(max_length=40, choices=STAGES, default='Order Placed')
    update_time = models.DateTimeField()

    class Meta:
        db_table = 'tracking'
        ordering = ['-update_time', 'id']

    def __str__(self) -> str:
        return f'{self.id} — {self.courier_id}: {self.status}'


class DeliveryRecord(models.Model):
    """Final-mile dispatch record linking courier and field staff in `deliveries`."""

    STATUS_CHOICES = [
        ('Scheduled', 'Scheduled'),
        ('In Progress', 'In Progress'),
        ('Out for Delivery', 'Out for Delivery'),
        ('Delivered', 'Delivered'),
        ('Attempt Failed', 'Attempt Failed'),
        ('Failed Attempt', 'Failed Attempt'),
        ('Rescheduled', 'Rescheduled'),
    ]

    id = models.CharField(primary_key=True, max_length=32, db_column='delivery_id')
    courier = models.ForeignKey(
        Courier,
        on_delete=models.CASCADE,
        related_name='deliveries',
        db_column='courier_id',
    )
    staff = models.ForeignKey(
        DeliveryStaff,
        on_delete=models.PROTECT,
        related_name='deliveries',
        db_column='staff_id',
    )
    delivery_status = models.CharField(max_length=40, choices=STATUS_CHOICES, default='Scheduled')
    delivery_date = models.DateField()

    class Meta:
        db_table = 'deliveries'
        ordering = ['-delivery_date', 'id']

    def __str__(self) -> str:
        return f'{self.id} — {self.courier_id} ({self.delivery_status})'


class Complaint(models.Model):
    """Customer issue tickets linked to customer and courier in `complaints`."""

    id = models.CharField(primary_key=True, max_length=32, db_column='complaint_id')
    customer = models.ForeignKey(
        Customer,
        on_delete=models.CASCADE,
        related_name='complaints',
        db_column='customer_id',
    )
    courier = models.ForeignKey(
        Courier,
        on_delete=models.CASCADE,
        related_name='complaints',
        db_column='courier_id',
    )
    complaint = models.TextField()
    complaint_date = models.DateField()
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='complaints',
    )

    class Meta:
        db_table = 'complaints'
        ordering = ['-complaint_date', 'id']

    def __str__(self) -> str:
        return f'{self.id} — {self.courier_id}'


class Feedback(models.Model):
    """Post-delivery rating (1-5) and comments in `feedback`."""

    id = models.CharField(primary_key=True, max_length=32, db_column='feedback_id')
    customer = models.ForeignKey(
        Customer,
        on_delete=models.CASCADE,
        related_name='feedbacks',
        db_column='customer_id',
    )
    courier = models.ForeignKey(
        Courier,
        on_delete=models.CASCADE,
        related_name='feedbacks',
        db_column='courier_id',
    )
    rating = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)]
    )
    comments = models.TextField()
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='feedbacks',
    )

    class Meta:
        db_table = 'feedback'
        ordering = ['id']

    def __str__(self) -> str:
        return f'{self.id} — {self.rating} stars ({self.courier_id})'


class RouteRecord(models.Model):
    """Corridor route distance assigned to a courier in `routes`."""

    id = models.CharField(primary_key=True, max_length=32, db_column='route_id')
    courier = models.ForeignKey(
        Courier,
        on_delete=models.CASCADE,
        related_name='routes',
        db_column='courier_id',
    )
    source_city = models.CharField(max_length=60)
    destination_city = models.CharField(max_length=60)
    distance = models.FloatField(validators=[MinValueValidator(0.1)])

    class Meta:
        db_table = 'routes'
        ordering = ['id']

    def __str__(self) -> str:
        return f'{self.id}: {self.source_city} -> {self.destination_city} ({self.distance} km)'


class InsuranceRecord(models.Model):
    """Transit cargo coverage policy linked to a courier in `insurance`."""

    STATUS_CHOICES = [
        ('Active', 'Active'),
        ('Claimed', 'Claimed'),
        ('Expired', 'Expired'),
        ('Pending Verification', 'Pending Verification'),
    ]

    id = models.CharField(primary_key=True, max_length=32, db_column='insurance_id')
    courier = models.ForeignKey(
        Courier,
        on_delete=models.CASCADE,
        related_name='insurances',
        db_column='courier_id',
    )
    insurance_company = models.CharField(max_length=100)
    insurance_amount = models.DecimalField(
        max_digits=12, decimal_places=2, validators=[MinValueValidator(0)]
    )
    insurance_status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='Active')

    class Meta:
        db_table = 'insurance'
        ordering = ['id']

    def __str__(self) -> str:
        return f'{self.id} — {self.insurance_company} ({self.insurance_status})'
