"""
Create the first admin account from environment variables, if it doesn't exist yet.

Used on Render (free plan has no shell for `createsuperuser`). Runs on every
deploy but never changes an existing account, so the password env var can be
removed after the first deploy.

    DJANGO_SUPERUSER_USERNAME, DJANGO_SUPERUSER_PASSWORD, DJANGO_SUPERUSER_EMAIL (optional)
"""

import os

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.management.base import BaseCommand, CommandError


class Command(BaseCommand):
    help = 'Create the admin account from DJANGO_SUPERUSER_* environment variables if it does not exist.'

    def handle(self, *args, **options):
        username = os.environ.get('DJANGO_SUPERUSER_USERNAME', '').strip()
        password = os.environ.get('DJANGO_SUPERUSER_PASSWORD', '')
        email = os.environ.get('DJANGO_SUPERUSER_EMAIL', '').strip()

        if not username or not password:
            self.stdout.write('ensure_admin: DJANGO_SUPERUSER_USERNAME/PASSWORD not set, skipping.')
            return

        User = get_user_model()
        if User.objects.filter(username=username).exists():
            self.stdout.write(f'ensure_admin: "{username}" already exists, leaving it unchanged.')
            return

        user = User(username=username, email=email, is_staff=True, is_superuser=True)
        try:
            validate_password(password, user)
        except Exception as exc:  # ValidationError: too short, too common, ...
            raise CommandError(f'ensure_admin: password rejected: {" ".join(exc.messages)}') from exc
        user.set_password(password)
        user.save()
        self.stdout.write(self.style.SUCCESS(f'ensure_admin: created admin "{username}".'))
