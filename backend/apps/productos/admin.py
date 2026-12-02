# Register your models here.
from django.contrib import admin
from .models import Telefono


@admin.register(Telefono)
class TelefonoAdmin(admin.ModelAdmin):
    """
    Configuración del panel de administración para Teléfonos
    """
    list_display = (
        'id',
        'nombre',
        'marca',
        'precio',
        'descuento',
        'stock',
        'activo',
        'fecha_creacion'
    )
    list_filter = ('marca', 'activo', 'fecha_creacion')
    search_fields = ('nombre', 'marca', 'descripcion')
    list_editable = ('descuento', 'activo', 'stock')
    readonly_fields = ('fecha_creacion', 'fecha_actualizacion')
