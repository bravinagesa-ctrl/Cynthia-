from django.conf import settings
from rest_framework import generics
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView

from .models import Category, Product
from .notify import notify_owner
from .serializers import BidSerializer, CategorySerializer, OrderSerializer, ProductSerializer


class SubmitThrottle(AnonRateThrottle):
    scope = "submit"


class ProductList(generics.ListAPIView):
    serializer_class = ProductSerializer
    pagination_class = None

    def get_queryset(self):
        qs = Product.objects.filter(is_visible=True).select_related("category")
        cat = self.request.query_params.get("category")
        q = self.request.query_params.get("q")
        if cat:
            qs = qs.filter(category__name=cat)
        if q:
            qs = qs.filter(title__icontains=q)
        return qs


class ProductDetail(generics.RetrieveAPIView):
    serializer_class = ProductSerializer
    queryset = Product.objects.filter(is_visible=True)


class CategoryList(generics.ListAPIView):
    serializer_class = CategorySerializer
    queryset = Category.objects.all()
    pagination_class = None


class SiteInfo(APIView):
    def get(self, request):
        return Response({"whatsapp": settings.OWNER_WHATSAPP})


class PlaceOrder(generics.CreateAPIView):
    serializer_class = OrderSerializer
    throttle_classes = [SubmitThrottle]

    def perform_create(self, serializer):
        o = serializer.save()
        notify_owner(
            f"New order: {o.product.title}",
            f"{o.name} ({o.phone}) wants {o.quantity} x {o.product.title}\n"
            f"Area: {o.location or '-'}\nNote: {o.note or '-'}",
            "/admin/shop/order/",
        )


class PlaceBid(generics.CreateAPIView):
    serializer_class = BidSerializer
    throttle_classes = [SubmitThrottle]

    def perform_create(self, serializer):
        b = serializer.save()
        notify_owner(
            f"New bid: KES {b.amount:,.0f}",
            f"{b.name} ({b.phone}) bid KES {b.amount:,.0f} on {b.product.title} "
            f"(asking KES {b.product.price:,.0f})\nNote: {b.note or '-'}",
            "/admin/shop/bid/",
        )
