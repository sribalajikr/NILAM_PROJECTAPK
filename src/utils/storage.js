// IndexedDB + LocalStorage persistence for Nilam

const DB_NAME = 'nilam_vault_db';
const DB_VERSION = 1;
const STORE_LANDS = 'lands';

const USERS_KEY = 'nilam_users_v1';
const SESSION_KEY = 'nilam_session_v1';
const SEEDED_KEY = 'nilam_seeded_v1';

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_LANDS)) {
        const store = db.createObjectStore(STORE_LANDS, { keyPath: 'id' });
        store.createIndex('userId', 'userId', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

// Compress uploaded image files so multiple land & landmark photos store cleanly
export function compressImage(file, maxWidth = 1200, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = event.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// Generate clean illustrative SVG data URLs for initial sample lands
function makeSampleArt(title, bg1, bg2, accent) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg1}"/>
        <stop offset="100%" stop-color="${bg2}"/>
      </linearGradient>
    </defs>
    <rect width="800" height="500" fill="url(#g)"/>
    <circle cx="650" cy="110" r="55" fill="${accent}" opacity="0.85"/>
    <path d="M0 360 Q200 260 420 350 T800 320 L800 500 L0 500 Z" fill="#312E81" opacity="0.45"/>
    <path d="M0 410 Q260 330 520 400 T800 380 L800 500 L0 500 Z" fill="#1E1B4B" opacity="0.7"/>
    <text x="40" y="455" fill="#FFFFFF" font-family="sans-serif" font-size="26" font-weight="700" opacity="0.9">${title}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// --- Auth Functions ---
function getUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    // Ensure demo account always exists
    if (!list.some((u) => u.email === 'owner@nilam.app')) {
      list.push({
        id: 'demo-owner',
        name: 'Nilam Owner',
        email: 'owner@nilam.app',
        passwordHash: btoa('nilam123'),
      });
      localStorage.setItem(USERS_KEY, JSON.stringify(list));
    }
    return list;
  } catch {
    return [];
  }
}

export function getSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function encodePassword(password) {
  try {
    const bytes = new TextEncoder().encode(password);
    let bin = '';
    bytes.forEach((b) => {
      bin += String.fromCharCode(b);
    });
    return btoa(bin);
  } catch {
    return btoa(unescape(encodeURIComponent(password)));
  }
}

function matchesPassword(user, password) {
  if (user.passwordHash === encodePassword(password)) return true;
  try {
    return user.passwordHash === btoa(password);
  } catch {
    return false;
  }
}

export function loginUser({ email, password, remember = true }) {
  const users = getUsers();
  const normalized = email.trim().toLowerCase();
  const user = users.find((u) => u.email === normalized);
  if (!user) {
    throw new Error(
      'No account found for this email on this device. Tap "Create Account" to register it, or use Demo Account.'
    );
  }
  if (!matchesPassword(user, password)) {
    throw new Error('Incorrect password for this account.');
  }
  const session = { id: user.id, name: user.name, email: user.email };
  const store = remember ? localStorage : sessionStorage;
  store.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export function registerUser({ name, email, password }) {
  const users = getUsers();
  const normalized = email.trim().toLowerCase();
  if (!name.trim()) throw new Error('Please enter your name.');
  if (!normalized.includes('@')) throw new Error('Please enter a valid email.');
  if (password.length < 4) throw new Error('Password must be at least 4 characters.');
  if (users.some((u) => u.email === normalized)) {
    throw new Error('An account with this email already exists.');
  }
  const newUser = {
    id: `user-${Date.now()}`,
    name: name.trim(),
    email: normalized,
    passwordHash: encodePassword(password),
  };
  users.push(newUser);
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
  const session = { id: newUser.id, name: newUser.name, email: newUser.email };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export function resetPassword({ email, newPassword }) {
  const users = getUsers();
  const normalized = email.trim().toLowerCase();
  if (!normalized.includes('@')) throw new Error('Please enter a valid email.');
  if (!newPassword || newPassword.length < 4) {
    throw new Error('New password must be at least 4 characters.');
  }
  const idx = users.findIndex((u) => u.email === normalized);
  if (idx === -1) {
    throw new Error('No account found for this email on this device.');
  }
  users[idx] = { ...users[idx], passwordHash: encodePassword(newPassword) };
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
  const session = { id: users[idx].id, name: users[idx].name, email: users[idx].email };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export function logoutUser() {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
}

// --- Land CRUD ---
export async function getLandsForUser(userId) {
  const db = await openDB();
  const lands = await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_LANDS, 'readonly');
    const index = tx.objectStore(STORE_LANDS).index('userId');
    const req = index.getAll(userId);
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });

  // Seed sample lands once for the demo account so the user sees how Nilam works immediately
  const seededKey = `${SEEDED_KEY}_${userId}`;
  if (lands.length === 0 && userId === 'demo-owner' && !localStorage.getItem(seededKey)) {
    const samples = [
      {
        id: 'land-sample-1',
        userId,
        name: 'Aluva Riverside Plot',
        address: 'Plot 14, River View Road, Aluva East, Ernakulam, Kerala 683101',
        ownerName: 'Rajesh Menon',
        contactNumber: '+91 98765 43210',
        mapsLink: 'https://maps.google.com/?q=Aluva+Kerala',
        area: '12 Cents',
        status: 'Available',
        starred: true,
        price: '₹ 54,00,000',
        landmarkName: 'Opposite St. Xavier Church Arch',
        landmarkImage: makeSampleArt('Landmark: Church Arch', '#D97706', '#92400E', '#F7F8FC'),
        images: [
          makeSampleArt('Aluva Riverside Plot', '#4F46E5', '#312E81', '#F59E0B'),
          makeSampleArt('Road Frontage View', '#6366F1', '#312E81', '#F7F8FC'),
        ],
        notes: 'East facing, 20ft tarred road access, residential & villa suitable.',
        createdAt: Date.now() - 300000,
        updatedAt: Date.now() - 300000,
      },
      {
        id: 'land-sample-2',
        userId,
        name: 'Greenwood Corner Site',
        address: 'Survey 218/4, Greenwood Avenue, Kakkanad, Kochi 682030',
        mapsLink: 'https://maps.google.com/?q=Kakkanad+Kochi',
        area: '8.5 Cents',
        status: 'Available',
        starred: false,
        price: '₹ 72,00,000',
        landmarkName: '200m from Infopark South Gate',
        landmarkImage: makeSampleArt('Landmark: Infopark Gate', '#4338CA', '#1E1B4B', '#FBBF24'),
        images: [makeSampleArt('Greenwood Corner Site', '#4F46E5', '#1E1B4B', '#F59E0B')],
        notes: 'Two-side road corner plot, clear title, immediate registration.',
        createdAt: Date.now() - 200000,
        updatedAt: Date.now() - 200000,
      },
      {
        id: 'land-sample-3',
        userId,
        name: 'Sunrise Valley Acre',
        address: 'Hilltop Estate Road, Munnar Bypass, Idukki 685612',
        mapsLink: 'https://maps.google.com/?q=Munnar+Kerala',
        area: '1.2 Acres',
        status: 'On Hold',
        starred: false,
        price: '₹ 1,15,00,000',
        landmarkName: 'Next to Tea Museum Junction',
        landmarkImage: makeSampleArt('Landmark: Tea Junction', '#B45309', '#78350F', '#FDE68A'),
        images: [makeSampleArt('Sunrise Valley Acre', '#3730A3', '#1E1B4B', '#FBBF24')],
        notes: 'Scenic valley view, ideal for resort or boutique homestay.',
        createdAt: Date.now() - 100000,
        updatedAt: Date.now() - 100000,
      },
    ];
    for (const item of samples) {
      await saveLand(item);
    }
    localStorage.setItem(seededKey, '1');
    return samples;
  }

  return lands;
}

export async function saveLand(land) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_LANDS, 'readwrite');
    tx.objectStore(STORE_LANDS).put(land);
    tx.oncomplete = () => resolve(land);
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteLand(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_LANDS, 'readwrite');
    tx.objectStore(STORE_LANDS).delete(id);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}
