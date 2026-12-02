export function formatPrice(value) {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(num);
}

export function getFinalPrice(precio, descuento = 0) {
  const base = Number(precio) || 0;
  const pct = Number(descuento) || 0;
  if (pct <= 0) return base;
  return Number((base * ((100 - pct) / 100)).toFixed(2));
}
