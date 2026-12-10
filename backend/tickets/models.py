from django.conf import settings
from django.db import models


class Event(models.Model):
    CATEGORY_CHOICES = [
        ("concert", "Concert"),
        ("conference", "Conference"),
        ("sports", "Sports"),
        ("theatre", "Theatre"),
    ]

    code = models.CharField(max_length=50, unique=True)
    name = models.CharField(max_length=200)
    venue = models.CharField(max_length=200)
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES)
    starts_at = models.DateTimeField()
    ticket_price = models.DecimalField(max_digits=10, decimal_places=2)
    seats_available = models.PositiveIntegerField()


class Booking(models.Model):
    STATUS_CHOICES = [
        ("confirmed", "Confirmed"),
        ("cancelled", "Cancelled"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="bookings",
    )
    event = models.ForeignKey(
        Event, on_delete=models.CASCADE, related_name="bookings"
    )
    tickets = models.PositiveIntegerField()
    total_price = models.DecimalField(max_digits=12, decimal_places=2)
    booked_at = models.DateTimeField(auto_now_add=True)
    status = models.CharField(
        max_length=10, choices=STATUS_CHOICES, default="confirmed"
    )
    cancelled_at = models.DateTimeField(null=True, blank=True)