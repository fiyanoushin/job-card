from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from django.utils.crypto import constant_time_compare
from rest_framework import serializers

User = get_user_model()


class LoginSerializer(serializers.Serializer):
    """Staff sign in with their email (or username, for the admin), plus password."""

    login = serializers.CharField()
    password = serializers.CharField(trim_whitespace=False, style={'input_type': 'password'})

    default_error_messages = {
        'invalid': 'Wrong email or password.',
    }

    def validate(self, attrs):
        login = attrs['login'].strip()
        username = login
        if '@' in login:
            # Email login works only when exactly one account uses that email.
            matches = list(User.objects.filter(email__iexact=login).values_list('username', flat=True)[:2])
            if len(matches) == 1:
                username = matches[0]

        # authenticate() also rejects accounts that are not active.
        user = authenticate(self.context.get('request'), username=username, password=attrs['password'])
        if user is None:
            self.fail('invalid')
        attrs['user'] = user
        return attrs


class UserSerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'name', 'is_staff']

    def get_name(self, user):
        return user.get_full_name() or user.username


class RegisterSerializer(serializers.Serializer):
    """
    Self sign-up for staff: name, email and password.
    If settings.SIGNUP_CODE is set, the shop code must also be given.
    """

    name = serializers.CharField(max_length=150)
    email = serializers.EmailField(max_length=150)
    password = serializers.CharField(trim_whitespace=False, style={'input_type': 'password'})
    signup_code = serializers.CharField(required=False, allow_blank=True, trim_whitespace=True)

    def validate_name(self, value):
        value = ' '.join(value.split())
        if not value:
            raise serializers.ValidationError('Enter your name.')
        return value

    def validate_email(self, value):
        value = value.strip().lower()
        if User.objects.filter(email__iexact=value).exists() or User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError('An account with this email already exists. Please log in.')
        return value

    def validate(self, attrs):
        required_code = getattr(settings, 'SIGNUP_CODE', '')
        if required_code and not constant_time_compare(attrs.get('signup_code', ''), required_code):
            raise serializers.ValidationError({'signup_code': 'Wrong shop code. Ask the shop owner for it.'})

        # Password rules come from AUTH_PASSWORD_VALIDATORS (only: at least 6 characters).
        candidate = User(username=attrs['email'], email=attrs['email'], first_name=attrs['name'])
        try:
            validate_password(attrs['password'], candidate)
        except Exception as exc:  # django.core.exceptions.ValidationError
            raise serializers.ValidationError({'password': list(exc.messages)}) from exc
        return attrs

    def create(self, validated_data):
        # The email doubles as the username, so the database keeps it unique.
        return User.objects.create_user(
            username=validated_data['email'],
            email=validated_data['email'],
            password=validated_data['password'],
            first_name=validated_data['name'],
        )
