from django.db import transaction
from rest_framework import serializers

from .models import ComplaintCategory, ComplaintType, JobCard, JobCardItem


class JobCardItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = JobCardItem
        fields = ['id', 'sr_no', 'complaint', 'category', 'jobs_done', 'estimated_cost', 'remark']
        # Sr. No. follows the order of the rows sent by the client.
        read_only_fields = ['id', 'sr_no']


class JobCardSerializer(serializers.ModelSerializer):
    items = JobCardItemSerializer(many=True)
    total_estimated_cost = serializers.DecimalField(
        max_digits=12, decimal_places=2, read_only=True
    )

    class Meta:
        model = JobCard
        fields = [
            'id', 'jc_number', 'date',
            'customer_name', 'customer_address', 'customer_phone',
            'registration_number', 'frame_number', 'engine_number', 'kilometres',
            'key_number', 'vehicle_model', 'colour',
            'items', 'total_estimated_cost',
            'customer_authorized', 'authorization_date', 'customer_signature',
            'delivery_date', 'delivery_time', 'helmet', 'advance_amount',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'jc_number', 'created_at', 'updated_at']

    def validate_items(self, items):
        if not items:
            raise serializers.ValidationError('Add at least one complaint.')
        return items

    def validate_registration_number(self, value):
        # Store "kl 07 ab 1234" as "KL07AB1234" so searches match.
        return ''.join(value.split()).upper()

    def validate_customer_signature(self, value):
        if value and not value.startswith('data:image/'):
            raise serializers.ValidationError('Signature must be an image data URL.')
        return value

    def validate(self, attrs):
        authorized = attrs.get('customer_authorized', getattr(self.instance, 'customer_authorized', False))
        auth_date = attrs.get('authorization_date', getattr(self.instance, 'authorization_date', None))
        if authorized and not auth_date:
            raise serializers.ValidationError({'authorization_date': 'Required when the customer has authorized the work.'})
        return attrs

    @staticmethod
    def _save_items(job_card, items):
        JobCardItem.objects.bulk_create(
            JobCardItem(job_card=job_card, sr_no=index, **item)
            for index, item in enumerate(items, start=1)
        )

    @transaction.atomic
    def create(self, validated_data):
        items = validated_data.pop('items')
        job_card = JobCard.objects.create(**validated_data)
        self._save_items(job_card, items)
        return job_card

    @transaction.atomic
    def update(self, instance, validated_data):
        items = validated_data.pop('items', None)
        for field, value in validated_data.items():
            setattr(instance, field, value)
        instance.save()
        if items is not None:
            # The rows are edited as one list, so replace them all.
            instance.items.all().delete()
            self._save_items(instance, items)
        return instance


class JobCardListSerializer(serializers.ModelSerializer):
    """Smaller shape for the job card list screen."""

    complaint_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = JobCard
        fields = [
            'id', 'jc_number', 'date', 'customer_name', 'customer_phone',
            'registration_number', 'vehicle_model', 'delivery_date', 'complaint_count',
        ]


class ComplaintTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = ComplaintType
        fields = ['id', 'name']


class ComplaintCategorySerializer(serializers.ModelSerializer):
    complaints = serializers.SerializerMethodField()

    class Meta:
        model = ComplaintCategory
        fields = ['id', 'name', 'complaints']

    def get_complaints(self, category):
        # Uses the prefetched active complaints (see ComplaintCatalogView).
        return ComplaintTypeSerializer(category.active_complaints, many=True).data
