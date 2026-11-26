/**
 * KORDO Brand - Unified Product & Color-Image Linking Editor (product_editor.js)
 * Shared across Admin & General Manager dashboards.
 * Features:
 * - Add new products AND Edit existing products
 * - Auto resize/compress uploaded photos via Canvas (prevents 5MB localStorage overflow)
 * - Direct per-color image upload + 1-click gallery-to-color linking
 */

let editingProductId = null;
let tempColorsList = [];
let tempGalleryImages = [];
let tempProductSizes = ["S", "M", "L", "XL", "XXL"];
let tempMainImageBase64 = null;
let tempColorImageBase64 = null;

async function processUploadedImageFile(file) {
  if (!file) return null;
  if (typeof window.compressAndNormalizeImage === 'function') {
    try {
      return await window.compressAndNormalizeImage(file, 800, 0.78);
    } catch (e) {}
  }
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

function refreshDashboardCatalog() {
  if (typeof loadAdminProducts === 'function') loadAdminProducts();
  if (typeof loadManagerProducts === 'function') loadManagerProducts();
}

function openAddProductModal() {
  checkMaintenanceBeforeAction("زیادکردنی بەرهەمی نوێ", () => {
    editingProductId = null;
    tempColorsList = [];
    tempGalleryImages = [];
    tempProductSizes = ["S", "M", "L", "XL", "XXL"];
    tempMainImageBase64 = null;
    tempColorImageBase64 = null;

    const titleEl = document.getElementById('modalProductTitle');
    if (titleEl) titleEl.textContent = "زیادکردنی بەرهەمی نوێ";

    const nameEl = document.getElementById('prodNameKu');
    const urlEl = document.getElementById('prodImageUrl');
    const priceEl = document.getElementById('prodPrice');
    const discEl = document.getElementById('prodDiscount');
    const descEl = document.getElementById('prodDesc');
    if (nameEl) nameEl.value = "";
    if (urlEl) urlEl.value = "";
    if (priceEl) priceEl.value = "";
    if (discEl) discEl.value = "0";
    if (descEl) descEl.value = "";

    const mainFile = document.getElementById('prodImageFile');
    const galFile = document.getElementById('prodGalleryFiles');
    const colFile = document.getElementById('newColorImageFile');
    if (mainFile) mainFile.value = "";
    if (galFile) galFile.value = "";
    if (colFile) colFile.value = "";

    const preview = document.getElementById('mainImagePreviewContainer');
    if (preview) preview.style.display = 'none';

    const colorText = document.getElementById('newColorImagePreviewText');
    if (colorText) colorText.style.display = 'none';

    if (typeof renderCategories === 'function') renderCategories();
    renderAddedColorsList();
    renderGalleryPreviews();

    const modal = document.getElementById('productModal');
    if (modal) modal.style.display = 'flex';
  });
}

window.openEditProductModal = function(productId) {
  checkMaintenanceBeforeAction("دەستکاریکردنی بەرهەم، ڕەنگ و وێنەکان", () => {
    let product = null;
    if (Array.isArray(window._latestDashboardProducts)) {
      product = window._latestDashboardProducts.find(p => Number(p.id) === Number(productId) || String(p.id) === String(productId));
    }
    if (!product && typeof PRODUCTS_DATA !== 'undefined' && Array.isArray(PRODUCTS_DATA)) {
      product = PRODUCTS_DATA.find(p => Number(p.id) === Number(productId) || String(p.id) === String(productId));
    }
    if (!product) {
      try {
        const stored = JSON.parse(localStorage.getItem('kordo_custom_products'));
        if (Array.isArray(stored)) {
          product = stored.find(p => Number(p.id) === Number(productId) || String(p.id) === String(productId));
        }
      } catch (e) {}
    }

    if (!product) {
      alert("بەرهەمەکە نەدۆزرایەوە!");
      return;
    }

    editingProductId = product.id;
    tempProductSizes = (Array.isArray(product.sizes) && product.sizes.length > 0)
      ? [...product.sizes]
      : ["S", "M", "L", "XL", "XXL"];

    const titleEl = document.getElementById('modalProductTitle');
    if (titleEl) titleEl.textContent = "✏️ دەستکاریکردنی بەرهەم و بەستنەوەی ڕەنگ و وێنە";

    if (typeof renderCategories === 'function') renderCategories();

    const nameEl = document.getElementById('prodNameKu');
    const urlEl = document.getElementById('prodImageUrl');
    const catEl = document.getElementById('prodCategory');
    const priceEl = document.getElementById('prodPrice');
    const discEl = document.getElementById('prodDiscount');
    const descEl = document.getElementById('prodDesc');

    if (nameEl) nameEl.value = product.name_ku || (typeof product.name === 'object' ? (product.name.ku || product.name.en) : product.name) || '';
    if (priceEl) priceEl.value = Number(product.price) || 0;
    if (discEl) discEl.value = Number(product.discount_percent) || 0;
    if (descEl) descEl.value = product.description_ku || (typeof product.description === 'object' ? product.description.ku : '') || '';

    if (catEl) {
      const rawCat = product.categoryKey || (typeof product.category === 'object' ? (product.category.key || product.category.ku) : product.category);
      const cats = (typeof getCustomCategories === 'function') ? getCustomCategories() : [];
      const matched = cats.find(c => c.key === rawCat || c.name_ku === rawCat);
      if (matched) catEl.value = matched.key;
    }

    const existingMain = product.image || product.image_url || null;
    tempMainImageBase64 = existingMain;
    if (urlEl) {
      urlEl.value = existingMain
        ? (existingMain.startsWith('data:') ? "وێنەی ئەپڵۆدکراو لە کۆمپیوتەر" : existingMain)
        : "";
    }

    const previewImg = document.getElementById('mainImagePreview');
    const previewContainer = document.getElementById('mainImagePreviewContainer');
    if (previewImg && previewContainer) {
      if (existingMain) {
        previewImg.src = existingMain;
        previewContainer.style.display = 'block';
      } else {
        previewContainer.style.display = 'none';
      }
    }

    // Clone colors cleanly
    tempColorsList = Array.isArray(product.colors)
      ? product.colors.map((c, idx) => ({
          id: c.id || ('col_' + idx),
          name: (typeof c.name === 'object' && c.name) ? (c.name.ku || c.name.en || c.hex) : (c.name || c.hex),
          hex: c.hex || '#18181b',
          image: c.image || null
        }))
      : [];

    // Collect existing gallery + images so user can easily link any photo to a color
    const galSet = [];
    const addUniqueGal = (src) => {
      if (src && !galSet.includes(src)) galSet.push(src);
    };
    if (Array.isArray(product.gallery)) product.gallery.forEach(addUniqueGal);
    if (Array.isArray(product.images)) product.images.forEach(addUniqueGal);
    tempColorsList.forEach(c => addUniqueGal(c.image));
    tempGalleryImages = galSet;

    tempColorImageBase64 = null;
    const colorText = document.getElementById('newColorImagePreviewText');
    if (colorText) colorText.style.display = 'none';

    renderAddedColorsList();
    renderGalleryPreviews();

    const modal = document.getElementById('productModal');
    if (modal) modal.style.display = 'flex';
  });
};

function closeProductModal() {
  editingProductId = null;
  const modal = document.getElementById('productModal');
  if (modal) modal.style.display = 'none';
}

async function handleMainImageUpload(input) {
  if (input.files && input.files[0]) {
    const compressed = await processUploadedImageFile(input.files[0]);
    if (!compressed) return;
    tempMainImageBase64 = compressed;
    const preview = document.getElementById('mainImagePreview');
    const container = document.getElementById('mainImagePreviewContainer');
    if (preview && container) {
      preview.src = tempMainImageBase64;
      container.style.display = 'block';
    }
    const urlInput = document.getElementById('prodImageUrl');
    if (urlInput) urlInput.value = "وێنەی ئەپڵۆدکراو لە کۆمپیوتەر";
  }
}

async function handleGalleryImagesUpload(input) {
  if (input.files && input.files.length > 0) {
    const files = Array.from(input.files);
    for (const file of files) {
      const compressed = await processUploadedImageFile(file);
      if (compressed && !tempGalleryImages.includes(compressed)) {
        tempGalleryImages.push(compressed);
      }
    }
    renderGalleryPreviews();
  }
}

function renderGalleryPreviews() {
  const container = document.getElementById('galleryPreviewsContainer');
  if (!container) return;

  if (tempGalleryImages.length === 0) {
    container.innerHTML = '';
    return;
  }

  container.innerHTML = tempGalleryImages.map((img, idx) => {
    const linkedColorIdx = tempColorsList.findIndex(c => c.image === img);
    return `
      <div style="width:118px; background:var(--bg-surface); border:1px solid ${linkedColorIdx >= 0 ? '#22c55e' : 'var(--border-color)'}; border-radius:8px; padding:0.35rem; display:flex; flex-direction:column; gap:0.3rem; position:relative;">
        <div style="position:relative; width:100%; height:72px; border-radius:6px; overflow:hidden; background:var(--bg-card);">
          <img src="${img}" style="width:100%; height:100%; object-fit:contain;">
          <button type="button" onclick="removeGalleryImage(${idx})" style="position:absolute; top:2px; right:2px; background:rgba(239,68,68,0.9); color:#fff; border:none; border-radius:50%; width:18px; height:18px; font-size:11px; cursor:pointer; display:flex; align-items:center; justify-content:center; line-height:1;" title="سڕینەوەی وێنە">×</button>
        </div>
        <select onchange="linkGalleryImageToColor(${idx}, this.value)" style="width:100%; font-size:0.7rem; padding:0.2rem 0.25rem; border-radius:5px; background:var(--bg-card); color:var(--text-primary); border:1px solid var(--border-color);" title="ئەم وێنەیە ببەستەوە بە ڕەنگێک">
          <option value="-1">🎨 بەستنەوە بە ڕەنگ...</option>
          ${tempColorsList.map((c, cIdx) => {
            const cName = typeof c.name === 'object' ? (c.name.ku || c.name.en || c.hex) : c.name;
            return `<option value="${cIdx}" ${linkedColorIdx === cIdx ? 'selected' : ''}>${cName}</option>`;
          }).join('')}
        </select>
      </div>
    `;
  }).join('');
}

window.linkGalleryImageToColor = function(galleryIdx, colorIdxStr) {
  const colorIdx = Number(colorIdxStr);
  const img = tempGalleryImages[galleryIdx];
  if (!img || isNaN(colorIdx) || colorIdx < 0 || !tempColorsList[colorIdx]) return;

  tempColorsList[colorIdx].image = img;
  const cName = typeof tempColorsList[colorIdx].name === 'object'
    ? (tempColorsList[colorIdx].name.ku || tempColorsList[colorIdx].name.en || '')
    : tempColorsList[colorIdx].name;

  renderAddedColorsList();
  renderGalleryPreviews();

  if (typeof showToast === 'function') {
    showToast(`وێنەکە بە سەرکەوتوویی بەسترایەوە بە ڕەنگی (${cName}) ✓`, '🎨');
  }
};

function removeGalleryImage(index) {
  const removed = tempGalleryImages[index];
  tempGalleryImages.splice(index, 1);
  renderGalleryPreviews();
}

window.handleHexCodeInput = function(val) {
  let clean = val.trim();
  if (clean && !clean.startsWith('#')) clean = '#' + clean;
  const hexInput = document.getElementById('newColorHex');
  if (hexInput && /^#[0-9A-Fa-f]{6}$/.test(clean)) {
    hexInput.value = clean;
  }
};

window.handleColorPickerChange = function(hex) {
  const codeInput = document.getElementById('newColorHexCode');
  if (codeInput) {
    codeInput.value = hex.toUpperCase();
  }
};

async function handleColorImageFile(input) {
  if (input.files && input.files[0]) {
    const compressed = await processUploadedImageFile(input.files[0]);
    if (!compressed) return;
    tempColorImageBase64 = compressed;
    const text = document.getElementById('newColorImagePreviewText');
    if (text) {
      text.innerHTML = `<img src="${tempColorImageBase64}" style="width:24px; height:24px; object-fit:contain; border-radius:4px; vertical-align:middle; margin-inline-end:5px; border:1px solid #22c55e;"> ✓ وێنەی ئەم ڕەنگە دیاری کرا — ئێستا کلیک لە (➕ ئەم ڕەنگە زیاد بکە) بکە`;
      text.style.display = 'block';
    }
  }
}

window.assignImageToExistingColor = async function(colorIdx, input) {
  if (input.files && input.files[0] && tempColorsList[colorIdx]) {
    const compressed = await processUploadedImageFile(input.files[0]);
    if (!compressed) return;
    tempColorsList[colorIdx].image = compressed;
    if (!tempGalleryImages.includes(compressed)) {
      tempGalleryImages.push(compressed);
    }
    const cName = typeof tempColorsList[colorIdx].name === 'object'
      ? (tempColorsList[colorIdx].name.ku || tempColorsList[colorIdx].name.en || '')
      : tempColorsList[colorIdx].name;

    renderAddedColorsList();
    renderGalleryPreviews();

    if (typeof showToast === 'function') {
      showToast(`وێنەی نوێ بۆ ڕەنگی (${cName}) دانرا ✓`, '📷');
    }
  }
};

function addNewColorItem() {
  const nameInput = document.getElementById('newColorName');
  const hexPicker = document.getElementById('newColorHex');
  const hexCodeInput = document.getElementById('newColorHexCode');

  let colorName = nameInput ? nameInput.value.trim() : '';
  let hex = hexPicker ? hexPicker.value : '#18181b';

  if (hexCodeInput && hexCodeInput.value.trim()) {
    let customHex = hexCodeInput.value.trim();
    if (!customHex.startsWith('#')) customHex = '#' + customHex;
    if (/^#[0-9A-Fa-f]{3,8}$/.test(customHex)) {
      hex = customHex;
      if (hexPicker && /^#[0-9A-Fa-f]{6}$/.test(customHex)) hexPicker.value = customHex;
    }
  }

  if (!colorName) {
    colorName = hex;
  }

  if (tempColorImageBase64 && !tempGalleryImages.includes(tempColorImageBase64)) {
    tempGalleryImages.push(tempColorImageBase64);
  }

  tempColorsList.push({
    id: 'col_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
    name: colorName,
    hex: hex,
    image: tempColorImageBase64 || null
  });

  if (nameInput) nameInput.value = "";
  if (hexCodeInput) hexCodeInput.value = "";
  tempColorImageBase64 = null;
  const fileInput = document.getElementById('newColorImageFile');
  if (fileInput) fileInput.value = "";
  const text = document.getElementById('newColorImagePreviewText');
  if (text) text.style.display = 'none';

  renderAddedColorsList();
  renderGalleryPreviews();
}

function renderAddedColorsList() {
  const container = document.getElementById('addedColorsList');
  if (!container) return;

  if (tempColorsList.length === 0) {
    container.innerHTML = `<span style="font-size:0.75rem; color:var(--text-muted);">هێشتا هیچ ڕەنگێک زیاد نەکراوە. ناو و ڕەنگ هەڵبژێرە و وێنەی تایبەتی بۆ دابنێ.</span>`;
    return;
  }

  container.innerHTML = tempColorsList.map((c, idx) => {
    const cName = typeof c.name === 'object' ? (c.name.ku || c.name.en || c.hex) : c.name;
    return `
      <div style="background:var(--bg-card); border:1px solid ${c.image ? 'rgba(34,197,94,0.45)' : 'var(--border-color)'}; border-radius:var(--radius-sm); padding:0.45rem 0.65rem; display:flex; align-items:center; justify-content:space-between; gap:0.5rem; font-size:0.8rem; width:100%;">
        <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
          <span style="width:18px; height:18px; border-radius:50%; background-color:${c.hex}; display:inline-block; border:1px solid #fff; box-shadow:0 0 2px rgba(0,0,0,0.5);"></span>
          <strong>${cName}</strong>
          <code style="font-size:0.72rem; background:var(--bg-surface); padding:1px 5px; border-radius:3px; font-family:monospace; color:var(--gold-400);">${c.hex}</code>
          ${c.image
            ? `<img src="${c.image}" style="width:32px; height:32px; object-fit:contain; border-radius:4px; border:1px solid #22c55e; background:var(--bg-surface);" title="وێنەی ئەم ڕەنگە">`
            : `<span style="font-size:0.7rem; color:#f59e0b;">(بێ وێنە)</span>`
          }
        </div>
        <div style="display:flex; align-items:center; gap:0.35rem;">
          <label class="btn btn-outline" style="cursor:pointer; padding:0.25rem 0.55rem; font-size:0.72rem; white-space:nowrap; border-color:var(--gold-500); color:var(--gold-400);" title="دیاریکردن یان گۆڕینی وێنە بۆ ئەم ڕەنگە">
            📷 ${c.image ? 'گۆڕینی وێنە' : 'دانانی وێنە'}
            <input type="file" accept="image/*" style="display:none;" onchange="assignImageToExistingColor(${idx}, this)">
          </label>
          <button type="button" style="background:none; border:none; color:#ef4444; cursor:pointer; font-weight:800; font-size:1.15rem; line-height:1; padding:0 0.25rem;" onclick="removeColorItem(${idx})" title="سڕینەوە">×</button>
        </div>
      </div>
    `;
  }).join('');
}

function removeColorItem(index) {
  tempColorsList.splice(index, 1);
  renderAddedColorsList();
  renderGalleryPreviews();
}

async function compressIfOversizedDataUrl(src) {
  if (typeof src === 'string' && src.startsWith('data:') && src.length > 150000 && typeof window.compressAndNormalizeImage === 'function') {
    try {
      return await window.compressAndNormalizeImage(src, 800, 0.78);
    } catch (e) {}
  }
  return src;
}

async function handleSaveProduct(e) {
  e.preventDefault();

  // If user typed a color name or picked a color image without clicking "Add Color", include it automatically!
  const pendingColorNameEl = document.getElementById('newColorName');
  if ((pendingColorNameEl && pendingColorNameEl.value.trim()) || tempColorImageBase64) {
    addNewColorItem();
  }

  tempMainImageBase64 = await compressIfOversizedDataUrl(tempMainImageBase64);
  for (let i = 0; i < tempGalleryImages.length; i++) {
    tempGalleryImages[i] = await compressIfOversizedDataUrl(tempGalleryImages[i]);
  }
  for (let i = 0; i < tempColorsList.length; i++) {
    if (tempColorsList[i] && tempColorsList[i].image) {
      tempColorsList[i].image = await compressIfOversizedDataUrl(tempColorsList[i].image);
    }
  }

  const name_ku = document.getElementById('prodNameKu').value.trim();
  const categoryKey = document.getElementById('prodCategory').value;
  const price = Number(document.getElementById('prodPrice').value);
  const discount_percent = Number(document.getElementById('prodDiscount').value) || 0;
  const desc_ku = document.getElementById('prodDesc').value.trim();
  const imageUrlInput = document.getElementById('prodImageUrl').value.trim();

  const finalImageUrl = tempMainImageBase64 || (imageUrlInput && imageUrlInput !== "وێنەی ئەپڵۆدکراو لە کۆمپیوتەر" ? imageUrlInput : null);

  // Resolve clean category object with both key and readable localized names
  const cats = (typeof getCustomCategories === 'function') ? getCustomCategories() : [];
  const catObj = cats.find(c => c.key === categoryKey || c.name_ku === categoryKey);
  const categoryData = catObj
    ? { key: catObj.key, ku: catObj.name_ku, en: catObj.name_en || catObj.name_ku, ar: catObj.name_ar || catObj.name_ku }
    : { key: categoryKey, ku: categoryKey, en: categoryKey, ar: categoryKey };

  let colors = tempColorsList;
  if (!colors || colors.length === 0) {
    colors = [
      { id: "black", hex: "#18181b", name: { ku: "ڕەشی مات", en: "Matte Black", ar: "أسود مات" }, image: finalImageUrl || null },
      { id: "beige", hex: "#d4b996", name: { ku: "بێجی کراوە", en: "Sand Beige", ar: "بيج رملي" }, image: null },
      { id: "olive", hex: "#4b5320", name: { ku: "سەوزی زەیتی", en: "Olive Green", ar: "أخضر زيتي" }, image: null },
      { id: "navy", hex: "#1e293b", name: { ku: "نیلی تاریک", en: "Deep Navy", ar: "كحلي داكن" }, image: null }
    ];
  } else {
    colors = colors.map((c, idx) => ({
      id: c.id || ('col_' + idx),
      hex: c.hex || '#18181b',
      name: (typeof c.name === 'object' && c.name) ? c.name : { ku: c.name || 'ڕەنگ', en: c.name || 'Color', ar: c.name || 'لون' },
      image: c.image || null
    }));
  }

  const allProductImages = [finalImageUrl, ...tempGalleryImages].filter(Boolean);
  colors.forEach(c => {
    if (c.image && !allProductImages.includes(c.image)) {
      allProductImages.push(c.image);
    }
  });

  const resolvedMainImage = finalImageUrl || (colors.find(c => c.image)?.image) || allProductImages[0] || null;
  const targetId = editingProductId || Date.now();
  const isEdit = Boolean(editingProductId);

  const productObj = {
    id: targetId,
    name_ku,
    name: { ku: name_ku, en: name_ku, ar: name_ku },
    categoryKey: categoryData.key,
    category: categoryData,
    image_url: resolvedMainImage,
    image: resolvedMainImage,
    images: allProductImages,
    gallery: tempGalleryImages,
    price: price || 0,
    discount_percent: discount_percent || 0,
    rating: 5.0,
    reviewsCount: 1,
    badge: { ku: (discount_percent > 0 ? `داشکان ${discount_percent}%` : 'نوێ'), en: 'New', ar: 'جديد' },
    description_ku: desc_ku,
    description: { ku: desc_ku, en: desc_ku, ar: desc_ku },
    colors,
    sizes: (Array.isArray(tempProductSizes) && tempProductSizes.length > 0) ? tempProductSizes : ["S", "M", "L", "XL", "XXL"],
    imageSvg: "hoodie"
  };

  // 1. Remove targetId from deleted blacklist if present
  try {
    let deleted = JSON.parse(localStorage.getItem('kordo_deleted_products')) || [];
    deleted = deleted.filter(d => Number(d) !== Number(targetId) && String(d) !== String(targetId));
    localStorage.setItem('kordo_deleted_products', JSON.stringify(deleted));
  } catch (e) {}

  // 2. Persist to localStorage kordo_custom_products
  let savedToLocal = true;
  try {
    let customList = JSON.parse(localStorage.getItem('kordo_custom_products'));
    if (!Array.isArray(customList)) {
      customList = (typeof PRODUCTS_DATA !== 'undefined' && Array.isArray(PRODUCTS_DATA)) ? [...PRODUCTS_DATA] : [];
    }
    if (isEdit) {
      const idx = customList.findIndex(p => Number(p.id) === Number(targetId) || String(p.id) === String(targetId));
      if (idx > -1) customList[idx] = productObj;
      else customList.unshift(productObj);
    } else {
      customList = customList.filter(p => Number(p.id) !== Number(targetId));
      customList.unshift(productObj);
    }
    localStorage.setItem('kordo_custom_products', JSON.stringify(customList));
  } catch (err) {
    savedToLocal = false;
    console.warn("LocalStorage quota warning saving product:", err);
    alert("⚠️ قەبارەی وێنەکان زۆر گەورەیە بۆ بیرگەی وێبگەڕ! تکایە ژمارەی وێنە زیادەکان کەم بکەرەوە یان قەبارەی بچووکتر دابنێ.");
  }

  // 3. Update in-memory PRODUCTS_DATA
  if (typeof PRODUCTS_DATA !== 'undefined' && Array.isArray(PRODUCTS_DATA)) {
    const idx = PRODUCTS_DATA.findIndex(p => Number(p.id) === Number(targetId) || String(p.id) === String(targetId));
    if (isEdit && idx > -1) {
      PRODUCTS_DATA[idx] = productObj;
    } else {
      PRODUCTS_DATA = PRODUCTS_DATA.filter(p => Number(p.id) !== Number(targetId));
      PRODUCTS_DATA.unshift(productObj);
    }
  }

  // 4. Send to server backend if running
  try {
    await fetch(isEdit ? `/api/products/${targetId}` : '/api/products', {
      method: isEdit ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(productObj)
    });
  } catch (e) {}

  // 5. Clean temporary states and close modal
  editingProductId = null;
  tempColorsList = [];
  tempGalleryImages = [];
  tempMainImageBase64 = null;
  tempColorImageBase64 = null;
  closeProductModal();
  refreshDashboardCatalog();

  if (savedToLocal) {
    if (typeof showToast === 'function') {
      showToast(isEdit ? "بەرهەم و وێنەی ڕەنگەکان بە سەرکەوتوویی نوێکرانەوە! ✓" : "بەرهەمەکە بە سەرکەوتوویی زیادکرا و کارا بوو! 🎉", isEdit ? "✓" : "🎉");
    } else {
      alert(isEdit ? "بەرهەمەکە نوێکرایەوە!" : "بەرهەمەکە زیادکرا!");
    }
  }
}
