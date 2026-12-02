import { render, screen, fireEvent } from '@testing-library/react';
import StorePage from './pages/StorePage';
import AdminPage from './pages/AdminPage';
import { authService, telefonoService } from './services/api';

jest.mock('./services/api', () => ({
  authService: {
    hasToken: jest.fn(),
    login: jest.fn(),
    me: jest.fn(),
    logout: jest.fn(),
  },
  telefonoService: {
    list: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    patch: jest.fn(),
    remove: jest.fn(),
  },
}));

beforeEach(() => {
  jest.clearAllMocks();
});

test('renders PhoneNow store catalog', async () => {
  telefonoService.list.mockResolvedValue([
    {
      id: 1,
      nombre: 'iPhone 15 Pro',
      marca: 'Apple',
      precio: '1000.00',
      descuento: 10,
      precio_final: 900,
      stock: 5,
      activo: true,
    },
  ]);
  render(<StorePage />);
  expect(await screen.findByText('iPhone 15 Pro')).toBeInTheDocument();
  expect(screen.getByText('-10%')).toBeInTheDocument();
});

test('requires login in admin view and unlocks CRUD after sign in', async () => {
  authService.hasToken.mockReturnValue(false);
  authService.login.mockResolvedValue({
    id: 1,
    username: 'admin',
    is_superuser: true,
  });
  telefonoService.list.mockResolvedValue([]);

  render(<AdminPage />);
  expect(await screen.findByText(/Acceso restringido/i)).toBeInTheDocument();

  fireEvent.change(screen.getByLabelText(/Usuario/i), { target: { value: 'admin' } });
  fireEvent.change(screen.getByLabelText(/Contraseña/i), { target: { value: 'admin1234' } });
  fireEvent.click(screen.getByRole('button', { name: /Iniciar sesión/i }));

  expect(await screen.findByText(/Administración de PhoneNow/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /\+ Nuevo teléfono/i })).toBeInTheDocument();
});
