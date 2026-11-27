/**
 * KORDO Brand - Cart & Checkout Engine (cart.js)
 * Features:
 * - Full Cart management in LocalStorage with product & custom product sync
 * - Live update of Colors & Sizes directly inside Cart
 * - Quantity adjustments & live pricing
 * - Electronic payment support (FastPay & FIB) with instructions & WhatsApp receipt button
 * - Order submission to SQL database & localStorage
 */

// Fallback Currency & Price Formatter
if (typeof window.formatPrice !== 'function') {
  window.formatPrice = function(amount) {
    if (amount === undefined || amount === null || isNaN(amount)) return '0 د.ع';
    const lang = (typeof state !== 'undefined' && state && state.lang) ? state.lang : (localStorage.getItem('kurdo_lang') || 'ku');
    const currency = (typeof TRANSLATIONS !== 'undefined' && TRANSLATIONS[lang] && TRANSLATIONS[lang].currency) 
      ? TRANSLATIONS[lang].currency 
      : 'د.ع';
    return Number(amount).toLocaleString() + ' ' + currency;
  };
}

// Initialize Cart on Cart Page
document.addEventListener('DOMContentLoaded', async () => {
  if (document.getElementById('cartContainer')) {
    try {
      await syncCartProducts();
      renderCart();
      initCheckoutForm();
      if (typeof renderCustomerOrders === 'function') {
        renderCustomerOrders();
        window.addEventListener('storage', (e) => {
          if (e.key === 'kordo_all_orders') renderCustomerOrders();
        });
      }
    } catch (err) {
      console.error("Cart initialization error:", err);
    }
  }
});

// Helper to ensure PRODUCTS_DATA has latest cloud/local products on cart page
async function syncCartProducts() {
  if (typeof fetchProductsWithFallback === 'function') {
    const res = await fetchProductsWithFallback();
    if (res.serverLoaded && typeof mapServerProductToStorefront === 'function') {
      PRODUCTS_DATA = res.products.map(mapServerProductToStorefront).filter(Boolean);
      return;
    }
  }
  try {
    const customList = JSON.parse(localStorage.getItem('kordo_custom_products'));
    if (Array.isArray(customList) && customList.length > 0) {
      if (typeof PRODUCTS_DATA !== 'undefined' && Array.isArray(PRODUCTS_DATA)) {
        customList.forEach(cp => {
          const idx = PRODUCTS_DATA.findIndex(p => Number(p.id) === Number(cp.id) || String(p.id) === String(cp.id));
          if (idx > -1) {
            PRODUCTS_DATA[idx] = cp;
          } else {
            PRODUCTS_DATA.push(cp);
          }
        });
      }
    }
  } catch (e) {}
}

/* ==========================================================================
   CART STORAGE & OPERATIONS
   ========================================================================== */
function getCart() {
  try {
    const parsed = JSON.parse(localStorage.getItem('kordo_cart'));
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function stripHeavyBase64(val) {
  if (typeof val === 'string' && val.startsWith('data:') && val.length > 2048) return null;
  return val;
}

function saveCart(cart) {
  const lightCart = (Array.isArray(cart) ? cart : []).map(item => ({
    ...item,
    image: stripHeavyBase64(item.image),
    color: item.color ? { ...item.color, image: stripHeavyBase64(item.color.image) } : item.color,
    colors: Array.isArray(item.colors) ? item.colors.map(c => ({ id: c.id, hex: c.hex, name: c.name })) : []
  }));
  try {
    localStorage.setItem('kordo_cart', JSON.stringify(lightCart));
  } catch (err) {
    // Ultra-light retry without any images if storage quota is very tight
    try {
      const miniCart = lightCart.map(item => ({
        ...item,
        image: null,
        color: item.color ? { hex: item.color.hex, name: item.color.name } : { hex: '#18181b', name: 'ڕەش' }
      }));
      localStorage.setItem('kordo_cart', JSON.stringify(miniCart));
    } catch (e2) {
      console.error("Failed to save cart:", e2);
      alert("ببوورە! بیرگەی وێبگەڕ (LocalStorage) پڕ بووە. تکایە هەندێک بەرهەم یان وێنەی زیادە کەم بکەرەوە.");
      return false;
    }
  }
  if (typeof updateCartBadge === 'function') {
    updateCartBadge();
  }
  return true;
}

/**
 * Add Product to Cart
 */
function addToCart(product, color, size, qty = 1) {
  if (!product) return;
  const cart = getCart();

  const cHex = color ? (color.hex || '#18181b') : '#18181b';
  const cName = color ? ((typeof color.name === 'object') ? (color.name.ku || color.name.en || 'ڕەش') : (color.name || 'ڕەش')) : 'ڕەش';
  const cImgRaw = (color && color.image) || product.image || product.image_url || null;
  const cImg = stripHeavyBase64(cImgRaw);
  const safeSize = size || (Array.isArray(product.sizes) && product.sizes[0]) || 'M';

  // Find if identical product with same color and size already exists
  const existingIdx = cart.findIndex(item => 
    (Number(item.productId) === Number(product.id) || String(item.productId) === String(product.id)) && 
    (item.color && item.color.hex === cHex && (!item.color.name || item.color.name === cName)) && 
    item.size === safeSize
  );

  if (existingIdx > -1) {
    cart[existingIdx].quantity += qty;
  } else {
    cart.push({
      productId: product.id,
      name: product.name || product.name_ku || 'بەرهەم',
      name_ku: product.name_ku || (typeof product.name === 'object' ? product.name.ku : product.name),
      price: Number(product.price) || 0,
      discount_percent: Number(product.discount_percent) || 0,
      imageSvg: product.imageSvg || 'hoodie',
      image: cImg,
      color: { hex: cHex, name: cName, image: cImg },
      size: safeSize,
      quantity: qty,
      colors: (Array.isArray(product.colors) ? product.colors : []).map(c => ({ id: c.id, hex: c.hex, name: c.name })),
      sizes: Array.isArray(product.sizes) && product.sizes.length > 0 ? product.sizes : ["S", "M", "L", "XL", "XXL"]
    });
  }

  const saved = saveCart(cart);
  if (!saved) return;

  const lang = (typeof state !== 'undefined' && state.lang) ? state.lang : (localStorage.getItem('kurdo_lang') || 'ku');
  const t = (typeof TRANSLATIONS !== 'undefined' && TRANSLATIONS[lang]) ? TRANSLATIONS[lang] : { toastAdded: "بەرهەم بۆ سەبەتە زیادکرا" };
  if (typeof showToast === 'function') {
    showToast(t.toastAdded || "بەرهەم بۆ سەبەتە زیادکرا 🛍️", '🛍️');
  } else {
    alert("بەرهەم بۆ سەبەتە زیادکرا 🛍️");
  }
}

/**
 * Remove Item from Cart
 */
window.removeFromCart = function(index) {
  const cart = getCart();
  if (index >= 0 && index < cart.length) {
    cart.splice(index, 1);
    saveCart(cart);
    renderCart();
  }
};

/**
 * Update Quantity
 */
window.updateItemQuantity = function(index, delta) {
  const cart = getCart();
  if (cart[index]) {
    cart[index].quantity += delta;
    if (cart[index].quantity <= 0) {
      cart.splice(index, 1);
    }
    saveCart(cart);
    renderCart();
  }
};

/**
 * Change Item Color inside Cart
 */
window.changeCartItemColor = function(index, colorHex) {
  const cart = getCart();
  if (!cart[index]) return;

  syncCartProducts();
  let product = null;
  if (typeof PRODUCTS_DATA !== 'undefined' && Array.isArray(PRODUCTS_DATA)) {
    product = PRODUCTS_DATA.find(p => Number(p.id) === Number(cart[index].productId) || String(p.id) === String(cart[index].productId));
  }
  const colorsList = (product && product.colors && product.colors.length > 0) ? product.colors : (cart[index].colors || []);
  const newColor = colorsList.find(c => c.hex === colorHex);
  if (newColor) {
    const cName = (typeof newColor.name === 'object') ? (newColor.name.ku || newColor.name.en || '') : newColor.name;
    cart[index].color = {
      hex: newColor.hex,
      name: cName,
      image: newColor.image || cart[index].image || null
    };
    if (newColor.image) {
      cart[index].image = newColor.image;
    }
    saveCart(cart);
    renderCart();
  }
};

/**
 * Change Item Size inside Cart
 */
window.changeCartItemSize = function(index, newSize) {
  const cart = getCart();
  if (!cart[index]) return;

  cart[index].size = newSize;
  saveCart(cart);
  renderCart();
};

/* ==========================================================================
   RENDER CART VIEW
   ========================================================================== */
function renderCart() {
  const cartContainer = document.getElementById('cartContainer');
  const summaryContainer = document.getElementById('summaryContainer');
  const checkoutWrapper = document.getElementById('checkoutWrapper');

  if (!cartContainer) return;

  syncCartProducts();

  const cart = getCart();
  const lang = (typeof state !== 'undefined' && state.lang) ? state.lang : (localStorage.getItem('kurdo_lang') || 'ku');
  const t = (typeof TRANSLATIONS !== 'undefined' && TRANSLATIONS[lang]) ? TRANSLATIONS[lang] : {
    cartEmpty: "سەبەتەکەت بەتاڵە",
    cartEmptyDesc: "هێشتا هیچ بەرهەمێکت زیاد نەکردووە بۆ سەبەتەی کڕین",
    continueShopping: "سەیری بەرهەمەکان بکە",
    itemColor: "ڕەنگ:",
    itemSize: "قەبارە:",
    remove: "سڕینەوە",
    deliveryFree: "بێبەرامبەر (Free)"
  };

  // If cart is empty
  if (cart.length === 0) {
    cartContainer.style.background = 'transparent';
    cartContainer.style.border = 'none';
    cartContainer.style.boxShadow = 'none';
    cartContainer.style.padding = '0';
    cartContainer.innerHTML = `
      <div class="empty-cart-state" style="text-align:center; padding:3.5rem 1.5rem; background:var(--bg-card); border:1px solid var(--border-color); border-radius:var(--radius-lg); box-shadow:var(--card-shadow);">
        <div class="empty-cart-icon" style="font-size:3.5rem; margin-bottom:1rem;">🛒</div>
        <h3 style="font-size:1.4rem; font-weight:800; margin-bottom:0.5rem; color:var(--text-primary);">${t.cartEmpty || 'سەبەتەکەت بەتاڵە'}</h3>
        <p style="color:var(--text-secondary); margin-bottom:1.5rem;">${t.cartEmptyDesc || 'هێشتا هیچ بەرهەمێکت زیاد نەکردووە بۆ سەبەتەی کڕین.'}</p>
        <a href="products.html" class="btn btn-primary" style="padding:0.75rem 1.8rem; display:inline-block;">${t.continueShopping || 'سەیری بەرهەمەکان بکە'}</a>
      </div>
    `;

    if (summaryContainer) summaryContainer.style.display = 'none';
    if (checkoutWrapper) checkoutWrapper.style.display = 'none';

    const subtotalEl = document.getElementById('summarySubtotal');
    const grandTotalEl = document.getElementById('summaryGrandTotal');
    if (subtotalEl) subtotalEl.textContent = '0 د.ع';
    if (grandTotalEl) grandTotalEl.textContent = '0 د.ع';
    return;
  }

  // If cart has items
  cartContainer.style.background = '';
  cartContainer.style.border = '';
  cartContainer.style.boxShadow = '';
  cartContainer.style.padding = '';
  if (summaryContainer) summaryContainer.style.display = 'block';
  if (checkoutWrapper) checkoutWrapper.style.display = 'block';

  let subtotal = 0;

  cartContainer.innerHTML = cart.map((item, index) => {
    let product = null;
    if (typeof PRODUCTS_DATA !== 'undefined' && Array.isArray(PRODUCTS_DATA)) {
      product = PRODUCTS_DATA.find(p => Number(p.id) === Number(item.productId) || String(p.id) === String(item.productId));
    }
    if (!product) product = item;

    const discount = item.discount_percent || product.discount_percent || 0;
    const unitPrice = discount > 0 ? Math.round(item.price * (1 - discount / 100)) : item.price;
    const itemTotal = unitPrice * item.quantity;
    subtotal += itemTotal;

    const colorsList = (product.colors && Array.isArray(product.colors) && product.colors.length > 0)
      ? product.colors
      : ((item.colors && Array.isArray(item.colors) && item.colors.length > 0) ? item.colors : [item.color || { hex: '#18181b', name: 'ڕەش' }]);

    const sizesList = (product.sizes && Array.isArray(product.sizes) && product.sizes.length > 0)
      ? product.sizes
      : ((item.sizes && Array.isArray(item.sizes) && item.sizes.length > 0) ? item.sizes : ["S", "M", "L", "XL", "XXL"]);

    const itemHex = item.color ? (item.color.hex || '#18181b') : '#18181b';
    const itemColorName = item.color ? (typeof item.color.name === 'object' ? (item.color.name.ku || item.color.name.en) : item.color.name) : '';
    const itemName = (typeof item.name === 'object' && item.name) ? (item.name[lang] || item.name.ku || item.name.en || 'بەرهەم') : (item.name || item.name_ku || 'بەرهەم');

    // Visual image resolver: live matched color image from product catalog > stored color image > product main image > SVG fallback
    const matchedProdColor = colorsList.find(c => {
      const cname = typeof c.name === 'object' ? (c.name.ku || c.name.en || '') : (c.name || '');
      return c.hex === itemHex && (!itemColorName || cname === itemColorName);
    }) || colorsList.find(c => c.hex === itemHex);

    let thumbHtml = '';
    const imgUrl = (matchedProdColor && matchedProdColor.image) || (item.color && item.color.image) || item.image || product.image || product.image_url;
    if (imgUrl) {
      thumbHtml = `<img src="${imgUrl}" alt="${itemName}" style="width:100%; height:100%; max-width:85px; max-height:85px; object-fit:contain; border-radius:8px;">`;
    } else if (typeof getProductSvg === 'function') {
      thumbHtml = getProductSvg(item.imageSvg || product.imageSvg || 'hoodie', itemHex);
    } else {
      thumbHtml = `<div style="width:50px; height:50px; border-radius:50%; background:${itemHex}; margin:auto;"></div>`;
    }

    return `
      <div class="cart-item">
        <div class="cart-item-thumb">
          ${thumbHtml}
        </div>

        <div class="cart-item-info">
          <h4 style="color:var(--text-primary);">${itemName}</h4>
          <div class="cart-item-price">
            ${formatPrice(unitPrice)}
            ${discount > 0 ? `<span style="font-size:0.8rem; color:var(--text-muted); text-decoration:line-through; margin-inline-start:0.5rem;">${formatPrice(item.price)}</span>` : ''}
          </div>

          <div class="cart-item-selectors">
            <!-- Colors Selector Dropdown -->
            <div class="cart-selector-item">
              <label style="font-size:0.8rem; font-weight:700; color:var(--text-muted);">${t.itemColor || 'ڕەنگ:'}</label>
              <select class="cart-select form-control" onchange="changeCartItemColor(${index}, this.value)">
                ${colorsList.map(c => {
                  const cName = (typeof c.name === 'object' && c.name) ? (c.name[lang] || c.name.ku || c.name.en || '') : (c.name || c.hex);
                  return `<option value="${c.hex}" ${c.hex === itemHex ? 'selected' : ''}>${cName}</option>`;
                }).join('')}
              </select>
            </div>

            <!-- Sizes Selector Dropdown -->
            <div class="cart-selector-item">
              <label style="font-size:0.8rem; font-weight:700; color:var(--text-muted);">${t.itemSize || 'قەبارە:'}</label>
              <select class="cart-select form-control" onchange="changeCartItemSize(${index}, this.value)">
                ${sizesList.map(s => `
                  <option value="${s}" ${s === item.size ? 'selected' : ''}>${s}</option>
                `).join('')}
              </select>
            </div>
          </div>
        </div>

        <!-- Quantity & Subtotal -->
        <div class="cart-item-actions">
          <div class="qty-control">
            <button type="button" class="qty-btn" onclick="updateItemQuantity(${index}, -1)">−</button>
            <span class="qty-value">${item.quantity}</span>
            <button type="button" class="qty-btn" onclick="updateItemQuantity(${index}, 1)">+</button>
          </div>
          
          <div class="cart-total-item-price" style="font-weight:900; color:var(--gold-400); font-size:1.08rem;">
            ${formatPrice(itemTotal)}
          </div>

          <button type="button" class="remove-btn" onclick="removeFromCart(${index})" title="${t.remove || 'سڕینەوە'}">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
          </button>
        </div>
      </div>
    `;
  }).join('');

  // Enforce registration before showing checkout form
  if (typeof updateCheckoutAuthGate === 'function') {
    updateCheckoutAuthGate();
  }

  // Update Summary Pricing
  const deliveryFee = 0; // Free delivery
  const grandTotal = subtotal + deliveryFee;

  const subtotalEl = document.getElementById('summarySubtotal');
  const deliveryEl = document.getElementById('summaryDelivery');
  const grandTotalEl = document.getElementById('summaryGrandTotal');

  if (subtotalEl) subtotalEl.textContent = formatPrice(subtotal);
  if (deliveryEl) deliveryEl.textContent = t.deliveryFree || 'بێبەرامبەر (Free)';
  if (grandTotalEl) grandTotalEl.textContent = formatPrice(grandTotal);

  // Update electronic payment WhatsApp message with live total
  const custPayment = document.getElementById('custPayment');
  if (custPayment) {
    handlePaymentChange(custPayment.value);
  }
}

/* ==========================================================================
   ELECTRONIC PAYMENT (FASTPAY & FIB) LOGIC
   ========================================================================== */
window.handlePaymentChange = function(method) {
  const box = document.getElementById('electronicPaymentBox');
  const nameEl = document.getElementById('selectedPayName');
  if (!box) return;

  if (method === 'FastPay' || method === 'FIB') {
    box.style.display = 'block';
    if (nameEl) {
      nameEl.textContent = method === 'FastPay' ? 'فاست پەی (FastPay)' : 'بانکی یەکەمی عێراقی (FIB)';
    }

    const grandTotalEl = document.getElementById('summaryGrandTotal');
    const totalText = grandTotalEl ? grandTotalEl.textContent : '';
    const waBtn = document.getElementById('whatsappPayBtn');
    if (waBtn) {
      const msg = encodeURIComponent(`سڵاو، داواکاری نوێم هەیە لە کووردۆ براند بە بڕی (${totalText}) لەڕێگەی (${method}) بۆ هەژماری 07505013736 پارەم ناردووە، ئەمەش وێنەی وەسڵەکەمە:`);
      waBtn.href = `https://wa.me/9647505319093?text=${msg}`;
    }
  } else {
    box.style.display = 'none';
  }
};

window.copyPayPhone = function() {
  const phone = '07505013736';
  if (navigator.clipboard) {
    navigator.clipboard.writeText(phone).then(() => {
      if (typeof showToast === 'function') {
        showToast("ژمارەی هەژمار (07505013736) کۆپی کرا! 📋", "📋");
      } else {
        alert("ژمارەی هەژمار کۆپی کرا: " + phone);
      }
    }).catch(() => {
      prompt("ژمارەی هەژمار کۆپی بکە:", phone);
    });
  } else {
    prompt("ژمارەی هەژمار کۆپی بکە:", phone);
  }
};

/* ==========================================================================
   CHECKOUT FORM & ORDER MODAL
   ========================================================================== */
function getVerifiedCheckoutUser() {
  const user = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  if (!user) return null;
  if (!user.email && !user.phone && !user.id) return null;
  return user;
}

function updateCheckoutAuthGate() {
  const gate = document.getElementById('checkoutAuthGate');
  const form = document.getElementById('checkoutForm');
  if (!gate || !form) return;

  const user = getVerifiedCheckoutUser();
  const lang = (typeof state !== 'undefined' && state.lang) ? state.lang : (localStorage.getItem('kurdo_lang') || 'ku');
  const copy = {
    ku: {
      title: "سەرەتا خۆت تۆمار بکە بۆ ناردنی داواکاری",
      desc: "بۆ ناردنی هەر داواکارییەک مەرجە هەژمارت هەبێت یان خۆت تۆمار بکەیت. کاڵاکانی سەبەتەکەت هەر پارێزراو دەمێننەوە!",
      btn: "📝 خۆتۆمارکردن / چوونەژوورەوە"
    },
    ar: {
      title: "سجّل حساباً أولاً لإتمام الطلب",
      desc: "لإرسال أي طلب يجب تسجيل الدخول أو إنشاء حساب أولاً. ستبقى منتجات سلتك محفوظة!",
      btn: "📝 إنشاء حساب / تسجيل الدخول"
    },
    en: {
      title: "Please Register or Sign In to Order",
      desc: "An account is required before placing any order. Your cart items will stay saved while you sign in.",
      btn: "📝 Register / Sign In"
    }
  }[lang] || {
    title: "سەرەتا خۆت تۆمار بکە بۆ ناردنی داواکاری",
    desc: "بۆ ناردنی هەر داواکارییەک مەرجە هەژمارت هەبێت یان خۆت تۆمار بکەیت. کاڵاکانی سەبەتەکەت هەر پارێزراو دەمێننەوە!",
    btn: "📝 خۆتۆمارکردن / چوونەژوورەوە"
  };

  const titleEl = document.getElementById('checkoutGateTitle');
  const descEl = document.getElementById('checkoutGateDesc');
  const btnEl = document.getElementById('checkoutGateBtn');
  if (titleEl) titleEl.textContent = copy.title;
  if (descEl) descEl.textContent = copy.desc;
  if (btnEl) btnEl.textContent = copy.btn;

  if (user) {
    gate.style.display = 'none';
    form.style.display = 'block';
  } else {
    gate.style.display = 'block';
    form.style.display = 'none';
  }
}

function initCheckoutForm() {
  const form = document.getElementById('checkoutForm');
  if (!form) return;

  updateCheckoutAuthGate();
  window.addEventListener('storage', (e) => {
    if (e.key === 'kordo_user') updateCheckoutAuthGate();
  });

  // Auto-fill logged in user info if available
  const currentUser = getVerifiedCheckoutUser();
  if (currentUser) {
    const custName = document.getElementById('custName');
    const custPhone = document.getElementById('custPhone');
    if (custName && !custName.value) custName.value = currentUser.full_name || currentUser.name || '';
    if (custPhone && !custPhone.value && currentUser.phone) custPhone.value = currentUser.phone;
  }

  // Hook payment dropdown change
  const custPayment = document.getElementById('custPayment');
  if (custPayment) {
    custPayment.addEventListener('change', (e) => {
      handlePaymentChange(e.target.value);
    });
    handlePaymentChange(custPayment.value);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const activeUser = getVerifiedCheckoutUser();
    if (!activeUser) {
      alert("بۆ ناردنی داواکاری مەرجە سەرەتا خۆت تۆمار بکەیت یان بچیتە ژوورەوە!");
      window.location.href = 'login.html?tab=register&redirect=cart.html';
      return;
    }

    const cart = getCart();
    if (cart.length === 0) {
      alert("سەبەتەکەت بەتاڵە! تکایە سەرەتا بەرهەمێک زیاد بکە.");
      return;
    }

    const name = document.getElementById('custName').value.trim();
    const phone = document.getElementById('custPhone').value.trim();
    const city = document.getElementById('custCity').value;
    const address = document.getElementById('custAddress').value.trim();
    const payment = document.getElementById('custPayment').value;
    const notes = document.getElementById('custNotes') ? document.getElementById('custNotes').value.trim() : '';

    if (!name || name.length < 3) {
      alert("تکایە ناوی تەواوی خۆت بە درووستی بنووسە.");
      return;
    }

    if (!phone || phone.length < 9) {
      alert("تکایە ژمارەی مۆبایلێکی درووست بنووسە (بۆ نموونە: 07501234567).");
      return;
    }

    if (!city) {
      alert("تکایە شاری خۆت دیاری بکە.");
      return;
    }

    if (!address || address.length < 4) {
      alert("تکایە ناونیشانی تەواو بنووسە بۆ ئەوەی کاڵاکەت بە خێرایی بگات.");
      return;
    }

    // Generate Order ID & Details with exact Date & Time
    const now = new Date();
    const createdTs = now.getTime();
    const orderId = 'KRD-' + Math.floor(100000 + Math.random() * 900000);
    const dtParts = (typeof formatOrderDateTimeParts === 'function')
      ? formatOrderDateTimeParts(now)
      : { date: now.toLocaleDateString(), time: now.toLocaleTimeString() };
    const createdAtSql = (typeof formatLocalTimestamp === 'function')
      ? formatLocalTimestamp(now)
      : now.toLocaleString();

    let totalAmount = 0;
    cart.forEach(item => {
      const discount = item.discount_percent || 0;
      const unitPrice = discount > 0 ? Math.round(item.price * (1 - discount / 100)) : item.price;
      totalAmount += (unitPrice * item.quantity);
    });

    const orderData = {
      id: createdTs,
      orderId,
      order_code: orderId,
      orderDate: dtParts.date,
      orderTime: dtParts.time,
      user_id: activeUser.id || null,
      account_phone: activeUser.phone || '',
      customer_name: name,
      name,
      customer_phone: phone,
      phone,
      customer_email: activeUser.email || '',
      city,
      address,
      payment_method: payment,
      payment,
      notes,
      items: cart,
      total_amount: totalAmount,
      totalAmount,
      status: 'Pending',
      created_timestamp: createdTs,
      created_at: createdAtSql
    };

    // 1. Register code locally & post order to Cloud Server API (must succeed when server is online)
    let serverRejected = false;
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(orderData)
      });
      const resData = await res.json().catch(() => null);
      if (res.ok) {
        if (resData && resData.created_at) orderData.created_at = resData.created_at;
        if (resData && resData.order_id) orderData.id = resData.order_id;
      } else {
        serverRejected = true;
        if (res.status === 401 || (resData && resData.requiresAuth)) {
          alert((resData && resData.message) || "بۆ ناردنی داواکاری مەرجە سەرەتا خۆت تۆمار بکەیت!");
          window.location.href = 'login.html?tab=register&redirect=cart.html';
          return;
        }
        alert((resData && resData.message) || "هەڵە لە تۆمارکردنی داواکاری ڕوویدا!");
        return;
      }
    } catch(err) {}

    if (serverRejected) return;

    if (typeof registerCustomerOrderCode === 'function') {
      registerCustomerOrderCode(orderId);
    }

    // 2. Save lightweight order copy to local storage for Admin and Manager panel (avoids Base64 quota overflow)
    try {
      const lightItems = cart.map(it => ({
        productId: it.productId,
        name: it.name,
        name_ku: it.name_ku,
        price: it.price,
        discount_percent: it.discount_percent,
        size: it.size,
        quantity: it.quantity,
        color: it.color ? { hex: it.color.hex, name: it.color.name } : null
      }));
      const lightOrder = { ...orderData, items: lightItems };
      const allOrders = (typeof readStorageJson === 'function') ? readStorageJson('kordo_all_orders', []) : (JSON.parse(localStorage.getItem('kordo_all_orders')) || []);
      allOrders.unshift(lightOrder);
      localStorage.setItem('kordo_all_orders', JSON.stringify(allOrders));
    } catch (storageErr) {
      console.warn("Could not cache full order locally:", storageErr);
    }

    // Save tracking data for current customer
    localStorage.setItem('kordo_last_customer_order', JSON.stringify({
      orderId,
      customerName: name,
      phone: phone,
      totalAmount,
      date: dtParts.date,
      time: dtParts.time,
      created_at: createdAtSql,
      created_timestamp: createdTs
    }));

    // Show Confirmation Modal
    showOrderModal(orderData);

    // Clear cart after successful order
    localStorage.removeItem('kordo_cart');
    if (typeof updateCartBadge === 'function') updateCartBadge();
    form.reset();
  });
}

function showOrderModal(order) {
  let modal = document.getElementById('orderSuccessModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'orderSuccessModal';
    modal.className = 'modal-backdrop';
    document.body.appendChild(modal);
  }

  const isElectronic = order.payment === 'FastPay' || order.payment === 'FIB';

  modal.innerHTML = `
    <div class="order-modal" style="text-align:center; padding:2.5rem 2rem; max-width:500px; background:var(--bg-card); border:1px solid var(--border-color); border-radius:var(--radius-lg); box-shadow:var(--card-shadow);">
      <div class="order-modal-icon" style="width:80px; height:80px; font-size:2.8rem; margin:0 auto 1.25rem; background:rgba(34,197,94,0.15); color:#22c55e; border-radius:50%; display:flex; align-items:center; justify-content:center;">✓</div>
      
      <h2 style="font-size:1.6rem; font-weight:900; color:var(--text-primary); margin-bottom:0.75rem;">
        داواکارییەکەت بە سەرکەوتوویی تۆمارکرا!
      </h2>
      
      <p style="font-size:0.95rem; color:var(--text-secondary); line-height:1.7; margin-bottom:1.25rem;">
        سوپاس بۆ کڕینەکەت لە براندی کووردۆ. داواکارییەکەت گەیشتە بەشی بەڕێوەبەرایەتی و چاوەڕوانی قبووڵکردنە.
      </p>

      <div style="background:var(--bg-surface); border:1px solid var(--border-color); border-radius:var(--radius-md); padding:1rem; margin-bottom:1.25rem; display:inline-block; width:100%;">
        <span style="font-size:0.8rem; color:var(--text-muted); display:block; margin-bottom:0.25rem;">کۆدی داواکاری:</span>
        <strong style="color:var(--gold-400); font-family:monospace; font-size:1.35rem; letter-spacing:2px;">#${order.orderId || order.order_code}</strong>
        <div style="font-size:0.85rem; color:var(--text-secondary); margin-top:0.35rem;">کۆی گشتی: ${formatPrice(order.total_amount)} (${order.payment})</div>
        <div style="margin-top:0.6rem; display:flex; justify-content:center;">
          ${typeof renderOrderDateTimeBadge === 'function' ? renderOrderDateTimeBadge(order, false) : `📅 ${order.created_at || order.orderDate || ''}`}
        </div>
      </div>

      ${isElectronic ? `
        <div style="background:rgba(34,197,94,0.08); border:1px dashed #22c55e; border-radius:var(--radius-sm); padding:0.85rem; margin-bottom:1.25rem; text-align:start; font-size:0.85rem; line-height:1.6;">
          ⚠️ <strong>بیرخستنەوەی پارەدان (${order.payment}):</strong><br>
          تکایە وێنەی وەسڵەکەت بنێرە بۆ وەتسئەپی <strong>07505319093</strong> تا ئادمین یەکسەر داواکارییەکەت پەسەند بکات.<br>
          <a href="https://wa.me/9647505319093?text=${encodeURIComponent(`سڵاو، وەسڵی داواکاری #${order.orderId} بە بڕی (${formatPrice(order.total_amount)}) لەڕێگەی ${order.payment} نێردرا:`)}" target="_blank" style="color:#22c55e; font-weight:800; display:inline-block; margin-top:0.4rem;">💬 کلیک لێرە بکە بۆ کردنەوەی وەتسئەپ</a>
        </div>
      ` : ''}

      <div class="modal-actions" style="justify-content:center; display:flex; gap:0.75rem;">
        <button type="button" class="btn btn-primary" style="padding:0.75rem 2rem; font-size:0.95rem;" onclick="closeOrderModal()">
          <span>تەواوە (گەڕانەوە بۆ فرۆشگا)</span>
        </button>
      </div>
    </div>
  `;

  modal.classList.add('show');
  modal.style.display = 'flex';
}

window.closeOrderModal = function() {
  const modal = document.getElementById('orderSuccessModal');
  if (modal) {
    modal.classList.remove('show');
    modal.style.display = 'none';
    renderCart();
    if (typeof renderCustomerOrders === 'function') {
      renderCustomerOrders();
    }
  }
};

/* ==========================================================================
   ORDER TRACKING & 8-HOUR CANCELLATION SYSTEM
   ========================================================================== */
window.renderCustomerOrders = async function(filterKeyword = '') {
  const container = document.getElementById('customerOrdersList');
  if (!container) return;

  const localOrders = (typeof readStorageJson === 'function') ? readStorageJson('kordo_all_orders', []) : [];
  const currentUser = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  const userPhone = currentUser ? currentUser.phone : null;
  const userEmail = currentUser && currentUser.email ? currentUser.email.toLowerCase() : null;
  const customerCodes = (typeof getCustomerOrderCodes === 'function') ? getCustomerOrderCodes() : [];

  let orders = [];
  let serverLoaded = false;

  // Query live Postgres orders for current user / customer codes / search keyword
  try {
    let apiUrl = null;
    const rawQuery = (filterKeyword || '').trim();
    const cleanQuery = rawQuery.replace(/^#/, '');

    if (cleanQuery) {
      if (/^\d+$/.test(cleanQuery) && cleanQuery.length >= 6) {
        apiUrl = `/api/orders?phone=${encodeURIComponent(cleanQuery)}`;
      } else {
        apiUrl = `/api/orders?code=${encodeURIComponent(cleanQuery.toUpperCase())}`;
      }
    } else if (userPhone || userEmail) {
      const qs = new URLSearchParams();
      if (userPhone) qs.set('phone', userPhone);
      if (userEmail) qs.set('email', userEmail);
      apiUrl = `/api/orders?${qs.toString()}`;
    } else if (customerCodes.length > 0) {
      apiUrl = `/api/orders?codes=${encodeURIComponent(customerCodes.join(','))}`;
    }

    if (apiUrl && typeof fetchOrdersWithFallback === 'function') {
      const res = await fetchOrdersWithFallback(apiUrl);
      if (res.serverLoaded) {
        serverLoaded = true;
        orders = res.orders;

        // Also include guest orders placed on this device before logging in
        if (!cleanQuery && customerCodes.length > 0 && (userPhone || userEmail)) {
          const guestRes = await fetchOrdersWithFallback(`/api/orders?codes=${encodeURIComponent(customerCodes.join(','))}`);
          if (guestRes.serverLoaded && Array.isArray(guestRes.orders)) {
            const seen = new Set(orders.map(o => String(o.order_code || o.orderId || o.id)));
            guestRes.orders.forEach(go => {
              const key = String(go.order_code || go.orderId || go.id);
              if (!seen.has(key)) orders.push(go);
            });
          }
        }
      }
    }
  } catch (e) {}

  // Offline / LocalStorage fallback or merge pending unsynced orders
  if (!serverLoaded) {
    orders = localOrders;
    if (filterKeyword && filterKeyword.trim()) {
      const q = filterKeyword.trim().toLowerCase();
      orders = orders.filter(o =>
        (o.order_code && o.order_code.toLowerCase().includes(q)) ||
        (o.orderId && String(o.orderId).toLowerCase().includes(q)) ||
        (o.customer_phone && o.customer_phone.includes(q)) ||
        (o.phone && o.phone.includes(q)) ||
        (o.customer_name && o.customer_name.toLowerCase().includes(q))
      );
    } else if (userPhone || userEmail) {
      const userOrders = orders.filter(o =>
        (userPhone && ((o.customer_phone && o.customer_phone.includes(userPhone)) || (o.phone && o.phone.includes(userPhone)))) ||
        (userEmail && o.customer_email && o.customer_email.toLowerCase() === userEmail)
      );
      if (userOrders.length > 0) orders = userOrders;
    }
  } else {
    // If keyword search by name failed via code/phone API, check localOrders as fallback
    if (filterKeyword && filterKeyword.trim() && orders.length === 0) {
      const q = filterKeyword.trim().toLowerCase();
      orders = localOrders.filter(o =>
        (o.order_code && o.order_code.toLowerCase().includes(q)) ||
        (o.orderId && String(o.orderId).toLowerCase().includes(q)) ||
        (o.customer_phone && o.customer_phone.includes(q)) ||
        (o.phone && o.phone.includes(q)) ||
        (o.customer_name && o.customer_name.toLowerCase().includes(q))
      );
    }
    window._latestCustomerOrders = orders;
  }

  if (!orders || orders.length === 0) {
    container.innerHTML = `
      <div style="text-align:center; padding:2.5rem 1rem; background:var(--bg-card); border:1px solid var(--border-color); border-radius:var(--radius-md);">
        <span style="font-size:2.5rem; display:block; margin-bottom:0.75rem;">📦</span>
        <h4 style="font-size:1.1rem; font-weight:800; color:var(--text-primary); margin-bottom:0.35rem;">هیچ داواکارییەک نەدۆزرایەوە</h4>
        <p style="font-size:0.85rem; color:var(--text-secondary);">کاتێک داواکاری پێشکەش بکەیت، لێرە دەتوانیت بەدواداچوونی بۆ بکەیت.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = orders.slice(0, 10).map(order => {
    const code = order.order_code || order.orderId || ('#' + order.id);
    const parsedDate = (typeof parseOrderDate === 'function') ? parseOrderDate(order) : null;
    const orderTime = (parsedDate ? parsedDate.getTime() : 0)
      || Number(order.created_timestamp)
      || (Number(order.id) > 1e11 ? Number(order.id) : Date.now());
    const hoursElapsed = (Date.now() - orderTime) / (1000 * 60 * 60);
    const hoursLeft = Math.max(0, 8 - hoursElapsed);
    const h = Math.floor(hoursLeft);
    const m = Math.floor((hoursLeft - h) * 60);

    // Status formatting
    let statusBadge = '';
    const status = order.status || 'Pending';
    if (status === 'Approved') {
      statusBadge = `<span style="background:rgba(34,197,94,0.15); color:#22c55e; border:1px solid rgba(34,197,94,0.3); padding:0.25rem 0.65rem; border-radius:6px; font-weight:800; font-size:0.82rem;">✓ قبووڵکرا لەلایەن بەڕێوەبەر</span>`;
    } else if (status === 'Rejected') {
      statusBadge = `<span style="background:rgba(239,68,68,0.15); color:#ef4444; border:1px solid rgba(239,68,68,0.3); padding:0.25rem 0.65rem; border-radius:6px; font-weight:800; font-size:0.82rem;">✕ ڕەتکرایەوە / هەڵوەشێنراوە</span>`;
    } else if (status === 'Cancellation Requested') {
      statusBadge = `<span style="background:rgba(245,158,11,0.15); color:#f59e0b; border:1px solid rgba(245,158,11,0.3); padding:0.25rem 0.65rem; border-radius:6px; font-weight:800; font-size:0.82rem;">⏳ داواکاری پەشیمانبوونەوە نێردراوە</span>`;
    } else {
      statusBadge = `<span style="background:rgba(234,179,8,0.15); color:var(--gold-400); border:1px solid rgba(234,179,8,0.3); padding:0.25rem 0.65rem; border-radius:6px; font-weight:800; font-size:0.82rem;">🟡 چاوەڕوانی قبووڵکردنە</span>`;
    }

    // Cancellation Action (Strict 8 Hours limit)
    let cancelActionHtml = '';
    if (status === 'Rejected') {
      cancelActionHtml = `<div style="font-size:0.82rem; color:#ef4444; font-weight:700;">ئەم داواکارییە هەڵوەشێنراوەتەوە.</div>`;
    } else if (status === 'Cancellation Requested') {
      cancelActionHtml = `<div style="font-size:0.82rem; color:#f59e0b; font-weight:700;">داواکاری پەشیمانبوونەوەکەت گەیشتووەتە بەڕێوەبەرایەتی و لە پێداچوونەوەدایە.</div>`;
    } else if (hoursElapsed <= 8) {
      cancelActionHtml = `
        <div style="display:flex; flex-direction:column; align-items:flex-end; gap:0.4rem;">
          <div style="font-size:0.8rem; color:#ef4444; font-weight:700; display:flex; align-items:center; gap:0.3rem;">
            <span>⏱️</span> <span>${h} کاژمێر و ${m} خولەکت ماوە بۆ پەشیمانبوونەوە</span>
          </div>
          <button type="button" class="btn btn-outline" style="border-color:#ef4444; color:#ef4444; font-size:0.8rem; padding:0.4rem 0.85rem; border-radius:var(--radius-sm); cursor:pointer;" onclick="openCancellationModal('${code}')">
            🛑 پەشیمانبوونەوە لەم ئۆردەرە
          </button>
        </div>
      `;
    } else {
      cancelActionHtml = `
        <div style="font-size:0.8rem; color:var(--text-muted); display:flex; align-items:center; gap:0.3rem;">
          <span>⌛</span> <span>ماوەی ٨ کاژمێر بەسەرچووە (مافی پەشیمانبوونەوە تەواو بووە)</span>
        </div>
      `;
    }

    // Items preview
    const items = order.items || [];
    const itemsPreview = items.map(it => {
      const name = typeof it.name === 'object' ? (it.name.ku || it.name.en || '') : (it.name || it.name_ku || 'بەرهەم');
      const cName = it.color ? (typeof it.color.name === 'object' ? it.color.name.ku : it.color.name) : '';
      return `${name} (${cName ? cName + '، ' : ''}${it.size || 'L'} × ${it.quantity})`;
    }).join(' • ');

    return `
      <div class="customer-order-card" style="background:var(--bg-card); border:1px solid var(--border-color); border-radius:var(--radius-md); padding:1.25rem; margin-bottom:1rem; box-shadow:0 4px 15px rgba(0,0,0,0.15);">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem; border-bottom:1px solid var(--border-color); padding-bottom:0.75rem; margin-bottom:0.75rem;">
          <div style="display:flex; align-items:center; gap:0.6rem;">
            <strong dir="ltr" style="font-family:monospace; font-size:1.15rem; color:var(--gold-400);">#${code}</strong>
            ${statusBadge}
          </div>
          <div>
            ${typeof renderOrderDateTimeBadge === 'function' ? renderOrderDateTimeBadge(order, false) : `<span style="font-size:0.82rem; color:var(--text-secondary);">📅 ${order.created_at || order.orderDate || 'ئەمڕۆ'}</span>`}
          </div>
        </div>

        <div style="font-size:0.88rem; color:var(--text-primary); margin-bottom:0.6rem; line-height:1.6;">
          <strong>کاڵاکان:</strong> <span style="color:var(--text-secondary);">${itemsPreview || 'پۆشاکی براندی کووردۆ'}</span>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem; margin-top:0.75rem;">
          <div>
            <span style="font-size:0.82rem; color:var(--text-muted);">کۆی گشتی:</span>
            <strong style="color:var(--gold-400); font-size:1.1rem; margin-inline-start:0.3rem;">${formatPrice(order.total_amount || order.totalAmount || 0)}</strong>
            <span style="font-size:0.78rem; color:var(--text-secondary); margin-inline-start:0.5rem;">(${order.payment_method || order.payment || 'کاش'})</span>
          </div>

          <div>
            ${cancelActionHtml}
          </div>
        </div>
      </div>
    `;
  }).join('');
};

window.filterCustomerOrders = function(query) {
  renderCustomerOrders(query);
};

window.lookupCustomerOrder = function() {
  const input = document.getElementById('orderLookupInput');
  const val = input ? input.value.trim() : '';
  renderCustomerOrders(val);
};

window.openCancellationModal = function(orderCode) {
  const liveOrders = Array.isArray(window._latestCustomerOrders) ? window._latestCustomerOrders : [];
  const localOrders = (typeof readStorageJson === 'function') ? readStorageJson('kordo_all_orders', []) : [];
  const combinedOrders = [...liveOrders, ...localOrders];
  const found = combinedOrders.find(o => (o.order_code && o.order_code === orderCode) || (o.orderId && o.orderId === orderCode) || String(o.id) === String(orderCode));

  const modal = document.getElementById('cancellationModal');
  if (!modal) return;

  const codeInput = document.getElementById('cancelOrderCode');
  const nameInput = document.getElementById('cancelCustName');
  const phoneInput = document.getElementById('cancelCustPhone');
  const prodInput = document.getElementById('cancelProdName');
  const reasonInput = document.getElementById('cancelReason');

  if (codeInput) codeInput.value = orderCode;
  if (nameInput) nameInput.value = found ? (found.customer_name || found.name || '') : '';
  if (phoneInput) phoneInput.value = found ? (found.customer_phone || found.phone || '') : '';
  
  if (prodInput) {
    if (found && found.items && found.items.length > 0) {
      const names = found.items.map(it => typeof it.name === 'object' ? (it.name.ku || it.name.en) : it.name).join('، ');
      prodInput.value = `${names} (کۆدی #${orderCode})`;
    } else {
      prodInput.value = `داواکاری #${orderCode}`;
    }
  }

  if (reasonInput) reasonInput.value = '';

  modal.style.display = 'flex';
};

window.closeCancellationModal = function() {
  const modal = document.getElementById('cancellationModal');
  if (modal) modal.style.display = 'none';
};

window.submitCancellationRequest = async function(event) {
  event.preventDefault();

  const orderCode = document.getElementById('cancelOrderCode').value.trim();
  const name = document.getElementById('cancelCustName').value.trim();
  const phone = document.getElementById('cancelCustPhone').value.trim();
  const prodName = document.getElementById('cancelProdName').value.trim();
  const reason = document.getElementById('cancelReason').value.trim();

  if (!orderCode || !reason) {
    alert("تکایە هۆکاری پەشیمانبوونەوە بە ڕوونی بنووسە.");
    return;
  }

  const cancelReq = {
    id: Date.now(),
    order_code: orderCode,
    customer_name: name,
    customer_phone: phone,
    product_name: prodName,
    reason: reason,
    status: 'Pending',
    created_at: (typeof formatLocalTimestamp === 'function') ? formatLocalTimestamp(new Date()) : new Date().toLocaleString(),
    timestamp: Date.now()
  };

  // 1. Post to Backend API if server running
  try {
    await fetch('/api/cancellations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cancelReq)
    });
  } catch (e) {}

  // 2. Persist in LocalStorage
  const requests = (typeof readStorageJson === 'function') ? readStorageJson('kordo_cancellation_requests', []) : [];
  requests.unshift(cancelReq);
  localStorage.setItem('kordo_cancellation_requests', JSON.stringify(requests));

  // 3. Update order status in kordo_all_orders
  const allOrders = (typeof readStorageJson === 'function') ? readStorageJson('kordo_all_orders', []) : [];
  const found = allOrders.find(o => (o.order_code && o.order_code === orderCode) || (o.orderId && o.orderId === orderCode) || String(o.id) === String(orderCode));
  if (found) {
    found.status = 'Cancellation Requested';
    found.cancellation_reason = reason;
    localStorage.setItem('kordo_all_orders', JSON.stringify(allOrders));
  }

  // 4. Update customer last order
  try {
    const lastCust = JSON.parse(localStorage.getItem('kordo_last_customer_order'));
    if (lastCust && (lastCust.orderId === orderCode || lastCust.order_code === orderCode)) {
      lastCust.status = 'Cancellation Requested';
      localStorage.setItem('kordo_last_customer_order', JSON.stringify(lastCust));
    }
  } catch (e) {}

  closeCancellationModal();
  renderCustomerOrders();

  if (typeof showToast === 'function') {
    showToast("داواکاری پەشیمانبوونەوەکەت نێردرا بۆ بەڕێوەبەرایەتی ✉️", "✉️");
  } else {
    alert("داواکاری پەشیمانبوونەوەکەت بە سەرکەوتوویی نێردرا بۆ بەڕێوەبەرایەتی.");
  }
};
