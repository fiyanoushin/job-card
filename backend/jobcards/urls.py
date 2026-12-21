from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import ComplaintCatalogView, JobCardViewSet

router = DefaultRouter()
router.register('jobcards', JobCardViewSet, basename='jobcard')

urlpatterns = [
    path('complaint-categories/', ComplaintCatalogView.as_view(), name='complaint-catalog'),
    *router.urls,
]
