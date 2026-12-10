from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework import serializers

from .models import Booking, Event
from django.contrib.auth.password_validation import validate_password

User = get_user_model()


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, validators=[validate_password])

    class Meta:
        model = User
        fields = ["id", "username", "email", "password"]

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)


class EventSerializer(serializers.ModelSerializer):
    class Meta:
        model = Event
        fields = [
            "id",
            "code",
            "name",
            "venue",
            "category",
            "starts_at",
            "ticket_price",
            "seats_available",
        ]


class BookingRequestSerializer(serializers.Serializer):
    tickets = serializers.IntegerField(min_value=1)

    def validate_tickets(self, value):
        event = self.context["event"]
        if value > event.seats_available:
            raise serializers.ValidationError("Not enough seats available.")
        return value

    def validate(self, attrs):
        event = self.context["event"]
        if event.starts_at <= timezone.now():
            raise serializers.ValidationError("This event has already started.")
        return attrs


class BookingSerializer(serializers.ModelSerializer):
    class Meta:
        model = Booking
        fields = [
            "id",
            "event",
            "tickets",
            "total_price",
            "booked_at",
            "status",
            "cancelled_at",
        ]
        
class AddSeatsSerializer(serializers.Serializer):
    seats = serializers.IntegerField(min_value=1)