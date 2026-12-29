import React, { useRef, useState } from 'react';
import { Eye, EyeOff, Image as ImageIcon, Lock, MapPin, Pencil, Phone, Share2, Star, User } from 'lucide-react';

export default function LandCard({ land, globalHidePrices, onView, onEdit, onShare, onToggleStar }) {
  const [localReveal, setLocalReveal] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  const cardRef = useRef(null);

  const isPriceVisible = !globalHidePrices || localReveal;
  const coverImg = land.images && land.images.length > 0 ? land.images[0] : null;
  const initialLetter = (land.name || '?').trim().charAt(0).toUpperCase();

  const updateTilt = (clientX, clientY) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (clientX - rect.left) / rect.width;
    const y = (clientY - rect.top) / rect.height;
    const ry = (x - 0.5) * 10; // max +/- 5 deg
    const rx = (0.5 - y) * 10;
    setTilt({ rx, ry, gx: x * 100, gy: y * 100, active: true });
  };

  const resetTilt = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  };

  return (
    <div className="land-card-perspective">
      <article
        ref={cardRef}
        className={`land-card ${tilt.active ? 'is-tilting' : ''}`}
        onMouseMove={(e) => updateTilt(e.clientX, e.clientY)}
        onMouseLeave={resetTilt}
        onTouchMove={(e) => {
          if (e.touches[0]) updateTilt(e.touches[0].clientX, e.touches[0].clientY);
        }}
        onTouchEnd={resetTilt}
        style={{
          transform: tilt.active
            ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-4px) scale(1.01)`
            : 'rotateX(0deg) rotateY(0deg) translateY(0) scale(1)',
        }}
      >
        <div
          className="card-glare"
          style={{
            background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.28) 0%, transparent 55%)`,
          }}
        />

        <div className="land-card-media" onClick={() => onView(land)}>
          {coverImg ? (
            <img src={coverImg} alt={land.name} loading="lazy" />
          ) : (
            <div className="media-placeholder">
              <ImageIcon size={28} />
              <span>No land photo</span>
            </div>
          )}

          <span className="alpha-badge" title={`Sorted under ${initialLetter}`}>
            {initialLetter}
          </span>

          <button
            type="button"
            className={`star-card-btn ${land.starred ? 'starred' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              onToggleStar(land);
            }}
            aria-label={land.starred ? 'Remove from starred' : 'Star this land'}
            title={land.starred ? 'Starred site' : 'Star this site'}
          >
            <Star size={16} fill={land.starred ? '#F59E0B' : 'none'} />
          </button>

          {land.images && land.images.length > 0 && (
            <span className="photo-count-badge">
              <ImageIcon size={12} />
              {land.images.length} {land.images.length === 1 ? 'photo' : 'photos'}
            </span>
          )}

          {land.landmarkImage && (
            <div className="landmark-thumb-chip" title={land.landmarkName || 'Landmark'}>
              <img src={land.landmarkImage} alt="Landmark" />
              <span>{land.landmarkName || 'Landmark'}</span>
            </div>
          )}
        </div>

        <div className="land-card-body">
          <div className="land-title-row" onClick={() => onView(land)}>
            <h3 className="land-title">{land.name}</h3>
            <div style={{ display: 'flex', gap: 5, alignItems: 'center', flexShrink: 0 }}>
              {land.status && (
                <span
                  className={`status-badge ${
                    land.status === 'Sold'
                      ? 'status-sold'
                      : land.status === 'On Hold'
                      ? 'status-hold'
                      : 'status-available'
                  }`}
                >
                  {land.status}
                </span>
              )}
              {land.area && <span className="area-tag">{land.area}</span>}
            </div>
          </div>

          <div className="land-address">
            <MapPin size={15} />
            <span>{land.address}</span>
          </div>

          {land.landmarkName && !land.landmarkImage && (
            <div style={{ fontSize: '0.8rem', color: 'var(--accent-hover)', fontWeight: 600 }}>
              Landmark: {land.landmarkName}
            </div>
          )}

          <div className="private-price-box" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <div className="private-price-left">
                <span className="private-label">
                  <Lock size={11} />
                  Owner Only • Never Shared
                </span>
                <span className="private-value">
                  {land.price ? (isPriceVisible ? land.price : '• • • • • •') : 'Price not set'}
                </span>
              </div>
              {globalHidePrices && (
                <button
                  type="button"
                  className="price-eye-btn"
                  onClick={() => setLocalReveal((v) => !v)}
                  aria-label={localReveal ? 'Hide owner details' : 'Reveal owner details'}
                  title={localReveal ? 'Hide owner details' : 'Reveal owner details'}
                >
                  {localReveal ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              )}
            </div>

            {(land.ownerName || land.contactNumber) && (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: '6px 12px',
                  fontSize: '0.79rem',
                  color: '#334155',
                  paddingTop: 5,
                  borderTop: '1px solid rgba(203, 213, 225, 0.7)',
                }}
              >
                {land.ownerName && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
                    <User size={12} />
                    {isPriceVisible ? land.ownerName : '• • • • •'}
                  </span>
                )}
                {land.contactNumber && (
                  <a
                    href={`tel:${land.contactNumber}`}
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontWeight: 600,
                      color: 'var(--primary)',
                      textDecoration: 'none',
                    }}
                  >
                    <Phone size={12} />
                    {isPriceVisible ? land.contactNumber : '• • • • • •'}
                  </a>
                )}
              </div>
            )}
          </div>

          <div className="land-card-actions">
            <button type="button" className="btn btn-primary btn-sm" onClick={() => onShare(land)}>
              <Share2 size={15} />
              Share Site Details
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onEdit(land)}
              title="Edit land details"
            >
              <Pencil size={15} />
              Edit
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}
