import React, { useRef, useState } from 'react';
import { Camera, ImagePlus, Lock, MapPin, Phone, Trash2, User, X } from 'lucide-react';
import { compressImage } from '../utils/storage';

export default function LandFormModal({ initialLand, userId, onClose, onSave }) {
  const isEditing = Boolean(initialLand);

  const [name, setName] = useState(initialLand?.name || '');
  const [address, setAddress] = useState(initialLand?.address || '');
  const [ownerName, setOwnerName] = useState(initialLand?.ownerName || '');
  const [contactNumber, setContactNumber] = useState(initialLand?.contactNumber || '');
  const [mapsLink, setMapsLink] = useState(initialLand?.mapsLink || '');
  const [area, setArea] = useState(initialLand?.area || '');
  const [status, setStatus] = useState(initialLand?.status || 'Available');
  const [starred] = useState(Boolean(initialLand?.starred));
  const [price, setPrice] = useState(initialLand?.price || '');
  const [landmarkName, setLandmarkName] = useState(initialLand?.landmarkName || '');
  const [landmarkImage, setLandmarkImage] = useState(initialLand?.landmarkImage || '');
  const [images, setImages] = useState(initialLand?.images || []);
  const [notes, setNotes] = useState(initialLand?.notes || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const landImagesInputRef = useRef(null);
  const landmarkInputRef = useRef(null);

  const handleLandImagesUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    try {
      const compressed = await Promise.all(files.map((f) => compressImage(f, 1200, 0.8)));
      setImages((prev) => [...prev, ...compressed]);
    } catch {
      setError('Could not process one of the selected images.');
    }
    e.target.value = '';
  };

  const handleLandmarkImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImage(file, 1000, 0.8);
      setLandmarkImage(compressed);
    } catch {
      setError('Could not process landmark image.');
    }
    e.target.value = '';
  };

  const removeLandImage = (index) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Please enter the land name (used for alphabetical sorting).');
      return;
    }
    if (!address.trim()) {
      setError('Please enter the land address.');
      return;
    }

    setSaving(true);
    try {
      const now = Date.now();
      const landRecord = {
        id: initialLand?.id || `land-${now}-${Math.random().toString(36).slice(2, 7)}`,
        userId,
        name: name.trim(),
        address: address.trim(),
        ownerName: ownerName.trim(),
        contactNumber: contactNumber.trim(),
        mapsLink: mapsLink.trim(),
        area: area.trim(),
        status,
        starred,
        price: price.trim(),
        landmarkName: landmarkName.trim(),
        landmarkImage,
        images,
        notes: notes.trim(),
        createdAt: initialLand?.createdAt || now,
        updatedAt: now,
      };
      await onSave(landRecord);
    } catch (err) {
      setError(err.message || 'Failed to save land details.');
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{isEditing ? 'Edit Land Details' : 'Add New Land'}</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', flex: 1 }}>
          <div className="modal-body">
            {error && <div className="error-banner">{error}</div>}

            <div className="form-group">
              <label className="form-label" htmlFor="land-name">
                <span>Land Name *</span>
                <span className="form-hint">Sorted A–Z automatically</span>
              </label>
              <input
                id="land-name"
                type="text"
                className="form-input"
                placeholder="e.g. Kakkanad Corner Plot"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            {/* Land Images */}
            <div className="form-group">
              <label className="form-label">
                <span>Land Images</span>
                <span className="form-hint">{images.length} added</span>
              </label>
              <div
                className="upload-zone"
                onClick={() => landImagesInputRef.current?.click()}
              >
                <ImagePlus size={24} color="var(--primary)" />
                <span>Tap to upload land photos</span>
                <small>Add multiple photos of the plot, road frontage, or boundary</small>
                <input
                  ref={landImagesInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={handleLandImagesUpload}
                />
              </div>

              {images.length > 0 && (
                <div className="image-preview-grid">
                  {images.map((src, idx) => (
                    <div key={idx} className="image-preview-item">
                      <img src={src} alt={`Land ${idx + 1}`} />
                      <button
                        type="button"
                        className="remove-img-btn"
                        onClick={() => removeLandImage(idx)}
                        aria-label="Remove image"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Address */}
            <div className="form-group">
              <label className="form-label" htmlFor="land-address">
                <span>Site Address *</span>
              </label>
              <textarea
                id="land-address"
                className="form-textarea"
                placeholder="Plot / Survey No., Street, Locality, City, PIN"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="land-area">
                  Area / Size
                </label>
                <input
                  id="land-area"
                  type="text"
                  className="form-input"
                  placeholder="e.g. 10 Cents / 2400 sq.ft"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="land-status">
                  Site Status
                </label>
                <select
                  id="land-status"
                  className="form-select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="Available">Available</option>
                  <option value="On Hold">On Hold</option>
                  <option value="Sold">Sold</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="land-maps">
                Google Maps Link
              </label>
              <div className="input-wrap">
                <MapPin size={15} className="input-icon" />
                <input
                  id="land-maps"
                  type="url"
                  className="form-input with-icon"
                  placeholder="https://maps.google.com/..."
                  value={mapsLink}
                  onChange={(e) => setMapsLink(e.target.value)}
                />
              </div>
            </div>

            {/* Landmark Name & Image */}
            <div className="form-group">
              <label className="form-label" htmlFor="landmark-name">
                <span>Nearby Landmark &amp; Landmark Image</span>
                <span className="form-hint">Helps buyers spot the turning</span>
              </label>
              <input
                id="landmark-name"
                type="text"
                className="form-input"
                placeholder="e.g. Opposite Metro Pillar 412 / Near St. Mary Church"
                value={landmarkName}
                onChange={(e) => setLandmarkName(e.target.value)}
                style={{ marginBottom: 10 }}
              />

              {landmarkImage ? (
                <div className="landmark-card" style={{ justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <img src={landmarkImage} alt="Landmark preview" />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>Landmark image ready</div>
                      <button
                        type="button"
                        style={{
                          fontSize: '0.8rem',
                          color: 'var(--primary)',
                          fontWeight: 600,
                          marginTop: 4,
                        }}
                        onClick={() => landmarkInputRef.current?.click()}
                      >
                        Replace image
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => setLandmarkImage('')}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ) : (
                <div
                  className="upload-zone"
                  style={{ padding: 14 }}
                  onClick={() => landmarkInputRef.current?.click()}
                >
                  <Camera size={20} color="var(--accent-hover)" />
                  <span style={{ color: 'var(--accent-hover)' }}>Add Landmark Photo</span>
                  <small>Photo of nearby junction, arch, shop, or sign</small>
                </div>
              )}
              <input
                ref={landmarkInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={handleLandmarkImageUpload}
              />
            </div>

            {/* Private Owner Details (Name, Contact, Price — Never Shared) */}
            <div
              className="form-group"
              style={{
                background: 'var(--private-soft)',
                padding: 14,
                borderRadius: 'var(--radius-sm)',
                border: '1px dashed #CBD5E1',
              }}
            >
              <div
                className="form-label"
                style={{ marginBottom: 12, color: 'var(--private-bg)' }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Lock size={14} />
                  Private Owner Details (Only You See This)
                </span>
                <span className="form-hint">Never shared</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
                <div>
                  <label className="form-label" htmlFor="land-owner-name">
                    Owner Name
                  </label>
                  <div className="input-wrap">
                    <User size={15} className="input-icon" />
                    <input
                      id="land-owner-name"
                      type="text"
                      className="form-input with-icon"
                      placeholder="e.g. Rajesh Menon"
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="form-label" htmlFor="land-contact">
                    Contact Number
                  </label>
                  <div className="input-wrap">
                    <Phone size={15} className="input-icon" />
                    <input
                      id="land-contact"
                      type="tel"
                      className="form-input with-icon"
                      placeholder="+91 98765 43210"
                      value={contactNumber}
                      onChange={(e) => setContactNumber(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <label className="form-label" htmlFor="land-price">
                Private Price
              </label>
              <input
                id="land-price"
                type="text"
                className="form-input"
                placeholder="e.g. ₹ 45,00,000 or ₹ 4.5L / cent"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </div>

            {/* Notes */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="land-notes">
                Additional Site Notes
              </label>
              <textarea
                id="land-notes"
                className="form-textarea"
                placeholder="Road width, facing, water/electricity availability..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Save Land'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
