from datetime import datetime
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from accounts.models import User
from courier_api.models import (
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


class Command(BaseCommand):
    help = 'Seed initial SwiftShip operational sample records into MySQL idempotently.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--owner-email',
            default='admin@swiftship.in',
            help='Email of owner user linked to seeded customer/courier records (optional).',
        )

    @transaction.atomic
    def handle(self, *args, **options):
        owner = User.objects.filter(email=options['owner_email']).first()

        branches = [
            ('BR-01', 'Mumbai Central Hub', 'Mumbai', 'Maharashtra', '400001'),
            ('BR-02', 'Pune Regional Hub', 'Pune', 'Maharashtra', '411001'),
            ('BR-03', 'Nashik Express Hub', 'Nashik', 'Maharashtra', '422001'),
            ('BR-04', 'Thane Sorting Center', 'Thane', 'Maharashtra', '400601'),
            ('BR-05', 'Panvel Freight Terminal', 'Panvel', 'Maharashtra', '410206'),
        ]
        for bid, name, city, state, pin in branches:
            Branch.objects.update_or_create(
                id=bid,
                defaults={'name': name, 'city': city, 'state': state, 'pincode': pin},
            )

        employees = [
            ('EMP-201', 'Rajesh Deshpande', 'Hub Operations Manager', 68000, '2022-04-15'),
            ('EMP-202', 'Kavita Nair', 'Fleet Dispatch Lead', 54000, '2023-01-10'),
            ('EMP-203', 'Suresh Kulkarni', 'Senior Billing Officer', 46000, '2023-08-21'),
        ]
        for eid, name, role, salary, joined in employees:
            Employee.objects.update_or_create(
                id=eid,
                defaults={
                    'name': name,
                    'designation': role,
                    'salary': salary,
                    'joining_date': joined,
                },
            )

        customers = [
            ('CUST-1001', 'Aarav Deshmukh', '+91 98204 51230', 'aarav.deshmukh@mahalogistics.in', '402 Skyview Enclave, Andheri West, Mumbai - 400053'),
            ('CUST-1002', 'Priya Kulkarni', '+91 98231 64912', 'priya.kulkarni@puneimports.in', '18 Gulmohar Park, Baner Road, Pune - 411045'),
            ('CUST-1003', 'Rohan Joshi', '+91 97652 30841', 'rohan.joshi@nashikagro.co.in', 'Plot 24 College Road, Nashik - 422005'),
            ('CUST-1004', 'Sneha Patil', '+91 98195 77420', 'sneha.patil@thanetextiles.in', 'B-904 Hiranandani Estate, Thane - 400607'),
            ('CUST-1005', 'Vikram Sawant', '+91 99208 41590', 'vikram.sawant@panvelsteel.in', 'Sector 15 New Panvel, Panvel - 410206'),
        ]
        for cid, name, phone, email, address in customers:
            Customer.objects.update_or_create(
                id=cid,
                defaults={
                    'name': name,
                    'phone': phone,
                    'email': email,
                    'address': address,
                    'owner': owner,
                },
            )

        vehicles = [
            ('VEH-301', 'MH01AB1234', 'Truck', 1000, 'Diesel'),
            ('VEH-302', 'MH12CD5678', 'Van', 500, 'Petrol'),
            ('VEH-303', 'MH15EF9012', 'Two-Wheeler', 50, 'Petrol'),
            ('VEH-304', 'MH04GH3456', 'Truck', 1500, 'Diesel'),
            ('VEH-305', 'MH46IJ7890', 'Mini-Van', 700, 'CNG'),
        ]
        for vid, num, vtype, cap, fuel in vehicles:
            Vehicle.objects.update_or_create(
                id=vid,
                defaults={
                    'vehicle_number': num,
                    'vehicle_type': vtype,
                    'capacity': cap,
                    'fuel_type': fuel,
                },
            )

        staff_list = [
            ('STF-401', 'Vikas Shinde', '+91 98765 00001', 'BR-01', 'Available'),
            ('STF-402', 'Mahesh Pawar', '+91 98765 00002', 'BR-02', 'On Delivery'),
            ('STF-403', 'Kiran Jadhav', '+91 98765 00003', 'BR-03', 'Available'),
            ('STF-404', 'Rameshwar Kale', '+91 98192 44780', 'BR-04', 'Available'),
            ('STF-405', 'Yogesh Mhatre', '+91 99205 63109', 'BR-05', 'On Delivery'),
        ]
        for sid, name, phone, bid, avail in staff_list:
            DeliveryStaff.objects.update_or_create(
                id=sid,
                defaults={
                    'name': name,
                    'phone': phone,
                    'branch_id': bid,
                    'availability': avail,
                },
            )

        couriers = [
            ('SWF-8001', 'CUST-1001', 'CUST-1002', '2026-11-28', 4.5),
            ('SWF-8002', 'CUST-1003', 'CUST-1004', '2026-11-29', 12.0),
            ('SWF-8003', 'CUST-1005', 'CUST-1001', '2026-11-30', 2.8),
        ]
        for cid, s_id, r_id, bdate, wt in couriers:
            Courier.objects.update_or_create(
                id=cid,
                defaults={
                    'sender_id': s_id,
                    'receiver_id': r_id,
                    'booking_date': bdate,
                    'weight': wt,
                    'owner': owner,
                },
            )

        shipments = [
            ('SHP-5001', 'SWF-8001', 'Mumbai', 'Pune', '2026-11-30'),
            ('SHP-5002', 'SWF-8002', 'Nashik', 'Thane', '2026-12-01'),
            ('SHP-5003', 'SWF-8003', 'Panvel', 'Mumbai', '2026-12-02'),
        ]
        for shid, cid, src, dst, ddate in shipments:
            Shipment.objects.update_or_create(
                id=shid,
                defaults={
                    'courier_id': cid,
                    'source_city': src,
                    'destination_city': dst,
                    'delivery_date': ddate,
                },
            )

        payments = [
            ('PAY-9001', 'SWF-8001', 500, '2026-11-28', 'UPI'),
            ('PAY-9002', 'SWF-8002', 750, '2026-11-29', 'Cash'),
            ('PAY-9003', 'SWF-8003', 300, '2026-11-30', 'Card'),
        ]
        for pid, cid, amt, pdate, mode in payments:
            Payment.objects.update_or_create(
                id=pid,
                defaults={
                    'courier_id': cid,
                    'amount': amt,
                    'payment_date': pdate,
                    'payment_mode': mode,
                },
            )

        tz = timezone.get_current_timezone()
        tracking_rows = [
            ('TRK-6001', 'SWF-8001', 'Pune Wakad Distribution Center', 'Delivered', '2026-11-30 16:45'),
            ('TRK-6002', 'SWF-8002', 'Thane Wagle Estate Hub', 'Delivered', '2026-12-01 14:20'),
            ('TRK-6003', 'SWF-8003', 'Vashi Express Relay Node', 'In Transit', '2026-12-02 10:15'),
        ]
        for tid, cid, loc, st, utime in tracking_rows:
            dt = timezone.make_aware(datetime.strptime(utime, '%Y-%m-%d %H:%M'), tz)
            TrackingRecord.objects.update_or_create(
                id=tid,
                defaults={
                    'courier_id': cid,
                    'current_location': loc,
                    'status': st,
                    'update_time': dt,
                },
            )

        deliveries = [
            ('DLV-7001', 'SWF-8001', 'STF-402', 'Delivered', '2026-11-30'),
            ('DLV-7002', 'SWF-8002', 'STF-404', 'Delivered', '2026-12-01'),
            ('DLV-7003', 'SWF-8003', 'STF-401', 'In Progress', '2026-12-02'),
        ]
        for did, cid, sid, dst, ddate in deliveries:
            DeliveryRecord.objects.update_or_create(
                id=did,
                defaults={
                    'courier_id': cid,
                    'staff_id': sid,
                    'delivery_status': dst,
                    'delivery_date': ddate,
                },
            )

        routes = [
            ('RTE-101', 'SWF-8001', 'Mumbai', 'Pune', 148.5),
            ('RTE-102', 'SWF-8002', 'Nashik', 'Thane', 164.0),
            ('RTE-103', 'SWF-8003', 'Panvel', 'Mumbai', 46.2),
        ]
        for rid, cid, src, dst, dist in routes:
            RouteRecord.objects.update_or_create(
                id=rid,
                defaults={
                    'courier_id': cid,
                    'source_city': src,
                    'destination_city': dst,
                    'distance': dist,
                },
            )

        insurances = [
            ('INS-501', 'SWF-8001', 'HDFC Ergo Transit Care', 15000, 'Active'),
            ('INS-502', 'SWF-8002', 'ICICI Lombard Cargo Shield', 20000, 'Active'),
            ('INS-503', 'SWF-8003', 'Bajaj Allianz Express Cover', 10000, 'Active'),
        ]
        for iid, cid, comp, amt, ist in insurances:
            InsuranceRecord.objects.update_or_create(
                id=iid,
                defaults={
                    'courier_id': cid,
                    'insurance_company': comp,
                    'insurance_amount': amt,
                    'insurance_status': ist,
                },
            )

        Complaint.objects.update_or_create(
            id='CMP-3001',
            defaults={
                'customer_id': 'CUST-1003',
                'courier_id': 'SWF-8002',
                'complaint': 'Outer crate corner slightly scuffed during unloading.',
                'complaint_date': '2026-12-01',
                'owner': owner,
            },
        )

        Feedback.objects.update_or_create(
            id='FBK-2001',
            defaults={
                'customer_id': 'CUST-1001',
                'courier_id': 'SWF-8001',
                'rating': 5,
                'comments': 'Delivered ahead of schedule in Pune with live tracking alerts.',
                'owner': owner,
            },
        )

        self.stdout.write(self.style.SUCCESS('SwiftShip sample records seeded cleanly across all 14 tables.'))
