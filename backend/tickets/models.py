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