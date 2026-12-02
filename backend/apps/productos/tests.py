from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient
from .models import Telefono


class TelefonoCRUDTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin_user = User.objects.create_superuser(
            username='admin_test',
            email='admin@test.com',
            password='password123',
        )
        self.phone = Telefono.objects.create(
            nombre='iPhone 15',
            marca='Apple',
            precio='1000.00',
            descuento=20,
            stock=5,
            descripcion='Smartphone Apple',
            activo=True,
        )
        self.hidden_phone = Telefono.objects.create(
            nombre='Pixel 8',
            marca='Google',
            precio='700.00',
            descuento=0,
            stock=3,
            activo=False,
        )

    def test_public_read_only_sees_active_and_blocks_writes(self):
        res_public = self.client.get('/api/telefonos/')
        self.assertEqual(res_public.status_code, status.HTTP_200_OK)
        self.assertEqual(res_public.data['count'], 1)
        self.assertEqual(res_public.data['results'][0]['precio_final'], 800.0)
        self.assertTrue(res_public.data['results'][0]['en_descuento'])

        res_create = self.client.post('/api/telefonos/', {
            'nombre': 'Sin Permiso',
            'marca': 'Test',
            'precio': '500.00',
            'stock': 1,
        }, format='json')
        self.assertEqual(res_create.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_authenticated_crud_discount_and_me(self):
        token_res = self.client.post('/api/token/', {
            'username': 'admin_test',
            'password': 'password123',
        }, format='json')
        self.assertEqual(token_res.status_code, status.HTTP_200_OK)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token_res.data['access']}")

        me_res = self.client.get('/api/me/')
        self.assertEqual(me_res.status_code, status.HTTP_200_OK)
        self.assertEqual(me_res.data['username'], 'admin_test')
        self.assertTrue(me_res.data['is_superuser'])

        res_all = self.client.get('/api/telefonos/')
        self.assertEqual(res_all.status_code, status.HTTP_200_OK)
        self.assertEqual(res_all.data['count'], 2)

        create_res = self.client.post('/api/telefonos/', {
            'nombre': 'Galaxy S24',
            'marca': 'Samsung',
            'precio': '900.00',
            'descuento': 10,
            'stock': 8,
            'activo': True,
        }, format='json')
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED)
        new_id = create_res.data['id']
        self.assertEqual(create_res.data['precio_final'], 810.0)

        patch_res = self.client.patch(f'/api/telefonos/{new_id}/', {
            'descuento': 25,
        }, format='json')
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_res.data['precio_final'], 675.0)

        del_res = self.client.delete(f'/api/telefonos/{new_id}/')
        self.assertEqual(del_res.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Telefono.objects.filter(id=new_id).exists())

    def test_invalid_discount_rejected(self):
        self.client.force_authenticate(user=self.admin_user)
        res = self.client.post('/api/telefonos/', {
            'nombre': 'Test',
            'marca': 'Test',
            'precio': '500.00',
            'descuento': 95,
            'stock': 1,
        }, format='json')
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
