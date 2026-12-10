from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView

from .views import EventListCreateView, RegisterView

urlpatterns = [
    path("auth/register", RegisterView.as_view()),
    path("auth/login", TokenObtainPairView.as_view()),
    path("events", EventListCreateView.as_view()),
]