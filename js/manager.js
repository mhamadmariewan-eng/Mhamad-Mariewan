/**
 * KORDO Brand - General Manager Controller (manager.js)
 * Full Access Controller for Executive Manager:
 * Database Inspector (Users, Orders, Profits), Products & Custom Categories CRUD, Orders Approval, Maintenance Toggle.
 */

let lastKnownOrdersCount = 0;
let lastKnownTopOrderKey = null;
let hasLoadedOrdersOnce = false;
let managerPollInterval = null;

document.addEventListener('DOMContentLoaded', () => {
  checkManagerAuth();
});

function checkManagerAuth() {
  const token = localStorage.getItem('kordo_manager_token');
  const currentUser = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  const isManagerRole = currentUser && currentUser.role === 'manager';
  const loginModal = document.getElementById('managerLoginModal');
  const managerApp = document.getElementById('managerApp');

  if (token || isManagerRole) {
    if (loginModal) loginModal.style.display = 'none';
    if (managerApp) managerApp.style.display = 'grid';
    try {
      initManagerData();
    } catch (e) {
      console.warn("initManagerData error:", e);
    }
  } else {
    if (loginModal) loginModal.style.display = 'flex';
    if (managerApp) managerApp.style.display = 'none';
  }
}

window.toggleManagerAuthPassword = function(btn) {
  const input = document.getElementById('managerAuthPassword');
  if (!input) return;
  if (input.type === 'password') {
    input.type = 'text';
    if (btn) btn.textContent = '🙈';
  } else {
    input.type = 'password';
    if (btn) btn.textContent = '👁️';
  }
};

// Convert Eastern Arabic numerals (٠-٩) and Persian (۰-۹) to ASCII
function normalizeNumbers(str) {
  if (!str) return '';
  return String(str)
    .replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
    .replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d));
}

async function handleManagerLogin(e) {
  if (e) {
    e.preventDefault();
    if (typeof e.stopPropagation === 'function') e.stopPropagation();
  }
  const phoneInput = document.getElementById('managerAuthPhone');
  const passInput = document.getElementById('managerAuthPassword');
  const rawPhone = phoneInput ? phoneInput.value.trim() : '';
  const password = passInput ? passInput.value.trim() : '';

  const phone = normalizeNumbers(rawPhone);
  const cleaned = phone.replace(/[\s\-\+]/g, '');
  const phoneFormatted = cleaned.startsWith('964') ? '0' + cleaned.substring(3) : cleaned;

  if (phoneFormatted === '07505013736' || rawPhone.toLowerCase() === 'admin@kordobrand.com') {
    alert("ئەم پەڕەیە تایبەتە بە بەڕێوەبەری گشتی! بۆ چوونەژوورەوەی ئادمین تکایە بچۆرە پەڕەی admin.html.");
    return;
  }

  // Direct fast-path check for Executive Manager credentials
  if ((phoneFormatted === '07505319093' || rawPhone.toLowerCase() === 'manager@kordobrand.com') && password === 'Mhamad@#$9090') {
    localStorage.setItem('kordo_manager_token', 'KORDO_MANAGER_SUPER_SECRET_TOKEN_2026');
    setCurrentUser({ name: "بەڕێوەبەری گشتی", phone: "07505319093", role: "manager" });
    const loginModal = document.getElementById('managerLoginModal');
    const managerApp = document.getElementById('managerApp');
    if (loginModal) loginModal.style.display = 'none';
    if (managerApp) managerApp.style.display = 'grid';
    try {
      initManagerData();
    } catch (err) {
      console.warn("initManagerData warning:", err);
    }
    if (typeof showToast === 'function') {
      showToast("بەخێربێیت بەڕێوەبەری گشتی! دەسەڵاتی باڵای کۆردۆ 👑", "👑");
    }
    try {
      fetch('/api/manager/login', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ phone: phoneFormatted, password })
      }).catch(() => {});
    } catch (err) {}
    return;
  }

  // Server-based fallback
  try {
    const res = await fetch('/api/manager/login', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ phone: phoneFormatted, password })
    });
    const data = await res.json();
    if (data.success) {
      localStorage.setItem('kordo_manager_token', data.managerToken || 'KORDO_MANAGER_SUPER_SECRET_TOKEN_2026');
      setCurrentUser({ name: "بەڕێوەبەری گشتی", phone: phoneFormatted, role: "manager" });
      checkManagerAuth();
    } else {
      alert(data.message || "ژمارەی مۆبایل یان وشەی نهێنی بەڕێوەبەر هەڵەیە!");
    }
  } catch (err) {
    alert("ژمارەی مۆبایل یان وشەی نهێنی بەڕێوەبەر هەڵەیە!");
  }
}

function logoutManager() {
  localStorage.removeItem('kordo_manager_token');
  if (typeof localStorage !== 'undefined') {
    const cu = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
    if (cu && cu.role === 'manager') {
      localStorage.removeItem('kordo_user');
    }
  }
  window.location.reload();
}

function switchManagerSection(sectionName, element) {
  document.querySelectorAll('.admin-nav-item').forEach(el => el.classList.remove('active'));
  if (element) {
    element.classList.add('active');
  } else {
    const navItems = document.querySelectorAll('.admin-nav-item');
    if (sectionName === 'dashboard' && navItems[0]) navItems[0].classList.add('active');
    if (sectionName === 'orders' && navItems[1]) navItems[1].classList.add('active');
    if (sectionName === 'cancellations' && navItems[2]) navItems[2].classList.add('active');
    if (sectionName === 'products' && navItems[3]) navItems[3].classList.add('active');
    if (sectionName === 'database' && navItems[4]) navItems[4].classList.add('active');
  }

  const sections = ['dashboard', 'orders', 'cancellations', 'products', 'database'];
  sections.forEach(sec => {
    const el = document.getElementById(`sec-${sec}`);
    if (el) el.style.display = (sec === sectionName) ? 'block' : 'none';
  });

  if (sectionName === 'cancellations') {
    loadCancellations();
  } else if (sectionName === 'database') {
    loadDatabaseStats();
    if (typeof loadCrudTable === 'function') {
      loadCrudTable(currentCrudTable || 'products');
    }
  }
}

// Audio Alert Synthesis
function playOrderAlertSound() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(659.25, ctx.currentTime);
    gain1.gain.setValueAtTime(0.3, ctx.currentTime);
    gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start();
    osc1.stop(ctx.currentTime + 0.3);

    setTimeout(() => {
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(880, ctx.currentTime);
      gain2.gain.setValueAtTime(0.4, ctx.currentTime);
      gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start();
      osc2.stop(ctx.currentTime + 0.5);
    }, 150);
  } catch (e) {
    console.log("Audio alert playback error:", e);
  }
}

async function initManagerData() {
  loadMaintenanceStatus();
  if (typeof syncCategoriesFromServer === 'function') {
    await syncCategoriesFromServer();
  }
  loadOrders();
  loadCancellations();
  loadManagerProducts();
  renderCategories();
  loadDatabaseStats();

  if (managerPollInterval) clearInterval(managerPollInterval);
  managerPollInterval = setInterval(() => {
    loadOrders(true);
    loadCancellations();
  }, 3500);

  if (!window._managerStorageBound) {
    window._managerStorageBound = true;
    window.addEventListener('storage', (e) => {
      if (e.key === 'kordo_all_orders') {
        loadOrders(true);
      } else if (e.key === 'kordo_cancellation_requests') {
        loadCancellations();
      }
    });
  }
}

// Check if maintenance mode is active
function isMaintenanceModeActive() {
  const toggle = document.getElementById('maintenanceToggle');
  return (toggle && toggle.checked) || localStorage.getItem('kordo_maintenance_mode') === 'true';
}

// Maintenance Mode Controls
async function loadMaintenanceStatus() {
  const toggle = document.getElementById('maintenanceToggle');
  const label = document.getElementById('maintenanceStatusLabel');
  try {
    const res = await fetch('/api/system/status');
    const data = await res.json();
    if (data.success) {
      toggle.checked = data.maintenance_mode;
      updateMaintenanceUI(data.maintenance_mode);
    }
  } catch (e) {
    const isMaintenance = localStorage.getItem('kordo_maintenance_mode') === 'true';
    if (toggle) toggle.checked = isMaintenance;
    updateMaintenanceUI(isMaintenance);
  }
}

// Helper: Strict Maintenance Mode Check Before Any Change
function checkMaintenanceBeforeAction(actionName, onProceed) {
  if (!isMaintenanceModeActive()) {
    const proceed = confirm(
      `⚠️ ئاگاداری: پێش ئەنجامدانی هەر گۆڕانکارییەک (${actionName})، دەبێت سیستەم ناچالاک (Maintenance Mode) بێت تا کڕیاران تووشی هەڵە نەبن.\n\nئایا دەتەوێت ئێستا سیستەم ڕابگیرێت و ناچالاک بکرێت تا بتوانیت ئەم گۆڕانکارییە ئەنجام بدەیت؟`
    );
    if (!proceed) return;

    setMaintenanceState(true);
    if (typeof showToast === 'function') {
      showToast("سیستەم بۆ کڕیاران ناچالاک کرا تا بە ئارامی گۆڕانکارییەکان ئەنجام بدەیت ⚠️", "⚠️");
    }
  }

  if (typeof onProceed === 'function') {
    onProceed();
  }
}

async function setMaintenanceState(isEnabled) {
  const toggle = document.getElementById('maintenanceToggle');
  if (toggle) toggle.checked = isEnabled;
  localStorage.setItem('kordo_maintenance_mode', isEnabled ? 'true' : 'false');
  updateMaintenanceUI(isEnabled);

  try {
    await fetch('/api/admin/system/maintenance', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ maintenance_mode: isEnabled })
    });
  } catch (e) {}
}

async function toggleMaintenanceMode(isEnabled) {
  const toggle = document.getElementById('maintenanceToggle');

  // If user is trying to re-activate the store (turning maintenance mode OFF)
  if (!isEnabled) {
    const confirmCommit = confirm(
      "❓ دەتەوێت سەرجەم گۆڕانکارییەکان جێبەجێ بکرێن و سیستەم چالاک بکرێتەوە بۆ بەکارهێنەران؟\n\n(بە کلیک لەسەر 'بەڵێ'، سەرجەم نرخ، بەرهەم، و پۆلەکان لە فرۆشگادا کارا دەبن)."
    );
    if (!confirmCommit) {
      if (toggle) toggle.checked = true;
      return;
    }
  }

  await setMaintenanceState(isEnabled);

  const msg = isEnabled ? 
    "سیستەم بۆ بەکارهێنەران ڕاگیرا (ئێستا لە دۆخی ناچالاکدایە) ⚠️" : 
    "🎉 سەرجەم گۆڕانکارییەکان جێبەجێ کران و سیستەم بە سەرکەوتوویی بۆ بەکارهێنەران چالاک کرایەوە!";
  if (typeof showToast === 'function') showToast(msg, isEnabled ? '⚠️' : '✓');
}

function updateMaintenanceUI(isEnabled) {
  const label = document.getElementById('maintenanceStatusLabel');
  const desc = document.getElementById('maintenanceStatusDesc');
  if (!label) return;

  if (isEnabled) {
    label.textContent = "سیستەم ڕاگیراوە (لەژێر گۆڕانکاریدایە) ⚠️";
    label.style.color = "#ef4444";
    if (desc) desc.innerHTML = `<span style="color:#ef4444; font-weight:700;">سیستەم بۆ بەکارهێنەران داخراوە. ئێستا دەتوانیت بەرهەم یان پۆلەکان بسڕیتەوە و نوێیان بکەیتەوە.</span>`;
  } else {
    label.textContent = "سیستەم کراوەیە (چالاکە) ✓";
    label.style.color = "#22c55e";
    if (desc) desc.innerHTML = `ئەگەر ئەم دوگمەیە دابگریت، وێبسایتەکە بۆ هەموو کڕیاران دادەخرێت تا بە دڵی خۆت بەرهەم یان پۆلەکان بسڕیتەوە.`;
  }
}

// Orders Management
async function loadOrders(isPolling = false) {
  let orders = [];
  if (typeof fetchOrdersWithFallback === 'function') {
    const res = await fetchOrdersWithFallback('/api/admin/orders');
    orders = res.orders || [];
  } else {
    orders = (typeof readStorageJson === 'function') ? readStorageJson('kordo_all_orders', []) : [];
  }

  const latestOrder = orders.length > 0 ? orders[0] : null;
  const topOrderKey = latestOrder ? String(latestOrder.order_code || latestOrder.orderId || latestOrder.id) : null;
  const isNewOrderArrived = hasLoadedOrdersOnce && isPolling && latestOrder && (
    orders.length > lastKnownOrdersCount ||
    (topOrderKey && topOrderKey !== lastKnownTopOrderKey)
  );

  if (isNewOrderArrived) {
    playOrderAlertSound();
    const dtText = (typeof formatOrderDateTimeText === 'function')
      ? formatOrderDateTimeText(latestOrder)
      : (latestOrder.created_at || '');
    if (typeof showToast === 'function') {
      showToast(`داواکارییەکی نوێ گەیشت (#${latestOrder.order_code || latestOrder.id}) لەلایەن ${latestOrder.customer_name} — ${dtText}`, '🔔', 8000);
    }
    if (typeof showLiveNewOrderBanner === 'function') {
      showLiveNewOrderBanner('managerLiveNewOrderAlert', latestOrder, "switchManagerSection('orders')");
    }
    if (typeof loadDatabaseStats === 'function') {
      loadDatabaseStats();
    }
  }
  hasLoadedOrdersOnce = true;
  lastKnownOrdersCount = orders.length;
  lastKnownTopOrderKey = topOrderKey;

  const statOrdersCount = document.getElementById('statOrdersCount');
  const statRevenue = document.getElementById('statRevenue');
  const statTopProfit = document.getElementById('statTopProfit');
  const navBadge = document.getElementById('navOrdersBadge');

  if (statOrdersCount) statOrdersCount.textContent = orders.length;
  if (navBadge) {
    const pendingCount = orders.filter(o => o.status === 'Pending').length;
    navBadge.textContent = pendingCount;
    navBadge.style.display = pendingCount > 0 ? 'inline-block' : 'none';
  }

  let totalRev = 0;
  orders.forEach(o => totalRev += (o.total_amount || 0));
  const estimatedProfit = Math.round(totalRev * 0.35);

  if (statRevenue) statRevenue.textContent = `${totalRev.toLocaleString()} د.ع`;
  if (statTopProfit) statTopProfit.textContent = `${estimatedProfit.toLocaleString()} د.ع`;

  const tbody = document.getElementById('ordersTableBody');
  const fullContainer = document.getElementById('fullOrdersListContainer');

  if (tbody) {
    if (orders.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; color:var(--text-muted); padding:2rem;">هیچ داواکارییەک لە داتابەیس نییە</td></tr>`;
    } else {
      tbody.innerHTML = orders.slice(0, 8).map(o => `
        <tr>
          <td><strong style="color:var(--gold-400); font-family:monospace;">#${o.order_code}</strong></td>
          <td><strong>${o.customer_name}</strong></td>
          <td dir="ltr" style="text-align:start;">${o.customer_phone}</td>
          <td>${o.city} - ${o.address}</td>
          <td style="font-weight:800; color:var(--gold-400);">${(o.total_amount || 0).toLocaleString()} د.ع</td>
          <td>${typeof renderOrderDateTimeBadge === 'function' ? renderOrderDateTimeBadge(o, true) : (o.created_at || o.orderDate || 'ئەمڕۆ')}</td>
          <td>
            <span class="badge-status" style="${o.status === 'Approved' ? 'background:rgba(34,197,94,0.15); color:#22c55e;' : (o.status === 'Rejected' ? 'background:rgba(239,68,68,0.15); color:#ef4444;' : (o.status === 'Cancellation Requested' ? 'background:rgba(245,158,11,0.15); color:#f59e0b;' : 'background:rgba(234,179,8,0.15); color:var(--gold-400);'))}">
              ${o.status === 'Approved' ? 'قبووڵکرا ✓' : (o.status === 'Rejected' ? 'ڕەتکرایەوە ✕' : (o.status === 'Cancellation Requested' ? 'داوای هەڵوەشاندنەوە ⏳' : 'چاوەڕوان ⏳'))}
            </span>
          </td>
          <td>
            ${o.status !== 'Approved' && o.status !== 'Rejected' ? `
              <div style="display:flex; gap:0.35rem; align-items:center;">
                <button type="button" class="btn btn-primary" style="padding:0.35rem 0.65rem; font-size:0.75rem;" onclick="approveOrder(${o.id})">
                  قبووڵکردن ✓
                </button>
                <button type="button" class="btn btn-outline" style="border-color:#ef4444; color:#ef4444; padding:0.35rem 0.65rem; font-size:0.75rem;" onclick="rejectOrder(${o.id})">
                  ڕەتکردنەوە ✕
                </button>
              </div>
            ` : (o.status === 'Approved' ? `<span style="color:#22c55e; font-size:0.85rem; font-weight:700;">پەسەندکرا ✓</span>` : `<span style="color:#ef4444; font-size:0.85rem; font-weight:700;">ڕەتکراوە ✕</span>`)}
          </td>
        </tr>
      `).join('');
    }
  }

  if (fullContainer) {
    fullContainer.innerHTML = orders.length === 0
      ? `<div style="text-align:center; color:var(--text-muted); padding:2rem;">هیچ داواکارییەک لە داتابەیس نییە</div>`
      : orders.map(o => `
      <div style="background:var(--bg-surface); border:1px solid var(--border-color); border-radius:var(--radius-md); padding:1.25rem; margin-bottom:1rem;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem; margin-bottom:0.75rem;">
          <div style="display:flex; align-items:center; flex-wrap:wrap; gap:0.75rem;">
            <h4 style="font-size:1.1rem; font-weight:800; color:var(--gold-400); font-family:monospace; margin:0;">داواکاری #${o.order_code}</h4>
            ${typeof renderOrderDateTimeBadge === 'function' ? renderOrderDateTimeBadge(o, false) : ''}
          </div>
          <span class="badge-status" style="${o.status === 'Approved' ? 'background:rgba(34,197,94,0.15); color:#22c55e;' : (o.status === 'Rejected' ? 'background:rgba(239,68,68,0.15); color:#ef4444;' : (o.status === 'Cancellation Requested' ? 'background:rgba(245,158,11,0.15); color:#f59e0b;' : 'background:rgba(234,179,8,0.15); color:var(--gold-400);'))}">
            ${o.status === 'Approved' ? 'قبووڵکراوە' : (o.status === 'Rejected' ? 'ڕەتکراوەتەوە' : (o.status === 'Cancellation Requested' ? 'داواکاری هەڵوەشاندنەوە نێردراوە' : 'چاوەڕوانە'))}
          </span>
        </div>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(190px, 1fr)); gap:0.85rem; font-size:0.88rem; color:var(--text-secondary); margin-bottom:0.75rem;">
          <div><strong>کڕیار:</strong> ${o.customer_name}</div>
          <div><strong>مۆبایل:</strong> <span dir="ltr">${o.customer_phone}</span></div>
          <div><strong>ناونیشان:</strong> ${o.city} - ${o.address}</div>
          <div><strong>بەروار و کات:</strong> ${typeof formatOrderDateTimeText === 'function' ? formatOrderDateTimeText(o) : (o.created_at || o.orderDate || 'ئەمڕۆ')}</div>
        </div>
        <div style="border-top:1px dashed var(--border-color); padding-top:0.75rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem;">
          <span style="font-weight:900; color:var(--gold-400); font-size:1.1rem;">کۆی گشتی: ${(o.total_amount || 0).toLocaleString()} د.ع</span>
          ${o.status !== 'Approved' && o.status !== 'Rejected' ? `
            <div style="display:flex; gap:0.5rem; align-items:center;">
              <button type="button" class="btn btn-primary" style="padding:0.4rem 1rem; font-size:0.85rem;" onclick="approveOrder(${o.id})">
                قبووڵکردنی داواکاری ✓
              </button>
              <button type="button" class="btn btn-outline" style="border-color:#ef4444; color:#ef4444; padding:0.4rem 1rem; font-size:0.85rem;" onclick="rejectOrder(${o.id})">
                ڕەتکردنەوەی داواکاری ✕
              </button>
            </div>
          ` : (o.status === 'Approved' ? `<span style="color:#22c55e; font-weight:800;">✓ ئەم داواکارییە لە داتابەیس قبووڵکراوە</span>` : `<span style="color:#ef4444; font-weight:800;">✕ ئەم داواکارییە هەڵوەشێنراوەتەوە</span>`)}
        </div>
      </div>
    `).join('');
  }
}

async function approveOrder(orderId) {
  let approvedOrder = null;
  const orders = (typeof readStorageJson === 'function') ? readStorageJson('kordo_all_orders', []) : [];
  const found = orders.find(o => Number(o.id) === Number(orderId) || String(o.id) === String(orderId) || o.orderId === orderId || o.order_code === orderId);
  if (found) {
    found.status = 'Approved';
    approvedOrder = found;
    localStorage.setItem('kordo_all_orders', JSON.stringify(orders));
  }

  try {
    await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
      method: 'PUT',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ status: 'Approved' })
    });
  } catch (e) {}

  // Broadcast customer notification
  try {
    const notifications = (typeof readStorageJson === 'function') ? readStorageJson('kordo_approved_notifications', []) : [];
    notifications.push({
      id: Date.now(),
      orderCode: approvedOrder ? (approvedOrder.order_code || approvedOrder.orderId || orderId) : orderId,
      customerName: approvedOrder ? (approvedOrder.customer_name || approvedOrder.name || '') : '',
      customerPhone: approvedOrder ? (approvedOrder.customer_phone || approvedOrder.phone || '') : '',
      totalAmount: approvedOrder ? (approvedOrder.total_amount || approvedOrder.totalAmount || 0) : 0,
      orderCreatedAt: approvedOrder ? (approvedOrder.created_timestamp || approvedOrder.created_at || approvedOrder.orderDate || null) : null,
      status: 'Approved',
      timestamp: Date.now(),
      shown: false
    });
    localStorage.setItem('kordo_approved_notifications', JSON.stringify(notifications));

    // Update customer last order if matching
    const lastCust = (typeof readStorageJson === 'function') ? readStorageJson('kordo_last_customer_order', null) : null;
    if (lastCust) {
      lastCust.status = 'Approved';
      lastCust.approvedAt = Date.now();
      localStorage.setItem('kordo_last_customer_order', JSON.stringify(lastCust));
    }
  } catch (e) {}

  loadOrders();
  loadCancellations();
  loadDatabaseStats();
  playOrderAlertSound();

  if (typeof showToast === 'function') {
    showToast("داواکاری قبووڵ کرا و ئاگاداری بۆ کڕیار نێردرا ✓", '✓');
  } else {
    alert("داواکاری قبووڵ کرا و ئاگاداری بۆ کڕیار نێردرا ✓");
  }
}

async function rejectOrder(orderId) {
  if (!confirm(`ئایا دڵنیایت لە ڕەتکردنەوە و هەڵوەشاندنەوەی ئەم داواکارییە (#${orderId})؟`)) return;

  let rejectedOrder = null;
  const orders = (typeof readStorageJson === 'function') ? readStorageJson('kordo_all_orders', []) : [];
  const found = orders.find(o => Number(o.id) === Number(orderId) || String(o.id) === String(orderId) || o.orderId === orderId || o.order_code === orderId);
  if (found) {
    found.status = 'Rejected';
    rejectedOrder = found;
    localStorage.setItem('kordo_all_orders', JSON.stringify(orders));
  }

  // Update backend API
  try {
    await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
      method: 'PUT',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ status: 'Rejected' })
    });
  } catch (e) {}

  // Update matching cancellation request in kordo_cancellation_requests
  try {
    const cancellations = (typeof readStorageJson === 'function') ? readStorageJson('kordo_cancellation_requests', []) : [];
    const code = rejectedOrder ? (rejectedOrder.order_code || rejectedOrder.orderId) : orderId;
    cancellations.forEach(c => {
      if (c.order_code === code || c.order_id === orderId) {
        c.status = 'Approved_Rejection';
      }
    });
    localStorage.setItem('kordo_cancellation_requests', JSON.stringify(cancellations));
  } catch (e) {}

  // Broadcast customer notification
  try {
    const notifications = (typeof readStorageJson === 'function') ? readStorageJson('kordo_approved_notifications', []) : [];
    notifications.push({
      id: Date.now(),
      orderCode: rejectedOrder ? (rejectedOrder.order_code || rejectedOrder.orderId || orderId) : orderId,
      customerName: rejectedOrder ? (rejectedOrder.customer_name || rejectedOrder.name || '') : '',
      customerPhone: rejectedOrder ? (rejectedOrder.customer_phone || rejectedOrder.phone || '') : '',
      orderCreatedAt: rejectedOrder ? (rejectedOrder.created_timestamp || rejectedOrder.created_at || rejectedOrder.orderDate || null) : null,
      status: 'Rejected',
      timestamp: Date.now(),
      shown: false
    });
    localStorage.setItem('kordo_approved_notifications', JSON.stringify(notifications));

    // Update customer last order if matching
    const lastCust = (typeof readStorageJson === 'function') ? readStorageJson('kordo_last_customer_order', null) : null;
    if (lastCust && (lastCust.orderId === orderId || (rejectedOrder && lastCust.orderId === (rejectedOrder.order_code || rejectedOrder.orderId)))) {
      lastCust.status = 'Rejected';
      localStorage.setItem('kordo_last_customer_order', JSON.stringify(lastCust));
    }
  } catch (e) {}

  loadOrders();
  loadCancellations();
  if (typeof loadDatabaseStats === 'function') loadDatabaseStats();

  if (typeof showToast === 'function') {
    showToast("داواکارییەکە ڕەتکرایەوە و هەڵوەشێنرایەوە ✕", '✕');
  } else {
    alert("داواکارییەکە ڕەتکرایەوە و هەڵوەشێنرایەوە ✕");
  }
}

async function loadCancellations() {
  const container = document.getElementById('cancellationsTableBody');
  const badge = document.getElementById('navCancellationsBadge');

  let cancellations = [];
  if (typeof fetchCancellationsWithFallback === 'function') {
    const res = await fetchCancellationsWithFallback();
    cancellations = res.cancellations || [];
  } else {
    cancellations = (typeof readStorageJson === 'function') ? readStorageJson('kordo_cancellation_requests', []) : [];
  }

  // Update badge
  const pendingCount = cancellations.filter(c => c.status === 'Pending').length;
  if (badge) {
    if (pendingCount > 0) {
      badge.textContent = pendingCount;
      badge.style.display = 'inline-block';
    } else {
      badge.style.display = 'none';
    }
  }

  if (!container) return;

  if (cancellations.length === 0) {
    container.innerHTML = `
      <tr>
        <td colspan="8" style="text-align:center; padding:2rem; color:var(--text-muted);">
          هیچ داواکارییەکی پەشیمانبوونەوە لە کڕین بوونی نییە.
        </td>
      </tr>
    `;
    return;
  }

  container.innerHTML = cancellations.map(c => {
    const isPending = c.status === 'Pending';
    const cleanPhone = (c.customer_phone || '').replace(/\D/g, '');
    const waLink = cleanPhone ? `https://wa.me/964${cleanPhone.replace(/^0+/, '')}` : '#';

    return `
      <tr>
        <td style="font-family:monospace; font-weight:800; color:var(--gold-400);">#${c.order_code}</td>
        <td><strong>${c.customer_name || 'کڕیار'}</strong></td>
        <td dir="ltr" style="text-align:start;">${c.customer_phone || '-'}</td>
        <td style="max-width:180px; font-size:0.82rem;">${c.product_name || '-'}</td>
        <td style="max-width:220px; font-size:0.82rem; color:var(--text-primary); line-height:1.5;">${c.reason}</td>
        <td>${typeof renderOrderDateTimeBadge === 'function' ? renderOrderDateTimeBadge(c, true) : `<span style="font-size:0.75rem; color:var(--text-secondary);">${c.created_at || 'ئەمڕۆ'}</span>`}</td>
        <td>
          <span class="badge-status" style="${isPending ? 'background:rgba(239,68,68,0.15); color:#ef4444;' : 'background:rgba(34,197,94,0.15); color:#22c55e;'}">
            ${isPending ? 'چاوەڕوانی ڕەتکردنەوە ⏳' : 'ئۆردەر هەڵوەشێنرایەوە ✓'}
          </span>
        </td>
        <td>
          <div style="display:flex; gap:0.4rem; align-items:center;">
            ${isPending ? `
              <button type="button" class="btn btn-primary" style="background:#ef4444; border-color:#ef4444; padding:0.35rem 0.75rem; font-size:0.75rem; color:#fff;" onclick="rejectOrder('${c.order_code}')">
                ڕەتکردنەوەی ئۆردەر ✕
              </button>
            ` : `<span style="color:#22c55e; font-size:0.8rem; font-weight:700;">هەڵوەشێنراوەتەوە</span>`}
            ${cleanPhone ? `
              <a href="${waLink}" target="_blank" class="btn btn-outline" style="padding:0.35rem 0.65rem; font-size:0.75rem; text-decoration:none;" title="پەیوەندی بە وەتسئەپ">
                💬 وەتسئەپ
              </a>
            ` : ''}
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

// Category Management (getCustomCategories & saveCustomCategories provided by js/data.js)

function renderCategories() {
  const cats = getCustomCategories();
  
  const prodCategorySelect = document.getElementById('prodCategory');
  if (prodCategorySelect) {
    prodCategorySelect.innerHTML = cats.map(c => `
      <option value="${c.key}">${c.name_ku}</option>
    `).join('');
  }

  const catsListContainer = document.getElementById('managerCategoriesList');
  if (catsListContainer) {
    catsListContainer.innerHTML = cats.map(c => `
      <div style="background:var(--bg-surface); border:1px solid var(--border-color); border-radius:var(--radius-md); padding:0.6rem 1rem; display:flex; justify-content:space-between; align-items:center;">
        <div>
          <strong style="color:var(--gold-400); font-size:0.95rem;">${c.name_ku}</strong>
          <span style="font-size:0.75rem; color:var(--text-muted); margin-inline-start:0.5rem;">(${c.key})</span>
        </div>
        <button type="button" class="btn btn-outline" style="padding:0.25rem 0.6rem; font-size:0.75rem; color:#ef4444; border-color:#ef4444;" onclick="deleteCategory('${c.key}')">
          سڕینەوە 🗑️
        </button>
      </div>
    `).join('');
  }
}

function handleAddNewCategory(e) {
  if (e) e.preventDefault();
  checkMaintenanceBeforeAction("دروستکردنی پۆلی نوێ", async () => {
    const nameInput = document.getElementById('newCategoryNameKu');
    if (!nameInput) return;
    const name_ku = nameInput.value.trim();
    if (!name_ku) {
      alert("تکایە ناوی پۆلەکە بنووسە!");
      return;
    }

    const key = 'cat_' + Date.now();
    const catObj = { key, name_ku, name_en: name_ku, name_ar: name_ku };
    if (typeof saveCategoryWithServer === 'function') {
      await saveCategoryWithServer(catObj);
    } else {
      const cats = getCustomCategories();
      cats.push(catObj);
      saveCustomCategories(cats);
    }
    nameInput.value = '';
    renderCategories();
    if (typeof showToast === 'function') showToast(`پۆلی نوێ "${name_ku}" بە سەرکەوتوویی دروستکرا! ✓`, '🏷️');
  });
}

// Helper for persistent deleted products blacklist
function getDeletedProductIds() {
  try {
    return JSON.parse(localStorage.getItem('kordo_deleted_products')) || [];
  } catch(e) {
    return [];
  }
}

function addDeletedProductId(id) {
  const list = getDeletedProductIds();
  const idNum = Number(id);
  const idStr = String(id);
  if (!list.includes(idNum)) list.push(idNum);
  if (!list.includes(idStr)) list.push(idStr);
  localStorage.setItem('kordo_deleted_products', JSON.stringify(list));
}

// Sync current PRODUCTS_DATA state to localStorage so the storefront always reads correctly
// Use this if products are still showing on storefront after deletion
function syncProductsToStorage() {
  checkMaintenanceBeforeAction("هاوکارکردنی داتای بەرهەمەکان", () => {
    // Write current PRODUCTS_DATA (minus deleted ones) to kordo_custom_products
    const deletedIds = getDeletedProductIds();
    const currentList = Array.isArray(PRODUCTS_DATA) ? PRODUCTS_DATA.filter(p =>
      !deletedIds.includes(Number(p.id)) && !deletedIds.includes(String(p.id))
    ) : [];
    localStorage.setItem('kordo_custom_products', JSON.stringify(currentList));
    
    if (typeof showToast === 'function') {
      showToast(`داتای ${currentList.length} بەرهەم بە سەرکەوتوویی هاوکار کرا! ئێستا لای کڕیاران درووست نیشان دەدات. ✓`, '✓');
    }
    loadManagerProducts();
  });
}

function deleteCategory(key) {
  checkMaintenanceBeforeAction("سڕینەوەی پۆل", async () => {
    let cats = getCustomCategories();
    if (cats.length <= 1) {
      alert("پێویستە بەلایەنی کەم یەک پۆل لە فرۆشگادا بمێنێتەوە!");
      return;
    }
    const catObj = cats.find(c => c.key === key);
    const catName = catObj ? catObj.name_ku : key;
    if (!confirm(`ئایا دڵنیایت لە سڕینەوەی پۆلی "${catName}" لە سیستەم؟`)) return;

    if (typeof deleteCategoryWithServer === 'function') {
      await deleteCategoryWithServer(key);
    } else {
      cats = cats.filter(c => c.key !== key);
      saveCustomCategories(cats);
    }
    renderCategories();
    if (typeof showToast === 'function') showToast(`پۆلی "${catName}" بە سەرکەوتوویی سڕایەوە! 🗑️`, '🗑️');
  });
}

// Products Management
async function loadManagerProducts() {
  const tbody = document.getElementById('productsTableBody');
  if (!tbody) return;

  let localCustom = null;
  try {
    const stored = localStorage.getItem('kordo_custom_products');
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) localCustom = parsed;
    }
  } catch (err) {}

  let products = [];
  let serverLoaded = false;
  if (typeof fetchProductsWithFallback === 'function') {
    const res = await fetchProductsWithFallback();
    if (res.serverLoaded) {
      serverLoaded = true;
      products = res.products;
    }
  }

  if (!serverLoaded) {
    if (Array.isArray(localCustom)) {
      products = localCustom;
    } else if (typeof PRODUCTS_DATA !== 'undefined') {
      products = PRODUCTS_DATA.map(p => ({
        id: p.id,
        name_ku: p.name?.ku || p.name_ku || 'بەرهەم',
        category: p.category,
        price: p.price,
        discount_percent: p.discount_percent || 0,
        sizes: p.sizes,
        colors: p.colors,
        image_url: p.image || null,
        image: p.image || null
      }));
    }
    const deletedIds = getDeletedProductIds();
    products = products.filter(p => !deletedIds.includes(Number(p.id)) && !deletedIds.includes(String(p.id)));
  } else if (typeof mapServerProductToStorefront === 'function') {
    PRODUCTS_DATA = products.map(mapServerProductToStorefront).filter(Boolean);
  }
  window._latestDashboardProducts = products;

  const categories = getCustomCategories();

  tbody.innerHTML = products.map(p => {
    const hasDiscount = p.discount_percent > 0;
    const finalPrice = hasDiscount ? Math.round(p.price * (1 - p.discount_percent / 100)) : p.price;
    const firstColorWithImg = Array.isArray(p.colors) ? p.colors.find(c => c.image) : null;
    const imgSrc = p.image || p.image_url || (firstColorWithImg ? firstColorWithImg.image : null);
    const thumbImg = imgSrc
      ? `<img src="${imgSrc}" style="width:45px; height:45px; object-fit:contain; border-radius:6px; background:var(--bg-surface);">`
      : `<span style="font-size:1.5rem;">👕</span>`;

    const colorsCount = p.colors ? p.colors.length : 0;
    const colorsWithImg = p.colors ? p.colors.filter(c => c.image).length : 0;
    const catName = (typeof resolveCategoryDisplayName === 'function')
      ? resolveCategoryDisplayName(p.category || p.categoryKey, 'ku')
      : (categories.find(c => c.key === p.category)?.name_ku || p.category);

    return `
      <tr>
        <td>${thumbImg}</td>
        <td>
          <strong>${p.name_ku || p.name?.ku || 'بەرهەم'}</strong>
          ${hasDiscount ? `<div style="font-size:0.75rem; color:#ef4444; font-weight:800;">نرخی ئێستا: ${finalPrice.toLocaleString()} د.ع</div>` : ''}
        </td>
        <td>${catName}</td>
        <td>
          <input type="number" id="admin-price-${p.id}" value="${p.price}" style="width:95px; padding:0.4rem 0.5rem; background:var(--bg-surface); border:1px solid var(--border-color); border-radius:6px; color:var(--text-primary); font-weight:700;"> د.ع
        </td>
        <td>
          <div style="display:flex; align-items:center; gap:0.4rem;">
            <input type="number" min="0" max="90" id="admin-discount-${p.id}" value="${p.discount_percent || 0}" style="width:65px; padding:0.4rem 0.5rem; background:var(--bg-surface); border:1px solid var(--border-color); border-radius:6px; color:var(--gold-400); font-weight:800;"> %
            ${hasDiscount ? `<span style="color:#ef4444; font-size:0.75rem; font-weight:800;">چالاکە</span>` : ''}
          </div>
        </td>
        <td style="font-size:0.8rem; color:var(--text-secondary);">
          <div>🎨 ${colorsCount} ڕەنگ</div>
          ${colorsWithImg > 0 ? `<div style="color:#22c55e; font-size:0.75rem;">✓ ${colorsWithImg} بە وێنەی تایبەت</div>` : `<div style="color:#f59e0b; font-size:0.72rem;">⚠️ وێنە ببەستەوە</div>`}
        </td>
        <td>
          <button type="button" class="btn-activate" onclick="activateProductChanges('${p.id}')">
            <span>چالاک کردن ✓</span>
          </button>
        </td>
        <td>
          <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
            <button type="button" class="btn btn-outline" style="padding:0.35rem 0.65rem; font-size:0.75rem; color:var(--gold-400); border-color:var(--gold-500); white-space:nowrap;" onclick="openEditProductModal('${p.id}')">
              ✏️ دەستکاری
            </button>
            <button type="button" class="btn btn-outline" style="padding:0.35rem 0.65rem; font-size:0.75rem; color:#ef4444; border-color:#ef4444; white-space:nowrap;" onclick="deleteProduct('${p.id}')">
              🗑️ سڕینەوە
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

async function activateProductChanges(productId) {
  checkMaintenanceBeforeAction("گۆڕینی نرخ و داشکان", async () => {
    const priceInput = document.getElementById(`admin-price-${productId}`);
    const discountInput = document.getElementById(`admin-discount-${productId}`);

    if (!priceInput || !discountInput) return;

    const newPrice = Number(priceInput.value);
    const newDiscount = Number(discountInput.value);

    try {
      await fetch(`/api/products/${productId}`, {
        method: 'PUT',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ price: newPrice, discount_percent: newDiscount })
      });
    } catch (e) {}

    try {
      let customList = JSON.parse(localStorage.getItem('kordo_custom_products')) || PRODUCTS_DATA;
      customList = customList.map(p => {
        if (Number(p.id) === Number(productId) || String(p.id) === String(productId)) {
          return { ...p, price: newPrice, discount_percent: newDiscount };
        }
        return p;
      });
      localStorage.setItem('kordo_custom_products', JSON.stringify(customList));
    } catch(e) {}

    if (typeof PRODUCTS_DATA !== 'undefined') {
      PRODUCTS_DATA = PRODUCTS_DATA.map(p => {
        if (Number(p.id) === Number(productId) || String(p.id) === String(productId)) {
          return { ...p, price: newPrice, discount_percent: newDiscount };
        }
        return p;
      });
    }

    loadManagerProducts();

    if (typeof showToast === 'function') {
      showToast(`نرخ و داشکانی بەرهەم #${productId} تۆمارکرا! دوای چالاککردنەوەی سیستەم بۆ کڕیاران کارا دەبێت. ✓`, '✓');
    } else {
      alert(`نرخ و داشکانی بەرهەم #${productId} تۆمارکرا!`);
    }
  });
}

// Delete Product (Only allowed when system is under maintenance!)
async function deleteProduct(id) {
  checkMaintenanceBeforeAction("سڕینەوەی بەرهەم", async () => {
    if (!confirm(`ئایا دڵنیایت لە سڕینەوەی ئەم بەرهەمە (#${id}) لە داتابەیس؟`)) return;

    // 1. Mark as deleted in persistent blacklist
    addDeletedProductId(id);

    // 2. Remove from custom products in localStorage
    //    If kordo_custom_products was never set, initialize it from PRODUCTS_DATA first
    //    This ensures the storefront always reads from localStorage (not hardcoded data)
    try {
      let customList = JSON.parse(localStorage.getItem('kordo_custom_products'));
      if (!Array.isArray(customList)) {
        // First deletion ever — seed the list from current PRODUCTS_DATA
        customList = Array.isArray(PRODUCTS_DATA) ? [...PRODUCTS_DATA] : [];
      }
      customList = customList.filter(p => Number(p.id) !== Number(id) && String(p.id) !== String(id));
      localStorage.setItem('kordo_custom_products', JSON.stringify(customList));
    } catch(e) {}

    // 3. Remove from in-memory PRODUCTS_DATA
    if (typeof PRODUCTS_DATA !== 'undefined' && Array.isArray(PRODUCTS_DATA)) {
      PRODUCTS_DATA = PRODUCTS_DATA.filter(p => Number(p.id) !== Number(id) && String(p.id) !== String(id));
    }

    // 4. Send delete to backend API if available
    try {
      await fetch(`/api/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
    } catch(e) {}

    // 5. Re-render table immediately
    loadManagerProducts();

    // 6. Visual notification
    if (typeof showToast === 'function') {
      showToast(`بەرهەم #${id} بە سەرکەوتوویی لە داتابەیس سڕایەوە! 🗑️`, '🗑️');
    }
  });
}

// Product Modal & Color-Image Linking handlers are provided by js/product_editor.js

// Database Stats & Financial Inspector (General Manager Exclusive)
async function loadDatabaseStats() {
  const usersTbody = document.getElementById('dbUsersTableBody');
  const totalUsersCard = document.getElementById('dbTotalUsersCount');

  let defaultUsers = [
    { id: 1, full_name: "محەمەد ئادمین", email: "admin@kordobrand.com", password: "Mhamad@#$1010", role: "admin", created_at: "2026-11-14 14:30:00" },
    { id: 2, full_name: "بەڕێوەبەری گشتی", email: "manager@kordobrand.com", password: "Mhamad@#$9090", role: "manager", created_at: "2026-11-14 14:30:00" },
    { id: 3, full_name: "ئارام ئەحمەد", email: "aram@gmail.com", password: "AramPassword123", role: "customer", created_at: "2026-11-15 10:15:00" },
    { id: 4, full_name: "ڕەوەند کەمال", email: "rawand@gmail.com", password: "Rawand@2026", role: "customer", created_at: "2026-11-16 08:45:00" }
  ];

  let registeredUsers = [];
  try {
    registeredUsers = JSON.parse(localStorage.getItem('kordo_registered_users')) || [];
  } catch(e) {}

  let users = [...defaultUsers];
  if (Array.isArray(registeredUsers) && registeredUsers.length > 0) {
    registeredUsers.forEach(ru => {
      if (!users.some(u => u.email && ru.email && u.email.toLowerCase() === ru.email.toLowerCase())) {
        users.push(ru);
      }
    });
  }

  try {
    const res = await fetch('/api/admin/users');
    const data = await res.json();
    if (data.success && data.users && data.users.length > 0) {
      data.users.forEach(su => {
        if (!users.some(u => u.email && su.email && u.email.toLowerCase() === su.email.toLowerCase())) {
          users.push(su);
        }
      });
    }
  } catch (e) {}

  window._managerUserPasswords = {};
  if (totalUsersCard) totalUsersCard.textContent = users.length;
  if (usersTbody) {
    usersTbody.innerHTML = users.map(u => {
      window._managerUserPasswords[String(u.id)] = u.password || '';
      return `
      <tr>
        <td>#${u.id}</td>
        <td><strong>${u.full_name || u.name}</strong></td>
        <td dir="ltr" style="text-align:start;">${u.email || '-'}</td>
        <td dir="ltr" style="text-align:start; font-family:monospace; font-weight:800; color:var(--gold-400);">
          <span class="user-pwd-text" id="pwd-val-${u.id}">${u.password || '••••••••'}</span>
          <button type="button" onclick="toggleUserPasswordDisplay('${u.id}')" style="background:none; border:none; cursor:pointer; font-size:1rem; margin-inline-start:0.4rem;" title="پیشاندان / شاردنەوە">👁️</button>
        </td>
        <td>
          <span style="font-weight:800; color:${u.role === 'manager' ? '#eab308' : (u.role === 'admin' ? 'var(--gold-400)' : '#94a3b8')};">
            ${u.role === 'manager' ? 'بەڕێوەبەر 👑' : (u.role === 'admin' ? 'ئادمین 🔐' : 'کڕیار 👤')}
          </span>
        </td>
        <td style="font-size:0.8rem; color:var(--text-muted);">${typeof renderOrderDateTimeBadge === 'function' && u.created_at ? renderOrderDateTimeBadge(u.created_at, true) : (u.created_at || 'تازە')}</td>
      </tr>
    `;
    }).join('');
  }

  // Financials & Profits
  const ordersTbody = document.getElementById('dbOrdersTableBody');
  const totalRevCard = document.getElementById('dbTotalRevenue');
  const totalProfitCard = document.getElementById('dbTotalProfit');

  let orders = [];
  if (typeof fetchOrdersWithFallback === 'function') {
    const res = await fetchOrdersWithFallback('/api/admin/orders');
    orders = res.orders || [];
  } else {
    orders = (typeof readStorageJson === 'function') ? readStorageJson('kordo_all_orders', []) : [];
  }

  let totalRev = 0;
  orders.forEach(o => totalRev += (o.total_amount || 0));
  const estimatedProfit = Math.round(totalRev * 0.35);

  if (totalRevCard) totalRevCard.textContent = `${totalRev.toLocaleString()} د.ع`;
  if (totalProfitCard) totalProfitCard.textContent = `${estimatedProfit.toLocaleString()} د.ع`;

  if (ordersTbody) {
    if (orders.length === 0) {
      ordersTbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:var(--text-muted); padding:2rem;">هیچ ئۆردەرێک لە داتابەیس نییە</td></tr>`;
    } else {
      ordersTbody.innerHTML = orders.map(o => {
        const orderRev = o.total_amount || 0;
        const profit = Math.round(orderRev * 0.35);
        return `
          <tr>
            <td><strong style="color:var(--gold-400); font-family:monospace;">#${o.order_code}</strong></td>
            <td><strong>${o.customer_name}</strong></td>
            <td dir="ltr" style="text-align:start;">${o.customer_phone}</td>
            <td>${typeof renderOrderDateTimeBadge === 'function' ? renderOrderDateTimeBadge(o, true) : (o.created_at || o.orderDate || 'ئەمڕۆ')}</td>
            <td style="font-weight:800; color:var(--gold-400);">${orderRev.toLocaleString()} د.ع</td>
            <td style="font-weight:800; color:#22c55e;">+${profit.toLocaleString()} د.ع (35%)</td>
            <td>
              <span class="badge-status" style="${o.status === 'Approved' ? 'background:rgba(34,197,94,0.15); color:#22c55e;' : (o.status === 'Rejected' ? 'background:rgba(239,68,68,0.15); color:#ef4444;' : (o.status === 'Cancellation Requested' ? 'background:rgba(245,158,11,0.15); color:#f59e0b;' : 'background:rgba(234,179,8,0.15); color:var(--gold-400);'))}">
                ${o.status === 'Approved' ? 'قبووڵکرا ✓' : (o.status === 'Rejected' ? 'ڕەتکرایەوە ✕' : (o.status === 'Cancellation Requested' ? 'داوای هەڵوەشاندنەوە ⏳' : 'چاوەڕوان ⏳'))}
              </span>
            </td>
          </tr>
        `;
      }).join('');
    }
  }

  // SQLite Schema (Live counts from server or local fallback)
  const container = document.getElementById('dbTablesGrid');
  if (container) {
    let serverCounts = null;
    try {
      const tRes = await fetch('/api/admin/db/tables');
      const tData = await tRes.json();
      if (tData.success && tData.tables) serverCounts = tData.tables;
    } catch (e) {}

    const localProductsRaw = (typeof readStorageJson === 'function') ? readStorageJson('kordo_custom_products', null) : null;
    const deletedIds = (typeof getDeletedProductIds === 'function') ? getDeletedProductIds() : [];
    const localProdList = Array.isArray(localProductsRaw)
      ? localProductsRaw
      : (typeof PRODUCTS_DATA !== 'undefined' && Array.isArray(PRODUCTS_DATA) ? PRODUCTS_DATA : []);
    const activeProdsCount = localProdList.filter(p => !deletedIds.includes(Number(p.id)) && !deletedIds.includes(String(p.id))).length;
    const localItemsCount = orders.reduce((sum, o) => sum + (Array.isArray(o.items) ? o.items.length : 0), 0);
    const localCancelsCount = (typeof readStorageJson === 'function') ? readStorageJson('kordo_cancellation_requests', []).length : 0;

    const tablesList = [
      { name: "users", desc: "بەکارهێنەران، ئادمین و بەڕێوەبەر", count: (serverCounts && serverCounts.users !== undefined) ? serverCounts.users : users.length },
      { name: "products", desc: "بەرهەم، پۆل و ڕەنگەکان", count: (serverCounts && serverCounts.products !== undefined) ? serverCounts.products : activeProdsCount },
      { name: "orders", desc: "سەرجەم داواکارییەکان", count: (serverCounts && serverCounts.orders !== undefined) ? serverCounts.orders : orders.length },
      { name: "order_items", desc: "وردەکاری کەلوپەلی ئۆردەر", count: (serverCounts && serverCounts.order_items !== undefined) ? serverCounts.order_items : localItemsCount },
      { name: "order_cancellations", desc: "داواکاری پەشیمانبوونەوە", count: (serverCounts && serverCounts.order_cancellations !== undefined) ? serverCounts.order_cancellations : localCancelsCount },
      { name: "system_settings", desc: "ڕاگرتنی سیستەم", count: (serverCounts && serverCounts.system_settings !== undefined) ? serverCounts.system_settings : 1 }
    ];
    container.innerHTML = tablesList.map(t => `
      <div style="background:var(--bg-surface); border:1px solid var(--border-color); border-radius:var(--radius-md); padding:1rem; text-align:center;">
        <h4 style="font-size:1.05rem; font-weight:800; color:var(--gold-400); font-family:monospace; margin-bottom:0.25rem;">${t.name}</h4>
        <div style="font-size:0.75rem; color:var(--text-secondary); margin-bottom:0.5rem;">${t.desc}</div>
        <span style="font-size:0.9rem; font-weight:900; color:#22c55e;">${t.count} دێڕ داتا</span>
      </div>
    `).join('');
  }
}

function toggleUserPasswordDisplay(userId) {
  const span = document.getElementById(`pwd-val-${userId}`);
  if (!span) return;
  const realPassword = (window._managerUserPasswords && window._managerUserPasswords[String(userId)]) || '';
  if (span.textContent === '••••••••') {
    span.textContent = realPassword || 'نهێنی نییە';
  } else {
    span.textContent = '••••••••';
  }
}
