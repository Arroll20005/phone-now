import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { authService, telefonoService } from '../services/api';
import { formatPrice, getFinalPrice } from '../utils/format';
import PhoneImage from '../components/PhoneImage';

const INITIAL_FORM = {
  nombre: '',
  marca: '',
  precio: '',
  descuento: '0',
  stock: '0',
  imagen_url: '',
  descripcion: '',
  activo: true,
};

const QUICK_DISCOUNTS = [0, 5, 10, 15, 20, 25, 30, 40, 50];

function AdminPage() {
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [loginData, setLoginData] = useState({ username: '', password: '' });
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  const [telefonos, setTelefonos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState('todos');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const loadTelefonos = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await telefonoService.list();
      setTelefonos(data);
    } catch (err) {
      if (err.response?.status === 401) {
        authService.logout();
        setUser(null);
        setLoginError('Tu sesión expiró. Inicia sesión nuevamente.');
      } else {
        setError('No se pudieron cargar los productos desde la API.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const checkSession = async () => {
      if (!authService.hasToken()) {
        if (active) setAuthChecking(false);
        return;
      }
      try {
        const me = await authService.me();
        if (active) {
          setUser(me);
        }
      } catch (err) {
        authService.logout();
        if (active) setUser(null);
      } finally {
        if (active) setAuthChecking(false);
      }
    };
    checkSession();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (user) {
      loadTelefonos();
    }
  }, [user, loadTelefonos]);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');

    if (!loginData.username.trim() || !loginData.password) {
      setLoginError('Ingresa tu usuario y contraseña.');
      return;
    }

    try {
      setLoginLoading(true);
      const loggedUser = await authService.login(loginData.username.trim(), loginData.password);
      setUser(loggedUser);
      setLoginData({ username: '', password: '' });
    } catch (err) {
      if (err.response?.status === 401) {
        setLoginError('Usuario o contraseña incorrectos.');
      } else {
        setLoginError('No se pudo conectar con el servidor de autenticación.');
      }
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    authService.logout();
    setUser(null);
    setTelefonos([]);
    setFeedback('');
    setError('');
  };

  const showToast = (msg) => {
    setFeedback(msg);
    setTimeout(() => {
      setFeedback((curr) => (curr === msg ? '' : curr));
    }, 3000);
  };

  const stats = useMemo(() => {
    return {
      total: telefonos.length,
      activos: telefonos.filter((t) => t.activo).length,
      descuentos: telefonos.filter((t) => Number(t.descuento) > 0).length,
      agotados: telefonos.filter((t) => Number(t.stock) === 0).length,
    };
  }, [telefonos]);

  const filteredTelefonos = useMemo(() => {
    const term = search.trim().toLowerCase();
    return telefonos.filter((t) => {
      if (filterMode === 'descuento' && Number(t.descuento) <= 0) return false;
      if (filterMode === 'activos' && !t.activo) return false;
      if (filterMode === 'ocultos' && t.activo) return false;
      if (!term) return true;
      return (
        t.nombre.toLowerCase().includes(term) ||
        t.marca.toLowerCase().includes(term)
      );
    });
  }, [telefonos, search, filterMode]);

  const openCreateModal = () => {
    setEditingId(null);
    setFormData(INITIAL_FORM);
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (phone) => {
    setEditingId(phone.id);
    setFormData({
      nombre: phone.nombre || '',
      marca: phone.marca || '',
      precio: String(phone.precio ?? ''),
      descuento: String(phone.descuento ?? 0),
      stock: String(phone.stock ?? 0),
      imagen_url: phone.imagen_url || '',
      descripcion: phone.descripcion || '',
      activo: Boolean(phone.activo),
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setFormError('');
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleUnauthorizedError = (err) => {
    if (err.response?.status === 401) {
      authService.logout();
      setUser(null);
      setIsModalOpen(false);
      setLoginError('Tu sesión expiró. Inicia sesión nuevamente.');
      return true;
    }
    return false;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const precioNum = Number(formData.precio);
    const descuentoNum = Number(formData.descuento || 0);
    const stockNum = Number(formData.stock || 0);

    if (!formData.nombre.trim() || !formData.marca.trim()) {
      setFormError('Nombre y marca son obligatorios.');
      return;
    }
    if (Number.isNaN(precioNum) || precioNum <= 0) {
      setFormError('El precio debe ser mayor a 0.');
      return;
    }
    if (Number.isNaN(descuentoNum) || descuentoNum < 0 || descuentoNum > 90) {
      setFormError('El descuento debe estar entre 0% y 90%.');
      return;
    }
    if (Number.isNaN(stockNum) || stockNum < 0) {
      setFormError('El stock no puede ser negativo.');
      return;
    }

    const payload = {
      nombre: formData.nombre.trim(),
      marca: formData.marca.trim(),
      precio: precioNum.toFixed(2),
      descuento: Math.round(descuentoNum),
      stock: Math.round(stockNum),
      imagen_url: formData.imagen_url.trim() || null,
      descripcion: formData.descripcion.trim(),
      activo: formData.activo,
    };

    try {
      setSaving(true);
      if (editingId) {
        const updated = await telefonoService.update(editingId, payload);
        setTelefonos((prev) => prev.map((t) => (t.id === editingId ? updated : t)));
        showToast(`"${updated.nombre}" actualizado correctamente.`);
      } else {
        const created = await telefonoService.create(payload);
        setTelefonos((prev) => [created, ...prev]);
        showToast(`"${created.nombre}" agregado a PhoneNow.`);
      }
      closeModal();
    } catch (err) {
      if (handleUnauthorizedError(err)) return;
      const apiErr = err.response?.data;
      if (apiErr && typeof apiErr === 'object') {
        const firstMsg = Object.values(apiErr).flat()[0];
        setFormError(String(firstMsg || 'Error al guardar el teléfono.'));
      } else {
        setFormError('Error al guardar el teléfono.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleQuickDiscount = async (phone, newDiscount) => {
    try {
      const updated = await telefonoService.patch(phone.id, {
        descuento: Number(newDiscount),
      });
      setTelefonos((prev) => prev.map((t) => (t.id === phone.id ? updated : t)));
      showToast(
        Number(newDiscount) > 0
          ? `Descuento del ${newDiscount}% aplicado a "${phone.nombre}".`
          : `Descuento retirado de "${phone.nombre}".`
      );
    } catch (err) {
      if (!handleUnauthorizedError(err)) {
        setError('No se pudo actualizar el descuento.');
      }
    }
  };

  const handleToggleActive = async (phone) => {
    try {
      const updated = await telefonoService.patch(phone.id, {
        activo: !phone.activo,
      });
      setTelefonos((prev) => prev.map((t) => (t.id === phone.id ? updated : t)));
      showToast(
        updated.activo
          ? `"${phone.nombre}" ahora es visible en la tienda.`
          : `"${phone.nombre}" ocultado de la tienda.`
      );
    } catch (err) {
      if (!handleUnauthorizedError(err)) {
        setError('No se pudo cambiar el estado del producto.');
      }
    }
  };

  const handleDelete = async (id) => {
    try {
      await telefonoService.remove(id);
      setTelefonos((prev) => prev.filter((t) => t.id !== id));
      setConfirmDeleteId(null);
      showToast('Teléfono eliminado del catálogo.');
    } catch (err) {
      if (!handleUnauthorizedError(err)) {
        setError('No se pudo eliminar el teléfono.');
      }
    }
  };

  if (authChecking) {
    return (
      <main className="container page">
        <div className="empty-state">Verificando sesión de administrador...</div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="container page">
        <section className="login-wrap">
          <div className="login-card">
            <span className="hero__eyebrow">Acceso restringido</span>
            <h1>Administración PhoneNow</h1>
            <p className="login-card__subtitle">
              Inicia sesión con tu usuario o superusuario para administrar productos y descuentos.
            </p>

            {loginError && <div className="alert alert--error">{loginError}</div>}

            <form onSubmit={handleLoginSubmit} className="crud-form">
              <label className="form-field">
                <span>Usuario</span>
                <input
                  type="text"
                  name="username"
                  value={loginData.username}
                  onChange={(e) =>
                    setLoginData((prev) => ({ ...prev, username: e.target.value }))
                  }
                  placeholder="Ej: admin"
                  autoComplete="username"
                  required
                />
              </label>

              <label className="form-field">
                <span>Contraseña</span>
                <input
                  type="password"
                  name="password"
                  value={loginData.password}
                  onChange={(e) =>
                    setLoginData((prev) => ({ ...prev, password: e.target.value }))
                  }
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                />
              </label>

              <button
                type="submit"
                className="btn btn--primary login-card__submit"
                disabled={loginLoading}
              >
                {loginLoading ? 'Ingresando...' : 'Iniciar sesión'}
              </button>
            </form>
          </div>
        </section>
      </main>
    );
  }

  const previewFinalPrice = getFinalPrice(formData.precio, formData.descuento);

  return (
    <main className="container page">
      <section className="admin-header">
        <div>
          <span className="hero__eyebrow">Panel de control</span>
          <h1>Administración de PhoneNow</h1>
          <p>Crea, edita, aplica descuentos o elimina teléfonos de tu catálogo.</p>
        </div>
        <div className="admin-header__actions">
          <span className="user-chip">
            {user.is_superuser ? 'Superusuario' : 'Usuario'}: <strong>{user.username}</strong>
          </span>
          <button type="button" className="btn btn--secondary" onClick={handleLogout}>
            Cerrar sesión
          </button>
          <button type="button" className="btn btn--primary" onClick={openCreateModal}>
            + Nuevo teléfono
          </button>
        </div>
      </section>

      <section className="stats-grid">
        <div className="stat-card">
          <span className="stat-card__label">Total teléfonos</span>
          <strong className="stat-card__value">{stats.total}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">Visibles en tienda</span>
          <strong className="stat-card__value">{stats.activos}</strong>
        </div>
        <div className="stat-card stat-card--accent">
          <span className="stat-card__label">En descuento</span>
          <strong className="stat-card__value">{stats.descuentos}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">Sin stock</span>
          <strong className="stat-card__value">{stats.agotados}</strong>
        </div>
      </section>

      {feedback && <div className="alert alert--success">{feedback}</div>}
      {error && (
        <div className="alert alert--error">
          <span>{error}</span>
          <button type="button" className="btn btn--small" onClick={loadTelefonos}>
            Reintentar
          </button>
        </div>
      )}

      <section className="toolbar">
        <div className="search-box">
          <input
            type="search"
            placeholder="Buscar en el inventario por nombre o marca..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Buscar en administración"
          />
        </div>
        <div className="brand-pills">
          {[
            { id: 'todos', label: 'Todos' },
            { id: 'descuento', label: 'En descuento' },
            { id: 'activos', label: 'Activos' },
            { id: 'ocultos', label: 'Ocultos' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              className={`pill ${filterMode === item.id ? 'pill--active' : ''}`}
              onClick={() => setFilterMode(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      {loading ? (
        <div className="empty-state">Cargando inventario...</div>
      ) : filteredTelefonos.length === 0 ? (
        <div className="empty-state">
          <p>No hay teléfonos registrados para esta vista.</p>
          <button type="button" className="btn btn--primary" onClick={openCreateModal}>
            Agregar primer teléfono
          </button>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Producto</th>
                <th>Precio base</th>
                <th>Descuento rápido</th>
                <th>Precio final</th>
                <th>Stock</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredTelefonos.map((phone) => {
                const hasDiscount = Number(phone.descuento) > 0;
                const finalPrice = phone.precio_final ?? getFinalPrice(phone.precio, phone.descuento);
                const discountOptions = QUICK_DISCOUNTS.includes(Number(phone.descuento))
                  ? QUICK_DISCOUNTS
                  : [...QUICK_DISCOUNTS, Number(phone.descuento)].sort((a, b) => a - b);

                return (
                  <tr key={phone.id} className={!phone.activo ? 'row-inactive' : ''}>
                    <td>
                      <div className="table-product">
                        <PhoneImage
                          src={phone.imagen_url}
                          alt={phone.nombre}
                          marca={phone.marca}
                          size="thumb"
                        />
                        <div>
                          <div className="table-product__name">{phone.nombre}</div>
                          <div className="table-product__brand">{phone.marca}</div>
                        </div>
                      </div>
                    </td>
                    <td>{formatPrice(phone.precio)}</td>
                    <td>
                      <select
                        className={`discount-select ${hasDiscount ? 'discount-select--active' : ''}`}
                        value={phone.descuento}
                        onChange={(e) => handleQuickDiscount(phone, e.target.value)}
                        aria-label={`Descuento para ${phone.nombre}`}
                      >
                        {discountOptions.map((pct) => (
                          <option key={pct} value={pct}>
                            {pct === 0 ? 'Sin descuento (0%)' : `-${pct}% OFF`}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <strong className={hasDiscount ? 'price-sale-text' : ''}>
                        {formatPrice(finalPrice)}
                      </strong>
                    </td>
                    <td>
                      <span className={Number(phone.stock) === 0 ? 'text-danger' : ''}>
                        {phone.stock} u.
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`status-toggle ${phone.activo ? 'status-toggle--on' : 'status-toggle--off'}`}
                        onClick={() => handleToggleActive(phone)}
                        title="Clic para mostrar u ocultar en la tienda"
                      >
                        {phone.activo ? 'Activo' : 'Oculto'}
                      </button>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn btn--secondary btn--small"
                          onClick={() => openEditModal(phone)}
                        >
                          Editar
                        </button>
                        {confirmDeleteId === phone.id ? (
                          <div className="confirm-delete">
                            <button
                              type="button"
                              className="btn btn--danger btn--small"
                              onClick={() => handleDelete(phone.id)}
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              className="btn btn--ghost btn--small"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="btn btn--danger-outline btn--small"
                            onClick={() => setConfirmDeleteId(phone.id)}
                          >
                            Eliminar
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {isModalOpen && (
        <div className="modal-backdrop" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="modal__close"
              onClick={closeModal}
              aria-label="Cerrar formulario"
            >
              ×
            </button>
            <h2 className="modal__title">
              {editingId ? 'Editar teléfono' : 'Nuevo teléfono'}
            </h2>

            {formError && <div className="alert alert--error">{formError}</div>}

            <form onSubmit={handleSubmit} className="crud-form">
              <div className="form-row">
                <label className="form-field">
                  <span>Nombre *</span>
                  <input
                    type="text"
                    name="nombre"
                    value={formData.nombre}
                    onChange={handleChange}
                    placeholder="Ej: iPhone 15 Pro"
                    required
                  />
                </label>

                <label className="form-field">
                  <span>Marca *</span>
                  <input
                    type="text"
                    name="marca"
                    value={formData.marca}
                    onChange={handleChange}
                    placeholder="Ej: Apple"
                    required
                  />
                </label>
              </div>

              <div className="form-row form-row--three">
                <label className="form-field">
                  <span>Precio ($) *</span>
                  <input
                    type="number"
                    name="precio"
                    step="0.01"
                    min="0.01"
                    value={formData.precio}
                    onChange={handleChange}
                    placeholder="999.00"
                    required
                  />
                </label>

                <label className="form-field">
                  <span>Descuento (%)</span>
                  <input
                    type="number"
                    name="descuento"
                    min="0"
                    max="90"
                    value={formData.descuento}
                    onChange={handleChange}
                    placeholder="0"
                  />
                </label>

                <label className="form-field">
                  <span>Stock *</span>
                  <input
                    type="number"
                    name="stock"
                    min="0"
                    value={formData.stock}
                    onChange={handleChange}
                    required
                  />
                </label>
              </div>

              {Number(formData.precio) > 0 && (
                <div className="price-preview">
                  <span>Vista previa del precio en tienda:</span>
                  {Number(formData.descuento) > 0 ? (
                    <span>
                      <del>{formatPrice(formData.precio)}</del>{' '}
                      <strong>{formatPrice(previewFinalPrice)}</strong> (-{formData.descuento}%)
                    </span>
                  ) : (
                    <strong>{formatPrice(formData.precio)}</strong>
                  )}
                </div>
              )}

              <label className="form-field">
                <span>URL de imagen (opcional)</span>
                <input
                  type="url"
                  name="imagen_url"
                  value={formData.imagen_url}
                  onChange={handleChange}
                  placeholder="https://ejemplo.com/telefono.jpg"
                />
              </label>

              <label className="form-field">
                <span>Descripción</span>
                <textarea
                  name="descripcion"
                  rows="3"
                  value={formData.descripcion}
                  onChange={handleChange}
                  placeholder="Pantalla, cámara, almacenamiento..."
                />
              </label>

              <label className="form-checkbox">
                <input
                  type="checkbox"
                  name="activo"
                  checked={formData.activo}
                  onChange={handleChange}
                />
                <span>Mostrar producto activo en la vista de tienda</span>
              </label>

              <div className="form-actions">
                <button type="button" className="btn btn--secondary" onClick={closeModal}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn--primary" disabled={saving}>
                  {saving ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Crear teléfono'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

export default AdminPage;
