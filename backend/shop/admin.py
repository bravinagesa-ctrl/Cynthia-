from django.contrib import admin
from .models import Bid, Category, Order, Product


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    search_fields = ["name"]


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ["title", "category", "price", "top_bid_display", "stock", "featured", "is_sold", "is_visible"]
    list_filter = ["category", "featured", "is_sold", "is_visible"]
    list_editable = ["featured", "is_sold", "is_visible"]
    search_fields = ["title"]

    @admin.display(description="Top bid")
    def top_bid_display(self, obj):
        return obj.top_bid or "-"


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ["id", "product", "name", "phone", "quantity", "location", "status", "created_at"]
    list_filter = ["status", "created_at"]
    list_editable = ["status"]
    search_fields = ["name", "phone", "product__title"]


@admin.register(Bid)
class BidAdmin(admin.ModelAdmin):
    list_display = ["id", "product", "name", "phone", "amount", "status", "created_at"]
    list_filter = ["status", "created_at"]
    list_editable = ["status"]
    search_fields = ["name", "phone", "product__title"]
