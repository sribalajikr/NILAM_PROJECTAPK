import React, { useState } from 'react';
import {
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  MapPin,
  Pencil,
  Phone,
  Share2,
  ShieldCheck,
  Trash2,
  User,
  X,
} from 'lucide-react';

export default function LandDetailModal({
  land,
  globalHidePrices,
  onClose,
  onEdit,
  onDelete,
  onShare,
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [localReveal, setLocalReveal] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!land) return null;

  const images = land.images || [];
  const currentImg = images[activeIdx] || images[0] || null;
  const isPriceVisible = !globalHidePrices || localReveal;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>{land.name}</h2>
            {land.area && (
              <span className="area-tag" style={{ marginTop: 4, display: 'inline-block' }}>
                {land.area}
              </span>
            )}
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          {images.length > 0 && (
            <div className="detail-gallery">
              <img src={currentImg} alt={land.name} className="detail-main-img" />
              {images.length > 1 && (
                <div className="detail-thumbs">
                  {images.map((src, idx) => (
                    <img
                      key={idx}
                      src={src}
                      alt={`${land.name} ${idx + 1}`}
                      className={`detail-thumb ${idx === activeIdx ? 'active' : ''}`}
                      onClick={() => setActiveIdx(idx)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Private Owner-Only Details (Price, Owner Name, Contact) */}
          <div className="detail-section">
            <div
              className="private-price-box"
              style={{ padding: '12px 14px', flexDirection: 'column', alignItems: 'stretch', gap: 10 }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <div className="private-price-left">
                  <span className="private-label">
                    <Lock size={12} />
                    Private Owner Details (Visible Only to You)
                  </span>
                  <span className="private-value" style={{ fontSize: '1.15rem' }}>
                    {land.price ? (isPriceVisible ? land.price : '• • • • • •') : 'No price added'}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {globalHidePrices && (
                    <button
                      type="button"
                      className="price-eye-btn"
                      onClick={() => setLocalReveal((v) => !v)}
                    >
                      {localReveal ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  )}
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 600,
                      color: 'var(--primary)',
                      background: 'var(--primary-soft)',
                      padding: '4px 8px',
                      borderRadius: 6,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <ShieldCheck size={12} />
                    Excluded on Share
                  </span>
                </div>
              </div>

              {(land.ownerName || land.contactNumber) && (
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '8px 16px',
                    paddingTop: 8,
                    borderTop: '1px solid rgba(203, 213, 225, 0.8)',
                    fontSize: '0.9rem',
                    color: '#1E293B',
                  }}
                >
                  {land.ownerName && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                      <User size={15} color="#475569" />
                      {isPriceVisible ? land.ownerName : '• • • • •'}
                    </span>
                  )}
                  {land.contactNumber && (
                    <a
                      href={`tel:${land.contactNumber}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        fontWeight: 600,
                        color: 'var(--primary)',
                        textDecoration: 'none',
                      }}
                    >
                      <Phone size={15} />
                      {isPriceVisible ? land.contactNumber : '• • • • • •'}
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Address */}
          <div className="detail-section">
            <div className="detail-section-title">Site Address</div>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: '0.95rem' }}>
              <MapPin size={18} color="var(--primary)" style={{ marginTop: 2, flexShrink: 0 }} />
              <div>
                <p>{land.address}</p>
                {land.mapsLink && (
                  <a
                    href={land.mapsLink}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      marginTop: 6,
                      fontSize: '0.84rem',
                      fontWeight: 600,
                      color: 'var(--primary)',
                      textDecoration: 'none',
                    }}
                  >
                    Open in Google Maps <ExternalLink size={13} />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Landmark */}
          {(land.landmarkName || land.landmarkImage) && (
            <div className="detail-section">
              <div className="detail-section-title">Nearby Landmark</div>
              <div className="landmark-card">
                {land.landmarkImage && <img src={land.landmarkImage} alt="Landmark" />}
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#6E4210' }}>
                    {land.landmarkName || 'Landmark Photo'}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#8F5B1B', marginTop: 2 }}>
                    Included automatically when you share site details
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Notes */}
          {land.notes && (
            <div className="detail-section" style={{ marginBottom: 0 }}>
              <div className="detail-section-title">Additional Notes</div>
              <p style={{ fontSize: '0.92rem', color: 'var(--text-muted)' }}>{land.notes}</p>
            </div>
          )}
        </div>

        <div className="modal-footer" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          {!confirmDelete ? (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 size={15} />
              Delete
            </button>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--danger)', fontWeight: 600 }}>
                Delete this land?
              </span>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => onDelete(land.id)}
              >
                Confirm
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </button>
            </div>
          )}

          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => onEdit(land)}>
              <Pencil size={15} />
              Edit
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => onShare(land)}>
              <Share2 size={15} />
              Share Details
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
