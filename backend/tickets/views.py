from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Booking, Event
from .serializers import (
    AddSeatsSerializer,
    BookingRequestSerializer,
    BookingSerializer,
    EventSerializer,
    RegisterSerializer,
)


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]


class EventListCreateView(generics.ListCreateAPIView):
    serializer_class = EventSerializer

    def get_queryset(self):
        return Event.objects.filter(
            starts_at__gt=timezone.now()
        ).order_by("starts_at")

    def get_permissions(self):
        if self.request.method == "POST":
            return [permissions.IsAdminUser()]
        return [permissions.AllowAny()]


class EventSearchView(generics.ListAPIView):
    serializer_class = EventSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        params = self.request.query_params
        queryset = Event.objects.all().order_by("starts_at")

        if params.get("name"):
            queryset = queryset.filter(name__icontains=params["name"])
        if params.get("venue"):
            queryset = queryset.filter(venue__icontains=params["venue"])
        if params.get("category"):
            queryset = queryset.filter(category=params["category"])
        if params.get("date_from"):
            queryset = queryset.filter(starts_at__date__gte=params["date_from"])
        if params.get("date_to"):
            queryset = queryset.filter(starts_at__date__lte=params["date_to"])
        if params.get("min_price"):
            queryset = queryset.filter(ticket_price__gte=params["min_price"])
        if params.get("max_price"):
            queryset = queryset.filter(ticket_price__lte=params["max_price"])

        return queryset


class EventDetailView(generics.UpdateAPIView, generics.DestroyAPIView):
    queryset = Event.objects.all()
    serializer_class = EventSerializer
    permission_classes = [permissions.IsAdminUser]


class BookEventView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        get_object_or_404(Event, pk=pk)
        with transaction.atomic():
            event = Event.objects.select_for_update().get(pk=pk)
            serializer = BookingRequestSerializer(
                data=request.data, context={"event": event}
            )
            serializer.is_valid(raise_exception=True)
            tickets = serializer.validated_data["tickets"]
            event.seats_available -= tickets
            event.save(update_fields=["seats_available"])
            booking = Booking.objects.create(
                user=request.user,
                event=event,
                tickets=tickets,
                total_price=event.ticket_price * tickets,
            )
        return Response(
            BookingSerializer(booking).data, status=status.HTTP_201_CREATED
        )
        
class AddSeatsView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def post(self, request, pk):
        get_object_or_404(Event, pk=pk)
        serializer = AddSeatsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        with transaction.atomic():
            event = Event.objects.select_for_update().get(pk=pk)
            event.seats_available += serializer.validated_data["seats"]
            event.save(update_fields=["seats_available"])
        return Response(EventSerializer(event).data)
    
class MyBookingsView(generics.ListAPIView):
    serializer_class = BookingSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Booking.objects.filter(user=self.request.user).order_by(
            "-booked_at"
        )
        
class CancelBookingView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        booking = get_object_or_404(Booking, pk=pk)
        if booking.user_id != request.user.id:
            return Response(
                {"detail": "You can only cancel your own bookings."},
                status=status.HTTP_403_FORBIDDEN,
            )
        with transaction.atomic():
            booking = Booking.objects.select_for_update().get(pk=pk)
            event = Event.objects.select_for_update().get(pk=booking.event_id)
            if booking.status == "cancelled":
                return Response(
                    {"detail": "This booking is already cancelled."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if event.starts_at <= timezone.now():
                return Response(
                    {"detail": "This event has already started."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            booking.status = "cancelled"
            booking.cancelled_at = timezone.now()
            booking.save(update_fields=["status", "cancelled_at"])
            event.seats_available += booking.tickets
            event.save(update_fields=["seats_available"])
        return Response(BookingSerializer(booking).data)