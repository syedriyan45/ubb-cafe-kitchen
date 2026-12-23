// KITCHEN data layer — staff login, all orders, status, menu prices/stock.
// This file is NOT included in the customer website.
const KITCHEN_PIN = '1234'; // staff PIN — change this PIN before sharing
const CAFE_EMAIL = 'urbanbrewnbakes@gmail.com'; // cafe contact / Firebase project account
// ==================== FIREBASE CONFIG + DATA LAYER ====================
// 1. Firebase Console -> Project settings -> Your apps -> Web app -> copy the config below.
// 2. Enable Firestore Database and Authentication (Email/Password).
// 3. Create a staff user (Authentication -> Users -> Add user) for the kitchen login.
// 4. Paste firestore.rules into Firestore -> Rules and publish.
// Firebase project account: urbanbrewnbakes@gmail.com — paste config from Firebase Console here.
// Until you fill this in, orders are saved in this browser only (localStorage).
const FIREBASE_CONFIG = {
  apiKey: 'YOUR_API_KEY',
  authDomain: 'YOUR_PROJECT_ID.firebaseapp.com',
  projectId: 'YOUR_PROJECT_ID',
  storageBucket: 'YOUR_PROJECT_ID.appspot.com',
  messagingSenderId: 'YOUR_SENDER_ID',
  appId: 'YOUR_APP_ID'
};

const FIREBASE_READY = typeof firebase !== 'undefined' && FIREBASE_CONFIG.apiKey !== 'YOUR_API_KEY' && FIREBASE_CONFIG.projectId !== 'YOUR_PROJECT_ID';
const LS_ORDERS = 'ubb_orders_v2';
const LS_STATUS = 'ubb_status_v2';
const LS_MENU = 'ubb_menu_v2';
const LS_REWARDS_CONFIG = 'ubb_rewards_config';
const LS_REWARD_CLAIMS = 'ubb_reward_claims';
const LS_REWARD_MANUAL = 'ubb_reward_manual_stamps';
// Rewards stamp card defaults — staff edit these in Kitchen -> Rewards.
// Customer identity is the mobile number only (no OTP).
const DEFAULT_REWARDS_CONFIG = {
  enabled: true, stampsRequired: 5, expiryDays: 30,
  rewardText: 'FREE COFFEE OF YOUR CHOICE', minOrderAmount: 0
};
function normalizePhone(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.startsWith('91') && d.length === 12) d = d.slice(2);
  else if (d.startsWith('0') && d.length === 11) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : '';
}
function cleanRewardsConfig(raw) {
  const c = { ...DEFAULT_REWARDS_CONFIG, ...(raw || {}) };
  c.enabled = c.enabled !== false;
  c.stampsRequired = Math.max(1, Math.min(50, Math.round(Number(c.stampsRequired) || 5)));
  c.expiryDays = Math.max(1, Math.min(3650, Math.round(Number(c.expiryDays) || 30)));
  c.minOrderAmount = Math.max(0, Number(c.minOrderAmount) || 0);
  c.rewardText = String(c.rewardText || DEFAULT_REWARDS_CONFIG.rewardText).trim() || DEFAULT_REWARDS_CONFIG.rewardText;
  return c;
}

function applyOverrides(map) {
  return DEFAULT_MENU_ITEMS.map(m => map[m.id]
    ? { ...m, price: Number(map[m.id].price), available: map[m.id].available !== false }
    : m);
}
const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || JSON.stringify(d)); } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const hhmm = ms => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const DB = {
  cloud: false,
  fs: null,
  auth: null,

  init() {
    if (!FIREBASE_READY) return;
    firebase.initializeApp(FIREBASE_CONFIG);
    this.fs = firebase.firestore();
    this.auth = firebase.auth ? firebase.auth() : null;
    this.cloud = true;
  }
,

  onMenu(cb) {
    if (this.cloud) {
      return this.fs.collection('menu_overrides').onSnapshot(snap => {
        const map = {};
        snap.forEach(d => { map[d.id] = d.data(); });
        cb(applyOverrides(map));
      }, err => console.error('menu listener', err));
    }
    const push = () => cb(applyOverrides(lsGet(LS_MENU, {})));
    window.addEventListener('storage', e => { if (e.key === LS_MENU) push(); });
    push();
  }
,

  onAuth(cb) {
    if (this.cloud) return this.auth.onAuthStateChanged(u => cb(u ? { email: u.email } : null));
    // Kitchen is locked behind a staff PIN (change KITCHEN_PIN at top of this file).
    cb(sessionStorage.getItem('ubb_kitchen_staff') === '1' ? { email: 'Kitchen Staff' } : null);
  },
  signIn(email, password) {
    if (this.cloud) return this.auth.signInWithEmailAndPassword(email, password);
    const pin = (password || email || '').trim();
    if (pin === KITCHEN_PIN) { sessionStorage.setItem('ubb_kitchen_staff','1'); return Promise.resolve(); }
    return Promise.reject(new Error('Wrong kitchen PIN'));
  },
  signOut() {
    sessionStorage.removeItem('ubb_kitchen_staff');
    return this.cloud ? this.auth.signOut() : Promise.resolve();
  },

  onOrders(cb) {
    if (this.cloud) {
      return this.fs.collection('orders').orderBy('createdAt', 'desc').onSnapshot(snap => {
        cb(snap.docs.map(d => {
          const x = d.data();
          const ms = x.createdAt ? x.createdAt.toMillis() : Date.now();
          return { id: d.id, table: x.table, customerName: x.customerName, phone: x.phone,
            phoneNorm: x.phoneNorm || normalizePhone(x.phone), notes: x.notes || '',
            items: x.items || [], subtotal: x.subtotal, tax: x.tax, taxRate: x.taxRate,
            total: Number(x.total || 0), status: x.status, source: x.source || 'customer',
            paymentStatus: x.paymentStatus || 'unpaid', paymentMethod: x.paymentMethod || '',
            editedAtMs: x.editedAtMs || null, editedPaymentPending: !!x.editedPaymentPending,
            tokenNo: x.tokenNo, createdAtMs: ms, time: hhmm(ms) };
        }));
      }, err => console.error('orders listener', err));
    }
    const push = () => cb(lsGet(LS_ORDERS, []).map(o => ({ ...o, time: hhmm(o.createdAtMs) })));
    window.addEventListener('storage', e => { if (e.key === LS_ORDERS) push(); });
    push();
    window.addEventListener('ubb-local-change', push);
  }
,

  async setStatus(id, status) {
    if (this.cloud) {
      const batch = this.fs.batch();
      batch.update(this.fs.collection('orders').doc(id), { status });
      batch.update(this.fs.collection('order_status').doc(id), { status });
      await batch.commit();
      return;
    }
    lsSet(LS_ORDERS, lsGet(LS_ORDERS, []).map(o => o.id === id ? { ...o, status } : o));
    lsSet(LS_STATUS, lsGet(LS_STATUS, []).map(o => o.id === id ? { ...o, status } : o));
    window.dispatchEvent(new Event('ubb-local-change'));
  },

  // Mark an order paid (Cash/UPI) or back to unpaid — Orders Management modal.
  async setPayment(id, paymentStatus, paymentMethod) {
    const editedPaymentPending = paymentStatus === 'paid' ? false : undefined;
    if (this.cloud) {
      const patch = { paymentStatus, paymentMethod: paymentMethod || '' };
      if (editedPaymentPending !== undefined) patch.editedPaymentPending = editedPaymentPending;
      const ref = this.fs.collection('orders').doc(id);
      const snap = await ref.get();
      const x = snap.exists ? snap.data() : {};
      const batch = this.fs.batch();
      batch.update(ref, patch);
      const stampRef = this.fs.collection('reward_stamps').doc(id);
      const phoneNorm = x.phoneNorm || normalizePhone(x.phone);
      if (paymentStatus === 'paid' && phoneNorm) {
        batch.set(stampRef, { phone: phoneNorm, orderId: id, table: x.table || '',
          total: Number(x.total || 0), paymentMethod: paymentMethod || '',
          tokenNo: x.tokenNo || null,
          createdAt: x.createdAt || firebase.firestore.FieldValue.serverTimestamp() });
      } else {
        batch.delete(stampRef);
      }
      await batch.commit();
      return;
    }
    lsSet(LS_ORDERS, lsGet(LS_ORDERS, []).map(o =>
      o.id === id ? { ...o, paymentStatus, paymentMethod: paymentMethod || '',
        ...(editedPaymentPending !== undefined ? { editedPaymentPending } : {}) } : o));
    window.dispatchEvent(new Event('ubb-local-change'));
  },

  // Staff Edit Order: customer told staff verbally ("make coffee, water
  // bottle") instead of ordering by QR. Updates items/table/customer/
  // totals/payment, and the customer-visible status record for table
  // orders (table + items + total), so My Order stays in sync.
  async updateOrder(id, patch) {
    if (this.cloud) {
      const existing = await this.fs.collection('orders').doc(id).get();
      const ex = existing.exists ? existing.data() : {};
      const batch = this.fs.batch();
      batch.update(this.fs.collection('orders').doc(id), {
        table: patch.table, customerName: patch.customerName, notes: patch.notes || '',
        items: patch.items, subtotal: patch.subtotal, tax: patch.tax || 0,
        taxRate: patch.taxRate || 0, total: patch.total,
        paymentStatus: patch.paymentStatus, paymentMethod: patch.paymentMethod || '',
        editedAtMs: patch.editedAtMs, editedPaymentPending: !!patch.editedPaymentPending
      });
      const statusRef = this.fs.collection('order_status').doc(id);
      if (patch.table === 'Takeaway') {
        batch.delete(statusRef);
      } else {
        batch.set(statusRef, {
          table: patch.table, status: patch.status, items: patch.items,
          total: patch.total, editedAtMs: patch.editedAtMs
        }, { merge: true });
      }
      const stampRef = this.fs.collection('reward_stamps').doc(id);
      const phoneNorm = ex.phoneNorm || normalizePhone(ex.phone);
      if (patch.paymentStatus === 'paid' && phoneNorm) {
        batch.set(stampRef, { phone: phoneNorm, orderId: id, table: patch.table,
          total: Number(patch.total || 0), paymentMethod: patch.paymentMethod || '',
          tokenNo: ex.tokenNo || null,
          createdAt: ex.createdAt || firebase.firestore.FieldValue.serverTimestamp() });
      } else {
        batch.delete(stampRef);
      }
      await batch.commit();
      return;
    }
    lsSet(LS_ORDERS, lsGet(LS_ORDERS, []).map(o => o.id === id ? { ...o, ...patch } : o));
    let st = lsGet(LS_STATUS, []);
    if (patch.table === 'Takeaway') {
      st = st.filter(s => s.id !== id);
    } else if (st.some(s => s.id === id)) {
      st = st.map(s => s.id === id
        ? { ...s, table: patch.table, status: patch.status, items: patch.items, total: patch.total }
        : s);
    } else {
      st.unshift({ id, table: patch.table, status: patch.status,
        items: patch.items, total: patch.total, createdAtMs: patch.createdAtMs || Date.now() });
    }
    lsSet(LS_STATUS, st);
    window.dispatchEvent(new Event('ubb-local-change'));
  }
,

  async saveOverride(itemId, price, available) {
    if (this.cloud) {
      await this.fs.collection('menu_overrides').doc(String(itemId)).set({
        price, available, updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      return;
    }
    const map = lsGet(LS_MENU, {});
    map[itemId] = { price, available };
    lsSet(LS_MENU, map);
    window.dispatchEvent(new Event('ubb-local-change'));
  },

  // POS billing: staff creates a takeaway/table order -> appears in Kitchen Display
  async placeStaffOrder(o) {
    const now = Date.now();
    if (this.cloud) {
      const batch = this.fs.batch();
      const ts = firebase.firestore.FieldValue.serverTimestamp();
      batch.set(this.fs.collection('orders').doc(o.id), {
        table: o.table, customerName: o.customerName, phone: o.phone || '',
        phoneNorm: normalizePhone(o.phone), notes: o.notes || '',
        items: o.items, subtotal: o.subtotal, tax: o.tax || 0, taxRate: o.taxRate || 0,
        total: o.total, status: 'received', source: 'pos',
        paymentStatus: o.paymentStatus || 'unpaid', paymentMethod: o.paymentMethod || '', createdAt: ts
      });
      if (o.table !== 'Takeaway') {
        batch.set(this.fs.collection('order_status').doc(o.id), { table: o.table, status: 'received', createdAt: ts });
      }
      if ((o.paymentStatus || 'unpaid') === 'paid' && normalizePhone(o.phone)) {
        batch.set(this.fs.collection('reward_stamps').doc(o.id), {
          phone: normalizePhone(o.phone), orderId: o.id, table: o.table,
          total: Number(o.total || 0), paymentMethod: o.paymentMethod || '',
          tokenNo: null, createdAt: ts });
      }
      await batch.commit();
      return;
    }
    const orders = lsGet(LS_ORDERS, []);
    orders.unshift({ ...o, phoneNorm: normalizePhone(o.phone), status: 'received', createdAtMs: now });
    lsSet(LS_ORDERS, orders);
    if (o.table !== 'Takeaway') {
      const st = lsGet(LS_STATUS, []);
      st.unshift({ id: o.id, table: o.table, status: 'received', createdAtMs: now });
      lsSet(LS_STATUS, st);
    }
    window.dispatchEvent(new Event('ubb-local-change'));
  },

  // ---------- Rewards stamp card (staff side) ----------
  onRewardsConfig(cb) {
    if (this.cloud) {
      return this.fs.collection('rewards').doc('config').onSnapshot(d => {
        cb(cleanRewardsConfig(d.exists ? d.data() : null));
      }, err => console.error('rewards config listener', err));
    }
    const push = () => cb(cleanRewardsConfig(lsGet(LS_REWARDS_CONFIG, null)));
    const onStorage = e => { if (e.key === LS_REWARDS_CONFIG) push(); };
    window.addEventListener('storage', onStorage);
    window.addEventListener('ubb-local-change', push);
    push();
  },

  async saveRewardsConfig(config) {
    const clean = cleanRewardsConfig(config);
    if (this.cloud) {
      await this.fs.collection('rewards').doc('config').set({
        ...clean, updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      return clean;
    }
    lsSet(LS_REWARDS_CONFIG, clean);
    window.dispatchEvent(new Event('ubb-local-change'));
    return clean;
  },

  onRewardClaims(cb) {
    if (this.cloud) {
      return this.fs.collection('reward_claims').onSnapshot(snap => {
        cb(snap.docs.map(d => {
          const x = d.data();
          return { id: d.id, phone: x.phone, rewardText: x.rewardText, stamps: x.stamps,
            status: x.status,
            createdAtMs: x.createdAt ? x.createdAt.toMillis() : Date.now(),
            decidedAtMs: x.decidedAt ? x.decidedAt.toMillis() : null };
        }).sort((a, b) => b.createdAtMs - a.createdAtMs));
      }, err => console.error('reward claims listener', err));
    }
    const push = () => cb(lsGet(LS_REWARD_CLAIMS, []));
    const onStorage = e => { if (e.key === LS_REWARD_CLAIMS) push(); };
    window.addEventListener('storage', onStorage);
    window.addEventListener('ubb-local-change', push);
    push();
  },

  // Approve = reward given at counter; the customer's stamp cycle
  // resets from the approval time. Reject keeps their stamps.
  async setClaimStatus(id, status) {
    if (this.cloud) {
      await this.fs.collection('reward_claims').doc(id).update({
        status, decidedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      return;
    }
    lsSet(LS_REWARD_CLAIMS, lsGet(LS_REWARD_CLAIMS, []).map(c =>
      c.id === id ? { ...c, status, decidedAtMs: Date.now() } : c));
    window.dispatchEvent(new Event('ubb-local-change'));
  },

  onManualStamps(cb) {
    if (this.cloud) {
      return this.fs.collection('reward_manual_stamps').onSnapshot(snap => {
        cb(snap.docs.map(d => {
          const x = d.data();
          return { id: d.id, phone: x.phone, delta: Number(x.delta || 0), note: x.note || '',
            createdAtMs: x.createdAt ? x.createdAt.toMillis() : Date.now() };
        }).sort((a, b) => b.createdAtMs - a.createdAtMs));
      }, err => console.error('manual stamps listener', err));
    }
    const push = () => cb(lsGet(LS_REWARD_MANUAL, []));
    const onStorage = e => { if (e.key === LS_REWARD_MANUAL) push(); };
    window.addEventListener('storage', onStorage);
    window.addEventListener('ubb-local-change', push);
    push();
  },

  async addManualStamp(entry) {
    if (this.cloud) {
      await this.fs.collection('reward_manual_stamps').doc(entry.id).set({
        phone: entry.phone, delta: entry.delta, note: entry.note || '',
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      return;
    }
    const list = lsGet(LS_REWARD_MANUAL, []);
    list.unshift({ ...entry, createdAtMs: Date.now() });
    lsSet(LS_REWARD_MANUAL, list);
    window.dispatchEvent(new Event('ubb-local-change'));
  }

};
