from django.db.models import Count, Prefetch
from rest_framework import filters, generics, viewsets

from .models import ComplaintCategory, ComplaintType, JobCard
from .serializers import ComplaintCategorySerializer, JobCardListSerializer, JobCardSerializer


class JobCardViewSet(viewsets.ModelViewSet):
    """
    /api/jobcards/            GET list (?search=, ?ordering=), POST create
    /api/jobcards/<id>/       GET, PUT, PATCH, DELETE
    """

    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['jc_number', 'customer_name', 'customer_phone', 'registration_number', 'vehicle_model']
    ordering_fields = ['date', 'jc_number', 'customer_name', 'delivery_date']

    def get_queryset(self):
        if self.action == 'list':
            # Meta.ordering is dropped in GROUP BY queries, so order explicitly.
            return JobCard.objects.annotate(complaint_count=Count('items')).order_by('-date', '-id')
        return JobCard.objects.prefetch_related('items')

    def get_serializer_class(self):
        return JobCardListSerializer if self.action == 'list' else JobCardSerializer


class ComplaintCatalogView(generics.ListAPIView):
    """
    /api/complaint-categories/   GET: every category with its active complaints,
    for the complaint dropdown. Not paginated (the whole list is needed at once).
    """

    serializer_class = ComplaintCategorySerializer
    pagination_class = None

    def get_queryset(self):
        active = ComplaintType.objects.filter(is_active=True).order_by('sort_order', 'name')
        return ComplaintCategory.objects.prefetch_related(
            Prefetch('complaints', queryset=active, to_attr='active_complaints')
        )
