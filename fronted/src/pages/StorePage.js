import React, { useState, useEffect, useMemo } from 'react';
import { telefonoService } from '../services/api';
import { formatPrice, getFinalPrice } from '../utils/format';
import PhoneImage from '../components/PhoneImage';

function StorePage() {
  const [telefonos, setTelefonos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('Todas');
  const [onlyDiscounts, setOnlyDiscounts] = useState(false);
  const [selectedPhone, setSelectedPhone] = useState(null);

  const loadTelefonos = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await telefonoService.list({ activo: true });
      setTelefonos(data);
    } catch (err) {
      setError('No se pudo conectar con la tienda. Verifica que el servidor esté encendido.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTelefonos();
  }, []);

  const brands = useMemo(() => {
    const unique = Array.from(new Set(telefonos.map((t) => t.marca).filter(Boolean)));
    return ['Todas', ...unique.sort((a, b) => a.localeCompare(b))];
  }, [telefonos]);

  const discountCount = useMemo(
    () => telefonos.filter((t) => Number(t.descuento) > 0).length,
    [telefonos]
  );

  const filteredTelefonos = useMemo(() => {
    const term = search.trim().toLowerCase();
    return telefonos.filter((t) => {
      if (selectedBrand !== 'Todas' && t.marca !== selectedBrand) return false;
      if (onlyDiscounts && Number(t.descuento) <= 0) return false;
      if (!term) return true;
      return (
        t.nombre.toLowerCase().includes(term) ||
        t.marca.toLowerCase().includes(term) ||
        (t.descripcion || '').toLowerCase().includes(term)
      );
    });
  }, [telefonos, search, selectedBrand, onlyDiscounts]);

  return (
    <main className="container page">
      <section className="hero">
        <div className="hero__content">
          <span className="hero__eyebrow">Catálogo oficial</span>
          <h1>Encuentra tu próximo smartphone en PhoneNow</h1>
          <p>
            Equipos originales, stock actualizado y ofertas especiales seleccionadas para ti.
          </p>
        </div>
        {discountCount > 0 && (
          <button
            type="button"
            className={`hero__promo ${onlyDiscounts ? 'hero__promo--active' : ''}`}
            onClick={() => setOnlyDiscounts((prev) => !prev)}
          >
            <span className="hero__promo-badge">OFERTAS</span>
            <span>
              {onlyDiscounts
                ? 'Viendo solo descuentos (clic para ver todos)'
                : `${discountCount} ${discountCount === 1 ? 'teléfono' : 'teléfonos'} en descuento`}
            </span>
          </button>
        )}
      </section>

      <section className="toolbar">
        <div className="search-box">
          <input
            type="search"
            placeholder="Buscar por modelo, marca o característica..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Buscar teléfonos"
          />
        </div>

        <div className="toolbar__filters">
          <div className="brand-pills" role="group" aria-label="Filtrar por marca">
            {brands.map((brand) => (
              <button
                key={brand}
                type="button"
                className={`pill ${selectedBrand === brand ? 'pill--active' : ''}`}
                onClick={() => setSelectedBrand(brand)}
              >
                {brand}
              </button>
            ))}
          </div>

          <label className="checkbox-pill">
            <input
              type="checkbox"
              checked={onlyDiscounts}
              onChange={(e) => setOnlyDiscounts(e.target.checked)}
            />
            <span>Solo en descuento</span>
          </label>
        </div>
      </section>

      {error && (
        <div className="alert alert--error">
          <span>{error}</span>
          <button type="button" className="btn btn--small" onClick={loadTelefonos}>
            Reintentar
          </button>
        </div>
      )}

      {loading ? (
        <div className="empty-state">Cargando catálogo de teléfonos...</div>
      ) : filteredTelefonos.length === 0 ? (
        <div className="empty-state">
          <p>No hay teléfonos que coincidan con tu búsqueda.</p>
          {(search || selectedBrand !== 'Todas' || onlyDiscounts) && (
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => {
                setSearch('');
                setSelectedBrand('Todas');
                setOnlyDiscounts(false);
              }}
            >
              Limpiar filtros
            </button>
          )}
        </div>
      ) : (
        <section className="product-grid">
          {filteredTelefonos.map((phone) => {
            const hasDiscount = Number(phone.descuento) > 0;
            const finalPrice = phone.precio_final ?? getFinalPrice(phone.precio, phone.descuento);
            const inStock = Number(phone.stock) > 0;

            return (
              <article key={phone.id} className="product-card">
                <div className="product-card__media">
                  {hasDiscount && (
                    <span className="badge badge--discount">-{phone.descuento}%</span>
                  )}
                  <span className={`badge badge--stock ${inStock ? 'badge--in-stock' : 'badge--out-stock'}`}>
                    {inStock ? `${phone.stock} disp.` : 'Agotado'}
                  </span>
                  <PhoneImage src={phone.imagen_url} alt={phone.nombre} marca={phone.marca} />
                </div>

                <div className="product-card__body">
                  <span className="product-card__brand">{phone.marca}</span>
                  <h2 className="product-card__title">{phone.nombre}</h2>
                  <p className="product-card__desc">
                    {phone.descripcion || 'Smartphone disponible en PhoneNow.'}
                  </p>
                </div>

                <div className="product-card__footer">
                  <div className="price-block">
                    {hasDiscount ? (
                      <>
                        <span className="price-old">{formatPrice(phone.precio)}</span>
                        <span className="price-current price-current--sale">
                          {formatPrice(finalPrice)}
                        </span>
                      </>
                    ) : (
                      <span className="price-current">{formatPrice(phone.precio)}</span>
                    )}
                  </div>

                  <button
                    type="button"
                    className="btn btn--primary btn--small"
                    onClick={() => setSelectedPhone(phone)}
                  >
                    Ver detalle
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {selectedPhone && (
        <div className="modal-backdrop" onClick={() => setSelectedPhone(null)}>
          <div className="modal modal--detail" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="modal__close"
              onClick={() => setSelectedPhone(null)}
              aria-label="Cerrar detalle"
            >
              ×
            </button>
            <div className="detail-layout">
              <div className="detail-layout__media">
                <PhoneImage
                  src={selectedPhone.imagen_url}
                  alt={selectedPhone.nombre}
                  marca={selectedPhone.marca}
                />
              </div>
              <div className="detail-layout__info">
                <span className="product-card__brand">{selectedPhone.marca}</span>
                <h2>{selectedPhone.nombre}</h2>
                <p className="detail-layout__desc">
                  {selectedPhone.descripcion || 'Sin descripción adicional.'}
                </p>

                <div className="detail-layout__price">
                  {Number(selectedPhone.descuento) > 0 ? (
                    <>
                      <span className="badge badge--discount">-{selectedPhone.descuento}% OFF</span>
                      <div>
                        <span className="price-old">{formatPrice(selectedPhone.precio)}</span>
                        <div className="price-current price-current--sale">
                          {formatPrice(
                            selectedPhone.precio_final ??
                              getFinalPrice(selectedPhone.precio, selectedPhone.descuento)
                          )}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="price-current">{formatPrice(selectedPhone.precio)}</div>
                  )}
                </div>

                <div className="detail-layout__meta">
                  <span>
                    Disponibilidad:{' '}
                    <strong>
                      {Number(selectedPhone.stock) > 0
                        ? `${selectedPhone.stock} unidades en stock`
                        : 'Agotado temporalmente'}
                    </strong>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default StorePage;
