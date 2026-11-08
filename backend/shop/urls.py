from django.urls import path
from . import views

urlpatterns = [
    path("products/", views.ProductList.as_view()),
    path("products/<int:pk>/", views.ProductDetail.as_view()),
    path("categories/", views.CategoryList.as_view()),
    path("info/", views.SiteInfo.as_view()),
    path("orders/", views.PlaceOrder.as_view()),
    path("bids/", views.PlaceBid.as_view()),
]
