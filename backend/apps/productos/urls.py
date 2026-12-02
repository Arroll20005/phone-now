from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import TelefonoViewSet

# El router automáticamente crea las rutas para el ViewSet
router = DefaultRouter()
router.register(r'telefonos', TelefonoViewSet, basename='telefono')

urlpatterns = [
    path('', include(router.urls)),
]

