/**
 * KORDO Brand - Main Script (main.js)
 * Handles: Language Switching (i18n), Dark/Light Mode, UI Animations, Toast, and Dynamic Product Rendering
 */

// Application State
const state = {
  lang: localStorage.getItem('kurdo_lang') || 'ku',
  theme: localStorage.getItem('kurdo_theme') || 'dark',
  activeFilter: 'all'
};

// Initialize App on DOM Ready
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initLanguage();
  initNavEvents();
  updateCartBadge();
  
  // If on homepage or products page, sync categories & products from cloud DB (or LocalStorage fallback)
  if (document.getElementById('productsContainer')) {
    Promise.all([
      (typeof syncCategoriesFromServer === 'function') ? syncCategoriesFromServer() : Promise.resolve(),
      syncDynamicProducts()
    ]).then(() => {
      renderProducts();
      initFilters();
    });
  }

  // Init Contact / Feedback form if present
  initFeedbackForm();
});

// Sync updated prices, discounts, and newly added products from Cloud Postgres API or LocalStorage fallback
async function syncDynamicProducts() {
  let localCustomList = null;
  try {
    const stored = localStorage.getItem('kordo_custom_products');
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) localCustomList = parsed;
    }
  } catch (err) {}

  let serverLoaded = false;
  if (typeof fetchProductsWithFallback === 'function') {
    const result = await fetchProductsWithFallback();
    if (result.serverLoaded) {
      serverLoaded = true;
      PRODUCTS_DATA = result.products
        .map(p => (typeof mapServerProductToStorefront === 'function') ? mapServerProductToStorefront(p) : p)
        .filter(Boolean);
    }
  }

  if (!serverLoaded) {
    if (Array.isArray(localCustomList)) {
      PRODUCTS_DATA = localCustomList;
    }
    try {
      const deletedIds = JSON.parse(localStorage.getItem('kordo_deleted_products')) || [];
      if (deletedIds.length > 0 && Array.isArray(PRODUCTS_DATA)) {
        PRODUCTS_DATA = PRODUCTS_DATA.filter(p =>
          !deletedIds.includes(Number(p.id)) &&
          !deletedIds.includes(String(p.id))
        );
      }
    } catch (e) {}
  }

  if (!Array.isArray(PRODUCTS_DATA)) PRODUCTS_DATA = [];
}

/* ==========================================================================
   5-COLOR THEME TOGGLE (Dark, Light, Navy, Emerald, Purple)
   ========================================================================== */
function initTheme() {
  const current = localStorage.getItem('kurdo_theme') || 'dark';
  state.theme = current;
  if (typeof applyGlobalTheme === 'function') {
    applyGlobalTheme(current);
  } else {
    document.documentElement.setAttribute('data-theme', current);
  }

  const themeBtn = document.getElementById('themeToggle');
  if (themeBtn) {
    themeBtn.onclick = (e) => {
      e.preventDefault();
      if (typeof cycleGlobalTheme === 'function') {
        cycleGlobalTheme();
        state.theme = localStorage.getItem('kurdo_theme') || 'dark';
      }
    };
  }
}

function updateThemeIcon() {
  if (typeof updateThemeControlsUI === 'function') {
    updateThemeControlsUI();
  }
}

/* ==========================================================================
   MULTI-LANGUAGE SYSTEM (i18n: KU, EN, AR)
   ========================================================================== */
function initLanguage() {
  setLanguage(state.lang);

  const langBtn = document.getElementById('langToggle');
  const langMenu = document.getElementById('langMenu');

  if (langBtn && langMenu) {
    langBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      langMenu.classList.toggle('show');
    });

    document.addEventListener('click', () => {
      langMenu.classList.remove('show');
    });

    const langOptions = langMenu.querySelectorAll('.lang-option');
    langOptions.forEach(opt => {
      opt.addEventListener('click', () => {
        const selectedLang = opt.getAttribute('data-lang');
        if (selectedLang) {
          setLanguage(selectedLang);
          langMenu.classList.remove('show');
        }
      });
    });
  }
}

function setLanguage(lang) {
  state.lang = lang;
  localStorage.setItem('kurdo_lang', lang);

  // Set HTML direction and lang attribute
  document.documentElement.lang = lang;
  document.documentElement.dir = (lang === 'en') ? 'ltr' : 'rtl';

  // Update Language Button label
  const langBtnText = document.getElementById('currentLangText');
  if (langBtnText) {
    langBtnText.textContent = lang === 'ku' ? 'کوردی' : (lang === 'ar' ? 'العربية' : 'EN');
  }

  // Update active status in dropdown
  document.querySelectorAll('.lang-option').forEach(opt => {
    opt.classList.toggle('active', opt.getAttribute('data-lang') === lang);
  });

  // Apply translations to all DOM elements with data-i18n
  const t = TRANSLATIONS[lang];
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (t[key]) {
      el.textContent = t[key];
    }
  });

  // Apply placeholder translations
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (t[key]) {
      el.placeholder = t[key];
    }
  });

  // Re-render products to update titles, badges, and descriptions in current language
  if (document.getElementById('productsContainer')) {
    renderProducts();
  }

  // Notify cart module to re-render if present
  if (typeof renderCart === 'function') {
    renderCart();
  }
}

/* ==========================================================================
   NAVIGATION & MOBILE MENU
   ========================================================================== */
function initNavEvents() {
  const menuToggle = document.getElementById('menuToggle');
  const navLinks = document.getElementById('navLinks');

  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
      navLinks.classList.toggle('active');
    });

    // Close when clicking outside on mobile
    document.addEventListener('click', (e) => {
      if (!navLinks.contains(e.target) && !menuToggle.contains(e.target)) {
        navLinks.classList.remove('active');
      }
    });
  }
}

/* ==========================================================================
   PRODUCT RENDERING & INTERACTION (5 Products, 5 Colors, 5 Sizes)
   ========================================================================== */
function renderProducts() {
  const container = document.getElementById('productsContainer');
  if (!container) return;

  const lang = state.lang;
  const t = TRANSLATIONS[lang];

  // Filter products if filter is applied
  let filtered = Array.isArray(PRODUCTS_DATA) ? PRODUCTS_DATA : [];
  if (state.activeFilter && state.activeFilter !== 'all') {
    const cats = (typeof getCustomCategories === 'function') ? getCustomCategories() : [];
    const activeCatObj = cats.find(c => c.key === state.activeFilter);
    const activeCatNameKu = activeCatObj ? activeCatObj.name_ku : '';

    filtered = filtered.filter(p => {
      const pCatKu = (typeof p.category === 'object' && p.category) ? (p.category.ku || '') : String(p.category || '');
      const pCatEn = (typeof p.category === 'object' && p.category) ? (p.category.en || '') : '';

      if (p.category === state.activeFilter || pCatKu === state.activeFilter || pCatEn === state.activeFilter) return true;
      if (activeCatNameKu && (pCatKu === activeCatNameKu || p.category === activeCatNameKu)) return true;

      if (state.activeFilter === 'hoodie') return p.imageSvg === 'hoodie' || p.imageSvg === 'jacket' || pCatKu.includes('هودی') || pCatKu.includes('چاکەت');
      if (state.activeFilter === 'tee') return p.imageSvg === 'tshirt' || pCatKu.includes('تی-شێرت');
      if (state.activeFilter === 'shirt') return p.imageSvg === 'shirt' || pCatKu.includes('کراس');
      if (state.activeFilter === 'bag') return p.imageSvg === 'bag' || pCatKu.includes('ئێکسسوارات') || pCatKu.includes('جانتا');

      return false;
    });
  }

  // Show friendly message when no products exist
  if (!filtered || filtered.length === 0) {
    container.innerHTML = `
      <div style="grid-column:1/-1; text-align:center; padding:4rem 2rem; color:var(--text-secondary);">
        <div style="font-size:4rem; margin-bottom:1rem;">📦</div>
        <h3 style="font-size:1.4rem; color:var(--text-primary); margin-bottom:0.5rem;">هیچ بەرهەمێک بەردەست نییە</h3>
        <p style="font-size:0.95rem;">ئێستا هیچ بەرهەمێک بەردەست نییە. بەزووی بەرهەمی نوێ زیاد دەکرێت.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.map(product => {
    const colorsList = (product.colors && Array.isArray(product.colors) && product.colors.length > 0)
      ? product.colors
      : [{ id: 'black', hex: '#18181b', name: { ku: 'ڕەش', en: 'Black', ar: 'أسود' }, image: product.image || product.image_url || null }];
    
    const defaultColor = colorsList[0];
    const defaultColorName = (typeof defaultColor.name === 'object' && defaultColor.name)
      ? (defaultColor.name[lang] || defaultColor.name.ku || defaultColor.name.en || 'ڕەنگ')
      : (defaultColor.name || 'ڕەنگ');

    const defaultSize = (product.sizes && Array.isArray(product.sizes) && product.sizes.length > 0)
      ? (product.sizes[1] || product.sizes[0])
      : 'M';
      
    const discount = product.discount_percent || 0;
    const finalPrice = discount > 0 ? Math.round(product.price * (1 - discount / 100)) : product.price;

    let badgeText = 'تایبەت';
    if (discount > 0) {
      badgeText = `داشکان ${discount}%`;
    } else if (product.badge) {
      badgeText = (typeof product.badge === 'object')
        ? (product.badge[lang] || product.badge.ku || product.badge.en || 'نوێ')
        : String(product.badge);
    } else {
      badgeText = 'نوێ';
    }

    const prodName = (typeof product.name === 'object' && product.name)
      ? (product.name[lang] || product.name.ku || product.name.en || product.name_ku || 'بەرهەم')
      : (product.name || product.name_ku || 'بەرهەم');

    const prodCat = (typeof resolveCategoryDisplayName === 'function')
      ? resolveCategoryDisplayName(product.category, lang)
      : ((typeof product.category === 'object' && product.category) ? (product.category[lang] || product.category.ku || product.category.en || '') : (product.category || ''));

    const prodDesc = (typeof product.description === 'object' && product.description)
      ? (product.description[lang] || product.description.ku || '')
      : (product.description || product.description_ku || '');

    return `
      <div class="product-card" data-product-id="${product.id}">
        <span class="product-badge" style="${discount > 0 ? 'background:#ef4444; color:#ffffff;' : ''}">${badgeText}</span>
        
        <div class="product-thumb-container" id="thumb-${product.id}" data-active-color-idx="0" onclick="openProductGallery('${product.id}')" style="cursor:zoom-in; position:relative;" title="بینینی تەواوی وێنەکانی بەرهەم 🔍">
          ${getProductDisplayVisual(product, defaultColor)}
          <span class="gallery-zoom-badge" style="position:absolute; bottom:8px; left:8px; background:rgba(0,0,0,0.65); color:#fff; border-radius:50%; width:28px; height:28px; display:flex; align-items:center; justify-content:center; font-size:13px; backdrop-filter:blur(4px); pointer-events:none; box-shadow:0 2px 6px rgba(0,0,0,0.3);">🔍</span>
        </div>

        <div class="product-details">
          <div class="product-meta">
            <span class="product-category">${prodCat}</span>
            <div class="product-rating">
              <span>★</span>
              <span>${product.rating || 4.9}</span>
              <span style="color:var(--text-muted); font-size:0.75rem;">(${product.reviewsCount || 100})</span>
            </div>
          </div>

          <h3 class="product-title">${prodName}</h3>
          <p class="product-desc">${prodDesc}</p>

          <!-- Colors Selector -->
          <div class="options-group">
            <span class="options-label">
              ${t.selectColor} <strong class="selected-color-name" id="color-name-${product.id}">${defaultColorName}</strong>
            </span>
            <div class="color-swatches">
              ${colorsList.map((c, idx) => {
                const cName = (typeof c.name === 'object' && c.name) ? (c.name[lang] || c.name.ku || c.name.en || '') : (c.name || '');
                return `
                  <div 
                    class="color-swatch ${idx === 0 ? 'active' : ''}" 
                    style="background-color: ${c.hex || '#18181b'};" 
                    title="${cName}"
                    data-hex="${c.hex || '#18181b'}"
                    data-color-id="${c.id || idx}"
                    data-color-index="${idx}"
                    data-color-name="${cName}"
                    onclick="selectProductColor('${product.id}', ${idx}, this)"
                  ></div>
                `;
              }).join('')}
            </div>

            <!-- Sizes Selector -->
            <span class="options-label">${t.selectSize}</span>
            <div class="size-chips">
              ${(product.sizes || ["S", "M", "L", "XL"]).map((s, idx) => `
                <button 
                  type="button" 
                  class="size-chip ${s === defaultSize ? 'active' : ''}" 
                  data-size="${s}" 
                  onclick="selectProductSize('${product.id}', '${s}', this)"
                >${s}</button>
              `).join('')}
            </div>
          </div>

          <div class="card-bottom">
            <div class="price-box">
              ${discount > 0 ? `
                <span style="font-size:0.85rem; color:var(--text-muted); text-decoration:line-through;">${formatPrice(product.price)}</span>
                <span class="price-tag" style="color:#ef4444;">${formatPrice(finalPrice)}</span>
              ` : `
                <span class="price-tag">${formatPrice(product.price)}</span>
              `}
            </div>
            <button 
              type="button" 
              class="btn btn-primary btn-add-cart"
              onclick="handleQuickAddToCart('${product.id}')"
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="9" cy="21" r="1"></circle>
                <circle cx="20" cy="21" r="1"></circle>
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
              </svg>
              <span>${t.addToCart}</span>
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// Visual resolver: supports custom real images per color or product, with SVG fallback
function getProductDisplayVisual(product, color) {
  const pName = (typeof product.name === 'object' && product.name) ? (product.name[state.lang] || product.name.ku || 'بەرهەم') : (product.name || product.name_ku || 'بەرهەم');
  if (color && color.image) {
    return `<img src="${color.image}" alt="${pName}" class="product-real-img">`;
  }
  if (product.image || product.image_url) {
    return `<img src="${product.image || product.image_url}" alt="${pName}" class="product-real-img">`;
  }
  const hex = color ? (color.hex || '#18181b') : (product.colors && product.colors[0] ? (product.colors[0].hex || '#18181b') : "#18181b");
  return getProductSvg(product.imageSvg || 'hoodie', hex);
}

// Color Swatch Selection Handler (Switches to that color's specific image!)
window.selectProductColor = function(productId, colorIndexOrHex, elementOrColorName, maybeElement) {
  const isLegacySig = (typeof colorIndexOrHex === 'string' && colorIndexOrHex.startsWith('#'));
  const element = isLegacySig ? maybeElement : elementOrColorName;
  const card = element ? element.closest('.product-card') : document.querySelector(`.product-card[data-product-id="${productId}"]`);
  if (!card) return;

  // Update active swatch state
  card.querySelectorAll('.color-swatch').forEach(sw => sw.classList.remove('active'));
  if (element) element.classList.add('active');

  const lang = (typeof state !== 'undefined' && state && state.lang) ? state.lang : 'ku';
  const product = PRODUCTS_DATA.find(p => Number(p.id) === Number(productId) || String(p.id) === String(productId));
  if (!product) return;

  const colorsList = (Array.isArray(product.colors) && product.colors.length > 0) ? product.colors : [];
  let colorIdx = -1;
  let selectedColor = null;

  if (!isLegacySig && !isNaN(Number(colorIndexOrHex))) {
    colorIdx = Number(colorIndexOrHex);
    selectedColor = colorsList[colorIdx] || null;
  } else if (element) {
    const idxAttr = element.getAttribute('data-color-index');
    if (idxAttr !== null && colorsList[Number(idxAttr)]) {
      colorIdx = Number(idxAttr);
      selectedColor = colorsList[colorIdx];
    }
  }
  if (!selectedColor) {
    selectedColor = colorsList.find(c => c.hex === colorIndexOrHex) || { hex: colorIndexOrHex, name: elementOrColorName };
  }

  const displayColorName = selectedColor
    ? ((typeof selectedColor.name === 'object' && selectedColor.name)
        ? (selectedColor.name[lang] || selectedColor.name.ku || selectedColor.name.en || '')
        : (selectedColor.name || ''))
    : (element ? (element.getAttribute('data-color-name') || '') : '');

  // Update displayed color name
  const nameEl = document.getElementById(`color-name-${productId}`);
  if (nameEl) nameEl.textContent = displayColorName;

  const thumb = document.getElementById(`thumb-${productId}`);
  if (thumb) {
    if (colorIdx >= 0) thumb.setAttribute('data-active-color-idx', String(colorIdx));
    thumb.innerHTML = `
      ${getProductDisplayVisual(product, selectedColor)}
      <span class="gallery-zoom-badge" style="position:absolute; bottom:8px; left:8px; background:rgba(0,0,0,0.65); color:#fff; border-radius:50%; width:28px; height:28px; display:flex; align-items:center; justify-content:center; font-size:13px; backdrop-filter:blur(4px); pointer-events:none; box-shadow:0 2px 6px rgba(0,0,0,0.3);">🔍</span>
    `;
  }
};

// Size Selection Handler
window.selectProductSize = function(productId, size, element) {
  const card = element.closest('.product-card');
  if (!card) return;

  card.querySelectorAll('.size-chip').forEach(ch => ch.classList.remove('active'));
  element.classList.add('active');
};

// Quick Add To Cart from Card
window.handleQuickAddToCart = function(productId) {
  const product = (Array.isArray(PRODUCTS_DATA) ? PRODUCTS_DATA : []).find(p => Number(p.id) === Number(productId) || String(p.id) === String(productId));
  if (!product) return;

  const safeColors = (Array.isArray(product.colors) && product.colors.length > 0)
    ? product.colors
    : [{ id: 'black', hex: '#18181b', name: { ku: 'ڕەش', en: 'Black', ar: 'أسود' }, image: product.image || product.image_url || null }];
  const safeSizes = (Array.isArray(product.sizes) && product.sizes.length > 0)
    ? product.sizes
    : ['S', 'M', 'L', 'XL', 'XXL'];

  const card = document.querySelector(`.product-card[data-product-id="${productId}"]`);
  let selectedColor = safeColors[0];
  let selectedSize = safeSizes[1] || safeSizes[0];

  if (card) {
    const activeColorSwatch = card.querySelector('.color-swatch.active');
    if (activeColorSwatch) {
      const idxAttr = activeColorSwatch.getAttribute('data-color-index');
      if (idxAttr !== null && safeColors[Number(idxAttr)]) {
        selectedColor = safeColors[Number(idxAttr)];
      } else {
        const hex = activeColorSwatch.getAttribute('data-hex');
        const foundColor = safeColors.find(c => c.hex === hex);
        if (foundColor) selectedColor = foundColor;
      }
    }

    const activeSizeChip = card.querySelector('.size-chip.active');
    if (activeSizeChip) {
      selectedSize = activeSizeChip.getAttribute('data-size') || selectedSize;
    }
  }

  // Call Cart Module to store item
  if (typeof addToCart === 'function') {
    addToCart(product, selectedColor, selectedSize, 1);
  } else {
    alert("تکایە لاپەڕەکە نوێ بکەرەوە (Refresh) پاشان زیاد بکە بۆ سەبەتە.");
  }
};

// Filter Buttons Handler with Dynamic Categories support
function initFilters() {
  const bar = document.querySelector('.filters-bar');
  if (!bar) return;

  const cats = (typeof getCustomCategories === 'function') ? getCustomCategories() : [
    { key: "hoodie", name_ku: "هودی و چاکەت" },
    { key: "tee", name_ku: "تی-شێرت" },
    { key: "shirt", name_ku: "کراس" },
    { key: "bag", name_ku: "ئێکسسوارات و جانتا" }
  ];

  // If activeFilter belongs to a deleted category, reset to 'all'
  if (state.activeFilter !== 'all' && !cats.some(c => c.key === state.activeFilter)) {
    state.activeFilter = 'all';
  }

  // Completely rebuild filter bar strictly from active categories
  bar.innerHTML = `
    <button type="button" class="filter-btn ${state.activeFilter === 'all' ? 'active' : ''}" data-filter="all">هەموو</button>
    ${cats.map(c => `
      <button type="button" class="filter-btn ${state.activeFilter === c.key ? 'active' : ''}" data-filter="${c.key}">
        ${c.name_ku}
      </button>
    `).join('')}
  `;

  const filterBtns = bar.querySelectorAll('.filter-btn');
  filterBtns.forEach(btn => {
    btn.onclick = () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.activeFilter = btn.getAttribute('data-filter') || 'all';
      renderProducts();
    };
  });
}

/* ==========================================================================
   FEEDBACK & COMPLAINTS FORM
   ========================================================================== */
function initFeedbackForm() {
  const form = document.getElementById('feedbackForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nameEl = form.querySelector('input[type="text"]');
    const phoneEl = form.querySelector('input[type="tel"]');
    const typeEl = form.querySelector('select');
    const msgEl = form.querySelector('textarea');
    const payload = {
      id: Date.now(),
      name: nameEl ? nameEl.value.trim() : '',
      phone: phoneEl ? phoneEl.value.trim() : '',
      type: typeEl ? typeEl.value : 'inquiry',
      message: msgEl ? msgEl.value.trim() : '',
      created_at: (typeof formatLocalTimestamp === 'function') ? formatLocalTimestamp(new Date()) : new Date().toLocaleString()
    };

    try {
      await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch (err) {}

    try {
      const list = (typeof readStorageJson === 'function')
        ? readStorageJson('kordo_feedback_messages', [])
        : (JSON.parse(localStorage.getItem('kordo_feedback_messages')) || []);
      list.unshift(payload);
      localStorage.setItem('kordo_feedback_messages', JSON.stringify(list));
    } catch (err) {}
    const t = TRANSLATIONS[state.lang];
    showToast(t.messageSentSuccess, '📬');
    form.reset();
  });
}

/* ==========================================================================
   HELPERS & BADGE (showToast & formatPrice provided by js/data.js)
   ========================================================================== */

function updateCartBadge() {
  const badge = document.getElementById('cartBadge');
  if (!badge) return;

  try {
    const cart = JSON.parse(localStorage.getItem('kordo_cart')) || [];
    const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    badge.textContent = totalCount;
    badge.style.display = totalCount > 0 ? 'flex' : 'none';

    // Bump animation
    badge.classList.add('bump');
    setTimeout(() => badge.classList.remove('bump'), 300);
  } catch (e) {
    badge.textContent = '0';
    badge.style.display = 'none';
  }
}

/* ==========================================================================
   PRODUCT LIGHTBOX GALLERY (HIGH RESOLUTION & MULTI-IMAGE VIEWER)
   ========================================================================== */
let currentLightboxImages = [];
let currentLightboxIndex = 0;
let currentLightboxProduct = null;

window.openProductGallery = function(productId) {
  const product = (typeof PRODUCTS_DATA !== 'undefined' && Array.isArray(PRODUCTS_DATA))
    ? PRODUCTS_DATA.find(p => Number(p.id) === Number(productId) || String(p.id) === String(productId))
    : null;

  if (!product) return;
  currentLightboxProduct = product;

  // Gather all unique images
  const images = [];
  if (product.image) images.push(product.image);
  if (product.image_url && !images.includes(product.image_url)) images.push(product.image_url);
  if (Array.isArray(product.gallery)) {
    product.gallery.forEach(img => {
      if (img && !images.includes(img)) images.push(img);
    });
  }
  if (Array.isArray(product.images)) {
    product.images.forEach(img => {
      if (img && !images.includes(img)) images.push(img);
    });
  }
  if (Array.isArray(product.colors)) {
    product.colors.forEach(c => {
      if (c && c.image && !images.includes(c.image)) images.push(c.image);
    });
  }

  currentLightboxImages = images;

  // Start on the currently selected color image on the card if present
  let startIdx = 0;
  const thumb = document.getElementById(`thumb-${productId}`);
  const activeColorIdx = thumb ? Number(thumb.getAttribute('data-active-color-idx')) : 0;
  if (!isNaN(activeColorIdx) && Array.isArray(product.colors) && product.colors[activeColorIdx] && product.colors[activeColorIdx].image) {
    const foundIdx = images.indexOf(product.colors[activeColorIdx].image);
    if (foundIdx >= 0) startIdx = foundIdx;
  }
  currentLightboxIndex = startIdx;

  let modal = document.getElementById('productLightboxModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'productLightboxModal';
    modal.className = 'lightbox-backdrop';
    document.body.appendChild(modal);
  }

  renderLightboxContent();
  modal.style.display = 'flex';
  document.body.style.overflow = 'hidden';
};

window.closeProductLightbox = function() {
  const modal = document.getElementById('productLightboxModal');
  if (modal) modal.style.display = 'none';
  document.body.style.overflow = '';
};

window.navigateLightbox = function(delta) {
  if (currentLightboxImages.length <= 1) return;
  currentLightboxIndex = (currentLightboxIndex + delta + currentLightboxImages.length) % currentLightboxImages.length;
  updateLightboxView();
};

window.setLightboxIndex = function(index) {
  if (index >= 0 && index < currentLightboxImages.length) {
    currentLightboxIndex = index;
    updateLightboxView();
  }
};

function renderLightboxContent() {
  const modal = document.getElementById('productLightboxModal');
  if (!modal || !currentLightboxProduct) return;

  const lang = (typeof state !== 'undefined' && state && state.lang) ? state.lang : 'ku';
  const pName = (typeof currentLightboxProduct.name === 'object' && currentLightboxProduct.name)
    ? (currentLightboxProduct.name[lang] || currentLightboxProduct.name.ku || 'بەرهەم')
    : (currentLightboxProduct.name || 'بەرهەم');

  const pCat = (typeof resolveCategoryDisplayName === 'function')
    ? resolveCategoryDisplayName(currentLightboxProduct.category, lang)
    : ((typeof currentLightboxProduct.category === 'object' && currentLightboxProduct.category) ? (currentLightboxProduct.category[lang] || currentLightboxProduct.category.ku || '') : (currentLightboxProduct.category || ''));

  const total = currentLightboxImages.length;
  const hasMultiple = total > 1;

  modal.innerHTML = `
    <div class="lightbox-modal-card">
      <!-- Header -->
      <div class="lightbox-header">
        <div>
          <h3 class="lightbox-title">${pName}</h3>
          <span class="lightbox-subtitle">${pCat}</span>
        </div>
        <div style="display:flex; align-items:center; gap:1rem;">
          <span class="lightbox-counter" id="lightboxCounter">${total > 0 ? `وێنەی ${currentLightboxIndex + 1} لە ${total}` : ''}</span>
          <button type="button" class="lightbox-close-btn" onclick="closeProductLightbox()">&times;</button>
        </div>
      </div>

      <!-- Main Stage -->
      <div class="lightbox-main-stage">
        ${hasMultiple ? `
          <button type="button" class="lightbox-nav-arrow arrow-prev" onclick="navigateLightbox(-1)" title="وێنەی پێشوو">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"></polyline></svg>
          </button>
        ` : ''}

        <div class="lightbox-image-viewport" id="lightboxViewport">
          ${renderLightboxMainVisual()}
        </div>

        ${hasMultiple ? `
          <button type="button" class="lightbox-nav-arrow arrow-next" onclick="navigateLightbox(1)" title="وێنەی دواتر">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
          </button>
        ` : ''}
      </div>

      <!-- Thumbnail Strip -->
      ${hasMultiple ? `
        <div class="lightbox-thumbs-strip" id="lightboxThumbsStrip">
          ${currentLightboxImages.map((img, idx) => `
            <div class="lightbox-thumb-item ${idx === currentLightboxIndex ? 'active' : ''}" onclick="setLightboxIndex(${idx})">
              <img src="${img}" alt="Thumb ${idx + 1}">
            </div>
          `).join('')}
        </div>
      ` : ''}
    </div>
  `;

  // Close on backdrop click
  modal.onclick = function(e) {
    if (e.target === modal) closeProductLightbox();
  };
}

function renderLightboxMainVisual() {
  if (currentLightboxImages.length > 0) {
    const src = currentLightboxImages[currentLightboxIndex];
    return `<img id="lightboxActiveImg" src="${src}" alt="Product Visual" class="lightbox-large-img">`;
  }
  // Fallback to high quality SVG
  const defColor = currentLightboxProduct.colors ? currentLightboxProduct.colors[0] : null;
  const hex = defColor ? (defColor.hex || '#18181b') : '#18181b';
  return `<div style="width:280px; height:280px; margin:auto;">${getProductSvg(currentLightboxProduct.imageSvg || 'hoodie', hex)}</div>`;
}

function updateLightboxView() {
  const viewport = document.getElementById('lightboxViewport');
  if (viewport) {
    viewport.innerHTML = renderLightboxMainVisual();
  }

  const counter = document.getElementById('lightboxCounter');
  if (counter && currentLightboxImages.length > 0) {
    counter.textContent = `وێنەی ${currentLightboxIndex + 1} لە ${currentLightboxImages.length}`;
  }

  const strip = document.getElementById('lightboxThumbsStrip');
  if (strip) {
    const thumbs = strip.querySelectorAll('.lightbox-thumb-item');
    thumbs.forEach((th, idx) => {
      if (idx === currentLightboxIndex) {
        th.classList.add('active');
        th.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      } else {
        th.classList.remove('active');
      }
    });
  }
}

// Global Keyboard Listener for Gallery (Escape, ArrowLeft, ArrowRight)
document.addEventListener('keydown', (e) => {
  const modal = document.getElementById('productLightboxModal');
  if (!modal || modal.style.display !== 'flex') return;

  if (e.key === 'Escape') {
    closeProductLightbox();
  } else if (e.key === 'ArrowRight') {
    navigateLightbox(1);
  } else if (e.key === 'ArrowLeft') {
    navigateLightbox(-1);
  }
});
