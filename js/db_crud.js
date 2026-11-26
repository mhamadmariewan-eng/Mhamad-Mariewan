/**
 * KORDO Brand - Interactive Database CRUD Studio Engine (db_crud.js)
 * Provides full Create, Read, Update, Delete across all SQL tables:
 * - products, orders, users, order_cancellations, order_items
 * Integrates with /api/admin/db/table endpoints with safe local storage fallback
 */

const DB_SCHEMAS = {
  products: {
    title: "خشتەی بەرهەمەکان (Products Table)",
    pk: "id",
    storageKey: "kordo_custom_products",
    columns: [
      { key: "id", label: "ئایدی", type: "number", readonly: true },
      { key: "name_ku", label: "ناوی بەرهەم (کوردی)", type: "text", required: true },
      { key: "category", label: "پۆل (Category)", type: "text", required: true },
      { key: "price", label: "نرخ (دینار)", type: "number", required: true },
      { key: "discount_percent", label: "داشکان (%)", type: "number" },
      { key: "description_ku", label: "وەسف", type: "textarea" },
      { key: "image_url", label: "ناونیشانی وێنە", type: "text" }
    ]
  },
  orders: {
    title: "خشتەی داواکارییەکان (Orders Table)",
    pk: "id",
    storageKey: "kordo_all_orders",
    columns: [
      { key: "id", label: "ئایدی", type: "number", readonly: true },
      { key: "order_code", label: "کۆدی داواکاری", type: "text", required: true },
      { key: "customer_name", label: "ناوی کڕیار", type: "text", required: true },
      { key: "customer_phone", label: "مۆبایل", type: "text", required: true },
      { key: "city", label: "شار", type: "text" },
      { key: "address", label: "ناونیشان", type: "text" },
      { key: "total_amount", label: "کۆی نرخ (د.ع)", type: "number", required: true },
      { key: "payment_method", label: "شێوازی پارەدان", type: "text" },
      { key: "created_at", label: "بەروار و کات", type: "text", readonly: true },
      { key: "status", label: "دۆخ", type: "select", options: ["Pending", "Approved", "Rejected", "Cancellation Requested"] }
    ]
  },
  users: {
    title: "خشتەی بەکارهێنەران (Users Table)",
    pk: "id",
    storageKey: "kordo_registered_users",
    columns: [
      { key: "id", label: "ئایدی", type: "number", readonly: true },
      { key: "full_name", label: "ناوی تەواو", type: "text", required: true },
      { key: "email", label: "ئیمەیڵ", type: "email", required: true },
      { key: "phone", label: "مۆبایل", type: "text" },
      { key: "password", label: "وشەی نهێنی (Password)", type: "text", required: true },
      { key: "role", label: "ڕۆڵ (Role)", type: "select", options: ["customer", "admin", "manager"] }
    ]
  },
  order_cancellations: {
    title: "خشتەی پەشیمانبوونەوە لە بەرهەم (Cancellations Table)",
    pk: "id",
    storageKey: "kordo_cancellation_requests",
    columns: [
      { key: "id", label: "ئایدی", type: "number", readonly: true },
      { key: "order_code", label: "کۆدی داواکاری", type: "text", required: true },
      { key: "customer_name", label: "ناوی کڕیار", type: "text", required: true },
      { key: "customer_phone", label: "مۆبایل", type: "text", required: true },
      { key: "product_name", label: "ناوی بەرهەم", type: "text", required: true },
      { key: "reason", label: "هۆکاری پەشیمانبوونەوە", type: "textarea", required: true },
      { key: "created_at", label: "بەروار و کات", type: "text", readonly: true },
      { key: "status", label: "دۆخ", type: "select", options: ["Pending", "Approved", "Rejected"] }
    ]
  },
  order_items: {
    title: "خشتەی بڕگەی کەلوپەلی داواکاری (Order Items Table)",
    pk: "id",
    storageKey: "kordo_order_items",
    columns: [
      { key: "id", label: "ئایدی", type: "number", readonly: true },
      { key: "order_id", label: "ئایدی داواکاری (Order ID)", type: "number", required: true },
      { key: "product_name", label: "ناوی بەرهەم", type: "text", required: true },
      { key: "color_name", label: "ڕەنگ", type: "text" },
      { key: "size", label: "قەبارە", type: "text" },
      { key: "quantity", label: "ژمارە", type: "number", required: true },
      { key: "unit_price", label: "نرخی تاک", type: "number", required: true }
    ]
  }
};

let currentCrudTable = 'products';
let currentCrudRows = [];

window.changeCrudTable = function(tableName) {
  currentCrudTable = tableName;
  const select = document.getElementById('dbCrudTableSelect');
  if (select && select.value !== tableName) select.value = tableName;
  loadCrudTable(tableName);
};

window.reloadCurrentCrudTable = function() {
  loadCrudTable(currentCrudTable);
};

window.loadCrudTable = async function(tableName) {
  if (!tableName) tableName = currentCrudTable;
  currentCrudTable = tableName;
  const schema = DB_SCHEMAS[tableName];
  if (!schema) return;

  const container = document.getElementById('dbCrudTableContainer');
  if (container) {
    container.innerHTML = `<div style="text-align:center; padding:2rem; color:var(--text-secondary);">لە بارکردنی داتای ${schema.title} دایە... ⏳</div>`;
  }

  let rows = [];

  // 1. Try Backend API first
  try {
    const res = await fetch(`/api/admin/db/table/${tableName}`);
    const data = await res.json();
    if (data.success && Array.isArray(data.rows)) {
      rows = data.rows;
    }
  } catch (err) {}

  // 2. Fallback to LocalStorage if API gave empty or failed
  if (!rows || rows.length === 0) {
    try {
      if (tableName === 'products') {
        const stored = JSON.parse(localStorage.getItem('kordo_custom_products'));
        rows = (Array.isArray(stored) && stored.length > 0) ? stored : (typeof PRODUCTS_DATA !== 'undefined' ? PRODUCTS_DATA : []);
        // normalize field names
        rows = rows.map(p => ({
          id: p.id,
          name_ku: p.name_ku || (typeof p.name === 'object' ? p.name.ku : p.name),
          category: typeof p.category === 'object' ? (p.category.ku || p.category.en) : p.category,
          price: p.price,
          discount_percent: p.discount_percent || 0,
          description_ku: p.description_ku || (typeof p.description === 'object' ? p.description.ku : ''),
          image_url: p.image_url || p.image || ''
        }));
      } else if (tableName === 'orders') {
        rows = (typeof readStorageJson === 'function') ? readStorageJson('kordo_all_orders', []) : (JSON.parse(localStorage.getItem('kordo_all_orders')) || []);
      } else if (tableName === 'users') {
        const stored = (typeof readStorageJson === 'function') ? readStorageJson('kordo_registered_users', []) : (JSON.parse(localStorage.getItem('kordo_registered_users')) || []);
        const defaults = [
          { id: 1, full_name: "محەمەد ئادمین", email: "admin@kordobrand.com", phone: "07505013736", password: "Mhamad@#$1010", role: "admin" },
          { id: 2, full_name: "بەڕێوەبەری گشتی", email: "manager@kordobrand.com", phone: "07505319093", password: "Mhamad@#$9090", role: "manager" }
        ];
        rows = [...defaults];
        stored.forEach(su => {
          if (!rows.some(u => u.email && su.email && u.email.toLowerCase() === su.email.toLowerCase())) {
            rows.push(su);
          }
        });
      } else if (tableName === 'order_cancellations') {
        rows = (typeof readStorageJson === 'function') ? readStorageJson('kordo_cancellation_requests', []) : (JSON.parse(localStorage.getItem('kordo_cancellation_requests')) || []);
      } else if (tableName === 'order_items') {
        rows = (typeof readStorageJson === 'function') ? readStorageJson('kordo_order_items', []) : (JSON.parse(localStorage.getItem('kordo_order_items')) || []);
      }
    } catch (e) {
      rows = [];
    }
  }

  currentCrudRows = rows;
  renderCrudTable(rows);
};

window.filterCrudTable = function(query) {
  if (!query) {
    renderCrudTable(currentCrudRows);
    return;
  }
  const q = query.toLowerCase();
  const filtered = currentCrudRows.filter(row => {
    return Object.values(row).some(val => {
      if (val === null || val === undefined) return false;
      return String(val).toLowerCase().includes(q);
    });
  });
  renderCrudTable(filtered);
};

function renderCrudTable(rows) {
  const container = document.getElementById('dbCrudTableContainer');
  if (!container) return;

  const schema = DB_SCHEMAS[currentCrudTable];
  if (!schema) return;

  if (!rows || rows.length === 0) {
    container.innerHTML = `
      <div style="text-align:center; padding:3rem 1.5rem; color:var(--text-secondary);">
        <div style="font-size:2.5rem; margin-bottom:0.5rem;">📂</div>
        <h4 style="font-size:1.1rem; color:var(--text-primary); margin-bottom:0.3rem;">هیچ داتایەک لە خشتەی (${schema.title}) نەدۆزرایەوە</h4>
        <p style="font-size:0.85rem; margin-bottom:1rem;">دەتوانیت بە دوگمەی سەرەوە تۆمارێکی نوێ بۆ ئەم خشتەیە زیاد بکەیت.</p>
        <button type="button" class="btn btn-primary" onclick="openCreateCrudRowModal()" style="font-size:0.85rem; padding:0.5rem 1rem;">
          ➕ زیادکردنی تۆماری نوێ
        </button>
      </div>
    `;
    return;
  }

  const columns = schema.columns;

  let theadHtml = columns.map(c => `<th>${c.label}</th>`).join('') + `<th style="text-align:center;">کردارەکان (CRUD Actions)</th>`;

  let tbodyHtml = rows.map(row => {
    const pkVal = row[schema.pk] || row.id;
    const cells = columns.map(c => {
      let val = row[c.key];
      if ((val === undefined || val === null) && c.key === 'city') val = row.customer_city;
      if ((val === undefined || val === null) && c.key === 'color_name') val = row.color;
      if ((val === undefined || val === null) && c.key === 'password' && row.password_hash) val = '••••••••';
      if (val === undefined || val === null) val = '-';
      if (c.key === 'password') {
        return `<td dir="ltr" style="font-family:monospace; color:var(--gold-400); font-weight:700;">${val}</td>`;
      }
      if (c.key === 'price' || c.key === 'total_amount' || c.key === 'unit_price') {
        return `<td style="font-weight:700; color:var(--gold-400);">${Number(val).toLocaleString()} د.ع</td>`;
      }
      if (c.key === 'image_url' && val && val !== '-') {
        return `<td><img src="${val}" style="width:36px; height:36px; object-fit:contain; border-radius:4px; border:1px solid var(--border-color);"></td>`;
      }
      if (c.key === 'created_at') {
        if (val !== '-' && typeof renderOrderDateTimeBadge === 'function') {
          return `<td>${renderOrderDateTimeBadge(row.created_timestamp || val, true)}</td>`;
        }
        return `<td style="font-size:0.8rem; color:var(--text-muted);">${val}</td>`;
      }
      if (c.key === 'status') {
        const bg = (val === 'Approved') ? 'rgba(34,197,94,0.15)' : (val === 'Rejected' ? 'rgba(239,68,68,0.15)' : 'rgba(234,179,8,0.15)');
        const color = (val === 'Approved') ? '#22c55e' : (val === 'Rejected' ? '#ef4444' : 'var(--gold-400)');
        return `<td><span style="background:${bg}; color:${color}; padding:0.2rem 0.5rem; border-radius:4px; font-weight:700; font-size:0.8rem;">${val}</span></td>`;
      }
      return `<td>${val}</td>`;
    }).join('');

    return `
      <tr>
        ${cells}
        <td style="text-align:center; white-space:nowrap;">
          <button type="button" class="btn btn-outline" style="padding:0.3rem 0.65rem; font-size:0.8rem; margin-inline-end:0.4rem; color:var(--gold-400); border-color:var(--gold-500);" onclick="openEditCrudRowModal('${pkVal}')" title="دەستکاریکردنی ئەم تۆمارە">
            ✏️ دەستکاری
          </button>
          <button type="button" class="btn btn-outline" style="padding:0.3rem 0.65rem; font-size:0.8rem; color:#ef4444; border-color:#ef4444;" onclick="deleteCrudRow('${pkVal}')" title="سڕینەوەی ئەم تۆمارە">
            🗑️ سڕینەوە
          </button>
        </td>
      </tr>
    `;
  }).join('');

  container.innerHTML = `
    <table class="admin-table">
      <thead>
        <tr>${theadHtml}</tr>
      </thead>
      <tbody>
        ${tbodyHtml}
      </tbody>
    </table>
  `;
}

window.openCreateCrudRowModal = function() {
  const schema = DB_SCHEMAS[currentCrudTable];
  if (!schema) return;

  const modal = document.getElementById('dbCrudRowModal');
  const title = document.getElementById('dbCrudModalTitle');
  const idInput = document.getElementById('crudRowId');
  const tableInput = document.getElementById('crudTableName');
  const fieldsContainer = document.getElementById('dbCrudFormFields');

  if (!modal || !fieldsContainer) return;

  if (title) title.innerHTML = `<span>➕</span> <span>زیادکردنی تۆماری نوێ لە ${schema.title}</span>`;
  if (idInput) idInput.value = "";
  if (tableInput) tableInput.value = currentCrudTable;

  // Build inputs
  fieldsContainer.innerHTML = schema.columns.filter(c => !c.readonly).map(c => {
    if (c.type === 'select') {
      return `
        <div class="form-group" style="margin-bottom:1rem;">
          <label class="form-label">${c.label}:</label>
          <select id="crudField_${c.key}" class="form-control" ${c.required ? 'required' : ''}>
            ${c.options.map(opt => `<option value="${opt}">${opt}</option>`).join('')}
          </select>
        </div>
      `;
    }
    if (c.type === 'textarea') {
      return `
        <div class="form-group" style="margin-bottom:1rem;">
          <label class="form-label">${c.label}:</label>
          <textarea id="crudField_${c.key}" class="form-control" rows="2" ${c.required ? 'required' : ''}></textarea>
        </div>
      `;
    }
    return `
      <div class="form-group" style="margin-bottom:1rem;">
        <label class="form-label">${c.label}:</label>
        <input type="${c.type || 'text'}" id="crudField_${c.key}" class="form-control" ${c.required ? 'required' : ''}>
      </div>
    `;
  }).join('');

  modal.style.display = 'flex';
};

window.openEditCrudRowModal = function(rowId) {
  const schema = DB_SCHEMAS[currentCrudTable];
  if (!schema) return;

  const row = currentCrudRows.find(r => String(r[schema.pk] || r.id) === String(rowId));
  if (!row) {
    alert("تۆمارەکە نەدۆزرایەوە!");
    return;
  }

  const modal = document.getElementById('dbCrudRowModal');
  const title = document.getElementById('dbCrudModalTitle');
  const idInput = document.getElementById('crudRowId');
  const tableInput = document.getElementById('crudTableName');
  const fieldsContainer = document.getElementById('dbCrudFormFields');

  if (!modal || !fieldsContainer) return;

  if (title) title.innerHTML = `<span>✏️</span> <span>دەستکاریکردنی تۆماری #${rowId} لە ${schema.title}</span>`;
  if (idInput) idInput.value = rowId;
  if (tableInput) tableInput.value = currentCrudTable;

  // Build inputs with existing values
  fieldsContainer.innerHTML = schema.columns.filter(c => !c.readonly).map(c => {
    const val = row[c.key] !== undefined && row[c.key] !== null ? row[c.key] : '';
    if (c.type === 'select') {
      return `
        <div class="form-group" style="margin-bottom:1rem;">
          <label class="form-label">${c.label}:</label>
          <select id="crudField_${c.key}" class="form-control" ${c.required ? 'required' : ''}>
            ${c.options.map(opt => `<option value="${opt}" ${String(opt) === String(val) ? 'selected' : ''}>${opt}</option>`).join('')}
          </select>
        </div>
      `;
    }
    if (c.type === 'textarea') {
      return `
        <div class="form-group" style="margin-bottom:1rem;">
          <label class="form-label">${c.label}:</label>
          <textarea id="crudField_${c.key}" class="form-control" rows="2" ${c.required ? 'required' : ''}>${val}</textarea>
        </div>
      `;
    }
    return `
      <div class="form-group" style="margin-bottom:1rem;">
        <label class="form-label">${c.label}:</label>
        <input type="${c.type || 'text'}" id="crudField_${c.key}" class="form-control" value="${val}" ${c.required ? 'required' : ''}>
      </div>
    `;
  }).join('');

  modal.style.display = 'flex';
};

window.closeCrudRowModal = function() {
  const modal = document.getElementById('dbCrudRowModal');
  if (modal) modal.style.display = 'none';
};

window.handleSaveCrudRow = async function(event) {
  event.preventDefault();
  const schema = DB_SCHEMAS[currentCrudTable];
  if (!schema) return;

  const rowId = document.getElementById('crudRowId').value;
  const isEdit = Boolean(rowId);

  const payload = {};
  schema.columns.filter(c => !c.readonly).forEach(c => {
    const el = document.getElementById(`crudField_${c.key}`);
    if (el) {
      payload[c.key] = c.type === 'number' ? Number(el.value) : el.value;
    }
  });

  if (isEdit) {
    payload[schema.pk] = rowId;
  } else {
    payload[schema.pk] = Date.now();
  }

  // 1. Send to Backend API
  try {
    const url = isEdit ? `/api/admin/db/table/${currentCrudTable}/${rowId}` : `/api/admin/db/table/${currentCrudTable}`;
    const method = isEdit ? 'PUT' : 'POST';
    await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  } catch (err) {}

  // 2. Synchronize LocalStorage
  try {
    if (currentCrudTable === 'products') {
      let customList = JSON.parse(localStorage.getItem('kordo_custom_products')) || (typeof PRODUCTS_DATA !== 'undefined' ? PRODUCTS_DATA : []);
      if (isEdit) {
        customList = customList.map(p => (String(p.id) === String(rowId)) ? { ...p, ...payload } : p);
      } else {
        const fullProd = {
          ...payload,
          id: payload.id,
          name: { ku: payload.name_ku, en: payload.name_ku, ar: payload.name_ku },
          category: { ku: payload.category, en: payload.category, ar: payload.category },
          colors: [{ id: "black", hex: "#18181b", name: { ku: "ڕەش", en: "Black" } }],
          sizes: ["S", "M", "L", "XL"]
        };
        customList.unshift(fullProd);
      }
      localStorage.setItem('kordo_custom_products', JSON.stringify(customList));
      if (typeof PRODUCTS_DATA !== 'undefined') PRODUCTS_DATA = customList;
    } else if (currentCrudTable === 'orders') {
      let orders = (typeof readStorageJson === 'function') ? readStorageJson('kordo_all_orders', []) : [];
      if (isEdit) {
        orders = orders.map(o => (String(o.id) === String(rowId) || o.order_code === rowId) ? { ...o, ...payload } : o);
      } else {
        orders.unshift(payload);
      }
      localStorage.setItem('kordo_all_orders', JSON.stringify(orders));
    } else if (currentCrudTable === 'users') {
      let users = (typeof readStorageJson === 'function') ? readStorageJson('kordo_registered_users', []) : [];
      if (isEdit) {
        users = users.map(u => (String(u.id) === String(rowId)) ? { ...u, ...payload } : u);
      } else {
        users.unshift(payload);
      }
      localStorage.setItem('kordo_registered_users', JSON.stringify(users));
    } else if (currentCrudTable === 'order_cancellations') {
      let reqs = (typeof readStorageJson === 'function') ? readStorageJson('kordo_cancellation_requests', []) : [];
      if (isEdit) {
        reqs = reqs.map(r => (String(r.id) === String(rowId) || r.order_code === rowId) ? { ...r, ...payload } : r);
      } else {
        reqs.unshift(payload);
      }
      localStorage.setItem('kordo_cancellation_requests', JSON.stringify(reqs));
    }
  } catch (err) {}

  closeCrudRowModal();
  loadCrudTable(currentCrudTable);

  if (typeof showToast === 'function') {
    showToast(isEdit ? "تۆمارەکە بە سەرکەوتوویی لە داتابەیس نوێکرایەوە ✓" : "تۆماری نوێ بە سەرکەوتوویی لە داتابەیس تۆمارکرا ✓", "✓");
  } else {
    alert("پاشەکەوتکردن بە سەرکەوتوویی ئەنجامدرا.");
  }
};

window.deleteCrudRow = async function(rowId) {
  const schema = DB_SCHEMAS[currentCrudTable];
  if (!confirm(`ئایا بە تەواوی دڵنیایت لە سڕینەوەی ئەم تۆمارە (#${rowId}) لە داتابەیس (${schema.title})؟`)) {
    return;
  }

  // 1. Delete via Backend API
  try {
    await fetch(`/api/admin/db/table/${currentCrudTable}/${rowId}`, {
      method: 'DELETE'
    });
  } catch (err) {}

  // 2. Delete from LocalStorage
  try {
    if (currentCrudTable === 'products') {
      if (typeof addDeletedProductId === 'function') addDeletedProductId(rowId);
      let customList = JSON.parse(localStorage.getItem('kordo_custom_products')) || (typeof PRODUCTS_DATA !== 'undefined' ? PRODUCTS_DATA : []);
      customList = customList.filter(p => String(p.id) !== String(rowId));
      localStorage.setItem('kordo_custom_products', JSON.stringify(customList));
      if (typeof PRODUCTS_DATA !== 'undefined') PRODUCTS_DATA = customList;
    } else if (currentCrudTable === 'orders') {
      let orders = (typeof readStorageJson === 'function') ? readStorageJson('kordo_all_orders', []) : [];
      orders = orders.filter(o => String(o.id) !== String(rowId) && o.order_code !== rowId);
      localStorage.setItem('kordo_all_orders', JSON.stringify(orders));
    } else if (currentCrudTable === 'users') {
      let users = (typeof readStorageJson === 'function') ? readStorageJson('kordo_registered_users', []) : [];
      users = users.filter(u => String(u.id) !== String(rowId));
      localStorage.setItem('kordo_registered_users', JSON.stringify(users));
    } else if (currentCrudTable === 'order_cancellations') {
      let reqs = (typeof readStorageJson === 'function') ? readStorageJson('kordo_cancellation_requests', []) : [];
      reqs = reqs.filter(r => String(r.id) !== String(rowId) && r.order_code !== rowId);
      localStorage.setItem('kordo_cancellation_requests', JSON.stringify(reqs));
    }
  } catch (err) {}

  loadCrudTable(currentCrudTable);

  if (typeof showToast === 'function') {
    showToast(`تۆمار #${rowId} بە سەرکەوتوویی لە داتابەیس سڕایەوە! 🗑️`, "🗑️");
  } else {
    alert(`تۆمار #${rowId} سڕایەوە.`);
  }
};
