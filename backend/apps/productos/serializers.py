from rest_framework import serializers
from .models import Telefono


class TelefonoSerializer(serializers.ModelSerializer):
    """
    Serializer para el modelo Telefono.
    Convierte instancias de Telefono a JSON y viceversa.
    """
    en_descuento = serializers.BooleanField(read_only=True)
    precio_final = serializers.FloatField(read_only=True)

    class Meta:
        model = Telefono
        fields = [
            'id',
            'nombre',
            'marca',
            'precio',
            'descuento',
            'en_descuento',
            'precio_final',
            'descripcion',
            'stock',
            'imagen_url',
            'activo',
            'fecha_creacion',
            'fecha_actualizacion'
        ]
        read_only_fields = ['id', 'en_descuento', 'precio_final', 'fecha_creacion', 'fecha_actualizacion']
    
    def validate_precio(self, value):
        """
        Valida que el precio sea positivo.
        """
        if value <= 0:
            raise serializers.ValidationError("El precio debe ser mayor que cero.")
        return value
    
    def validate_stock(self, value):
        """
        Valida que el stock no sea negativo.
        """
        if value < 0:
            raise serializers.ValidationError("El stock no puede ser negativo.")
        return value

    def validate_descuento(self, value):
        """
        Valida que el descuento esté entre 0 y 90%.
        """
        if value < 0 or value > 90:
            raise serializers.ValidationError("El descuento debe estar entre 0% y 90%.")
        return value


class TelefonoListSerializer(serializers.ModelSerializer):
    """
    Serializer simplificado para listar teléfonos.
    """
    en_descuento = serializers.BooleanField(read_only=True)
    precio_final = serializers.FloatField(read_only=True)

    class Meta:
        model = Telefono
        fields = [
            'id',
            'nombre',
            'marca',
            'precio',
            'descuento',
            'en_descuento',
            'precio_final',
            'descripcion',
            'stock',
            'imagen_url',
            'activo',
        ]