import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownAZ,
  ArrowUpZA,
  Eye,
  EyeOff,
  LogOut,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import LoginPage from './components/LoginPage';
import LandCard from './components/LandCard';
import LandFormModal from './components/LandFormModal';
import LandDetailModal from './components/LandDetailModal';
import ShareModal from './components/ShareModal';
import ChatBot from './components/ChatBot';
import {
  deleteLand,
  getLandsForUser,
  getSession,
  logoutUser,
  saveLand,
} from './utils/storage';

export default function App() {
  const [user, setUser] = useState(() => getSession());
  const [lands, setLands] = useState([]);
  const [loading, setLoading] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState('asc'); // 'asc' = A-Z by default on open!
  const [statusFilter, setStatusFilter] = useState('All'); // All | Starred | Available | On Hold | Sold
  const [globalHidePrices, setGlobalHidePrices] = useState(false);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingLand, setEditingLand] = useState(null);
  const [viewingLand, setViewingLand] = useState(null);
  const [sharingLand, setSharingLand] = useState(null);

  useEffect(() => {
    if (!user) {
      setLands([]);
      return;
    }
    let active = true;
    setLoading(true);
    getLandsForUser(user.id)
      .then((data) => {
        if (active) setLands(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const filteredAndSortedLands = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = lands.filter((item) => {
      if (statusFilter === 'Starred' && !item.starred) return false;
      if (
        statusFilter !== 'All' &&
        statusFilter !== 'Starred' &&
        (item.status || 'Available') !== statusFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        (item.name || '').toLowerCase().includes(q) ||
        (item.address || '').toLowerCase().includes(q) ||
        (item.ownerName || '').toLowerCase().includes(q) ||
        (item.contactNumber || '').toLowerCase().includes(q) ||
        (item.landmarkName || '').toLowerCase().includes(q) ||
        (item.area || '').toLowerCase().includes(q) ||
        (item.notes || '').toLowerCase().includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      const cmp = (a.name || '').localeCompare(b.name || '', undefined, {
        sensitivity: 'base',
      });
      return sortOrder === 'asc' ? cmp : -cmp;
    });
  }, [lands, searchQuery, sortOrder, statusFilter]);

  const handleToggleStar = async (land) => {
    const updated = { ...land, starred: !land.starred, updatedAt: Date.now() };
    await saveLand(updated);
    setLands((prev) => prev.map((l) => (l.id === land.id ? updated : l)));
  };

  const handleSaveLand = async (record) => {
    await saveLand(record);
    setLands((prev) => {
      const exists = prev.some((l) => l.id === record.id);
      return exists ? prev.map((l) => (l.id === record.id ? record : l)) : [...prev, record];
    });
    if (viewingLand?.id === record.id) {
      setViewingLand(record);
    }
    setFormModalOpen(false);
    setEditingLand(null);
  };

  const handleDeleteLand = async (id) => {
    await deleteLand(id);
    setLands((prev) => prev.filter((l) => l.id !== id));
    setViewingLand(null);
  };

  const handleLogout = () => {
    logoutUser();
    setUser(null);
  };

  if (!user) {
    return <LoginPage onAuthSuccess={(session) => setUser(session)} />;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-icon">
              <MapPin size={20} />
            </div>
            <div className="brand-text">
              <h1>Nilam</h1>
              <span>Welcome, {user.name}</span>
            </div>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className={`icon-pill-btn ${globalHidePrices ? 'active-privacy' : ''}`}
              onClick={() => setGlobalHidePrices((v) => !v)}
              title={globalHidePrices ? 'Show all prices' : 'Mask all prices on screen'}
            >
              {globalHidePrices ? <EyeOff size={15} /> : <Eye size={15} />}
              <span className="hide-xs">{globalHidePrices ? 'Prices Hidden' : 'Hide Prices'}</span>
            </button>

            <button
              type="button"
              className="icon-pill-btn"
              onClick={handleLogout}
              title="Sign out"
            >
              <LogOut size={15} />
              <span className="hide-xs">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        {/* Search & Alphabetical Sort Toolbar */}
        <div className="toolbar">
          <div className="search-box">
            <Search
              size={18}
              style={{
                position: 'absolute',
                left: 14,
                color: 'var(--text-light)',
                pointerEvents: 'none',
              }}
            />
            <input
              type="text"
              placeholder="Search lands by name, address, or landmark..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="search-clear"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <button
            type="button"
            className="sort-pill"
            onClick={() => setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'))}
            title="Toggle alphabetical sort"
          >
            {sortOrder === 'asc' ? <ArrowDownAZ size={18} /> : <ArrowUpZA size={18} />}
            <span>{sortOrder === 'asc' ? 'A → Z' : 'Z → A'}</span>
          </button>
        </div>

        <div className="filter-chips">
          {['All', 'Starred', 'Available', 'On Hold', 'Sold'].map((chip) => (
            <button
              key={chip}
              type="button"
              className={`filter-chip ${statusFilter === chip ? 'active' : ''}`}
              onClick={() => setStatusFilter(chip)}
            >
              {chip === 'Starred' ? '★ Starred' : chip}
            </button>
          ))}
        </div>

        <div className="stats-strip">
          <span>
            Showing <strong>{filteredAndSortedLands.length}</strong>{' '}
            {filteredAndSortedLands.length === 1 ? 'land' : 'lands'}
            {searchQuery ? ` matching "${searchQuery}"` : ' • Sorted alphabetically'}
          </span>
          <span className="privacy-notice">
            <ShieldCheck size={14} />
            Only you see prices • Never shared
          </span>
        </div>

        {loading ? (
          <div className="empty-state">
            <p>Loading your land vault...</p>
          </div>
        ) : filteredAndSortedLands.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <MapPin size={28} />
            </div>
            <h3>{searchQuery ? 'No matching lands found' : 'Your Nilam vault is empty'}</h3>
            <p>
              {searchQuery
                ? 'Try searching with a different site name, street, or landmark.'
                : 'Add your first land with photos, address, landmark photo, and your private price.'}
            </p>
            {!searchQuery && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setEditingLand(null);
                  setFormModalOpen(true);
                }}
              >
                <Plus size={18} />
                Add First Land
              </button>
            )}
          </div>
        ) : (
          <div className="land-grid">
            {filteredAndSortedLands.map((land) => (
              <LandCard
                key={land.id}
                land={land}
                globalHidePrices={globalHidePrices}
                onView={(l) => setViewingLand(l)}
                onEdit={(l) => {
                  setEditingLand(l);
                  setFormModalOpen(true);
                }}
                onShare={(l) => setSharingLand(l)}
                onToggleStar={handleToggleStar}
              />
            ))}
          </div>
        )}
      </main>

      <button
        type="button"
        className="fab-add"
        onClick={() => {
          setEditingLand(null);
          setFormModalOpen(true);
        }}
      >
        <Plus size={20} />
        Add Land
      </button>

      {formModalOpen && (
        <LandFormModal
          initialLand={editingLand}
          userId={user.id}
          onClose={() => {
            setFormModalOpen(false);
            setEditingLand(null);
          }}
          onSave={handleSaveLand}
        />
      )}

      {viewingLand && (
        <LandDetailModal
          land={viewingLand}
          globalHidePrices={globalHidePrices}
          onClose={() => setViewingLand(null)}
          onEdit={(l) => {
            setViewingLand(null);
            setEditingLand(l);
            setFormModalOpen(true);
          }}
          onDelete={handleDeleteLand}
          onShare={(l) => {
            setSharingLand(l);
          }}
        />
      )}

      {sharingLand && (
        <ShareModal land={sharingLand} onClose={() => setSharingLand(null)} />
      )}

      <ChatBot
        lands={lands}
        globalHidePrices={globalHidePrices}
        onOpenLand={(l) => setViewingLand(l)}
        onShareLand={(l) => setSharingLand(l)}
      />
    </div>
  );
}
