from django.conf import settings
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView
from hmac import compare_digest

from .models import Bid, Category, Order, Product
from .notify import notify_owner
from .serializers import (
    BidAdminSerializer,
    BidSerializer,
    CategorySerializer,
    OrderAdminSerializer,
    OrderSerializer,
    ProductAdminSerializer,
    ProductSerializer,
)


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


class ShopAdminPermission(permissions.BasePermission):
    def has_permission(self, request, view):
        return bool(request.session.get("shop_admin"))


class AdminLogin(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        supplied = str(request.data.get("password", ""))
        expected = str(settings.SHOP_ADMIN_PASSWORD if hasattr(settings, "SHOP_ADMIN_PASSWORD") else "")
        if not expected:
            expected = str(__import__("os").getenv("SHOP_ADMIN_PASSWORD", "@admin123"))
        if not compare_digest(supplied, expected):
            return Response({"detail": "Incorrect password."}, status=status.HTTP_401_UNAUTHORIZED)
        request.session["shop_admin"] = True
        request.session.set_expiry(60 * 60 * 8)
        return Response({"ok": True})


class AdminSession(APIView):
    permission_classes = [ShopAdminPermission]

    def get(self, request):
        return Response({"ok": True})

    def post(self, request):
        request.session.pop("shop_admin", None)
        return Response({"ok": True})


class AdminCategoryListCreate(generics.ListCreateAPIView):
    permission_classes = [ShopAdminPermission]
    queryset = Category.objects.all()
    serializer_class = CategorySerializer


class AdminCategoryDetail(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [ShopAdminPermission]
    queryset = Category.objects.all()
    serializer_class = CategorySerializer


class AdminProductListCreate(generics.ListCreateAPIView):
    permission_classes = [ShopAdminPermission]
    queryset = Product.objects.all().select_related("category")
    serializer_class = ProductAdminSerializer
    pagination_class = None


class AdminProductDetail(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [ShopAdminPermission]
    queryset = Product.objects.all().select_related("category")
    serializer_class = ProductAdminSerializer


class AdminOrderList(generics.ListAPIView):
    permission_classes = [ShopAdminPermission]
    queryset = Order.objects.all().select_related("product")
    serializer_class = OrderAdminSerializer
    pagination_class = None


class AdminOrderDetail(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [ShopAdminPermission]
    queryset = Order.objects.all().select_related("product")
    serializer_class = OrderAdminSerializer


class AdminBidList(generics.ListAPIView):
    permission_classes = [ShopAdminPermission]
    queryset = Bid.objects.all().select_related("product")
    serializer_class = BidAdminSerializer
    pagination_class = None


class AdminBidDetail(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [ShopAdminPermission]
    queryset = Bid.objects.all().select_related("product")
    serializer_class = BidAdminSerializer
