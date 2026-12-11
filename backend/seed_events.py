from datetime import timedelta

from django.utils import timezone

from tickets.models import Event

now = timezone.now()

events = [
    ("SEED-001", "Rock Night", "City Arena", "concert", 3, "499.00", 120),
    ("SEED-002", "Tech Summit", "Expo Centre", "conference", 7, "1500.00", 300),
    ("SEED-003", "City Derby", "Main Stadium", "sports", 10, "250.50", 500),
    ("SEED-004", "Hamlet", "Grand Theatre", "theatre", 14, "799.00", 80),
    ("SEED-005", "Sold Out Jazz", "Blue Hall", "concert", 5, "650.00", 0),
    ("SEED-006", "Old Show", "City Arena", "concert", -10, "300.00", 50),
]

for code, name, venue, category, days, price, seats in events:
    event, created = Event.objects.get_or_create(
        code=code,
        defaults={
            "name": name,
            "venue": venue,
            "category": category,
            "starts_at": now + timedelta(days=days),
            "ticket_price": price,
            "seats_available": seats,
        },
    )
    print("created" if created else "exists", code, name)