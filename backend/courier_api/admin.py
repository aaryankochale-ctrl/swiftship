from django.contrib import admin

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

for model in (
    Customer,
    Employee,
    Branch,
    Courier,
    Shipment,
    Payment,
    Vehicle,
    DeliveryStaff,
    TrackingRecord,
    DeliveryRecord,
    Complaint,
    Feedback,
    RouteRecord,
    InsuranceRecord,
):
    admin.site.register(model)
