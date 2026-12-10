from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView

from .views import (
    AddSeatsView,
    BookEventView,
    CancelBookingView,
    EventDetailView,
    EventListCreateView,
    EventSearchView,
    MyBookingsView,
    RegisterView,
)

urlpatterns = [
    path("auth/register", RegisterView.as_view()),
    path("auth/login", TokenObtainPairView.as_view()),
    path("events", EventListCreateView.as_view()),
    path("events/search", EventSearchView.as_view()),
    path("events/<int:pk>", EventDetailView.as_view()),
    path("events/<int:pk>/book", BookEventView.as_view()),
    path("events/<int:pk>/add-seats", AddSeatsView.as_view()),
    path("bookings/me", MyBookingsView.as_view()),
    path("bookings/<int:pk>/cancel", CancelBookingView.as_view()),
]