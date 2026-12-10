from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView

from .views import EventCreateView, RegisterView

urlpatterns = [
    path("auth/register", RegisterView.as_view()),
    path("auth/login", TokenObtainPairView.as_view()),
    path("events", EventCreateView.as_view()),
]