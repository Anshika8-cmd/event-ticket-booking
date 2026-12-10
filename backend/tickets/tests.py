from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient
from datetime import timedelta
from django.utils import timezone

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