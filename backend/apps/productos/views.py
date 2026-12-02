from rest_framework import viewsets, filters
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticatedOrReadOnly, IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from .models import Telefono
from .serializers import TelefonoSerializer


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def current_user(request):
    """
    Retorna la información del usuario autenticado actual.
    """
    return Response({
        'id': request.user.id,
        'username': request.user.username,
        'is_superuser': request.user.is_superuser,
        'is_staff': request.user.is_staff,
    })


class TelefonoViewSet(viewsets.ModelViewSet):
    """
    ViewSet para manejar todas las operaciones CRUD de Teléfonos.
    Lectura pública de productos activos; escritura requiere autenticación.
    """

    queryset = Telefono.objects.all()
    serializer_class = TelefonoSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['marca', 'activo']
    search_fields = ['nombre', 'marca', 'descripcion']
    ordering_fields = ['precio', 'descuento', 'fecha_creacion', 'nombre']
    ordering = ['-fecha_creacion']

    def get_queryset(self):
        queryset = Telefono.objects.all()
        if not self.request.user.is_authenticated:
            queryset = queryset.filter(activo=True)
        solo_descuento = self.request.query_params.get('en_descuento')
        if solo_descuento == 'true':
            queryset = queryset.filter(descuento__gt=0)
        return queryset

    @action(detail=False, methods=['get'])
    def marcas(self, request):
        """
        Endpoint personalizado: GET /api/telefonos/marcas/
        Retorna lista de marcas únicas.
        """
        marcas = Telefono.objects.values_list('marca', flat=True).distinct()
        return Response({'marcas': list(marcas)})

# Create your views here.
