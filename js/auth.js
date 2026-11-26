/**
 * KORDO Brand - Authentication & SMS OTP Engine (auth.js)
 * Manages Customer Login/Registration, SMS OTP Simulation Modal, and Navigation Bar Profile State.
 */

const AUTH_KEY = 'kordo_user';
const ADMIN_TOKEN_KEY = 'kordo_admin_token';
const MANAGER_TOKEN_KEY = 'kordo_manager_token';

// Get Current Logged-in User
function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_KEY)) || null;
  } catch (e) {
    return null;
  }
}

// Save User Session
function setCurrentUser(user) {
  localStorage.setItem(AUTH_KEY, JSON.stringify(user));
  updateNavAuthState();
}

// Logout
function logoutUser() {
  localStorage.removeItem(AUTH_KEY);
  localStorage.removeItem(ADMIN_TOKEN_KEY);
  localStorage.removeItem(MANAGER_TOKEN_KEY);
  updateNavAuthState();
  if (typeof showToast === 'function') {
    showToast("بە سەرکەوتوویی چووە دەرەوە", "👋");
  }
  setTimeout(() => {
    window.location.reload();
  }, 800);
}

// Update Nav Bar with User Name or Login Button
function updateNavAuthState() {
  const user = getCurrentUser();
  const authContainer = document.getElementById('navAuthContainer');
  if (!authContainer) return;

  if (user) {
    if (user.role === 'manager') {
      authContainer.innerHTML = `
        <div class="nav-auth-group">
          <a href="manager.html" class="btn btn-primary nav-role-btn nav-role-manager" style="padding:0.35rem 0.85rem; font-size:0.8rem; background:linear-gradient(135deg, #eab308, #ca8a04); border:none; color:#000; font-weight:800; border-radius:var(--radius-full);">
            <span class="nav-role-label-full">👑 پانێڵی بەڕێوەبەر</span>
            <span class="nav-role-label-short">👑 بەڕێوەبەر</span>
          </a>
          <button type="button" class="btn btn-outline nav-logout-btn" style="padding:0.3rem 0.65rem; font-size:0.75rem;" onclick="logoutUser()">دەرچوون</button>
        </div>
      `;
    } else if (user.role === 'admin') {
      authContainer.innerHTML = `
        <div class="nav-auth-group">
          <a href="admin.html" class="btn btn-outline nav-role-btn nav-role-admin" style="padding:0.35rem 0.85rem; font-size:0.8rem; border-color:var(--gold-400); color:var(--gold-400); font-weight:800; border-radius:var(--radius-full);">
            <span class="nav-role-label-full">🔐 پانێڵی ئادمین</span>
            <span class="nav-role-label-short">🔐 ئادمین</span>
          </a>
          <button type="button" class="btn btn-outline nav-logout-btn" style="padding:0.3rem 0.65rem; font-size:0.75rem;" onclick="logoutUser()">دەرچوون</button>
        </div>
      `;
    } else {
      const displayName = user.name || user.full_name || 'بەکارهێنەر';
      authContainer.innerHTML = `
        <div class="nav-auth-group">
          <a href="account.html" class="nav-user-pill" title="پەنەڵی هەژمارەکەم — گۆڕینی ناو و ئیمەیڵ">
            <span aria-hidden="true">👤</span>
            <span class="nav-user-name">${displayName}</span>
          </a>
          <button type="button" class="btn btn-outline nav-logout-btn" style="padding:0.3rem 0.8rem; font-size:0.75rem;" onclick="logoutUser()">دەرچوون</button>
        </div>
      `;
    }
  } else {
    authContainer.innerHTML = `
      <a href="login.html" class="ctrl-btn" title="چوونەژوورەوە">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
          <circle cx="12" cy="7" r="4"></circle>
        </svg>
      </a>
    `;
  }
}

// ----------------- GLOBAL 5-COLOR THEME ENGINE -----------------
const KORDO_THEMES = [
  { id: 'dark', name: 'تاریک و زێڕین', icon: '🌙' },
  { id: 'light', name: 'رووناک و پاک', icon: '☀️' },
  { id: 'navy', name: 'نیلی شاهانە', icon: '🌊' },
  { id: 'emerald', name: 'سەوزی زمڕوود', icon: '🌲' },
  { id: 'purple', name: 'مۆری ئیمپراتۆری', icon: '🔮' }
];

function getCurrentTheme() {
  return localStorage.getItem('kurdo_theme') || 'dark';
}

function applyGlobalTheme(themeId) {
  if (!KORDO_THEMES.some(t => t.id === themeId)) themeId = 'dark';
  document.documentElement.setAttribute('data-theme', themeId);
  localStorage.setItem('kurdo_theme', themeId);
  updateThemeControlsUI();
}

function cycleGlobalTheme() {
  const current = getCurrentTheme();
  const idx = KORDO_THEMES.findIndex(t => t.id === current);
  const next = KORDO_THEMES[(idx + 1) % KORDO_THEMES.length];
  applyGlobalTheme(next.id);
  if (typeof showToast === 'function') {
    showToast(`تێمی ڕەنگ گۆڕدرا بۆ: ${next.name} ${next.icon}`, next.icon);
  }
}

function updateThemeControlsUI() {
  const current = getCurrentTheme();
  const tObj = KORDO_THEMES.find(t => t.id === current) || KORDO_THEMES[0];
  document.querySelectorAll('#themeToggle, .theme-toggle-btn').forEach(btn => {
    btn.setAttribute('title', `تێم: ${tObj.name} (کلیک بکە بۆ گۆڕین)`);
    btn.innerHTML = `<span style="font-size:1.15rem; line-height:1; display:inline-block;">${tObj.icon}</span>`;
  });
}

// Listen for DOM ready to update navbar & theme
document.addEventListener('DOMContentLoaded', () => {
  applyGlobalTheme(getCurrentTheme());
  document.querySelectorAll('#themeToggle, .theme-toggle-btn').forEach(btn => {
    btn.onclick = (e) => {
      e.preventDefault();
      cycleGlobalTheme();
    };
  });
  updateNavAuthState();
  checkMaintenanceModeOnClient();
  initCustomerApprovalNotificationListener();
});

/**
 * Maintenance Mode Checker
 * If maintenance is active and user is not Admin, display an elegant full-screen lock overlay.
 */
async function checkMaintenanceModeOnClient() {
  // If we are on admin.html or manager.html, do not lock out the management!
  if (window.location.pathname.includes('admin.html') || window.location.pathname.includes('manager.html')) return;

  try {
    const res = await fetch('/api/system/status');
    const data = await res.json();
    if (data.success && data.maintenance_mode) {
      displayMaintenanceOverlay();
    }
  } catch (e) {
    // Fallback if running via file:// protocol
    const localMaintenance = localStorage.getItem('kordo_maintenance_mode') === 'true';
    if (localMaintenance) {
      displayMaintenanceOverlay();
    }
  }
}

function displayMaintenanceOverlay() {
  let overlay = document.getElementById('maintenanceOverlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'maintenanceOverlay';
    overlay.style.cssText = `
      position: fixed;
      inset: 0;
      background: var(--bg-main, #0b0f19);
      z-index: 99999;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 2rem;
    `;
    overlay.innerHTML = `
      <div style="background:var(--bg-card,#182235); border:1px solid var(--border-color,rgba(255,255,255,0.1)); padding:3rem; border-radius:24px; max-width:550px; box-shadow:0 20px 50px rgba(0,0,0,0.5);">
        <div style="font-size:4rem; margin-bottom:1.5rem; animation:pulse-glow 2s infinite alternate;">⚙️</div>
        <h2 style="font-size:2rem; font-weight:900; margin-bottom:1rem; color:var(--gold-400,#d4af37);">سیستەم لەژێر چاکسازی و نوێکردنەوەدایە</h2>
        <p style="color:var(--text-secondary,#94a3b8); font-size:1.1rem; line-height:1.8; margin-bottom:2rem;">
          بەڕێوەبەری فرۆشگا سەرقاڵی نوێکردنەوە و زیادکردنی بەرهەمە نوێیەکانە. تکایە کەمێکی تر سەردانمان بکەرەوە!
        </p>
        <div style="display:flex; justify-content:center; gap:1rem;">
          <button type="button" class="btn btn-outline" onclick="window.location.reload()">🔄 دووبارە تاقی بکەرەوە</button>
          <a href="admin.html" class="btn btn-primary">🔐 چوونەژوورەوەی ئادمین</a>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
  }
}

/**
 * Customer Order Approval Notification System
 * Listens for order approvals made in Admin or Manager panels and notifies customer.
 */
let _isCheckingCustomerNotifs = false;

function initCustomerApprovalNotificationListener() {
  if (window.location.pathname.includes('admin.html') || window.location.pathname.includes('manager.html')) return;

  // Check immediately on page load
  checkCustomerApprovalNotifications();

  // Real-time cross-tab storage listener
  window.addEventListener('storage', (e) => {
    if (e.key === 'kordo_approved_notifications') {
      checkCustomerApprovalNotifications();
    }
  });

  // Polling every 4 seconds for cross-device / cross-tab live order status updates
  setInterval(checkCustomerApprovalNotifications, 4000);
}

async function checkCustomerApprovalNotifications() {
  if (window.location.pathname.includes('admin.html') || window.location.pathname.includes('manager.html')) return;
  if (_isCheckingCustomerNotifs) return;
  _isCheckingCustomerNotifs = true;

  try {
    const currentUser = getCurrentUser();

    // 1. Same-browser LocalStorage notifications check
    try {
      const raw = localStorage.getItem('kordo_approved_notifications');
      if (raw) {
        const notifications = JSON.parse(raw);
        if (Array.isArray(notifications) && notifications.length > 0) {
          const unshown = notifications.find(n => {
            if (n.shown) return false;
            if (currentUser && currentUser.role === 'customer' && currentUser.phone && n.customerPhone) {
              return n.customerPhone.includes(currentUser.phone);
            }
            return true;
          });
          if (unshown) {
            unshown.shown = true;
            localStorage.setItem('kordo_approved_notifications', JSON.stringify(notifications));
            if (typeof markOrderNotificationShown === 'function') {
              markOrderNotificationShown(unshown.orderCode || unshown.id, unshown.status || 'Approved');
            }
            showCustomerOrderApprovedModal(unshown);
            return;
          }
        }
      }
    } catch (e) {}

    // 2. Live Cloud Server check for orders placed from this device (cross-phone / cross-PC sync)
    if (typeof getCustomerOrderCodes === 'function') {
      const trackedCodes = getCustomerOrderCodes();
      if (trackedCodes.length > 0) {
        const res = await fetch(`/api/orders?codes=${encodeURIComponent(trackedCodes.join(','))}`);
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.orders)) {
            // Sync latest server status back into kordo_all_orders & kordo_last_customer_order
            try {
              const localOrders = JSON.parse(localStorage.getItem('kordo_all_orders')) || [];
              let updatedLocal = false;
              data.orders.forEach(so => {
                const idx = localOrders.findIndex(lo => lo.order_code === so.order_code || lo.orderId === so.order_code);
                if (idx > -1 && localOrders[idx].status !== so.status) {
                  localOrders[idx].status = so.status;
                  updatedLocal = true;
                }
              });
              if (updatedLocal) {
                localStorage.setItem('kordo_all_orders', JSON.stringify(localOrders));
              }
            } catch (e) {}

            // Notify if an order transitioned to Approved or Rejected and hasn't been shown yet
            const transitioned = data.orders.find(o =>
              (o.status === 'Approved' || o.status === 'Rejected') &&
              (typeof hasShownOrderNotification !== 'function' || !hasShownOrderNotification(o.order_code, o.status))
            );

            if (transitioned) {
              if (typeof markOrderNotificationShown === 'function') {
                markOrderNotificationShown(transitioned.order_code, transitioned.status);
              }
              try {
                const lastCust = JSON.parse(localStorage.getItem('kordo_last_customer_order'));
                if (lastCust && (lastCust.orderId === transitioned.order_code || lastCust.order_code === transitioned.order_code)) {
                  lastCust.status = transitioned.status;
                  localStorage.setItem('kordo_last_customer_order', JSON.stringify(lastCust));
                }
              } catch (e) {}

              if (typeof renderCustomerOrders === 'function' && window.location.pathname.includes('cart.html')) {
                renderCustomerOrders();
              }

              showCustomerOrderApprovedModal({
                id: transitioned.id,
                orderCode: transitioned.order_code,
                customerName: transitioned.customer_name || '',
                customerPhone: transitioned.customer_phone || '',
                totalAmount: transitioned.total_amount || 0,
                orderCreatedAt: transitioned.created_timestamp || transitioned.created_at || null,
                status: transitioned.status,
                timestamp: Date.now()
              });
            }
          }
        }
      }
    }
  } catch (e) {
  } finally {
    _isCheckingCustomerNotifs = false;
  }
}

function showCustomerOrderApprovedModal(notif) {
  // Play subtle celebratory audio chime using Web Audio API
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15);
    osc.frequency.exponentialRampToValueAtTime(1174.66, ctx.currentTime + 0.35);
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.6);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  } catch (e) {}

  let modal = document.getElementById('customerOrderApprovedModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'customerOrderApprovedModal';
    modal.className = 'modal-backdrop';
    modal.style.cssText = `
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.75);
      backdrop-filter: blur(8px);
      z-index: 100000;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1.5rem;
    `;
    document.body.appendChild(modal);
  }

  const orderCode = notif.orderCode || notif.id || '';
  const customerName = notif.customerName ? `بەڕێز <strong>${notif.customerName}</strong>، ` : '';
  const isRejected = notif.status === 'Rejected';
  let matchedOrder = null;
  try {
    const storedOrders = JSON.parse(localStorage.getItem('kordo_all_orders')) || [];
    matchedOrder = storedOrders.find(o => o.order_code === orderCode || o.orderId === orderCode || String(o.id) === String(orderCode));
  } catch (e) {}
  const orderDateInput = notif.orderCreatedAt || matchedOrder || notif.timestamp;
  const orderDateBadge = (typeof renderOrderDateTimeBadge === 'function')
    ? renderOrderDateTimeBadge(orderDateInput, false)
    : `📅 ${new Date(notif.timestamp || Date.now()).toLocaleString()}`;
  const notifTimeText = (typeof formatOrderDateTimeText === 'function')
    ? formatOrderDateTimeText(notif.timestamp || Date.now())
    : '';

  modal.innerHTML = `
    <div style="background:var(--bg-card, #111827); border:2px solid ${isRejected ? '#ef4444' : 'var(--gold-500, #f59e0b)'}; border-radius:24px; padding:2.5rem 2rem; max-width:480px; width:100%; text-align:center; box-shadow:0 25px 60px rgba(0,0,0,0.6); position:relative;">
      <div style="width:85px; height:85px; margin:0 auto 1.25rem; background:${isRejected ? 'rgba(239,68,68,0.15)' : 'rgba(34,197,94,0.15)'}; border:2px solid ${isRejected ? '#ef4444' : '#22c55e'}; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:3rem;">
        ${isRejected ? '✕' : '🎉'}
      </div>

      <h2 style="font-size:1.7rem; font-weight:900; color:${isRejected ? '#ef4444' : '#22c55e'}; margin-bottom:0.75rem;">
        ${isRejected ? 'داواکارییەکەت ڕەتکرایەوە' : 'داواکارییەکەت قبووڵ کرا!'}
      </h2>

      <p style="font-size:1rem; color:var(--text-primary, #fff); line-height:1.8; margin-bottom:1.1rem;">
        ${customerName}داواکارییەکەت بە کۆدی <strong dir="ltr" style="color:var(--gold-400, #f59e0b); font-family:monospace; font-size:1.15rem; background:var(--bg-surface); padding:2px 8px; border-radius:6px; border:1px solid var(--border-color);">#${orderCode}</strong>
        ${isRejected ? ' لەلایەن بەڕێوەبەرایەتی کووردۆ هەڵوەشێنرایەوە و ڕەتکرایەوە.' : ' لەلایەن بەڕێوەبەرایەتی کووردۆ قبووڵ کرا و خرایە بواری جێبەجێکردنەوە.'}
      </p>

      <div style="display:flex; flex-direction:column; align-items:center; gap:0.45rem; margin-bottom:1.25rem;">
        <div style="font-size:0.8rem; color:var(--text-muted);">بەروار و کاتی داواکاری:</div>
        ${orderDateBadge}
        ${notifTimeText ? `<div style="font-size:0.76rem; color:var(--text-muted);">کاتی وەڵامدانەوە: ${notifTimeText}</div>` : ''}
      </div>

      <div style="background:${isRejected ? 'rgba(239,68,68,0.08)' : 'rgba(34,197,94,0.08)'}; border:1px dashed ${isRejected ? '#ef4444' : '#22c55e'}; border-radius:12px; padding:0.9rem; margin-bottom:1.75rem; font-size:0.9rem; color:var(--text-secondary); line-height:1.6;">
        ${isRejected ? '💬 بۆ هەر پرسیارێک دەتوانیت پەیوەندی بە بەشی خزمەتگوزاری کڕیارانەوە بکەیت.' : '📦 بەرهەمەکانت ئامادە دەکرێن و بە زووترین کات دەگەیەندرێنە ناونیشانەکەت.'}
      </div>

      <button type="button" class="btn btn-primary" onclick="closeCustomerOrderApprovedModal()" style="width:100%; padding:0.85rem; font-size:1rem; font-weight:800; border-radius:12px;">
        سوپاس (پشتڕاستکردنەوە) ✓
      </button>
    </div>
  `;

  modal.style.display = 'flex';
}

window.closeCustomerOrderApprovedModal = function() {
  const modal = document.getElementById('customerOrderApprovedModal');
  if (modal) {
    modal.style.display = 'none';
  }
};
