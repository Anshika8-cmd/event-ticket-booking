from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient
from datetime import timedelta
from django.utils import timezone
from django.db import IntegrityError, transaction

from .models import Event
from decimal import Decimal
from .models import Booking, Event

User = get_user_model()


class SmokeTest(TestCase):
    def test_sanity(self):
        self.assertTrue(True)


class RegisterTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_register_creates_user_with_hashed_password(self):
        response = self.client.post(
            "/api/auth/register",
            {
                "username": "anshika",
                "email": "anshika@example.com",
                "password": "StrongPass123",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        user = User.objects.get(username="anshika")
        self.assertNotEqual(user.password, "StrongPass123")
        self.assertTrue(user.check_password("StrongPass123"))
        
class LoginTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        User.objects.create_user(
            username="anshika", password="StrongPass123"
        )

    def test_right_password_returns_token(self):
        response = self.client.post(
            "/api/auth/login",
            {"username": "anshika", "password": "StrongPass123"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)

    def test_wrong_password_returns_401(self):
        response = self.client.post(
            "/api/auth/login",
            {"username": "anshika", "password": "WrongPass"},
            format="json",
        )
        self.assertEqual(response.status_code, 401)
        
class CreateEventTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_user(
            username="admin", password="AdminPass123", is_staff=True
        )
        self.user = User.objects.create_user(
            username="normal", password="UserPass123"
        )
        self.payload = {
            "code": "EVT-001",
            "name": "Rock Night",
            "venue": "City Arena",
            "category": "concert",
            "starts_at": (timezone.now() + timedelta(days=7)).isoformat(),
            "ticket_price": "199.50",
            "seats_available": 100,
        }

    def test_admin_can_create_event(self):
        self.client.force_authenticate(self.admin)
        response = self.client.post(
            "/api/events", self.payload, format="json"
        )
        self.assertEqual(response.status_code, 201)

    def test_normal_user_gets_403(self):
        self.client.force_authenticate(self.user)
        response = self.client.post(
            "/api/events", self.payload, format="json"
        )
        self.assertEqual(response.status_code, 403)

    def test_anonymous_gets_401(self):
        response = self.client.post(
            "/api/events", self.payload, format="json"
        )
        self.assertEqual(response.status_code, 401)
        
class UniqueEventCodeTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_user(
            username="admin", password="AdminPass123", is_staff=True
        )
        self.client.force_authenticate(self.admin)
        self.payload = {
            "code": "EVT-001",
            "name": "Rock Night",
            "venue": "City Arena",
            "category": "concert",
            "starts_at": (timezone.now() + timedelta(days=7)).isoformat(),
            "ticket_price": "199.50",
            "seats_available": 100,
        }

    def test_duplicate_code_returns_400_naming_code(self):
        self.client.post("/api/events", self.payload, format="json")
        response = self.client.post(
            "/api/events", self.payload, format="json"
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("code", response.data)
        self.assertEqual(Event.objects.filter(code="EVT-001").count(), 1)

    def test_database_rejects_duplicate_code(self):
        fields = {
            "code": "EVT-002",
            "name": "Jazz Night",
            "venue": "City Hall",
            "category": "concert",
            "starts_at": timezone.now() + timedelta(days=3),
            "ticket_price": "100.00",
            "seats_available": 50,
        }
        Event.objects.create(**fields)
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Event.objects.create(**fields)
                
class ListEventsTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        Event.objects.create(
            code="UP-1",
            name="Upcoming Show",
            venue="City Arena",
            category="concert",
            starts_at=timezone.now() + timedelta(days=2),
            ticket_price="50.00",
            seats_available=10,
        )
        Event.objects.create(
            code="PAST-1",
            name="Old Show",
            venue="City Arena",
            category="concert",
            starts_at=timezone.now() - timedelta(days=7),
            ticket_price="50.00",
            seats_available=10,
        )

    def test_list_returns_only_upcoming_events(self):
        response = self.client.get("/api/events")
        self.assertEqual(response.status_code, 200)
        codes = [event["code"] for event in response.data]
        self.assertEqual(codes, ["UP-1"])
        
class SearchEventsTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        now = timezone.now()
        self.make("A", "Rock Night", "City Arena", "concert", now + timedelta(days=2), "50.00")
        self.make("B", "Tech Summit", "Expo Centre", "conference", now + timedelta(days=10), "200.00")
        self.make("C", "Rock Legends", "Expo Centre", "concert", now + timedelta(days=20), "120.00")

    def make(self, code, name, venue, category, starts_at, price):
        return Event.objects.create(
            code=code,
            name=name,
            venue=venue,
            category=category,
            starts_at=starts_at,
            ticket_price=price,
            seats_available=10,
        )

    def search(self, params):
        response = self.client.get("/api/events/search", params)
        self.assertEqual(response.status_code, 200)
        return sorted(event["code"] for event in response.data)

    def test_filter_by_name(self):
        self.assertEqual(self.search({"name": "rock"}), ["A", "C"])

    def test_filter_by_venue(self):
        self.assertEqual(self.search({"venue": "expo"}), ["B", "C"])

    def test_filter_by_category(self):
        self.assertEqual(self.search({"category": "conference"}), ["B"])

    def test_filter_by_date_range(self):
        today = timezone.now().date()
        params = {
            "date_from": (today + timedelta(days=5)).isoformat(),
            "date_to": (today + timedelta(days=15)).isoformat(),
        }
        self.assertEqual(self.search(params), ["B"])

    def test_filter_by_price_range(self):
        params = {"min_price": "100", "max_price": "150"}
        self.assertEqual(self.search(params), ["C"])

    def test_filters_combined(self):
        params = {"name": "rock", "category": "concert", "max_price": "100"}
        self.assertEqual(self.search(params), ["A"])

class UpdateDeleteEventTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_user(
            username="admin", password="AdminPass123", is_staff=True
        )
        self.user = User.objects.create_user(
            username="normal", password="UserPass123"
        )
        self.event = self.make("EVT-1", "Rock Night")
        self.other = self.make("EVT-2", "Jazz Night")
        self.url = f"/api/events/{self.event.id}"

    def make(self, code, name):
        return Event.objects.create(
            code=code,
            name=name,
            venue="City Arena",
            category="concert",
            starts_at=timezone.now() + timedelta(days=7),
            ticket_price="199.50",
            seats_available=100,
        )

    def payload(self, **overrides):
        data = {
            "code": "EVT-1",
            "name": "Rock Night",
            "venue": "City Arena",
            "category": "concert",
            "starts_at": (timezone.now() + timedelta(days=7)).isoformat(),
            "ticket_price": "199.50",
            "seats_available": 100,
        }
        data.update(overrides)
        return data

    def test_admin_can_update_event(self):
        self.client.force_authenticate(self.admin)
        response = self.client.put(
            self.url, self.payload(name="Rock Night Reloaded"), format="json"
        )
        self.assertEqual(response.status_code, 200)
        self.event.refresh_from_db()
        self.assertEqual(self.event.name, "Rock Night Reloaded")

    def test_update_keeping_same_code_is_allowed(self):
        self.client.force_authenticate(self.admin)
        response = self.client.put(
            self.url, self.payload(venue="New Venue"), format="json"
        )
        self.assertEqual(response.status_code, 200)

    def test_update_to_another_events_code_returns_400(self):
        self.client.force_authenticate(self.admin)
        response = self.client.put(
            self.url, self.payload(code="EVT-2"), format="json"
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("code", response.data)
        self.event.refresh_from_db()
        self.assertEqual(self.event.code, "EVT-1")

    def test_normal_user_cannot_update(self):
        self.client.force_authenticate(self.user)
        response = self.client.put(self.url, self.payload(), format="json")
        self.assertEqual(response.status_code, 403)

    def test_anonymous_cannot_update(self):
        response = self.client.put(self.url, self.payload(), format="json")
        self.assertEqual(response.status_code, 401)

    def test_admin_can_delete_event(self):
        self.client.force_authenticate(self.admin)
        response = self.client.delete(self.url)
        self.assertEqual(response.status_code, 204)
        self.assertFalse(Event.objects.filter(id=self.event.id).exists())

    def test_normal_user_cannot_delete(self):
        self.client.force_authenticate(self.user)
        response = self.client.delete(self.url)
        self.assertEqual(response.status_code, 403)
        self.assertTrue(Event.objects.filter(id=self.event.id).exists())

    def test_anonymous_cannot_delete(self):
        response = self.client.delete(self.url)
        self.assertEqual(response.status_code, 401)
        self.assertTrue(Event.objects.filter(id=self.event.id).exists())
        
class BookTicketCountTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username="buyer", password="BuyerPass123"
        )
        self.client.force_authenticate(self.user)
        self.event = Event.objects.create(
            code="BOOK-1",
            name="Rock Night",
            venue="City Arena",
            category="concert",
            starts_at=timezone.now() + timedelta(days=7),
            ticket_price="199.50",
            seats_available=10,
        )
        self.url = f"/api/events/{self.event.id}/book"

    def assert_rejected(self, body):
        response = self.client.post(self.url, body, format="json")
        self.assertEqual(response.status_code, 400)
        self.event.refresh_from_db()
        self.assertEqual(self.event.seats_available, 10)

    def test_zero_tickets_rejected(self):
        self.assert_rejected({"tickets": 0})

    def test_negative_tickets_rejected(self):
        self.assert_rejected({"tickets": -3})

    def test_fractional_tickets_rejected(self):
        self.assert_rejected({"tickets": 1.5})

    def test_text_tickets_rejected(self):
        self.assert_rejected({"tickets": "two"})

    def test_missing_tickets_rejected(self):
        self.assert_rejected({})

    def test_more_tickets_than_seats_rejected(self):
        self.assert_rejected({"tickets": 11})

    def test_anonymous_gets_401(self):
        self.client.force_authenticate(None)
        response = self.client.post(self.url, {"tickets": 2}, format="json")
        self.assertEqual(response.status_code, 401)
        
class BookPastEventTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username="buyer", password="BuyerPass123"
        )
        self.client.force_authenticate(self.user)
        self.event = Event.objects.create(
            code="PAST-BOOK",
            name="Yesterday's Show",
            venue="City Arena",
            category="concert",
            starts_at=timezone.now() - timedelta(hours=1),
            ticket_price="199.50",
            seats_available=10,
        )

    def test_event_that_already_started_cannot_be_booked(self):
        response = self.client.post(
            f"/api/events/{self.event.id}/book",
            {"tickets": 1},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.event.refresh_from_db()
        self.assertEqual(self.event.seats_available, 10)
        
class BookSeatDecrementTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username="buyer", password="BuyerPass123"
        )
        self.client.force_authenticate(self.user)

    def make_event(self, seats, days=7):
        return Event.objects.create(
            code=f"SEAT-{Event.objects.count()}",
            name="Rock Night",
            venue="City Arena",
            category="concert",
            starts_at=timezone.now() + timedelta(days=days),
            ticket_price="199.50",
            seats_available=seats,
        )

    def book(self, event, tickets):
        return self.client.post(
            f"/api/events/{event.id}/book", {"tickets": tickets}, format="json"
        )

    def test_booking_two_tickets_reduces_seats_to_eight(self):
        event = self.make_event(10)
        response = self.book(event, 2)
        self.assertEqual(response.status_code, 201)
        event.refresh_from_db()
        self.assertEqual(event.seats_available, 8)

    def test_booking_all_remaining_seats_leaves_zero(self):
        event = self.make_event(10)
        response = self.book(event, 10)
        self.assertEqual(response.status_code, 201)
        event.refresh_from_db()
        self.assertEqual(event.seats_available, 0)

    def test_event_starting_tomorrow_can_be_booked(self):
        event = self.make_event(5, days=1)
        response = self.book(event, 1)
        self.assertEqual(response.status_code, 201)
        event.refresh_from_db()
        self.assertEqual(event.seats_available, 4)

    def test_second_user_cannot_take_the_last_seat(self):
        event = self.make_event(1)
        self.assertEqual(self.book(event, 1).status_code, 201)

        other = User.objects.create_user(
            username="buyer2", password="BuyerPass123"
        )
        self.client.force_authenticate(other)
        response = self.book(event, 1)
        self.assertEqual(response.status_code, 400)
        event.refresh_from_db()
        self.assertEqual(event.seats_available, 0)
        
class BookingRecordTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username="buyer", password="BuyerPass123"
        )
        self.client.force_authenticate(self.user)
        self.event = Event.objects.create(
            code="REC-1",
            name="Rock Night",
            venue="City Arena",
            category="concert",
            starts_at=timezone.now() + timedelta(days=7),
            ticket_price="199.50",
            seats_available=10,
        )
        self.url = f"/api/events/{self.event.id}/book"

    def test_successful_booking_creates_confirmed_row(self):
        from .models import Booking

        response = self.client.post(self.url, {"tickets": 2}, format="json")
        self.assertEqual(response.status_code, 201)
        booking = Booking.objects.get()
        self.assertEqual(booking.user, self.user)
        self.assertEqual(booking.event, self.event)
        self.assertEqual(booking.tickets, 2)
        self.assertEqual(booking.status, "confirmed")
        self.assertIsNotNone(booking.booked_at)
        self.assertIsNone(booking.cancelled_at)

    def test_total_price_is_exact(self):
        from .models import Booking

        response = self.client.post(self.url, {"tickets": 3}, format="json")
        self.assertEqual(response.status_code, 201)
        booking = Booking.objects.get()
        self.assertEqual(booking.total_price, Decimal("598.50"))
        self.assertEqual(response.data["total_price"], "598.50")

    def test_price_change_keeps_old_booking_total(self):
        from .models import Booking

        self.client.post(self.url, {"tickets": 3}, format="json")
        self.event.ticket_price = Decimal("250.00")
        self.event.save(update_fields=["ticket_price"])
        booking = Booking.objects.get()
        booking.refresh_from_db()
        self.assertEqual(booking.total_price, Decimal("598.50"))

    def test_rejected_booking_creates_no_row(self):
        from .models import Booking

        self.event.starts_at = timezone.now() - timedelta(hours=1)
        self.event.save(update_fields=["starts_at"])
        response = self.client.post(self.url, {"tickets": 1}, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertEqual(Booking.objects.count(), 0)
        
class AddSeatsTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_user(
            username="admin", password="AdminPass123", is_staff=True
        )
        self.user = User.objects.create_user(
            username="normal", password="UserPass123"
        )
        self.event = Event.objects.create(
            code="ADD-1",
            name="Rock Night",
            venue="City Arena",
            category="concert",
            starts_at=timezone.now() + timedelta(days=7),
            ticket_price="199.50",
            seats_available=100,
        )
        self.url = f"/api/events/{self.event.id}/add-seats"

    def test_admin_adds_seats(self):
        self.client.force_authenticate(self.admin)
        response = self.client.post(self.url, {"seats": 50}, format="json")
        self.assertEqual(response.status_code, 200)
        self.event.refresh_from_db()
        self.assertEqual(self.event.seats_available, 150)

    def test_normal_user_gets_403(self):
        self.client.force_authenticate(self.user)
        response = self.client.post(self.url, {"seats": 50}, format="json")
        self.assertEqual(response.status_code, 403)
        self.event.refresh_from_db()
        self.assertEqual(self.event.seats_available, 100)

    def test_anonymous_gets_401(self):
        response = self.client.post(self.url, {"seats": 50}, format="json")
        self.assertEqual(response.status_code, 401)

    def test_zero_seats_rejected(self):
        self.client.force_authenticate(self.admin)
        response = self.client.post(self.url, {"seats": 0}, format="json")
        self.assertEqual(response.status_code, 400)
        self.event.refresh_from_db()
        self.assertEqual(self.event.seats_available, 100)

    def test_negative_seats_rejected(self):
        self.client.force_authenticate(self.admin)
        response = self.client.post(self.url, {"seats": -5}, format="json")
        self.assertEqual(response.status_code, 400)
        self.event.refresh_from_db()
        self.assertEqual(self.event.seats_available, 100)

    def test_text_seats_rejected(self):
        self.client.force_authenticate(self.admin)
        response = self.client.post(self.url, {"seats": "lots"}, format="json")
        self.assertEqual(response.status_code, 400)
        self.event.refresh_from_db()
        self.assertEqual(self.event.seats_available, 100)
        
class MyBookingsTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username="buyer", password="BuyerPass123"
        )
        self.other = User.objects.create_user(
            username="buyer2", password="BuyerPass123"
        )
        self.event = Event.objects.create(
            code="MINE-1",
            name="Rock Night",
            venue="City Arena",
            category="concert",
            starts_at=timezone.now() + timedelta(days=7),
            ticket_price="199.50",
            seats_available=10,
        )
        self.mine = Booking.objects.create(
            user=self.user,
            event=self.event,
            tickets=2,
            total_price=Decimal("399.00"),
        )
        Booking.objects.create(
            user=self.other,
            event=self.event,
            tickets=1,
            total_price=Decimal("199.50"),
        )

    def test_returns_only_my_bookings(self):
        self.client.force_authenticate(self.user)
        response = self.client.get("/api/bookings/me")
        self.assertEqual(response.status_code, 200)
        self.assertEqual([b["id"] for b in response.data], [self.mine.id])

    def test_user_without_bookings_gets_empty_list(self):
        third = User.objects.create_user(
            username="buyer3", password="BuyerPass123"
        )
        self.client.force_authenticate(third)
        response = self.client.get("/api/bookings/me")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data, [])

    def test_no_token_gets_401(self):
        response = self.client.get("/api/bookings/me")
        self.assertEqual(response.status_code, 401)
        
        
class CancelBookingTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username="buyer", password="BuyerPass123"
        )
        self.other = User.objects.create_user(
            username="buyer2", password="BuyerPass123"
        )
        self.event = Event.objects.create(
            code="CAN-1",
            name="Rock Night",
            venue="City Arena",
            category="concert",
            starts_at=timezone.now() + timedelta(days=7),
            ticket_price="199.50",
            seats_available=8,
        )
        self.booking = Booking.objects.create(
            user=self.user,
            event=self.event,
            tickets=2,
            total_price=Decimal("399.00"),
        )
        self.url = f"/api/bookings/{self.booking.id}/cancel"

    def test_owner_cancels_and_seats_return(self):
        self.client.force_authenticate(self.user)
        response = self.client.post(self.url)
        self.assertEqual(response.status_code, 200)
        self.booking.refresh_from_db()
        self.event.refresh_from_db()
        self.assertEqual(self.booking.status, "cancelled")
        self.assertIsNotNone(self.booking.cancelled_at)
        self.assertEqual(self.event.seats_available, 10)

    def test_other_user_gets_403(self):
        self.client.force_authenticate(self.other)
        response = self.client.post(self.url)
        self.assertEqual(response.status_code, 403)
        self.booking.refresh_from_db()
        self.event.refresh_from_db()
        self.assertEqual(self.booking.status, "confirmed")
        self.assertEqual(self.event.seats_available, 8)

    def test_cannot_cancel_after_event_started(self):
        self.event.starts_at = timezone.now() - timedelta(hours=1)
        self.event.save(update_fields=["starts_at"])
        self.client.force_authenticate(self.user)
        response = self.client.post(self.url)
        self.assertEqual(response.status_code, 400)
        self.booking.refresh_from_db()
        self.event.refresh_from_db()
        self.assertEqual(self.booking.status, "confirmed")
        self.assertEqual(self.event.seats_available, 8)

    def test_cancelling_twice_returns_seats_only_once(self):
        self.client.force_authenticate(self.user)
        first = self.client.post(self.url)
        self.assertEqual(first.status_code, 200)
        second = self.client.post(self.url)
        self.assertEqual(second.status_code, 400)
        self.event.refresh_from_db()
        self.assertEqual(self.event.seats_available, 10)

    def test_anonymous_gets_401(self):
        response = self.client.post(self.url)
        self.assertEqual(response.status_code, 401)
        
class RegisterPasswordRuleTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_short_password_rejected(self):
        response = self.client.post(
            "/api/auth/register",
            {"username": "newuser", "email": "n@example.com", "password": "123"},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("password", response.data)
        self.assertFalse(User.objects.filter(username="newuser").exists())
        
class EdgeCaseTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_duplicate_username_rejected(self):
        User.objects.create_user(username="taken", password="StrongPass123")
        response = self.client.post(
            "/api/auth/register",
            {"username": "taken", "email": "t@example.com", "password": "StrongPass123"},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("username", response.data)

    def test_missing_password_rejected(self):
        response = self.client.post(
            "/api/auth/register",
            {"username": "nopass", "email": "n@example.com"},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("password", response.data)

    def test_cancel_unknown_booking_returns_404(self):
        user = User.objects.create_user(username="u", password="StrongPass123")
        self.client.force_authenticate(user)
        response = self.client.post("/api/bookings/99999/cancel")
        self.assertEqual(response.status_code, 404)