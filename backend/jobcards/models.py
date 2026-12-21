from decimal import Decimal

from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models, transaction
from django.utils import timezone


class JobCardCounter(models.Model):
    """Last job card number used in each year, so numbers restart every year."""

    year = models.PositiveSmallIntegerField(primary_key=True)
    last_number = models.PositiveIntegerField(default=0)

    def __str__(self):
        return f'{self.year}: {self.last_number}'

    @classmethod
    def next_number(cls, year):
        """Reserve the next number for `year`. Row locking keeps it safe under concurrent saves."""
        with transaction.atomic():
            counter, _ = cls.objects.select_for_update().get_or_create(year=year)
            counter.last_number += 1
            counter.save(update_fields=['last_number'])
            return counter.last_number


class ComplaintCategory(models.Model):
    """A group of common complaints, e.g. "Brakes". Edited in the admin."""

    name = models.CharField(max_length=100, unique=True)
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ['sort_order', 'name']
        verbose_name_plural = 'complaint categories'

    def __str__(self):
        return self.name


class ComplaintType(models.Model):
    """A ready-made complaint the staff can pick, e.g. "Brake Pads Worn"."""

    category = models.ForeignKey(ComplaintCategory, on_delete=models.CASCADE, related_name='complaints')
    name = models.CharField(max_length=150)
    sort_order = models.PositiveSmallIntegerField(default=0)
    is_active = models.BooleanField(default=True, help_text='Untick to hide it from the dropdown.')

    class Meta:
        ordering = ['category__sort_order', 'sort_order', 'name']
        constraints = [
            models.UniqueConstraint(fields=['category', 'name'], name='unique_complaint_per_category'),
        ]

    def __str__(self):
        return f'{self.category.name}: {self.name}'


class JobCard(models.Model):
    """One service visit of a motorcycle (the paper job card)."""

    # Generated automatically, e.g. JC-2026-0001 (prefix from settings.JOB_CARD_PREFIX)
    jc_number = models.CharField('JC No.', max_length=20, unique=True, editable=False)
    date = models.DateField(default=timezone.localdate)

    # Customer
    customer_name = models.CharField(max_length=150)
    customer_address = models.TextField(blank=True)
    customer_phone = models.CharField('Tel. (Off.)', max_length=20, blank=True)

    # Vehicle
    registration_number = models.CharField('Reg. No.', max_length=20)
    frame_number = models.CharField('Frame No.', max_length=50, blank=True)
    engine_number = models.CharField('Engine No.', max_length=50, blank=True)
    kilometres = models.PositiveIntegerField('Kms', null=True, blank=True)
    key_number = models.CharField('Key No.', max_length=30, blank=True)
    vehicle_model = models.CharField('Model', max_length=100, blank=True)
    colour = models.CharField(max_length=50, blank=True)

    # Customer authorization
    customer_authorized = models.BooleanField(default=False)
    authorization_date = models.DateField(null=True, blank=True)
    # Signature drawn on screen, stored as a PNG data URL ("data:image/png;base64,...")
    customer_signature = models.TextField(blank=True)

    # Delivery
    delivery_date = models.DateField(null=True, blank=True)
    delivery_time = models.TimeField(null=True, blank=True)
    helmet = models.BooleanField(default=False)
    advance_amount = models.DecimalField(
        max_digits=10, decimal_places=2, default=Decimal('0.00'),
        validators=[MinValueValidator(Decimal('0.00'))],
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-date', '-id']
        indexes = [
            models.Index(fields=['registration_number']),
            models.Index(fields=['date']),
        ]

    def __str__(self):
        return f'{self.jc_number} – {self.registration_number}'

    def save(self, *args, **kwargs):
        # One transaction: if the insert fails, the reserved number is given back.
        is_new_number = not self.jc_number
        try:
            with transaction.atomic():
                if is_new_number:
                    year = self.date.year
                    prefix = settings.JOB_CARD_PREFIX
                    self.jc_number = f'{prefix}-{year}-{JobCardCounter.next_number(year):04d}'
                super().save(*args, **kwargs)
        except Exception:
            if is_new_number:
                self.jc_number = ''  # the number was rolled back; don't keep it
            raise

    @property
    def total_estimated_cost(self):
        return sum((item.estimated_cost or Decimal('0')) for item in self.items.all())


class JobCardItem(models.Model):
    """
    One row of the job card: a complaint and the work done for it.
    `complaint` and `category` are stored as text, usually picked from
    ComplaintType, so old job cards don't change when the list is edited.
    """

    job_card = models.ForeignKey(JobCard, on_delete=models.CASCADE, related_name='items')
    sr_no = models.PositiveSmallIntegerField('Sr. No.')
    complaint = models.TextField('Customer complaint / observation')
    category = models.CharField(max_length=50, blank=True)
    jobs_done = models.TextField(blank=True)
    estimated_cost = models.DecimalField(
        'Est. cost', max_digits=10, decimal_places=2, null=True, blank=True,
        validators=[MinValueValidator(Decimal('0.00'))],
    )
    remark = models.TextField(blank=True)

    class Meta:
        ordering = ['sr_no']
        constraints = [
            models.UniqueConstraint(fields=['job_card', 'sr_no'], name='unique_sr_no_per_job_card'),
        ]

    def __str__(self):
        return f'{self.job_card.jc_number} #{self.sr_no}'
