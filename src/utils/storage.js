import { supabase } from './supabase';

// IndexedDB + LocalStorage + Supabase Cloud persistence for Nilam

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

function toAppSession(supaUser) {
  if (!supaUser) return null;
  return {
    id: supaUser.id,
    name: supaUser.user_metadata?.name || supaUser.email?.split('@')[0] || 'Nilam User',
    email: supaUser.email,
  };
}

function saveLocalSession(session, remember = true) {
  if (!session) return;
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
  const store = remember ? localStorage : sessionStorage;
  store.setItem(SESSION_KEY, JSON.stringify(session));
}

export async function refreshCloudSession() {
  try {
    const { data } = await supabase.auth.getSession();
    if (data?.session?.user) {
      const session = toAppSession(data.session.user);
      saveLocalSession(session, true);
      return session;
    }
  } catch {
    // ignore offline errors
  }
  return getSession();
}

export function loginDemoUser() {
  const users = getUsers();
  const demo = users.find((u) => u.email === 'owner@nilam.app');
  const session = {
    id: demo?.id || 'demo-owner',
    name: demo?.name || 'Nilam Owner',
    email: 'owner@nilam.app',
  };
  saveLocalSession(session, true);
  return session;
}

export async function loginUser({ email, password, remember = true }) {
  const normalized = email.trim().toLowerCase();
  if (!normalized.includes('@')) throw new Error('Please enter a valid email.');
  if (!password) throw new Error('Please enter your password.');

  if (normalized === 'owner@nilam.app') {
    const users = getUsers();
    const user = users.find((u) => u.email === normalized);
    if (!user || !matchesPassword(user, password)) {
      throw new Error('Incorrect password for demo account.');
    }
    const session = { id: user.id, name: user.name, email: user.email };
    saveLocalSession(session, remember);
    return session;
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalized,
    password,
  });

  if (error) {
    const msg = error.message || 'Sign in failed.';
    if (msg.toLowerCase().includes('email not confirmed')) {
      throw new Error('Email not confirmed yet. Please check your inbox for the confirmation email.');
    }
    if (msg.toLowerCase().includes('invalid login credentials')) {
      throw new Error('Invalid email or password. Use "Forgot password?" to reset via Email OTP.');
    }
    throw new Error(msg);
  }

  const session = toAppSession(data.user);
  saveLocalSession(session, remember);
  return session;
}

export async function registerUser({ name, email, password }) {
  const normalized = email.trim().toLowerCase();
  if (!name.trim()) throw new Error('Please enter your name.');
  if (!normalized.includes('@')) throw new Error('Please enter a valid email.');
  if (password.length < 6) throw new Error('Password must be at least 6 characters.');

  const { data, error } = await supabase.auth.signUp({
    email: normalized,
    password,
    options: {
      data: { name: name.trim() },
    },
  });

  if (error) {
    throw new Error(error.message || 'Could not create account.');
  }

  if (!data.session) {
    return { pendingConfirmation: true, email: normalized };
  }

  const session = toAppSession(data.user);
  saveLocalSession(session, true);
  return { pendingConfirmation: false, session };
}

export async function sendPasswordResetOtp(email) {
  const normalized = email.trim().toLowerCase();
  if (!normalized.includes('@')) throw new Error('Please enter a valid email.');

  const { error } = await supabase.auth.resetPasswordForEmail(normalized);
  if (error) {
    throw new Error(error.message || 'Could not send OTP email.');
  }
  return true;
}

export async function verifyResetOtpAndSetPassword({ email, otp, newPassword }) {
  const normalized = email.trim().toLowerCase();
  const token = (otp || '').trim();
  if (!normalized.includes('@')) throw new Error('Please enter a valid email.');
  if (!token) throw new Error('Please enter the OTP code from your email.');
  if (!newPassword || newPassword.length < 6) {
    throw new Error('New password must be at least 6 characters.');
  }

  const { data, error } = await supabase.auth.verifyOtp({
    email: normalized,
    token,
    type: 'recovery',
  });

  if (error) {
    throw new Error(error.message || 'Invalid or expired OTP code.');
  }

  const { data: updated, error: updateErr } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (updateErr) {
    throw new Error(updateErr.message || 'Could not update password.');
  }

  const session = toAppSession(updated?.user || data?.user);
  saveLocalSession(session, true);
  return session;
}

export async function logoutUser() {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
  try {
    await supabase.auth.signOut();
  } catch {
    // ignore offline signOut
  }
}

function mapRowToLand(row) {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name || '',
    address: row.address || '',
    ownerName: row.owner_name || '',
    contactNumber: row.contact_number || '',
    mapsLink: row.maps_link || '',
    area: row.area || '',
    status: row.status || 'Available',
    starred: Boolean(row.starred),
    price: row.price || '',
    landmarkName: row.landmark_name || '',
    landmarkImage: row.landmark_image || '',
    images: Array.isArray(row.images) ? row.images : [],
    notes: row.notes || '',
    createdAt: row.created_at || Date.now(),
    updatedAt: row.updated_at || Date.now(),
  };
}

function mapLandToRow(land) {
  return {
    id: land.id,
    user_id: land.userId,
    name: land.name || '',
    address: land.address || '',
    owner_name: land.ownerName || '',
    contact_number: land.contactNumber || '',
    maps_link: land.mapsLink || '',
    area: land.area || '',
    status: land.status || 'Available',
    starred: Boolean(land.starred),
    price: land.price || '',
    landmark_name: land.landmarkName || '',
    landmark_image: land.landmarkImage || '',
    images: Array.isArray(land.images) ? land.images : [],
    notes: land.notes || '',
    created_at: land.createdAt || Date.now(),
    updated_at: land.updatedAt || Date.now(),
  };
}

async function putLandLocal(land) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_LANDS, 'readwrite');
    tx.objectStore(STORE_LANDS).put(land);
    tx.oncomplete = () => resolve(land);
    tx.onerror = () => reject(tx.error);
  });
}

// --- Land CRUD ---
export async function getLandsForUser(userId) {
  if (userId && userId !== 'demo-owner') {
    try {
      const { data, error } = await supabase
        .from('lands')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (!error && Array.isArray(data)) {
        const mapped = data.map(mapRowToLand);
        for (const item of mapped) {
          await putLandLocal(item);
        }
        return mapped;
      }
    } catch {
      // Fallback to local IndexedDB when offline or table not yet created
    }
  }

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
  await putLandLocal(land);
  if (land.userId && land.userId !== 'demo-owner') {
    try {
      await supabase.from('lands').upsert(mapLandToRow(land), { onConflict: 'id' });
    } catch {
      // Keep local copy if offline or cloud table not created yet
    }
  }
  return land;
}

export async function deleteLand(id) {
  const db = await openDB();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_LANDS, 'readwrite');
    tx.objectStore(STORE_LANDS).delete(id);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
  try {
    await supabase.from('lands').delete().eq('id', id);
  } catch {
    // ignore offline delete error
  }
  return true;
}
