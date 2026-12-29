import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileImage,
  MessageCircle,
  Share2,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  buildShareText,
  generateSiteCardPng,
  getShareFiles,
  nativeShareLand,
} from '../utils/share';

export default function ShareModal({ land, onClose }) {
  const [copied, setCopied] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [selectedLandImgs, setSelectedLandImgs] = useState(() =>
    (land?.images || []).map((_, idx) => idx)
  );
  const [includeLandmark, setIncludeLandmark] = useState(Boolean(land?.landmarkImage));
  const [busy, setBusy] = useState(false);

  if (!land) return null;

  const shareText = buildShareText(land);
  const landImages = land.images || [];
  const selectedCount =
    selectedLandImgs.length + (includeLandmark && land.landmarkImage ? 1 : 0);

  const toggleLandImg = (idx) => {
    setSelectedLandImgs((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setStatusMsg('Could not copy automatically. Please select and copy the text above.');
    }
  };

  const handleWhatsApp = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleNativeShare = async () => {
    setStatusMsg('');
    setBusy(true);
    try {
      const res = await nativeShareLand(land, selectedLandImgs, includeLandmark);
      if (!res.supported) {
        setStatusMsg(
          'Your current browser link (non-HTTPS) blocks direct file sharing. Tap "Save All Photos" or "Download Site Card" below, then attach in WhatsApp!'
        );
      } else if (!res.withFiles && selectedCount > 0) {
        setStatusMsg(
          'Text shared! This browser did not allow attaching files directly—use "Save All Photos" to attach images.'
        );
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        setStatusMsg('Share cancelled or blocked. Use "Save All Photos" + "WhatsApp Text" below.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadImages = async () => {
    setBusy(true);
    try {
      const files = await getShareFiles(land, selectedLandImgs, includeLandmark);
      files.forEach((file) => {
        const url = URL.createObjectURL(file);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      });
      setStatusMsg(`Saved ${files.length} JPEG photo(s) ready to send on WhatsApp!`);
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadSiteCard = async () => {
    setBusy(true);
    try {
      const cardFile = await generateSiteCardPng(land);
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [cardFile] })) {
        await navigator.share({
          title: land.name,
          text: shareText,
          files: [cardFile],
        });
      } else {
        const url = URL.createObjectURL(cardFile);
        const a = document.createElement('a');
        a.href = url;
        a.download = cardFile.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        setStatusMsg('Site Card image saved! You can send this single image + details on WhatsApp.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 540 }}>
        <div className="modal-header">
          <h2>Share Site Details &amp; Photos</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          <div className="share-shield-banner">
            <ShieldCheck size={18} />
            <span>Owner details (name, contact &amp; price) are private and will NOT be shared.</span>
          </div>

          <div className="detail-section-title">Message Preview</div>
          <div className="share-preview-box">{shareText}</div>

          {(landImages.length > 0 || land.landmarkImage) && (
            <div style={{ marginBottom: 16 }}>
              <div className="detail-section-title">
                Select Photos to Include ({selectedCount} selected)
              </div>
              <div style={{ display: 'flex', gap: 10, overflowX: 'auto', padding: '4px 2px 6px' }}>
                {landImages.map((src, i) => {
                  const active = selectedLandImgs.includes(i);
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => toggleLandImg(i)}
                      style={{
                        position: 'relative',
                        flexShrink: 0,
                        borderRadius: 12,
                        padding: 0,
                        border: active ? '2.5px solid var(--primary)' : '2px solid var(--border)',
                        opacity: active ? 1 : 0.45,
                      }}
                    >
                      <img
                        src={src}
                        alt={`Land ${i + 1}`}
                        style={{
                          width: 68,
                          height: 68,
                          borderRadius: 9,
                          objectFit: 'cover',
                        }}
                      />
                      {active && (
                        <span
                          style={{
                            position: 'absolute',
                            top: 4,
                            right: 4,
                            width: 18,
                            height: 18,
                            borderRadius: '50%',
                            background: 'var(--primary)',
                            color: '#fff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Check size={11} />
                        </span>
                      )}
                    </button>
                  );
                })}

                {land.landmarkImage && (
                  <button
                    type="button"
                    onClick={() => setIncludeLandmark((v) => !v)}
                    style={{
                      position: 'relative',
                      flexShrink: 0,
                      borderRadius: 12,
                      padding: 0,
                      border: includeLandmark
                        ? '2.5px solid var(--accent)'
                        : '2px solid var(--border)',
                      opacity: includeLandmark ? 1 : 0.45,
                    }}
                  >
                    <img
                      src={land.landmarkImage}
                      alt="Landmark"
                      style={{
                        width: 68,
                        height: 68,
                        borderRadius: 9,
                        objectFit: 'cover',
                      }}
                    />
                    <span
                      style={{
                        position: 'absolute',
                        bottom: 3,
                        left: 3,
                        right: 3,
                        background: 'rgba(0,0,0,0.72)',
                        color: '#fff',
                        fontSize: '0.62rem',
                        textAlign: 'center',
                        borderRadius: 4,
                        padding: '1px 2px',
                      }}
                    >
                      Landmark
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}

          {statusMsg && (
            <div
              style={{
                fontSize: '0.82rem',
                color: 'var(--primary)',
                background: 'var(--primary-soft)',
                padding: '9px 12px',
                borderRadius: 10,
                marginBottom: 14,
              }}
            >
              {statusMsg}
            </div>
          )}

          <div className="share-actions-grid">
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleNativeShare}
              disabled={busy}
            >
              <Share2 size={16} />
              Share Photos + Details
            </button>

            <button
              type="button"
              className="btn btn-accent"
              onClick={handleDownloadSiteCard}
              disabled={busy}
            >
              <FileImage size={16} />
              Site Brochure Card
            </button>

            <button
              type="button"
              className="btn"
              style={{ background: '#16A34A', color: '#FFFFFF', boxShadow: '0 4px 0 #166534' }}
              onClick={handleWhatsApp}
            >
              <MessageCircle size={16} />
              WhatsApp Text
            </button>

            <button type="button" className="btn btn-outline" onClick={handleCopy}>
              {copied ? <Check size={16} color="var(--primary)" /> : <Copy size={16} />}
              {copied ? 'Copied Details!' : 'Copy Details'}
            </button>
          </div>

          {selectedCount > 0 && (
            <button
              type="button"
              className="btn btn-soft btn-full"
              style={{ marginTop: 10 }}
              onClick={handleDownloadImages}
              disabled={busy}
            >
              <Download size={16} />
              Save Selected Photos as JPG ({selectedCount})
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
