from decimal import Decimal
from django.db import models
from django.db.models import Max


class Category(models.Model):
    name = models.CharField(max_length=60, unique=True)

    class Meta:
        verbose_name_plural = "categories"
        ordering = ["name"]

    def __str__(self):
        return self.name


class Product(models.Model):
    title = models.CharField(max_length=120)
    description = models.TextField(blank=True)
    category = models.ForeignKey(Category, null=True, blank=True, on_delete=models.SET_NULL, related_name="products")
    price = models.DecimalField("Asking price (KES)", max_digits=10, decimal_places=2)
    allow_bids = models.BooleanField(default=True, help_text="Let visitors bid on this item")
    allow_orders = models.BooleanField(default=True, help_text="Let visitors order at the asking price")
    min_raise = models.DecimalField("Minimum bid raise (KES)", max_digits=10, decimal_places=2, default=Decimal("50"))
    stock = models.PositiveIntegerField(default=1)
    featured = models.BooleanField(default=False)
    is_sold = models.BooleanField(default=False)
    is_visible = models.BooleanField(default=True)
    image = models.ImageField(upload_to="products/", blank=True)
    image2 = models.ImageField("Extra photo", upload_to="products/", blank=True)
    image3 = models.ImageField("Extra photo 2", upload_to="products/", blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-featured", "-created_at"]

    def __str__(self):
        return self.title

    @property
    def top_bid(self):
        return self.bids.exclude(status="cancelled").aggregate(m=Max("amount"))["m"]


STATUS = [("new", "New"), ("confirmed", "Confirmed"), ("done", "Done"), ("cancelled", "Cancelled")]


class Order(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="orders")
    name = models.CharField(max_length=100)
    phone = models.CharField(max_length=20)
    quantity = models.PositiveIntegerField(default=1)
    location = models.CharField("Delivery area", max_length=150, blank=True)
    note = models.TextField(blank=True)
    status = models.CharField(max_length=12, choices=STATUS, default="new")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Order #{self.pk} – {self.name} – {self.product}"


class Bid(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="bids")
    name = models.CharField(max_length=100)
    phone = models.CharField(max_length=20)
    amount = models.DecimalField("Bid (KES)", max_digits=10, decimal_places=2)
    note = models.TextField(blank=True)
    status = models.CharField(max_length=12, choices=STATUS, default="new")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-amount", "-created_at"]

    def __str__(self):
        return f"Bid KES {self.amount} – {self.name} – {self.product}"
