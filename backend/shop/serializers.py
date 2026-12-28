import re
from decimal import Decimal
from rest_framework import serializers
from .models import Bid, Category, Order, Product


def clean_phone(value):
    digits = re.sub(r"[^\d+]", "", value)
    if len(re.sub(r"\D", "", digits)) < 9:
        raise serializers.ValidationError("Enter a valid phone number.")
    return digits


class ProductSerializer(serializers.ModelSerializer):
    category = serializers.StringRelatedField()
    top_bid = serializers.SerializerMethodField()
    bid_count = serializers.SerializerMethodField()
    images = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = ["id", "title", "description", "category", "price", "allow_bids", "allow_orders",
                  "min_raise", "stock", "featured", "is_sold", "images", "top_bid", "bid_count", "created_at"]

    def get_top_bid(self, obj):
        return obj.top_bid

    def get_bid_count(self, obj):
        return obj.bids.exclude(status="cancelled").count()

    def get_images(self, obj):
        request = self.context.get("request")
        out = []
        for f in (obj.image, obj.image2, obj.image3):
            if f:
                out.append(request.build_absolute_uri(f.url) if request else f.url)
        return out


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name"]


class ProductAdminSerializer(serializers.ModelSerializer):
    category = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.all(), allow_null=True, required=False
    )

    class Meta:
        model = Product
        fields = [
            "id", "title", "description", "category", "price", "allow_bids",
            "allow_orders", "min_raise", "stock", "featured", "is_sold",
            "is_visible", "image", "image2", "image3", "created_at",
        ]
        read_only_fields = ["id", "created_at"]


class OrderAdminSerializer(serializers.ModelSerializer):
    product_title = serializers.CharField(source="product.title", read_only=True)

    class Meta:
        model = Order
        fields = [
            "id", "product", "product_title", "name", "phone", "quantity",
            "location", "note", "status", "created_at",
        ]
        read_only_fields = ["id", "product_title", "created_at"]


class BidAdminSerializer(serializers.ModelSerializer):
    product_title = serializers.CharField(source="product.title", read_only=True)

    class Meta:
        model = Bid
        fields = [
            "id", "product", "product_title", "name", "phone", "amount",
            "note", "status", "created_at",
        ]
        read_only_fields = ["id", "product_title", "created_at"]


class OrderSerializer(serializers.ModelSerializer):
    website = serializers.CharField(write_only=True, required=False, allow_blank=True)  # honeypot

    class Meta:
        model = Order
        fields = ["product", "name", "phone", "quantity", "location", "note", "website"]

    def validate_phone(self, v):
        return clean_phone(v)

    def validate(self, data):
        if data.pop("website", ""):
            raise serializers.ValidationError("Rejected.")
        p = data["product"]
        if not p.is_visible or p.is_sold or not p.allow_orders:
            raise serializers.ValidationError("This item can't be ordered right now.")
        if data["quantity"] < 1 or data["quantity"] > max(p.stock, 1):
            raise serializers.ValidationError(f"Only {p.stock} available.")
        return data


class BidSerializer(serializers.ModelSerializer):
    website = serializers.CharField(write_only=True, required=False, allow_blank=True)  # honeypot

    class Meta:
        model = Bid
        fields = ["product", "name", "phone", "amount", "note", "website"]

    def validate_phone(self, v):
        return clean_phone(v)

    def validate(self, data):
        if data.pop("website", ""):
            raise serializers.ValidationError("Rejected.")
        p = data["product"]
        if not p.is_visible or p.is_sold or not p.allow_bids:
            raise serializers.ValidationError("Bidding is closed for this item.")
        top = p.top_bid
        floor = top + p.min_raise if top else Decimal("1")
        if data["amount"] < floor:
            raise serializers.ValidationError(f"Bid must be at least KES {floor:,.0f}.")
        return data
