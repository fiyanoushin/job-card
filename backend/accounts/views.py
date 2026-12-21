from django.conf import settings
from django.contrib.auth import user_logged_in
from django.db import IntegrityError
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import LoginSerializer, RegisterSerializer, UserSerializer


class LoginView(APIView):
    """POST {login, password} -> {token, user}. Rate-limited against password guessing."""

    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_scope = 'login'

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']
        token, _ = Token.objects.get_or_create(user=user)
        user_logged_in.send(sender=user.__class__, request=request, user=user)  # updates last_login
        return Response({'token': token.key, 'user': UserSerializer(user).data})


class LogoutView(APIView):
    """POST -> deletes the token, so it stops working on every device."""

    def post(self, request):
        Token.objects.filter(user=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(APIView):
    """GET -> the signed-in staff member (used to check a saved token)."""

    def get(self, request):
        return Response(UserSerializer(request.user).data)


class RegisterView(APIView):
    """POST {name, email, password[, signup_code]} -> {token, user}: creates the account and logs in."""

    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_scope = 'signup'

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            user = serializer.save()
        except IntegrityError:  # two sign-ups with the same email at the same moment
            return Response({'email': ['An account with this email already exists. Please log in.']},
                            status=status.HTTP_400_BAD_REQUEST)
        token = Token.objects.create(user=user)
        user_logged_in.send(sender=user.__class__, request=request, user=user)
        return Response({'token': token.key, 'user': UserSerializer(user).data}, status=status.HTTP_201_CREATED)


class AuthConfigView(APIView):
    """GET -> {signup_code_required}: tells the sign-up page whether to ask for the shop code."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        return Response({'signup_code_required': bool(getattr(settings, 'SIGNUP_CODE', ''))})
