from django.contrib import admin

from .models import ComplaintCategory, ComplaintType, JobCard, JobCardItem


class JobCardItemInline(admin.TabularInline):
    model = JobCardItem
    extra = 1
    fields = ['sr_no', 'complaint', 'category', 'jobs_done', 'estimated_cost', 'remark']


@admin.register(JobCard)
class JobCardAdmin(admin.ModelAdmin):
    list_display = ['jc_number', 'date', 'customer_name', 'registration_number', 'vehicle_model', 'delivery_date']
    list_filter = ['date', 'helmet', 'customer_authorized']
    search_fields = ['jc_number', 'customer_name', 'customer_phone', 'registration_number']
    readonly_fields = ['jc_number', 'created_at', 'updated_at']
    inlines = [JobCardItemInline]
    date_hierarchy = 'date'


class ComplaintTypeInline(admin.TabularInline):
    model = ComplaintType
    extra = 1
    fields = ['name', 'sort_order', 'is_active']


@admin.register(ComplaintCategory)
class ComplaintCategoryAdmin(admin.ModelAdmin):
    list_display = ['name', 'sort_order']
    list_editable = ['sort_order']
    search_fields = ['name']
    inlines = [ComplaintTypeInline]


@admin.register(ComplaintType)
class ComplaintTypeAdmin(admin.ModelAdmin):
    list_display = ['name', 'category', 'is_active']
    list_filter = ['category', 'is_active']
    list_editable = ['is_active']
    search_fields = ['name']
