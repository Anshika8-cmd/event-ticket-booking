from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Event
from .serializers import (
    BookingRequestSerializer,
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
        event = get_object_or_404(Event, pk=pk)
        serializer = BookingRequestSerializer(
            data=request.data, context={"event": event}
        )
        serializer.is_valid(raise_exception=True)
        return Response(serializer.validated_data, status=status.HTTP_201_CREATED)