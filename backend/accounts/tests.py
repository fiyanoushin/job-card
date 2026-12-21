from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import override_settings
from rest_framework import status

# Real password hashing is slow on purpose; tests don't need that.
FAST_HASHER = override_settings(PASSWORD_HASHERS=['django.contrib.auth.hashers.MD5PasswordHasher'])
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

User = get_user_model()


@FAST_HASHER
class LoginTests(APITestCase):
    url = '/api/auth/login/'

    def setUp(self):
        cache.clear()  # reset the login rate limit between tests
        self.user = User.objects.create_user('ravi', email='ravi@example.com', password='Correct-Horse-9')

    def test_login_with_username(self):
        res = self.client.post(self.url, {'login': 'ravi', 'password': 'Correct-Horse-9'})
        self.assertEqual(res.status_code, status.HTTP_200_OK, res.data)
        self.assertEqual(res.data['token'], Token.objects.get(user=self.user).key)
        self.assertEqual(res.data['user']['username'], 'ravi')

    def test_login_with_email_any_case(self):
        res = self.client.post(self.url, {'login': ' Ravi@Example.com ', 'password': 'Correct-Horse-9'})
        self.assertEqual(res.status_code, status.HTTP_200_OK, res.data)

    def test_wrong_password_and_unknown_user_get_the_same_message(self):
        wrong = self.client.post(self.url, {'login': 'ravi', 'password': 'nope'})
        unknown = self.client.post(self.url, {'login': 'nobody@example.com', 'password': 'nope'})
        self.assertEqual(wrong.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(wrong.data, unknown.data)
        self.assertNotIn('token', wrong.data)

    def test_inactive_staff_cannot_login(self):
        self.user.is_active = False
        self.user.save()
        res = self.client.post(self.url, {'login': 'ravi', 'password': 'Correct-Horse-9'})
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_token_gives_access_and_logout_revokes_it(self):
        token = self.client.post(self.url, {'login': 'ravi', 'password': 'Correct-Horse-9'}).data['token']
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {token}')
        self.assertEqual(self.client.get('/api/auth/me/').data['username'], 'ravi')
        self.assertEqual(self.client.get('/api/jobcards/').status_code, status.HTTP_200_OK)

        self.assertEqual(self.client.post('/api/auth/logout/').status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(self.client.get('/api/jobcards/').status_code, status.HTTP_401_UNAUTHORIZED)

    def test_too_many_attempts_are_blocked(self):
        for _ in range(10):
            self.client.post(self.url, {'login': 'ravi', 'password': 'nope'})
        res = self.client.post(self.url, {'login': 'ravi', 'password': 'Correct-Horse-9'})
        self.assertEqual(res.status_code, status.HTTP_429_TOO_MANY_REQUESTS)


@FAST_HASHER
class EnsureAdminCommandTests(APITestCase):
    def run_command(self, **env):
        from io import StringIO
        from unittest import mock

        from django.core.management import call_command

        out = StringIO()
        with mock.patch.dict('os.environ', env, clear=False):
            call_command('ensure_admin', stdout=out)
        return out.getvalue()

    def test_creates_admin_once_and_never_changes_it(self):
        env = {'DJANGO_SUPERUSER_USERNAME': 'boss', 'DJANGO_SUPERUSER_PASSWORD': 'Strong-Pass-2026'}
        self.assertIn('created', self.run_command(**env))
        user = User.objects.get(username='boss')
        self.assertTrue(user.is_superuser and user.is_staff)

        out = self.run_command(DJANGO_SUPERUSER_USERNAME='boss', DJANGO_SUPERUSER_PASSWORD='Other-Pass-2026')
        self.assertIn('already exists', out)
        user.refresh_from_db()
        self.assertTrue(user.check_password('Strong-Pass-2026'))

    def test_skips_without_env_and_rejects_weak_password(self):
        from django.core.management.base import CommandError

        self.assertIn('skipping', self.run_command(DJANGO_SUPERUSER_USERNAME='', DJANGO_SUPERUSER_PASSWORD=''))
        with self.assertRaises(CommandError):
            self.run_command(DJANGO_SUPERUSER_USERNAME='boss', DJANGO_SUPERUSER_PASSWORD='123')
        self.assertFalse(User.objects.filter(username='boss').exists())


@FAST_HASHER
class RegisterTests(APITestCase):
    url = '/api/auth/register/'
    good = {'name': '  Anu   Joseph ', 'email': ' Anu@Example.com ', 'password': 'Bike-Service-77'}

    def setUp(self):
        cache.clear()

    def test_signup_creates_account_and_logs_in(self):
        res = self.client.post(self.url, self.good)
        self.assertEqual(res.status_code, status.HTTP_201_CREATED, res.data)
        user = User.objects.get(email='anu@example.com')
        self.assertEqual(user.first_name, 'Anu Joseph')
        self.assertEqual(res.data['user']['name'], 'Anu Joseph')
        self.assertEqual(res.data['token'], Token.objects.get(user=user).key)
        # The new token works straight away
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {res.data['token']}")
        self.assertEqual(self.client.get('/api/jobcards/').status_code, status.HTTP_200_OK)

    def test_then_login_with_email_and_password(self):
        self.client.post(self.url, self.good)
        res = self.client.post('/api/auth/login/', {'login': 'ANU@example.com', 'password': 'Bike-Service-77'})
        self.assertEqual(res.status_code, status.HTTP_200_OK, res.data)

    def test_same_email_twice_is_rejected(self):
        self.client.post(self.url, self.good)
        res = self.client.post(self.url, {**self.good, 'email': 'anu@EXAMPLE.com'})
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('already exists', res.data['email'][0])

    def test_short_password_and_bad_email_are_rejected(self):
        res = self.client.post(self.url, {**self.good, 'password': '12345'})
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('password', res.data)
        res = self.client.post(self.url, {**self.good, 'email': 'not-an-email'})
        self.assertIn('email', res.data)
        self.assertFalse(User.objects.exists())

    def test_shop_code_when_configured(self):
        from django.test import override_settings

        with override_settings(SIGNUP_CODE='KL2026'):
            self.assertTrue(self.client.get('/api/auth/config/').data['signup_code_required'])
            res = self.client.post(self.url, {**self.good, 'signup_code': 'wrong'})
            self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
            self.assertIn('signup_code', res.data)
            res = self.client.post(self.url, {**self.good, 'signup_code': 'KL2026'})
            self.assertEqual(res.status_code, status.HTTP_201_CREATED, res.data)

    def test_no_shop_code_by_default(self):
        self.assertFalse(self.client.get('/api/auth/config/').data['signup_code_required'])


    def test_simple_passwords_are_allowed(self):
        # Only rule: 6+ characters. Numbers-only or common passwords are fine.
        res = self.client.post(self.url, {**self.good, 'password': '123456'})
        self.assertEqual(res.status_code, status.HTTP_201_CREATED, res.data)
