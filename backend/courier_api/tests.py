from django.core.management import call_command
from django.db import IntegrityError, transaction
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User
from .models import Branch, Courier, Customer, DeliveryStaff, Employee, Payment


class CourierApiSecurityAndSchemaTests(APITestCase):
    def setUp(self):
        self.user_a = User.objects.create_user(
            email='usera@swiftship.in',
            password='PasswordA!2026',
            full_name='Operator A',
            email_verified=True,
        )
        self.user_b = User.objects.create_user(
            email='userb@swiftship.in',
            password='PasswordB!2026',
            full_name='Operator B',
            email_verified=True,
        )
        self.staff_user = User.objects.create_superuser(
            email='admin@swiftship.in',
            password='AdminPass!2026',
            full_name='Ops Admin',
        )

        self.branch = Branch.objects.create(
            id='BR-01',
            name='Mumbai Central Hub',
            city='Mumbai',
            state='Maharashtra',
            pincode='400001',
        )
        self.staff = DeliveryStaff.objects.create(
            id='STF-401',
            name='Vikas Shinde',
            phone='+91 98765 00001',
            branch=self.branch,
            availability='Available',
        )

    def test_unauthenticated_endpoints_blocked(self):
        for url_name in ('customer-list', 'courier-list', 'dashboard-summary', 'bootstrap-database'):
            res = self.client.get(reverse(url_name))
            self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_owner_crud_and_idor_protection(self):
        # User A creates sender & receiver customers and courier
        self.client.force_authenticate(user=self.user_a)
        sender_res = self.client.post(
            reverse('customer-list'),
            {
                'id': 'CUST-1001',
                'name': 'Aarav Deshmukh',
                'phone': '+91 98204 51230',
                'email': 'aarav@swiftship.in',
                'address': 'Andheri West, Mumbai',
            },
            format='json',
        )
        self.assertEqual(sender_res.status_code, status.HTTP_201_CREATED)

        recv_res = self.client.post(
            reverse('customer-list'),
            {
                'id': 'CUST-1002',
                'name': 'Priya Kulkarni',
                'phone': '+91 98231 64912',
                'email': 'priya@swiftship.in',
                'address': 'Baner, Pune',
            },
            format='json',
        )
        self.assertEqual(recv_res.status_code, status.HTTP_201_CREATED)

        courier_res = self.client.post(
            reverse('courier-list'),
            {
                'id': 'SWF-8001',
                'senderId': 'CUST-1001',
                'receiverId': 'CUST-1002',
                'bookingDate': '2026-12-10',
                'weight': 4.5,
            },
            format='json',
        )
        self.assertEqual(courier_res.status_code, status.HTTP_201_CREATED)

        # User A adds payment omitting paymentMode -> DEFAULT 'Cash' applied
        pay_res = self.client.post(
            reverse('payment-list'),
            {
                'courierId': 'SWF-8001',
                'amount': 550,
                'paymentDate': '2026-12-10',
            },
            format='json',
        )
        self.assertEqual(pay_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(pay_res.data['paymentMode'], 'Cash')
        self.assertEqual(pay_res.data['id'], 'PAY-9001')

        # User A logs tracking milestone
        trk_res = self.client.post(
            reverse('courier-track-advance', kwargs={'courier_id': 'SWF-8001'}),
            {'status': 'Dispatched', 'currentLocation': 'Mumbai Central Hub'},
            format='json',
        )
        self.assertEqual(trk_res.status_code, status.HTTP_201_CREATED)

        # Switch to User B: verify IDOR isolation
        self.client.force_authenticate(user=self.user_b)
        list_b = self.client.get(reverse('courier-list'))
        self.assertEqual(list_b.status_code, status.HTTP_200_OK)
        self.assertEqual(list_b.data['count'], 0)

        detail_b = self.client.get(reverse('courier-detail', kwargs={'pk': 'SWF-8001'}))
        self.assertEqual(detail_b.status_code, status.HTTP_404_NOT_FOUND)

        track_b = self.client.post(
            reverse('courier-track-advance', kwargs={'courier_id': 'SWF-8001'}),
            {'status': 'Delivered', 'currentLocation': 'Hijacked Hub'},
            format='json',
        )
        self.assertEqual(track_b.status_code, status.HTTP_403_FORBIDDEN)

        ship_b = self.client.post(
            reverse('shipment-list'),
            {
                'courierId': 'SWF-8001',
                'sourceCity': 'Mumbai',
                'destinationCity': 'Delhi',
                'deliveryDate': '2026-12-15',
            },
            format='json',
        )
        self.assertEqual(ship_b.status_code, status.HTTP_400_BAD_REQUEST)

        # Non-staff user cannot mutate branches or read employees
        self.assertEqual(
            self.client.post(
                reverse('branch-list'),
                {'name': 'Hack Hub', 'city': 'X', 'state': 'Y', 'pincode': '111111'},
                format='json',
            ).status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(self.client.get(reverse('employee-list')).status_code, status.HTTP_403_FORBIDDEN)

        # Admin staff can view summary & employees
        self.client.force_authenticate(user=self.staff_user)
        summary = self.client.get(reverse('dashboard-summary'))
        self.assertEqual(summary.status_code, status.HTTP_200_OK)
        self.assertEqual(summary.data['scope'], 'global')
        self.assertEqual(summary.data['totals']['couriers'], 1)

    def test_database_constraints_and_seed_command(self):
        Employee.objects.create(
            id='EMP-901',
            name='Unique Emp Name',
            designation='Lead',
            salary=50000,
            joining_date='2025-01-01',
        )
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Employee.objects.create(
                    id='EMP-902',
                    name='Unique Emp Name',
                    designation='Lead',
                    salary=50000,
                    joining_date='2025-01-02',
                )

        call_command('seed_swiftship', owner_email='admin@swiftship.in')
        call_command('seed_swiftship', owner_email='admin@swiftship.in')
        self.assertGreaterEqual(Courier.objects.count(), 3)
        self.assertGreaterEqual(Customer.objects.count(), 5)
        self.assertGreaterEqual(Payment.objects.count(), 3)
