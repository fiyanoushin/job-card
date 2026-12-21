from datetime import date

from django.contrib.auth import get_user_model
from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase

from .models import JobCard


def payload(**overrides):
    data = {
        'date': '2026-12-16',
        'customer_name': 'Test Customer',
        'customer_address': 'Kozhikode',
        'customer_phone': '9999999999',
        'registration_number': 'kl 11 ab 1234',
        'kilometres': 12500,
        'vehicle_model': 'Classic 350',
        'colour': 'Black',
        'helmet': True,
        'advance_amount': '500.00',
        'items': [
            {'complaint': 'Engine noise', 'category': 'Engine', 'estimated_cost': '1200.00'},
            {'complaint': 'Brake weak', 'category': 'Brakes', 'estimated_cost': '300.50'},
        ],
    }
    data.update(overrides)
    return data


@override_settings(PASSWORD_HASHERS=['django.contrib.auth.hashers.MD5PasswordHasher'])
class LoggedInTestCase(APITestCase):
    """Every test runs as a signed-in staff member."""

    def setUp(self):
        self.user = get_user_model().objects.create_user('staff1', password='test-pass-123')
        self.client.force_authenticate(self.user)


class JobCardApiTests(LoggedInTestCase):
    url = '/api/jobcards/'

    def test_create_with_multiple_complaints(self):
        res = self.client.post(self.url, payload(), format='json')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED, res.data)
        self.assertEqual(res.data['jc_number'], 'JC-2026-0001')
        self.assertEqual(res.data['registration_number'], 'KL11AB1234')
        self.assertEqual([i['sr_no'] for i in res.data['items']], [1, 2])
        self.assertEqual(res.data['total_estimated_cost'], '1500.50')

    def test_numbers_increase_and_restart_each_year(self):
        numbers = [self.client.post(self.url, payload(), format='json').data['jc_number'] for _ in range(2)]
        numbers.append(self.client.post(self.url, payload(date='2027-01-02'), format='json').data['jc_number'])
        self.assertEqual(numbers, ['JC-2026-0001', 'JC-2026-0002', 'JC-2027-0001'])

    def test_requires_at_least_one_complaint(self):
        res = self.client.post(self.url, payload(items=[]), format='json')
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('items', res.data)

    def test_authorization_needs_date(self):
        res = self.client.post(self.url, payload(customer_authorized=True), format='json')
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('authorization_date', res.data)

    def test_update_replaces_complaints_and_keeps_number(self):
        created = self.client.post(self.url, payload(), format='json').data
        res = self.client.put(
            f"{self.url}{created['id']}/",
            payload(items=[{'complaint': 'Only this one', 'jobs_done': 'Fixed'}]),
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK, res.data)
        self.assertEqual(res.data['jc_number'], created['jc_number'])
        self.assertEqual(len(res.data['items']), 1)
        self.assertEqual(res.data['items'][0]['sr_no'], 1)

    def test_list_and_search(self):
        self.client.post(self.url, payload(), format='json')
        self.client.post(self.url, payload(registration_number='KL07XY9999', customer_name='Other'), format='json')
        res = self.client.get(self.url, {'search': 'KL11'})
        self.assertEqual(res.data['count'], 1)
        self.assertEqual(res.data['results'][0]['complaint_count'], 2)

    def test_number_not_reused_after_failed_save(self):
        card = JobCard(date=date(2026, 5, 1), customer_name='X', registration_number='A', kilometres=-1)
        with self.assertRaises(Exception):
            card.save()  # negative kms violates the database check
        self.assertEqual(card.jc_number, '')
        ok = JobCard.objects.create(date=date(2026, 5, 1), customer_name='Y', registration_number='B')
        self.assertEqual(ok.jc_number, 'JC-2026-0001')

    def test_accepts_payload_shape_sent_by_react_form(self):
        # Mirrors toPayload() in frontend/src/pages/JobCardForm.jsx with optional fields left empty.
        data = {
            'date': '2026-12-16', 'customer_name': 'Walk-in', 'customer_address': '', 'customer_phone': '',
            'registration_number': 'kl 11 x 1', 'frame_number': '', 'engine_number': '', 'kilometres': None,
            'key_number': '', 'vehicle_model': '', 'colour': '',
            'items': [{'complaint': 'Service', 'category': '', 'jobs_done': '', 'estimated_cost': None, 'remark': ''}],
            'customer_authorized': True, 'authorization_date': '2026-12-16',
            'customer_signature': 'data:image/png;base64,iVBORw0KGgo=',
            'delivery_date': None, 'delivery_time': '14:30', 'helmet': False, 'advance_amount': '0',
        }
        res = self.client.post(self.url, data, format='json')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED, res.data)
        self.assertEqual(res.data['delivery_time'], '14:30:00')
        self.assertEqual(res.data['total_estimated_cost'], '0.00')


class ComplaintCatalogApiTests(LoggedInTestCase):
    def test_catalog_lists_categories_with_active_complaints(self):
        from .models import ComplaintType

        res = self.client.get('/api/complaint-categories/')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        names = [c['name'] for c in res.data]
        self.assertEqual(len(names), 20)
        self.assertEqual(names[0], 'Engine Related')  # keeps the order of the original list
        brakes = next(c for c in res.data if c['name'] == 'Brakes')
        self.assertIn('Brake Pads Worn', [c['name'] for c in brakes['complaints']])

        ComplaintType.objects.filter(name='Brake Pads Worn').update(is_active=False)
        res = self.client.get('/api/complaint-categories/')
        brakes = next(c for c in res.data if c['name'] == 'Brakes')
        self.assertNotIn('Brake Pads Worn', [c['name'] for c in brakes['complaints']])


@override_settings(PASSWORD_HASHERS=['django.contrib.auth.hashers.MD5PasswordHasher'])
class LoginRequiredTests(APITestCase):
    def test_api_rejects_requests_without_login(self):
        for url in ['/api/jobcards/', '/api/jobcards/1/', '/api/complaint-categories/']:
            self.assertEqual(self.client.get(url).status_code, status.HTTP_401_UNAUTHORIZED, url)
        self.assertEqual(self.client.post('/api/jobcards/', payload(), format='json').status_code, 401)

    def test_health_stays_public(self):
        self.assertEqual(self.client.get('/api/health/').status_code, status.HTTP_200_OK)
