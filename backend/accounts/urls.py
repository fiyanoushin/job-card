from django.urls import path

from .views import AuthConfigView, LoginView, LogoutView, MeView, RegisterView

urlpatterns = [
    path('config/', AuthConfigView.as_view(), name='auth-config'),
    path('register/', RegisterView.as_view(), name='register'),
    path('login/', LoginView.as_view(), name='login'),
    path('logout/', LogoutView.as_view(), name='logout'),
    path('me/', MeView.as_view(), name='me'),
]
