import React, { useState, useEffect } from 'react';

function PhoneImage({ src, alt, marca, size = 'card' }) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (src && !hasError) {
    return (
      <img
        src={src}
        alt={alt}
        className={`phone-img phone-img--${size}`}
        onError={() => setHasError(true)}
      />
    );
  }

  return (
    <div className={`phone-placeholder phone-placeholder--${size}`} aria-label={alt}>
      <svg
        viewBox="0 0 64 96"
        className="phone-placeholder__svg"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect x="8" y="4" width="48" height="88" rx="9" fill="#0f172a" stroke="#334155" strokeWidth="2.5" />
        <rect x="13" y="12" width="38" height="68" rx="4" fill="#1e293b" />
        <rect x="25" y="7" width="14" height="2.5" rx="1.25" fill="#475569" />
        <circle cx="32" cy="86" r="2.5" fill="#475569" />
        <path
          d="M22 38L32 28L42 38M25 50H39"
          stroke="#38bdf8"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {size === 'card' && marca && (
        <span className="phone-placeholder__brand">{marca}</span>
      )}
    </div>
  );
}

export default PhoneImage;
