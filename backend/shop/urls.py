from django.urls import path
from . import views

urlpatterns = [
    path("products/", views.ProductList.as_view()),
    path("products/<int:pk>/", views.ProductDetail.as_view()),
    path("categories/", views.CategoryList.as_view()),
    path("info/", views.SiteInfo.as_view()),
    path("orders/", views.PlaceOrder.as_view()),
    path("bids/", views.PlaceBid.as_view()),
    path("admin/login/", views.AdminLogin.as_view()),
    path("admin/session/", views.AdminSession.as_view()),
    path("admin/categories/", views.AdminCategoryListCreate.as_view()),
    path("admin/categories/<int:pk>/", views.AdminCategoryDetail.as_view()),
    path("admin/products/", views.AdminProductListCreate.as_view()),
    path("admin/products/<int:pk>/", views.AdminProductDetail.as_view()),
    path("admin/orders/", views.AdminOrderList.as_view()),
    path("admin/orders/<int:pk>/", views.AdminOrderDetail.as_view()),
    path("admin/bids/", views.AdminBidList.as_view()),
    path("admin/bids/<int:pk>/", views.AdminBidDetail.as_view()),
]
