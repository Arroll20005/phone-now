
from django.db import models

# Create your models here.



class Telefono(models.Model):
    """
    Modelo que representa un teléfono en la tienda.
    """
    # Campos básicos
    nombre = models.CharField(
        max_length=200,
        help_text="Nombre del teléfono (ej: iPhone 15 Pro)"
    )
    marca = models.CharField(
        max_length=100,
        help_text="Marca del teléfono (ej: Apple, Samsung)"
    )
    precio = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        help_text="Precio en dólares"
    )
    descripcion = models.TextField(
        blank=True,
        null=True,
        help_text="Descripción detallada del producto"
    )
    stock = models.IntegerField(
        default=0,
        help_text="Cantidad disponible en inventario"
    )
    imagen_url = models.URLField(
        blank=True,
        null=True,
        help_text="URL de la imagen del producto"
    )
    descuento = models.PositiveIntegerField(
        default=0,
        help_text="Porcentaje de descuento (0 a 90)"
    )

    # Campos de auditoría
    fecha_creacion = models.DateTimeField(auto_now_add=True)
    fecha_actualizacion = models.DateTimeField(auto_now=True)
    activo = models.BooleanField(
        default=True,
        help_text="Si está activo o no en la tienda"
    )

    @property
    def en_descuento(self):
        return self.descuento > 0

    @property
    def precio_final(self):
        if self.descuento > 0:
            factor = (100 - self.descuento) / 100
            return round(float(self.precio) * factor, 2)
        return float(self.precio)
    
    class Meta:
        verbose_name = "Teléfono"
        verbose_name_plural = "Teléfonos"
        ordering = ['-fecha_creacion']  # Más recientes primero
    
    def __str__(self):
        return f"{self.marca} {self.nombre}"
