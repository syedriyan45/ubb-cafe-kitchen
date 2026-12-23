// ==================== KITCHEN POS / CAFE MANAGEMENT (staff only) ====================
// Layout like the reference photo: dark sidebar, POS item grid, cart panel on the right.
// Needs: menu-data.js, kitchen-db.js (loaded before this file)
let orders = [];
let knownOrderIds = null;
let section = 'pos';
let omSearch = '';           // Orders Management search text
let omType = 'all';          // 'all' | 'dine-in' | 'takeaway'
let omStatus = 'all';        // 'all' | 'pending' | status | 'unpaid'
let detailOrderId = null;    // order open in the details modal
let editDraft = null;        // staff Edit Order draft (verbal orders)
let editSearch = '';         // menu search inside Edit Order
let waPhoneDraft = '';       // WhatsApp number typed for a walk-in order
let waPhoneOrderId = null;   // order the typed WhatsApp number belongs to
let posCart = {};            // itemId -> qty
let posCat = 'all';
let posSearch = '';
let orderType = 'takeaway';  // 'takeaway' | 'table'
let posTable = '01';
let payStatus = 'unpaid';    // 'unpaid' | 'paid'
let payMethod = 'Cash';      // 'Cash' | 'UPI' (POS payment method)
let taxRate = Number(localStorage.getItem('ubb_tax_rate') || 0);
let soundOn = localStorage.getItem('ubb_sound') !== 'off';

const CAT_LABELS = { snacks:'Snacks', sandwiches:'Sandwich', salad:'Salad', burgers:'Burger', nachos:'Nachos',
  toast:'Toast', shakes:'Shakes', 'coffee-mojitos':'Coffee & Mojitos', wraps:'Wraps', pasta:'Pasta' };
const catLabel = c => CAT_LABELS[c] || c;
const esc = s => String(s ?? '').replace(/[&<>\"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
const money = n => '₹' + Number(n || 0).toFixed(2);
const activeOrders = () => orders.filter(o => o.status !== 'completed');
const isToday = ms => { if (!ms) return false; const d = new Date(ms), n = new Date();
  return d.getDate() === n.getDate() && d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear(); };
const elapsed = ms => { if (!ms) return ''; const m = Math.max(0, Math.floor((Date.now() - ms) / 60000));
  return m < 1 ? 'just now' : m + ' min ago'; };

/* ---- order display helpers (Orders Management) ---- */
const isPaid = o => o.paymentStatus === 'paid';
const orderKind = o => o.table === 'Takeaway' ? 'takeaway' : 'dine-in';
const itemCount = o => (o.items || []).reduce((s, i) => s + Number(i.qty || 0), 0);
const itemsSubtotal = o => (o.items || []).reduce((s, i) => s + Number(i.price || 0) * Number(i.qty || 0), 0);
const orderSubtotal = o => o.subtotal != null ? Number(o.subtotal) : itemsSubtotal(o);
const orderTax = o => o.tax != null ? Number(o.tax) : Math.max(0, Number(o.total || 0) - orderSubtotal(o));
const statusLabel = s => ({ received: 'Received', preparing: 'Preparing', ready: 'Ready', completed: 'Completed' }[s] || s || 'Received');
// #0001-style display number: stored token if present, else chronological rank
// (oldest order = #0001). Internal ids are untouched, so Kitchen Display and
// customer status sync keep working exactly as before.
function displayNoMap() {
  const map = {};
  [...orders].sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0))
    .forEach((o, i) => { map[o.id] = Number(o.tokenNo || o.orderNo || o.token) || (i + 1); });
  return map;
}
const fmtOrderNo = n => '#' + String(n).padStart(4, '0');
function fmtOrderDate(ms) {
  if (!ms) return '—';
  const d = new Date(ms);
  const mon = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getMonth()];
  let h = d.getHours(); const ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12;
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${d.getDate()} ${mon} ${d.getFullYear()}, ${h}:${min} ${ap}`;
}
function paymentCell(o) {
  if (isPaid(o)) return `<b>${esc(o.paymentMethod || 'Paid')}</b><span>Payment received</span>`;
  return `<b>${esc(o.paymentMethod || 'Pay at counter')}</b><span class="pending">Payment pending</span>`;
}
function statusPill(o) {
  const check = o.status === 'completed' ? '<i class="fa-solid fa-circle-check"></i>' : '';
  return `<span class="pill pill-${esc(o.status || 'received')}">${check}${esc(statusLabel(o.status))}</span>`;
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(showToast._t); showToast._t = setTimeout(() => t.classList.remove('show'), 2600);
}
function beep() {
  if (!soundOn) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.frequency.value = 880; g.gain.value = 0.15;
    o.start(); o.stop(ctx.currentTime + 0.25);
  } catch (e) {}
}

/* ---------------- auth ---------------- */
async function doLogin() {
  const email = document.getElementById('loginEmail').value.trim();
  const pass = document.getElementById('loginPass').value;
  const err = document.getElementById('loginError');
  err.textContent = '';
  try { await DB.signIn(email, pass); if (!DB.cloud) showApp({ email: 'Kitchen Staff' }); }
  catch (e) { err.textContent = 'Login failed: ' + (e.code || e.message); }
}
async function doLogout() { await DB.signOut(); if (!DB.cloud) location.reload(); }

function showApp(user) {
  document.getElementById('loginView').classList.toggle('hidden', !!user);
  document.getElementById('app').classList.toggle('hidden', !user);
  if (user) {
    document.getElementById('staffEmail').textContent = user.email;
    startListeners();
    showSection('pos');
  }
}
function startListeners() {
  if (startListeners.done) return;
  startListeners.done = true;
  DB.onMenu(items => { MENU_ITEMS = items; renderPosCats(); renderPosGrid(); renderCart();
    if (!document.activeElement?.id?.startsWith('kPrice_')) renderMenuMgmt(); });
  DB.onRewardsConfig(cfg => { rewardsConfig = cfg; renderRewards(); });
  DB.onRewardClaims(list => { rewardClaims = list; renderRewards(); });
  DB.onManualStamps(list => { manualStamps = list; renderRewards(); });
  DB.onOrders(list => {
    if (knownOrderIds && list.some(o => !knownOrderIds.has(o.id))) { beep(); showToast('🔔 New order received!'); }
    knownOrderIds = new Set(list.map(o => o.id));
    orders = list;
    renderAll();
  });
}

/* ---------------- navigation ---------------- */
function showSection(name) {
  section = name;
  document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.nav === name));
  ['dashboard','pos','orders','rewards','menu','tables','kitchen','reports','settings']
    .forEach(s => document.getElementById('page-' + s).classList.toggle('hidden', s !== name));
  renderAll();
}
function renderAll() {
  const n = activeOrders().length;
  for (const id of ['ordersBadge','kitchenBadge']) {
    const b = document.getElementById(id);
    b.textContent = n; b.classList.toggle('hidden', n === 0);
  }
  renderDashboard(); renderPosGrid(); renderCart(); renderOrders();
  renderTables(); renderKitchen(); renderReports(); renderRewards();
  if (!document.activeElement?.id?.startsWith('kPrice_')) renderMenuMgmt();
}

/* ---------------- POS billing ---------------- */
function renderPosCats() {
  const cats = ['all', ...new Set(MENU_ITEMS.map(i => i.category))];
  document.getElementById('posCats').innerHTML = cats.map(c =>
    `<button class="cat-pill ${c === posCat ? 'active' : ''}" onclick="posCat='${c}';renderPosCats();renderPosGrid()">${c === 'all' ? 'All Items' : esc(catLabel(c))}</button>`).join('');
}
function renderPosGrid() {
  const q = posSearch.trim().toLowerCase();
  const list = MENU_ITEMS.filter(i =>
    (posCat === 'all' || i.category === posCat) &&
    (!q || i.name.toLowerCase().includes(q) || catLabel(i.category).toLowerCase().includes(q)));
  document.getElementById('posGrid').innerHTML = list.length ? list.map(item => {
    const qty = posCart[item.id] || 0;
    return `<div class="pos-card ${item.available ? '' : 'soldout'}">
      <div><span class="diet ${item.type === 'non-veg' ? 'nonveg' : ''}"></span><span class="pos-name">${esc(item.name)}</span></div>
      <div class="pos-cat">${esc(catLabel(item.category))}</div>
      <div class="pos-price">${money(item.price)}</div>
      ${!item.available
        ? `<button class="add-btn" disabled>Sold Out</button>`
        : qty === 0
          ? `<button class="add-btn" onclick="changeQty(${item.id},1)">+ Add</button>`
          : `<div class="qty-row"><button class="qty-btn" onclick="changeQty(${item.id},-1)">−</button>
             <span class="qty-num">${qty}</span>
             <button class="qty-btn" onclick="changeQty(${item.id},1)">+</button></div>`}
    </div>`;
  }).join('') : `<div class="empty-box">No items found.</div>`;
}
function changeQty(id, delta) {
  posCart[id] = Math.max(0, (posCart[id] || 0) + delta);
  if (posCart[id] === 0) delete posCart[id];
  renderPosGrid(); renderCart();
}
function cartEntries() {
  return Object.entries(posCart).map(([id, qty]) => {
    const item = MENU_ITEMS.find(m => m.id === Number(id));
    return item ? { item, qty } : null;
  }).filter(Boolean);
}
function setOrderType(t) {
  orderType = t;
  document.getElementById('typeTakeaway').classList.toggle('active', t === 'takeaway');
  document.getElementById('typeTable').classList.toggle('active', t === 'table');
  document.getElementById('posTableSelect').classList.toggle('hidden', t !== 'table');
  renderCart();
}
function setPayStatus(p) { payStatus = p; renderCart(); }
function setPayMethod(m) { payMethod = m; renderCart(); }
function billTotals() {
  const subtotal = cartEntries().reduce((s, e) => s + e.item.price * e.qty, 0);
  const tax = subtotal * taxRate / 100;
  return { subtotal, tax, total: subtotal + tax };
}
function renderCart() {
  const entries = cartEntries();
  const { subtotal, tax, total } = billTotals();
  const label = orderType === 'table' ? `Place Table ${posTable} Order` : 'Place Takeaway Order';
  document.getElementById('cartBody').innerHTML = `
    ${entries.length === 0
      ? `<div class="cart-empty"><i class="fa-solid fa-cart-shopping"></i><b>Your cart is empty</b><span>Select products to start billing.</span></div>`
      : entries.map(({ item, qty }) => `<div class="cart-line">
          <div class="nm"><b>${esc(item.name)}</b><span>${money(item.price)} each</span></div>
          <div class="mini-qty"><button onclick="changeQty(${item.id},-1)">−</button><b>${qty}</b><button onclick="changeQty(${item.id},1)">+</button></div>
          <div class="amt">${money(item.price * qty)}</div>
        </div>`).join('')}
    <div style="margin-top:14px">
      <div class="bill-row"><span>Subtotal</span><span>${money(subtotal)}</span></div>
      <div class="bill-row"><span>Tax${taxRate ? ` (${taxRate}%)` : ''}</span><span>${money(tax)}</span></div>
      <div class="bill-total"><span>Total Amount</span><span>${money(total)}</span></div>
    </div>
    <div class="pay-label">Payment Status</div>
    <p class="pay-note">${payStatus === 'paid' ? `Paid by ${payMethod} at the counter.` : `Unpaid — collect ${payMethod} payment at the counter.`}</p>
    <div class="pay-row">
      <button class="pay-btn ${payStatus === 'unpaid' ? 'active' : ''}" onclick="setPayStatus('unpaid')">Unpaid</button>
      <button class="pay-btn ${payStatus === 'paid' ? 'active' : ''}" onclick="setPayStatus('paid')">Paid</button>
    </div>
    <div class="pay-label">Payment Method</div>
    <div class="pay-row">
      <button class="pay-btn ${payMethod === 'Cash' ? 'active' : ''}" onclick="setPayMethod('Cash')"><i class="fa-solid fa-money-bill-wave"></i>&nbsp; Cash</button>
      <button class="pay-btn ${payMethod === 'UPI' ? 'active' : ''}" onclick="setPayMethod('UPI')"><i class="fa-solid fa-mobile-screen"></i>&nbsp; UPI</button>
    </div>
    <button class="place-btn" ${entries.length === 0 ? 'disabled' : ''} onclick="placePosOrder(this)">
      <i class="fa-solid fa-receipt"></i>&nbsp; ${label} · ${money(total)}</button>
    <p class="fine">Order goes straight to Kitchen Display. Payment is collected separately — no payment gateway is connected.</p>`;
}
async function placePosOrder(btn) {
  const entries = cartEntries();
  if (!entries.length || btn.disabled) return;
  const { subtotal, tax, total } = billTotals();
  const name = (document.getElementById('posCustomerName').value || '').trim() || 'Walk-in';
  const orderId = `UBB-${Date.now().toString().slice(-6)}`;
  btn.disabled = true;
  try {
    await DB.placeStaffOrder({
      id: orderId,
      table: orderType === 'table' ? posTable : 'Takeaway',
      customerName: name, phone: (document.getElementById('posCustomerPhone')?.value || '').trim(), notes: '',
      items: entries.map(({ item, qty }) => ({ name: item.name, qty, price: item.price })),
      subtotal: Math.round(subtotal * 100) / 100,
      tax: Math.round(tax * 100) / 100, taxRate,
      total: Math.round(total * 100) / 100,
      source: 'pos', paymentStatus: payStatus, paymentMethod: payMethod
    });
    posCart = {}; payStatus = 'unpaid';
    document.getElementById('posCustomerName').value = '';
    const pp = document.getElementById('posCustomerPhone'); if (pp) pp.value = '';
    renderPosGrid(); renderCart();
    showToast(`✅ Order #${orderId} sent to Kitchen Display`);
  } catch (e) {
    console.error(e);
    showToast('Order failed — check Firebase setup & rules');
    btn.disabled = false;
  }
}

/* ---------------- orders + kitchen display ---------------- */
function orderCard(o) {
  const nextBtn = o.status === 'received' ? 'Start Preparing'
    : o.status === 'preparing' ? 'Mark Ready'
    : o.status === 'ready' ? 'Complete Order' : '';
  const where = o.table === 'Takeaway' ? 'Takeaway' : 'Table ' + o.table;
  return `<div class="order-card">
    <div class="order-top"><span class="table-tag">${esc(where)}</span>
      <span class="status st-${esc(o.status)}">${esc(o.status)}</span></div>
    <div class="order-meta"><span>#${esc(o.id)}${o.source === 'pos' ? ' • POS' : ' • Customer'}</span>
      <span>${esc(o.time || '')}${o.createdAtMs ? ' • ' + elapsed(o.createdAtMs) : ''}</span></div>
    <div class="cust-line"><b>${esc(o.customerName || 'Customer')}</b>${o.phone ? ' • ' + esc(o.phone) : ''} • ${isPaid(o) ? 'PAID' + (o.paymentMethod ? ' • ' + esc(o.paymentMethod.toUpperCase()) : '') : 'UNPAID'}</div>
    <ul class="order-items">${(o.items || []).map(i =>
      `<li><span><b>${esc(i.qty)}x</b> ${esc(i.name)}</span><span>${money(i.price * i.qty)}</span></li>`).join('')}</ul>
    ${o.notes ? `<p class="order-note">Note: ${esc(o.notes)}</p>` : ''}
    <div class="order-total"><span>Total</span><span>${money(o.total)}</span></div>
    ${nextBtn ? `<button class="advance-btn" onclick="advanceOrder('${esc(o.id)}')">${nextBtn}</button>` : ''}
  </div>`;
}
async function advanceOrder(id) {
  const o = orders.find(x => x.id === id);
  if (!o) return;
  const next = o.status === 'received' ? 'preparing' : o.status === 'preparing' ? 'ready' : 'completed';
  try { await DB.setStatus(id, next); }
  catch (e) { console.error(e); showToast('Update failed — check Firebase rules'); }
}
/* ---------------- Orders Management page ---------------- */
function omStatCard(icon, label, value) {
  return `<div class="om-stat"><div class="ic"><i class="fa-solid ${icon}"></i></div><span>${label}</span><b>${value}</b></div>`;
}
function renderOrders() {
  const statsEl = document.getElementById('omStats');
  if (!statsEl) return;
  const completed = orders.filter(o => o.status === 'completed').length;
  statsEl.innerHTML =
    omStatCard('fa-bag-shopping', 'Total Orders', orders.length) +
    omStatCard('fa-clock', 'Pending', orders.length - completed) +
    omStatCard('fa-circle-check', 'Completed', completed) +
    omStatCard('fa-credit-card', 'Unpaid Orders', orders.filter(o => !isPaid(o)).length);

  const noMap = displayNoMap();
  const q = omSearch.trim().toLowerCase().replace(/^#/, '');
  const list = [...orders]
    .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0))
    .filter(o => {
      if (omType !== 'all' && orderKind(o) !== omType) return false;
      if (omStatus === 'pending' && o.status === 'completed') return false;
      if (omStatus === 'unpaid' && isPaid(o)) return false;
      if (!['all', 'pending', 'unpaid'].includes(omStatus) && o.status !== omStatus) return false;
      if (!q) return true;
      const hay = [
        String(noMap[o.id]), fmtOrderNo(noMap[o.id]), o.id,
        o.table === 'Takeaway' ? 'takeaway counter' : 'table ' + o.table + ' table' + o.table + ' dine-in',
        o.customerName || '', o.phone || '',
        ...(o.items || []).map(i => i.name)
      ].join(' ').toLowerCase();
      return hay.includes(q);
    });

  document.getElementById('omBody').innerHTML = list.map(o => {
    const takeaway = orderKind(o) === 'takeaway';
    return `<tr>
      <td class="om-id">${fmtOrderNo(noMap[o.id])}</td>
      <td><div class="om-type"><i class="fa-solid ${takeaway ? 'fa-bag-shopping' : 'fa-utensils'}"></i>
        <div><b>${takeaway ? 'Takeaway' : 'Dine-in'}</b><span>${takeaway ? 'Counter order' : 'Table ' + esc(o.table)}</span></div></div></td>
      <td>${fmtOrderDate(o.createdAtMs)}</td>
      <td>${itemCount(o)}</td>
      <td class="om-amt">${money(o.total)}</td>
      <td class="om-pay">${paymentCell(o)}</td>
      <td>${statusPill(o)}</td>
      <td><div class="om-actions">
        <button class="eye-btn" title="View order details" onclick="openOrderDetails('${esc(o.id)}')"><i class="fa-regular fa-eye"></i></button>
        <button class="eye-btn edit-row-btn" title="Edit order (add/remove items)" onclick="openEditOrder('${esc(o.id)}')"><i class="fa-solid fa-pen"></i></button>
        <button class="eye-btn wa-row-btn" title="Send bill on WhatsApp" onclick="whatsappRowAction('${esc(o.id)}')"><i class="fa-brands fa-whatsapp"></i></button>
      </div></td>
    </tr>`;
  }).join('');

  const empty = document.getElementById('omEmpty');
  empty.classList.toggle('hidden', list.length > 0);
  empty.innerHTML = orders.length === 0
    ? `<i class="fa-regular fa-clipboard"></i>No orders yet. Customer table orders and POS orders will appear here.`
    : `<i class="fa-solid fa-magnifying-glass"></i>No orders match your search or filters.`;

  // Don't re-render the modal mid-edit (would wipe typed custom item/search).
  if (detailOrderId && !editDraft && document.activeElement?.id !== 'waPhoneInput') renderOrderDetails();
}

/* ---------------- Order Details modal + payment + print bill ---------------- */
function openOrderDetails(id) {
  detailOrderId = id;
  document.getElementById('orderModal').classList.remove('hidden');
  renderOrderDetails();
}
function closeOrderDetails() {
  detailOrderId = null;
  editDraft = null; editSearch = '';
  document.getElementById('orderModal').classList.add('hidden');
}
function renderOrderDetails() {
  const o = orders.find(x => x.id === detailOrderId);
  const card = document.getElementById('orderModalCard');
  if (!o) { card.innerHTML = `<p class="modal-sub">Order not found.</p>`; return; }
  if (editDraft && editDraft.id === o.id) { renderEditOrder(o, card); return; }
  const no = fmtOrderNo(displayNoMap()[o.id]);
  const takeaway = orderKind(o) === 'takeaway';
  const subtotal = orderSubtotal(o), tax = orderTax(o);
  const nextBtn = o.status === 'received' ? 'Start Preparing'
    : o.status === 'preparing' ? 'Mark Ready'
    : o.status === 'ready' ? 'Complete Order' : '';
  card.innerHTML = `
    <div class="modal-top">
      <div><div class="modal-eyebrow">Order Details</div>
        <h3>Order ${no}</h3>
        <p class="modal-sub">Review order information and billing details.</p></div>
      <button class="modal-x" onclick="closeOrderDetails()" aria-label="Close"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="od-date"><i class="fa-regular fa-calendar"></i>
      <div><span>Order Date</span><b>${fmtOrderDate(o.createdAtMs)}</b></div></div>
    <div class="od-meta">
      <div class="cell"><span>Order Type</span><b>${takeaway ? 'Takeaway • Counter order' : 'Dine-in • Table ' + esc(o.table)}</b></div>
      <div class="cell"><span>Status</span>${statusPill(o)}</div>
      <div class="cell"><span>Customer</span><b>${esc(o.customerName || 'Customer')}${o.phone ? ' • ' + esc(o.phone) : ''}</b></div>
      <div class="cell"><span>Payment</span><b>${isPaid(o)
        ? esc(o.paymentMethod || 'Paid') + ' • Payment received'
        : esc(o.paymentMethod || 'Pay at counter') + ' • Payment pending'}</b></div>
    </div>
    ${o.notes ? `<p class="order-note">Note: ${esc(o.notes)}</p>` : ''}
    ${o.editedPaymentPending && !isPaid(o)
      ? `<p class="edited-note"><i class="fa-solid fa-pen"></i>&nbsp; Order edited — payment pending for new total ${money(o.total)}.</p>` : ''}
    <button class="edit-order-btn" onclick="startEditOrder('${esc(o.id)}')"><i class="fa-solid fa-pen"></i>&nbsp; Edit Order — add / remove items</button>
    <div class="od-items-head"><b><i class="fa-regular fa-rectangle-list"></i>&nbsp; Ordered Items</b><span>${itemCount(o)} items</span></div>
    <div class="od-items">${(o.items || []).map(i => `
      <div class="od-item"><div><b>${esc(i.name)}</b><span>${money(i.price)} × ${esc(i.qty)}</span></div>
      <span class="amt">${money(i.price * i.qty)}</span></div>`).join('')}
    </div>
    <div class="od-bill">
      <div class="row"><span>Subtotal</span><span>${money(subtotal)}</span></div>
      ${tax > 0 ? `<div class="row"><span>GST${o.taxRate ? ` (${esc(o.taxRate)}%)` : ''}</span><span>${money(tax)}</span></div>` : ''}
      <div class="total"><span>Total Amount</span><span>${money(o.total)}</span></div>
    </div>
    <div class="od-pay-actions">
      <span class="lbl">${isPaid(o) ? 'Payment received' : 'Collect payment'}</span>
      ${isPaid(o)
        ? `<button class="pay-action undo" onclick="setOrderPayment('${esc(o.id)}','unpaid','${esc(o.paymentMethod || '')}')">Mark as Unpaid</button>`
        : `<button class="pay-action" onclick="setOrderPayment('${esc(o.id)}','paid','Cash')"><i class="fa-solid fa-money-bill-wave"></i>&nbsp; Mark Paid — Cash</button>
           <button class="pay-action upi" onclick="setOrderPayment('${esc(o.id)}','paid','UPI')"><i class="fa-solid fa-mobile-screen"></i>&nbsp; Mark Paid — UPI</button>`}
    </div>
    ${nextBtn ? `<button class="od-status-btn" onclick="advanceOrder('${esc(o.id)}')">${nextBtn}</button>` : ''}
    ${whatsappBillSection(o)}
    <div class="modal-foot">
      <button class="close-details" onclick="closeOrderDetails()">Close Details</button>
      <button class="print-btn" onclick="printBill('${esc(o.id)}')"><i class="fa-solid fa-print"></i>&nbsp; Generate / Print Bill</button>
    </div>`;
}

/* ---------------- WhatsApp bill ----------------
   Opens WhatsApp chat with the bill message ready; staff tap Send
   inside WhatsApp (wa.me links cannot send automatically). */
function normalizeWaPhone(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.startsWith('91') && d.length === 12) d = d.slice(2);
  else if (d.startsWith('0') && d.length === 11) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? '91' + d : '';
}
const rsAmt = n => 'Rs.' + (Number.isInteger(Number(n)) ? String(Number(n)) : Number(n).toFixed(2));
function fmtWaDate(ms) {
  const d = new Date(ms || Date.now());
  const p = n => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
function buildWhatsAppMessage(o) {
  const no = fmtOrderNo(displayNoMap()[o.id]);
  const name = (o.customerName || '').trim();
  const dear = !name || /^walk-?in$/i.test(name) ? 'Customer' : name;
  const lines = [
    `Dear ${dear},`,
    '',
    'Thank you for your recent order at Urban Brew N Bakes',
    `Order ${no} • ${orderKind(o) === 'takeaway' ? 'Takeaway' : 'Table ' + o.table}`,
    ...(o.items || []).map(i => `${i.name} x ${i.qty} — ${rsAmt(Number(i.price) * Number(i.qty))}`),
    `💰 Amount : *${rsAmt(o.total)}*`,
    `📅 Date : ${fmtWaDate(o.createdAtMs)}`,
    `Payment : ${isPaid(o) ? 'Paid' + (o.paymentMethod ? ` (${o.paymentMethod})` : '') : 'Payment pending'}`,
    'Thank you! Visit again ☕',
    `📧 ${CAFE_EMAIL}`
  ];
  return lines.join('\n');
}
function whatsappBillUrl(o, phoneRaw) {
  const phone = normalizeWaPhone(phoneRaw != null ? phoneRaw : o.phone);
  if (!phone) return '';
  return `https://wa.me/${phone}?text=${encodeURIComponent(buildWhatsAppMessage(o))}`;
}
function whatsappBillSection(o) {
  const url = whatsappBillUrl(o);
  if (url) {
    return `<a class="wa-btn" id="waBillBtn" href="${esc(url)}" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i> Send Bill on WhatsApp</a>`;
  }
  const draft = waPhoneOrderId === o.id ? waPhoneDraft : '';
  return `<div class="wa-phone-row">
      <input id="waPhoneInput" type="tel" inputmode="numeric" autocomplete="tel"
        placeholder="Customer WhatsApp number" value="${esc(draft)}"
        oninput="waPhoneDraft=this.value;waPhoneOrderId='${esc(o.id)}'"
        onkeydown="if(event.key==='Enter')sendWhatsAppBill('${esc(o.id)}')">
      <button type="button" class="wa-btn" id="waBillBtn" onclick="sendWhatsAppBill('${esc(o.id)}')"><i class="fa-brands fa-whatsapp"></i> Send Bill on WhatsApp</button>
    </div>
    <p class="wa-error hidden" id="waPhoneError">Enter a valid 10-digit WhatsApp number.</p>`;
}
function sendWhatsAppBill(id) {
  const o = orders.find(x => x.id === id);
  if (!o) return;
  const input = document.getElementById('waPhoneInput');
  const url = whatsappBillUrl(o, input ? input.value : o.phone);
  if (!url) {
    const err = document.getElementById('waPhoneError');
    if (err) err.classList.remove('hidden');
    if (input) input.focus();
    return;
  }
  window.open(url, '_blank', 'noopener');
}
function whatsappRowAction(id) {
  const o = orders.find(x => x.id === id);
  if (!o) return;
  const url = whatsappBillUrl(o);
  if (url) { window.open(url, '_blank', 'noopener'); return; }
  openOrderDetails(id); // no phone on order: ask for the number in the modal
  setTimeout(() => document.getElementById('waPhoneInput')?.focus(), 60);
}
async function setOrderPayment(id, status, method) {
  try {
    await DB.setPayment(id, status, method);
    showToast(status === 'paid' ? `✅ Payment received (${method})` : 'Marked as unpaid');
    renderAll();
  } catch (e) { console.error(e); showToast('Payment update failed — check Firebase rules'); }
}
/* ---------------- Edit Order (verbal orders: "make coffee, water bottle") ----------------
   Customers often tell staff instead of ordering by QR. Staff open the
   order, tap Edit Order, add menu/custom items, remove items, change
   table/name/notes, and Save. Works for Completed and paid orders too. */
function openEditOrder(id) {
  detailOrderId = id;
  document.getElementById('orderModal').classList.remove('hidden');
  startEditOrder(id);
}
function startEditOrder(id) {
  const o = orders.find(x => x.id === id);
  if (!o) return;
  const sub = orderSubtotal(o), tax = orderTax(o);
  editDraft = {
    id: o.id,
    items: (o.items || []).map(i => ({ name: i.name, qty: Number(i.qty || 1), price: Number(i.price || 0) })),
    table: o.table || 'Takeaway',
    customerName: o.customerName || '',
    notes: o.notes || '',
    taxRate: o.taxRate != null ? Number(o.taxRate) : (sub > 0 && tax > 0 ? tax / sub * 100 : 0),
    origTotal: Number(o.total || 0),
    origPaid: isPaid(o),
    origMethod: o.paymentMethod || ''
  };
  editSearch = '';
  renderOrderDetails();
}
function cancelEditOrder() {
  editDraft = null; editSearch = '';
  renderOrderDetails();
}
const round2 = n => Math.round(n * 100) / 100;
function editTotals() {
  const subtotal = round2(editDraft.items.reduce((s, i) => s + i.price * i.qty, 0));
  const tax = round2(subtotal * (editDraft.taxRate || 0) / 100);
  return { subtotal, tax, total: round2(subtotal + tax),
    count: editDraft.items.reduce((s, i) => s + i.qty, 0) };
}
function editSearchResultsHtml() {
  const q = editSearch.trim().toLowerCase();
  if (!q) return `<p class="edit-hint">Type to search the menu — e.g. “coffee”, “fries”, “burger”.</p>`;
  const list = MENU_ITEMS.filter(i =>
    i.name.toLowerCase().includes(q) || catLabel(i.category).toLowerCase().includes(q)).slice(0, 10);
  if (!list.length) return `<p class="edit-hint">No menu item found for “${esc(editSearch)}”. Add it as a custom item below.</p>`;
  return list.map(item => `
    <div class="edit-result">
      <div class="nm"><span class="diet ${item.type === 'non-veg' ? 'nonveg' : ''}"></span><b>${esc(item.name)}</b>
        <span>${esc(catLabel(item.category))} • ${money(item.price)}</span></div>
      ${item.available
        ? `<button class="edit-add-btn" onclick="editAddMenu(${item.id})">+ Add</button>`
        : `<button class="edit-add-btn" disabled>Sold Out</button>`}
    </div>`).join('');
}
function renderEditOrder(o, card) {
  const no = fmtOrderNo(displayNoMap()[o.id]);
  const { subtotal, tax, total, count } = editTotals();
  const tableOptions = ['Takeaway','01','02','03','04','05','06','07','08'].map(t =>
    `<option value="${t}" ${editDraft.table === t ? 'selected' : ''}>${t === 'Takeaway' ? 'Takeaway • Counter order' : 'Dine-in • Table ' + t}</option>`).join('');
  card.innerHTML = `
    <div class="modal-top">
      <div><div class="modal-eyebrow">Edit Order</div>
        <h3>Order ${no}</h3>
        <p class="modal-sub">Add or remove items the customer asked for verbally, then Save Changes.</p></div>
      <button class="modal-x" onclick="closeOrderDetails()" aria-label="Close"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="edit-fields">
      <label>Order Type / Table
        <select id="editTable" onchange="editDraft.table=this.value">${tableOptions}</select></label>
      <label>Customer Name
        <input id="editCustomer" type="text" value="${esc(editDraft.customerName)}" placeholder="Walk-in"
          oninput="editDraft.customerName=this.value"></label>
      <label class="wide">Notes
        <input id="editNotes" type="text" value="${esc(editDraft.notes)}" placeholder="e.g. less spicy, extra hot"
          oninput="editDraft.notes=this.value"></label>
    </div>
    <div class="od-items-head"><b><i class="fa-regular fa-rectangle-list"></i>&nbsp; Items in this order</b><span>${count} items</span></div>
    <div class="od-items">${editDraft.items.length ? editDraft.items.map((i, idx) => `
      <div class="edit-item">
        <div class="nm"><b>${esc(i.name)}</b><span>${money(i.price)} each</span></div>
        <div class="edit-stepper">
          <button onclick="editQty(${idx},-1)" aria-label="Less">−</button><b>${i.qty}</b>
          <button onclick="editQty(${idx},1)" aria-label="More">+</button>
        </div>
        <span class="amt">${money(i.price * i.qty)}</span>
        <button class="edit-remove" title="Remove item" onclick="editRemove(${idx})"><i class="fa-solid fa-trash"></i></button>
      </div>`).join('') : `<p class="edit-hint" style="padding:12px 0">No items — add at least 1 item to save.</p>`}
    </div>
    <div class="od-items-head"><b><i class="fa-solid fa-magnifying-glass"></i>&nbsp; Add menu item</b></div>
    <input id="editSearch" class="edit-search" type="text" placeholder="Search menu… e.g. coffee"
      value="${esc(editSearch)}" oninput="editSearch=this.value;document.getElementById('editResults').innerHTML=editSearchResultsHtml()">
    <div id="editResults">${editSearchResultsHtml()}</div>
    <div class="od-items-head"><b><i class="fa-solid fa-plus"></i>&nbsp; Add custom item (not on menu)</b></div>
    <div class="edit-custom">
      <input id="customName" type="text" placeholder="Item name — e.g. Water Bottle">
      <input id="customPrice" type="number" min="0" step="1" placeholder="Price ₹">
      <input id="customQty" type="number" min="1" step="1" value="1" title="Qty">
      <button class="edit-add-btn" onclick="editAddCustom()">+ Add</button>
    </div>
    <div class="od-bill">
      <div class="row"><span>Subtotal</span><span>${money(subtotal)}</span></div>
      ${editDraft.taxRate ? `<div class="row"><span>GST (${esc(round2(editDraft.taxRate))}%)</span><span>${money(tax)}</span></div>` : ''}
      <div class="total"><span>Total Amount</span><span>${money(total)}</span></div>
    </div>
    ${editDraft.origPaid && total !== editDraft.origTotal
      ? `<p class="edited-note">This order was already paid ${money(editDraft.origTotal)}. After saving, payment will become pending for the new total ${money(total)}.</p>` : ''}
    <p id="editError" class="edit-error hidden"></p>
    <div class="modal-foot edit-foot">
      <button class="close-details" onclick="cancelEditOrder()">Cancel</button>
      <button class="save-edit-btn" onclick="saveEditOrder(this)"><i class="fa-solid fa-check"></i>&nbsp; Save Changes · ${money(total)}</button>
    </div>`;
}
function editQty(idx, delta) {
  const i = editDraft.items[idx];
  if (!i) return;
  i.qty = Math.max(1, i.qty + delta);
  renderOrderDetails();
}
function editRemove(idx) {
  editDraft.items.splice(idx, 1);
  renderOrderDetails();
}
function editMergeItem(name, price, qty) {
  const found = editDraft.items.find(i => i.name.toLowerCase() === name.toLowerCase() && i.price === price);
  if (found) found.qty += qty;
  else editDraft.items.push({ name, price, qty });
}
function editAddMenu(itemId) {
  const item = MENU_ITEMS.find(m => m.id === itemId);
  if (!item || !item.available) return;
  editMergeItem(item.name, Number(item.price), 1);
  renderOrderDetails();
  const s = document.getElementById('editSearch');
  if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
}
function editError(msg) {
  const e = document.getElementById('editError');
  if (e) { e.textContent = msg; e.classList.remove('hidden'); }
  showToast(msg);
}
function editAddCustom() {
  const name = document.getElementById('customName').value.trim();
  const price = parseFloat(document.getElementById('customPrice').value);
  const qty = Math.max(1, parseInt(document.getElementById('customQty').value, 10) || 1);
  if (!name) return editError('Enter the custom item name — e.g. Water Bottle.');
  if (isNaN(price) || price < 0) return editError('Enter a correct price (₹0 or more).');
  editMergeItem(name, round2(price), qty);
  renderOrderDetails();
}
async function saveEditOrder(btn) {
  const o = orders.find(x => x.id === editDraft.id);
  if (!o) return;
  const { subtotal, tax, total, count } = editTotals();
  if (!editDraft.items.length || count === 0) {
    return editError('Order cannot be empty — keep at least 1 item, or tap Cancel.');
  }
  const totalChanged = round2(total) !== round2(editDraft.origTotal);
  const paymentReset = editDraft.origPaid && totalChanged;
  const patch = {
    items: editDraft.items.map(i => ({ name: i.name, qty: i.qty, price: i.price })),
    table: editDraft.table,
    customerName: editDraft.customerName.trim() || 'Walk-in',
    notes: editDraft.notes.trim(),
    subtotal, tax, taxRate: round2(editDraft.taxRate || 0), total,
    status: o.status, createdAtMs: o.createdAtMs,
    paymentStatus: paymentReset ? 'unpaid' : o.paymentStatus || 'unpaid',
    paymentMethod: o.paymentMethod || '',
    editedAtMs: Date.now(),
    editedPaymentPending: paymentReset ? true : !!o.editedPaymentPending && !isPaid(o)
  };
  const draftBackup = editDraft;
  editDraft = null; editSearch = '';
  if (btn) btn.disabled = true;
  try {
    await DB.updateOrder(o.id, patch);
    showToast(paymentReset
      ? `✅ Order updated — payment pending for new total ${money(total)}`
      : `✅ Order updated · ${money(total)}`);
    renderAll();
  } catch (e) {
    console.error(e);
    editDraft = draftBackup;
    renderOrderDetails();
    editError('Save failed — check Firebase setup & rules.');
  }
}
function buildReceiptHtml(o) {
  const no = fmtOrderNo(displayNoMap()[o.id]);
  const takeaway = orderKind(o) === 'takeaway';
  const subtotal = orderSubtotal(o), tax = orderTax(o);
  return `
    <h1>URBAN BREW N BAKES</h1>
    <p class="c">Customer Bill</p>
    <div class="sep"></div>
    <table>
      <tr><td>Order</td><td class="r">${no}</td></tr>
      <tr><td>Date</td><td class="r">${fmtOrderDate(o.createdAtMs)}</td></tr>
      <tr><td>${takeaway ? 'Takeaway' : 'Table'}</td><td class="r">${takeaway ? 'Counter order' : 'Table ' + esc(o.table)}</td></tr>
      ${o.customerName ? `<tr><td>Customer</td><td class="r">${esc(o.customerName)}</td></tr>` : ''}
    </table>
    <div class="sep"></div>
    <table>${(o.items || []).map(i => `
      <tr><td>${esc(i.name)}<br>${money(i.price)} x ${esc(i.qty)}</td>
      <td class="r">${money(i.price * i.qty)}</td></tr>`).join('')}
    </table>
    <div class="sep"></div>
    <table>
      <tr><td>Subtotal</td><td class="r">${money(subtotal)}</td></tr>
      ${tax > 0 ? `<tr><td>GST${o.taxRate ? ` (${esc(o.taxRate)}%)` : ''}</td><td class="r">${money(tax)}</td></tr>` : ''}
      <tr class="tot"><td>Total Amount</td><td class="r">${money(o.total)}</td></tr>
      <tr><td>Payment</td><td class="r">${isPaid(o)
        ? esc(o.paymentMethod || 'Paid') + ' - Received'
        : esc(o.paymentMethod || 'Pay at counter') + ' - Pending'}</td></tr>
    </table>
    <div class="sep"></div>
    <p class="c">Thank you! Please visit again.</p>
    <p class="c">${CAFE_EMAIL}</p>`;
}
function printBill(id) {
  const o = orders.find(x => x.id === id);
  if (!o) return;
  document.getElementById('printArea').innerHTML = buildReceiptHtml(o);
  window.print();
}
function renderKitchen() {
  for (const st of ['received','preparing','ready']) {
    const list = orders.filter(o => o.status === st);
    const cap = st[0].toUpperCase() + st.slice(1);
    document.getElementById('k' + cap).innerHTML = list.length
      ? list.map(orderCard).join('') : `<div class="empty-box" style="padding:26px 12px">No orders</div>`;
    document.getElementById('kCount' + cap).textContent = list.length;
  }
}

/* ---------------- dashboard / tables / reports ---------------- */
function statCard(label, value, sub) {
  return `<div class="stat"><span>${label}</span><b>${value}</b><p>${sub}</p></div>`;
}
function renderDashboard() {
  const today = orders.filter(o => isToday(o.createdAtMs));
  const sales = today.reduce((s, o) => s + Number(o.total || 0), 0);
  document.getElementById('dashStats').innerHTML =
    statCard("Today's Sales", money(sales), today.length + ' orders today') +
    statCard('Active Orders', activeOrders().length, 'in kitchen right now') +
    statCard('Ready to Serve', orders.filter(o => o.status === 'ready').length, 'waiting for pickup') +
    statCard('Completed Today', today.filter(o => o.status === 'completed').length, 'finished orders');
  document.getElementById('dashOrders').innerHTML = orders.length
    ? `<div class="order-grid">${orders.slice(0, 3).map(orderCard).join('')}</div>`
    : `<div class="empty-box">No orders yet. Customer and POS orders will appear here.</div>`;
}
function renderTables() {
  document.getElementById('tablesGrid').innerHTML =
    ['01','02','03','04','05','06','07','08'].map(t => {
      const list = activeOrders().filter(o => o.table === t);
      const total = list.reduce((s, o) => s + Number(o.total || 0), 0);
      return `<button class="table-card" onclick="billTable('${t}')">
        <span class="${list.length ? 'busy' : 'free'}">${list.length ? 'Occupied' : 'Free'}</span>
        <b>Table ${t}</b>
        <p>${list.length ? `${list.length} active order(s)<br>Running total ${money(total)}` : 'No active orders'}<br>Tap to bill this table →</p>
      </button>`;
    }).join('');
}
function billTable(t) {
  posTable = t;
  document.getElementById('posTableSelect').value = t;
  setOrderType('table');
  showSection('pos');
}
function renderReports() {
  const today = orders.filter(o => isToday(o.createdAtMs));
  const salesToday = today.reduce((s, o) => s + Number(o.total || 0), 0);
  const salesAll = orders.reduce((s, o) => s + Number(o.total || 0), 0);
  document.getElementById('reportStats').innerHTML =
    statCard("Today's Sales", money(salesToday), today.length + ' orders') +
    statCard('Total Sales (all time)', money(salesAll), orders.length + ' orders') +
    statCard('Average Order', money(orders.length ? salesAll / orders.length : 0), 'per order') +
    statCard('Takeaway Orders', orders.filter(o => o.table === 'Takeaway').length, 'POS takeaway');
  const counts = {};
  orders.forEach(o => (o.items || []).forEach(i => { counts[i.name] = (counts[i.name] || 0) + i.qty; }));
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const max = top.length ? top[0][1] : 1;
  document.getElementById('topItems').innerHTML = top.length
    ? top.map(([name, qty]) => `<div class="bar-row"><span class="lbl">${esc(name)}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${Math.round(qty / max * 100)}%"></div></div><b>${qty}</b></div>`).join('')
    : `<div class="empty-box">No sales yet.</div>`;
}
function exportCsv() {
  const rows = [['Order ID','Token','Table','Customer','Phone','Items','Total','Status','Source','Payment','Payment Method','Time']];
  const noMap = displayNoMap();
  orders.forEach(o => rows.push([o.id, fmtOrderNo(noMap[o.id]), o.table, o.customerName || '', o.phone || '',
    (o.items || []).map(i => `${i.qty}x ${i.name}`).join('; '), o.total, o.status,
    o.source || 'customer', o.paymentStatus || 'unpaid', o.paymentMethod || '', o.createdAtMs ? new Date(o.createdAtMs).toLocaleString() : '']));
  const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = 'urban-brew-orders.csv'; a.click();
  URL.revokeObjectURL(a.href);
}

/* ---------------- menu management ---------------- */
function renderMenuMgmt() {
  const q = (document.getElementById('menuSearch')?.value || '').trim().toLowerCase();
  const list = MENU_ITEMS.filter(i => !q || i.name.toLowerCase().includes(q) || i.category.includes(q));
  document.getElementById('menuGrid').innerHTML = list.map(item => `
    <div class="menu-card ${item.available ? '' : 'soldout'}">
      <div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start">
        <div><div class="pos-cat">${esc(catLabel(item.category))}</div>
          <div class="pos-name"><span class="diet ${item.type === 'non-veg' ? 'nonveg' : ''}"></span>${esc(item.name)}</div></div>
        <button class="stock-btn ${item.available ? '' : 'out'}" onclick="toggleStock(${item.id})">${item.available ? 'In Stock' : 'Sold Out'}</button>
      </div>
      <div class="price-row"><b>₹</b>
        <input type="number" id="kPrice_${item.id}" value="${item.price}" min="0">
        <button class="save-btn" onclick="savePrice(${item.id})">Save</button>
      </div>
    </div>`).join('') || `<div class="empty-box">No dishes found.</div>`;
}
async function savePrice(itemId) {
  const item = MENU_ITEMS.find(m => m.id === itemId);
  const price = Math.max(0, parseFloat(document.getElementById('kPrice_' + itemId).value) || 0);
  try { await DB.saveOverride(itemId, price, item.available); showToast(`Saved ${item.name} • ${money(price)}`); }
  catch (e) { console.error(e); showToast('Save failed — check Firebase rules'); }
}
async function toggleStock(itemId) {
  const item = MENU_ITEMS.find(m => m.id === itemId);
  try { await DB.saveOverride(itemId, item.price, !item.available);
    showToast(`${item.name} • ${!item.available ? 'In Stock' : 'Sold Out'}`); }
  catch (e) { console.error(e); showToast('Save failed — check Firebase rules'); }
}

/* ---------------- settings ---------------- */
function saveTax() {
  taxRate = Math.min(28, Math.max(0, parseFloat(document.getElementById('taxInput').value) || 0));
  localStorage.setItem('ubb_tax_rate', String(taxRate));
  renderCart(); showToast(`Tax set to ${taxRate}%`);
}
function toggleSound() {
  soundOn = !soundOn;
  localStorage.setItem('ubb_sound', soundOn ? 'on' : 'off');
  document.getElementById('soundBtn').textContent = 'Sound: ' + (soundOn ? 'ON' : 'OFF');
}
function clearSavedOrders() {
  if (DB.cloud) return;
  if (!confirm('Clear all orders saved in this browser?')) return;
  localStorage.removeItem('ubb_orders_v2');
  localStorage.removeItem('ubb_status_v2');
  window.dispatchEvent(new Event('ubb-local-change'));
  showToast('Saved orders cleared');
}

/* ---------------- Rewards stamp card (Edit Rewards) ----------------
   1 stamp per PAID order (min amount if set) for the customer's
   mobile number. Approving a claim resets that customer's cycle. */
let rewardsConfig = cleanRewardsConfig(null);
let rewardClaims = [];
let manualStamps = [];
let rwSearch = '';
let rwFormConfigJson = '';

function stampsForPhone(phone) {
  const cfg = rewardsConfig;
  const lastApprovedAt = Math.max(0, ...rewardClaims
    .filter(c => c.phone === phone && c.status === 'approved')
    .map(c => c.decidedAtMs || c.createdAtMs || 0));
  const expiryCutoff = Date.now() - cfg.expiryDays * 86400000;
  const inCycle = ms => ms > lastApprovedAt && ms >= expiryCutoff;
  const paid = orders.filter(o => (o.phoneNorm || normalizePhone(o.phone)) === phone &&
    isPaid(o) && Number(o.total || 0) >= cfg.minOrderAmount && inCycle(o.createdAtMs || 0));
  const manualSum = manualStamps.filter(m => m.phone === phone && inCycle(m.createdAtMs || 0))
    .reduce((s, m) => s + Number(m.delta || 0), 0);
  return Math.max(0, paid.length + manualSum);
}
function rewardCustomers() {
  const map = {};
  const touch = (phone, ms) => {
    if (!phone) return null;
    if (!map[phone]) map[phone] = { phone, paidOrders: 0, lastVisitMs: 0, name: '' };
    if (ms > map[phone].lastVisitMs) map[phone].lastVisitMs = ms;
    return map[phone];
  };
  orders.forEach(o => {
    const c = touch(o.phoneNorm || normalizePhone(o.phone), o.createdAtMs || 0);
    if (!c) return;
    if (isPaid(o)) c.paidOrders++;
    if (o.customerName && !/^walk-?in$/i.test(o.customerName)) c.name = o.customerName;
  });
  rewardClaims.forEach(c => touch(c.phone, c.createdAtMs || 0));
  manualStamps.forEach(m => touch(m.phone, m.createdAtMs || 0));
  return Object.values(map)
    .map(c => ({ ...c, stamps: stampsForPhone(c.phone) }))
    .sort((a, b) => b.lastVisitMs - a.lastVisitMs);
}
function fillRewardForm() {
  const json = JSON.stringify(rewardsConfig);
  const activeId = document.activeElement?.id || '';
  if (json === rwFormConfigJson || activeId.startsWith('rw')) return;
  rwFormConfigJson = json;
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  const enabled = document.getElementById('rwEnabled');
  if (enabled) enabled.checked = rewardsConfig.enabled;
  const lbl = document.getElementById('rwEnabledLabel');
  if (lbl) lbl.textContent = rewardsConfig.enabled
    ? 'Customers can collect stamps' : 'Rewards are OFF for customers';
  set('rwStampsRequired', rewardsConfig.stampsRequired);
  set('rwExpiryDays', rewardsConfig.expiryDays);
  set('rwRewardText', rewardsConfig.rewardText);
  set('rwMinAmount', rewardsConfig.minOrderAmount);
}
function renderRewards() {
  const statsEl = document.getElementById('rwStats');
  if (!statsEl) return;
  fillRewardForm();
  const customers = rewardCustomers();
  const pending = rewardClaims.filter(c => c.status === 'pending');
  const approved = rewardClaims.filter(c => c.status === 'approved');
  const stampsGiven = orders.filter(o => normalizePhone(o.phone) && isPaid(o) &&
      Number(o.total || 0) >= rewardsConfig.minOrderAmount).length +
    manualStamps.filter(m => Number(m.delta) > 0).length;
  statsEl.innerHTML =
    statCard('Customers', customers.filter(c => c.stamps > 0).length, 'with stamps on their card') +
    statCard('Stamps Given', stampsGiven, 'paid orders + manual stamps') +
    statCard('Rewards Claimed', approved.length, 'approved at the counter') +
    statCard('Pending Claims', pending.length, pending.length ? 'waiting for staff approval' : 'no claims waiting');
  const badge = document.getElementById('rewardsBadge');
  if (badge) { badge.textContent = pending.length; badge.classList.toggle('hidden', pending.length === 0); }

  document.getElementById('rwClaims').innerHTML = pending.length ? pending.map(c => `
    <div class="rw-claim">
      <div class="grow"><b>${esc(c.phone)}</b> • ${esc(c.id)}
        <span>${esc(c.rewardText)} • ${c.stamps} stamps • ${fmtOrderDate(c.createdAtMs)}</span></div>
      <button class="rw-approve" onclick="decideClaim('${esc(c.id)}','approved')">Approve</button>
      <button class="rw-reject" onclick="decideClaim('${esc(c.id)}','rejected')">Reject</button>
    </div>`).join('')
    : '<p class="rw-empty">No pending claims. When a customer taps Claim Reward, it will appear here.</p>';

  const q = rwSearch.replace(/\D/g, '');
  const list = customers.filter(c => !q || c.phone.includes(q));
  document.getElementById('rwCustomers').innerHTML = list.length ? list.map(c => `
    <div class="rw-cust">
      <div class="grow"><b>${esc(c.phone)}</b>${c.name ? ' • ' + esc(c.name) : ''}
        <span>${c.paidOrders} paid order${c.paidOrders === 1 ? '' : 's'} • last visit ${fmtOrderDate(c.lastVisitMs)}</span></div>
      <b>${c.stamps} / ${rewardsConfig.stampsRequired}</b>
      <button class="rw-stamp-btn" title="Remove a stamp" onclick="manualStampFor('${c.phone}',-1)">−</button>
      <button class="rw-stamp-btn" title="Add a stamp" onclick="manualStampFor('${c.phone}',1)">+</button>
    </div>`).join('')
    : '<p class="rw-empty">No reward customers yet. Stamps appear here after a paid order with a mobile number.</p>';
}
async function saveRewardProgram() {
  const cfg = cleanRewardsConfig({
    enabled: document.getElementById('rwEnabled').checked,
    stampsRequired: document.getElementById('rwStampsRequired').value,
    expiryDays: document.getElementById('rwExpiryDays').value,
    rewardText: document.getElementById('rwRewardText').value,
    minOrderAmount: document.getElementById('rwMinAmount').value
  });
  const btn = document.getElementById('rwSaveBtn');
  btn.disabled = true;
  try {
    rewardsConfig = await DB.saveRewardsConfig(cfg);
    rwFormConfigJson = ''; // refill form with cleaned values
    renderRewards();
    showToast('✅ Reward program saved — customer Rewards tab updated');
  } catch (e) {
    console.error(e);
    showToast('Save failed — check Firebase setup & rules');
  } finally { btn.disabled = false; }
}
async function decideClaim(id, status) {
  try {
    await DB.setClaimStatus(id, status);
    showToast(status === 'approved'
      ? '🎁 Reward approved — customer stamp card reset'
      : 'Claim rejected — customer keeps their stamps');
  } catch (e) {
    console.error(e);
    showToast('Update failed — check Firebase setup & rules');
  }
}
async function manualStamp(delta) {
  const input = document.getElementById('rwManualPhone');
  const phone = normalizePhone(input?.value);
  if (!phone) { showToast('Enter a valid 10-digit mobile number'); input?.focus(); return; }
  await manualStampFor(phone, delta);
  if (input) input.value = '';
}
async function manualStampFor(phone, delta) {
  try {
    await DB.addManualStamp({
      id: 'MST-' + Date.now().toString().slice(-8),
      phone, delta, note: delta > 0 ? 'Added by staff' : 'Removed by staff'
    });
    showToast(delta > 0 ? `⭐ Stamp added for ${phone}` : `Stamp removed for ${phone}`);
  } catch (e) {
    console.error(e);
    showToast('Update failed — check Firebase setup & rules');
  }
}

/* ---------------- iPhone-style calculator (Orders Management) ----------------
   Cash-counting helper only — never touches order/payment data. */
const calc = { entry: '0', acc: null, op: null, waiting: false, lastOp: null, lastOperand: null, error: false };
function calcIsOpen() { const m = document.getElementById('calcModal'); return m && !m.classList.contains('hidden'); }
function openCalculator() { document.getElementById('calcModal').classList.remove('hidden'); calcRender(); }
function closeCalculator() { document.getElementById('calcModal').classList.add('hidden'); }
function calcFormatEntry(str) {
  if (str === 'Error' || str === '-' || str === '-0') return str === '-0' ? '-0' : str;
  const neg = str.startsWith('-'); const body = neg ? str.slice(1) : str;
  const [int, ...rest] = body.split('.');
  const grouped = (int || '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (neg ? '-' : '') + grouped + (rest.length ? '.' + rest.join('') : '');
}
function calcNumToEntry(n) {
  if (!isFinite(n) || isNaN(n)) return 'Error';
  let v = parseFloat(n.toPrecision(12));           // kills 0.30000000004
  if (v !== 0 && (Math.abs(v) >= 1e12 || Math.abs(v) < 1e-9)) return v.toExponential(6).replace(/\.?0+e/, 'e');
  return String(v);
}
function calcRender() {
  const d = document.getElementById('calcDisplay'); if (!d) return;
  const text = calc.error ? 'Error' : calcFormatEntry(calc.entry);
  d.textContent = text;
  const len = text.length;
  d.style.fontSize = len <= 7 ? '64px' : len <= 9 ? '52px' : len <= 11 ? '42px' : len <= 14 ? '34px' : '27px';
  const clearBtn = document.getElementById('calcClearKey');
  if (clearBtn) clearBtn.textContent = (!calc.error && !calc.waiting && calc.entry !== '0') ? 'C' : 'AC';
  const ids = { '/': 'calcOpDiv', '*': 'calcOpMul', '-': 'calcOpSub', '+': 'calcOpAdd' };
  Object.entries(ids).forEach(([op, id]) => {
    const b = document.getElementById(id);
    if (b) b.classList.toggle('active', calc.waiting && calc.op === op && !calc.error);
  });
}
function calcReset() { calc.entry = '0'; calc.acc = null; calc.op = null; calc.waiting = false; calc.lastOp = null; calc.lastOperand = null; calc.error = false; }
function calcCompute(a, b, op) {
  if (op === '+') return a + b;
  if (op === '-') return a - b;
  if (op === '*') return a * b;
  if (op === '/') return b === 0 ? NaN : a / b;
  return b;
}
function calcShowResult(v) {
  const s = calcNumToEntry(v);
  if (s === 'Error') { calc.error = true; calc.entry = 'Error'; calc.acc = null; calc.op = null; calc.waiting = true; }
  else { calc.entry = s; }
  calcRender();
}
function calcDigit(dgt) {
  if (calc.error) calcReset();
  if (calc.waiting) { calc.entry = dgt; calc.waiting = false; }
  else if (calc.entry.replace(/[-.]/g, '').length >= 12) return;
  else calc.entry = (calc.entry === '0') ? dgt : (calc.entry === '-0' ? '-' + dgt : calc.entry + dgt);
  calcRender();
}
function calcDecimal() {
  if (calc.error) calcReset();
  if (calc.waiting) { calc.entry = '0.'; calc.waiting = false; }
  else if (!calc.entry.includes('.')) calc.entry += '.';
  calcRender();
}
function calcOperator(op) {
  if (calc.error) return;
  const value = parseFloat(calc.entry);
  if (calc.op && calc.waiting) { calc.op = op; calcRender(); return; }  // replace operator
  if (calc.acc === null) calc.acc = value;
  else if (calc.op) {
    const result = calcCompute(calc.acc, value, calc.op);               // chained: 2+3+ -> 5
    if (!isFinite(result) || isNaN(result)) { calcShowResult(result); return; }
    calc.acc = parseFloat(result.toPrecision(12));
    calc.entry = calcNumToEntry(calc.acc);
  }
  calc.op = op; calc.waiting = true; calc.lastOp = null; calc.lastOperand = null;
  calcRender();
}
function calcEquals() {
  if (calc.error) return;
  let result;
  if (calc.op && calc.acc !== null) {
    const operand = calc.waiting ? calc.acc : parseFloat(calc.entry);
    result = calcCompute(calc.acc, operand, calc.op);
    calc.lastOp = calc.op; calc.lastOperand = operand;
    calc.acc = null; calc.op = null;
  } else if (calc.lastOp) {                                              // repeat equals
    result = calcCompute(parseFloat(calc.entry), calc.lastOperand, calc.lastOp);
  } else return;
  calc.waiting = true;
  calcShowResult(result);
}
function calcClear() {
  if (!calc.error && !calc.waiting && calc.entry !== '0') calc.entry = '0';  // C: clear entry
  else calcReset();                                                            // AC: clear all
  calcRender();
}
function calcToggleSign() {
  if (calc.error) return;
  if (calc.waiting && calc.acc !== null && calc.op) { calc.acc = -calc.acc; calc.entry = calcNumToEntry(calc.acc); }
  else calc.entry = calc.entry.startsWith('-') ? calc.entry.slice(1) : '-' + calc.entry;
  calcRender();
}
function calcPercent() {
  if (calc.error) return;
  const value = parseFloat(calc.entry);
  const pct = (calc.op && calc.acc !== null && !calc.waiting) ? calc.acc * value / 100 : value / 100;
  calc.entry = calcNumToEntry(pct);
  if (calc.entry === 'Error') calc.error = true;
  calcRender();
}
function calcBackspace() {
  if (calc.error || calc.waiting) return;
  calc.entry = calc.entry.length <= 1 || (calc.entry.length === 2 && calc.entry.startsWith('-')) ? '0' : calc.entry.slice(0, -1);
  calcRender();
}
document.addEventListener('keydown', e => {
  if (!calcIsOpen() || e.metaKey || e.ctrlKey || e.altKey) return;
  if (/^[0-9]$/.test(e.key)) calcDigit(e.key);
  else if (e.key === '.') calcDecimal();
  else if (e.key === '+') calcOperator('+');
  else if (e.key === '-') calcOperator('-');
  else if (e.key === '*' || e.key === 'x' || e.key === 'X') calcOperator('*');
  else if (e.key === '/') calcOperator('/');
  else if (e.key === 'Enter' || e.key === '=') calcEquals();
  else if (e.key === '%') calcPercent();
  else if (e.key === 'Backspace') calcBackspace();
  else if (e.key === 'Escape') closeCalculator();
  else return;
  e.preventDefault(); e.stopPropagation();
});

/* ---------------- init ---------------- */
window.addEventListener('DOMContentLoaded', () => {
  DB.init();
  document.getElementById('taxInput').value = taxRate;
  document.getElementById('soundBtn').textContent = 'Sound: ' + (soundOn ? 'ON' : 'OFF');
  document.getElementById('connInfo').textContent = DB.cloud
    ? 'Connected to Firebase — customer orders arrive live on any device.'
    : 'Orders are saved in this browser. Connect Firebase (see README.txt) for live orders on all devices.';
  document.getElementById('localTools').classList.toggle('hidden', DB.cloud);
  if (!DB.cloud) {
    document.getElementById('loginEmail').classList.add('hidden');
    const p = document.getElementById('loginPass');
    p.placeholder = 'Kitchen PIN'; p.inputMode = 'numeric';
    document.getElementById('loginHint').textContent = 'Enter the kitchen PIN. Customers cannot use this page.';
  }
  DB.onAuth(showApp);
  document.getElementById('loginPass').addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && detailOrderId) closeOrderDetails(); });
  setInterval(() => { if (section === 'kitchen' || section === 'orders') renderAll(); }, 60000);
});
