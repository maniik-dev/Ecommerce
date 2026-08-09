// CONFIGURATION
const API_URL = "https://script.google.com/macros/s/AKfycbzqPZnukMdEPYwtLk5sSFf6-NuEhro-dIKOcqg3vQW1cBBUT6Yfxw5x2H7eBywtszqATg/exec"; // Paste your Web App URL from Step 1
const IMGBB_API_KEY = "4e29f248de2ced5205d3af345127eb1f"; // Paste your free ImgBB API Key (https://api.imgbb.com/)

// GLOBAL STATES
let adminKey = localStorage.getItem('adminKey') || "";
let adminProductsCache = [];
let adminOrdersCache = [];
let adminBannersCache = [];

document.addEventListener("DOMContentLoaded", () => {
  if (adminKey) {
    document.getElementById('loginOverlay').classList.add('hidden');
    document.getElementById('adminContent').classList.remove('hidden');
    refreshAllData();
  }
});

// AUTHENTICATION
function handleAdminLogin(e) {
  e.preventDefault();
  adminKey = document.getElementById('adminKeyInput').value;
  localStorage.setItem('adminKey', adminKey);
  document.getElementById('loginOverlay').classList.add('hidden');
  document.getElementById('adminContent').classList.remove('hidden');
  refreshAllData();
}

function adminLogout() {
  localStorage.removeItem('adminKey');
  adminKey = "";
  location.reload();
}

// DROPDOWN MENU TOGGLE
function toggleNavMenu() {
  const menu = document.getElementById('navMenuDropdown');
  const arrow = document.getElementById('menuArrow');
  const isHidden = menu.classList.contains('hidden');

  if (isHidden) {
    menu.classList.remove('hidden');
    arrow.classList.replace('fa-chevron-down', 'fa-chevron-up');
  } else {
    menu.classList.add('hidden');
    arrow.classList.replace('fa-chevron-up', 'fa-chevron-down');
  }
}

// SWITCH SECTIONS
function switchAdminSection(section) {
  const sections = ['dashboard', 'products', 'orders', 'banners', 'bulk'];
  sections.forEach(s => {
    const sec = document.getElementById(`sec${capitalize(s)}`);
    if (s === section) {
      sec.classList.remove('hidden');
    } else {
      sec.classList.add('hidden');
    }
  });
}

function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function refreshAllData() {
  fetchAdminProducts();
  fetchAdminOrders();
  fetchAdminBanners();
}

// ==========================================
// 1. PRODUCTS & DYNAMIC CATEGORIES ENGINE
// ==========================================
async function fetchAdminProducts() {
  const container = document.getElementById('productsTableContainer');
  try {
    const res = await fetch(`${API_URL}?action=getProducts`);
    const result = await res.json();

    if (result.status === "success") {
      adminProductsCache = result.products;
      renderProductsTable(adminProductsCache);
      updateDashboardStats();
    }
  } catch (err) {
    container.innerHTML = '<p class="text-center py-10 text-xs text-rose-500 font-medium">Failed to load catalog.</p>';
  }
}

function renderProductsTable(products) {
  const container = document.getElementById('productsTableContainer');
  if (products.length === 0) {
    container.innerHTML = '<p class="text-center py-10 text-xs text-slate-400 font-medium">No products found.</p>';
    return;
  }

  let html = `
    <table class="w-full text-left text-xs border-collapse">
      <thead>
        <tr class="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider">
          <th class="p-4">Image</th>
          <th class="p-4">Product ID</th>
          <th class="p-4">Title</th>
          <th class="p-4">Category</th>
          <th class="p-4">Price</th>
          <th class="p-4">Stock</th>
          <th class="p-4 text-right">Actions</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-100 font-medium text-slate-700">
  `;

  products.forEach(p => {
    const isLowStock = parseInt(p.Stock || 0) <= 5;
    html += `
      <tr class="hover:bg-slate-50/50 transition">
        <td class="p-4"><img src="${p.ImageURL || 'https://via.placeholder.com/50'}" class="w-10 h-10 object-cover rounded-lg border border-slate-200"></td>
        <td class="p-4 font-mono font-bold text-slate-900">${p.ProductID}</td>
        <td class="p-4 font-bold text-slate-800">${p.Title}</td>
        <td class="p-4"><span class="px-2 py-0.5 rounded bg-slate-100 font-semibold">${p.Category} (${p.Subcategory})</span></td>
        <td class="p-4 font-black text-slate-900">₹${parseFloat(p.Price).toFixed(2)}</td>
        <td class="p-4">
          <span class="px-2.5 py-1 rounded-md text-[11px] font-bold ${isLowStock ? 'bg-amber-100 text-amber-700 border border-amber-200' : 'bg-emerald-50 text-emerald-600'}">
            ${p.Stock} ${isLowStock ? '⚠️ Low' : ''}
          </span>
        </td>
        <td class="p-4 text-right space-x-1">
          <button onclick="editProduct('${p.ProductID}')" class="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 font-bold rounded-lg transition"><i class="fa-solid fa-pen"></i> Edit</button>
          <button onclick="deleteProduct('${p.ProductID}')" class="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold rounded-lg transition"><i class="fa-solid fa-trash"></i></button>
        </td>
      </tr>
    `;
  });

  html += `</tbody></table>`;
  container.innerHTML = html;
}

function filterAdminProducts() {
  const query = document.getElementById('adminSearchInput').value.toLowerCase();
  const filtered = adminProductsCache.filter(p => 
    p.Title.toLowerCase().includes(query) || 
    p.ProductID.toLowerCase().includes(query) || 
    p.Category.toLowerCase().includes(query) ||
    (p.Keywords && p.Keywords.toLowerCase().includes(query))
  );
  renderProductsTable(filtered);
}

// DYNAMIC CATEGORY DROPDOWN MANAGEMENT
function populateAdminCategoryDropdowns() {
  const catSelect = document.getElementById('prodCategorySelect');
  const categories = [...new Set(adminProductsCache.map(p => p.Category))].filter(Boolean);

  catSelect.innerHTML = '<option value="">Select Category</option>';
  categories.forEach(cat => {
    catSelect.innerHTML += `<option value="${cat}">${cat}</option>`;
  });
  catSelect.innerHTML += `<option value="__NEW__" class="font-bold text-indigo-600">+ Add New Category</option>`;
}

function handleCategorySelectChange() {
  const select = document.getElementById('prodCategorySelect');
  const customInput = document.getElementById('prodCategoryCustom');

  if (select.value === "__NEW__") {
    customInput.classList.remove('hidden');
    customInput.required = true;
  } else {
    customInput.classList.add('hidden');
    customInput.required = false;
    customInput.value = "";
  }

  const chosenCat = select.value === "__NEW__" ? "" : select.value;
  populateSubcategoriesForCategory(chosenCat);
}

function populateSubcategoriesForCategory(category) {
  const subSelect = document.getElementById('prodSubcategorySelect');
  const subcategories = [...new Set(adminProductsCache
    .filter(p => !category || p.Category === category)
    .map(p => p.Subcategory)
  )].filter(Boolean);

  subSelect.innerHTML = '<option value="">Select Subcategory</option>';
  subcategories.forEach(sub => {
    subSelect.innerHTML += `<option value="${sub}">${sub}</option>`;
  });
  subSelect.innerHTML += `<option value="__NEW__" class="font-bold text-indigo-600">+ Add New Subcategory</option>`;
}

function handleSubcategorySelectChange() {
  const select = document.getElementById('prodSubcategorySelect');
  const customInput = document.getElementById('prodSubcategoryCustom');

  if (select.value === "__NEW__") {
    customInput.classList.remove('hidden');
    customInput.required = true;
  } else {
    customInput.classList.add('hidden');
    customInput.required = false;
    customInput.value = "";
  }
}

// PRODUCT MODAL OPEN/RESET/SUBMIT
function openProductModal(mode) {
  populateAdminCategoryDropdowns();
  if (mode === 'add') resetProductForm();
  document.getElementById('productModal').classList.remove('hidden');
}

function closeProductModal() {
  document.getElementById('productModal').classList.add('hidden');
}

function resetProductForm() {
  document.getElementById('editProductId').value = "";
  document.getElementById('prodIdDisplay').value = "";
  document.getElementById('prodTitle').value = "";
  document.getElementById('prodPrice').value = "";
  document.getElementById('prodCategorySelect').value = "";
  document.getElementById('prodCategoryCustom').classList.add('hidden');
  document.getElementById('prodSubcategorySelect').value = "";
  document.getElementById('prodSubcategoryCustom').classList.add('hidden');
  document.getElementById('prodStock').value = "50";
  document.getElementById('prodKeywords').value = "";
  document.getElementById('prodDescription').value = "";
  document.getElementById('existingImageUrl').value = "";
  document.getElementById('prodImageFile').value = "";
  document.getElementById('productFormTitle').textContent = "Add New Product";
}

async function handleAddProductSubmit(e) {
  e.preventDefault();
  const btn = document.getElementById('submitProdBtn');
  btn.disabled = true;

  const catSelect = document.getElementById('prodCategorySelect').value;
  const finalCategory = catSelect === "__NEW__" ? document.getElementById('prodCategoryCustom').value : catSelect;

  const subSelect = document.getElementById('prodSubcategorySelect').value;
  const finalSubcategory = subSelect === "__NEW__" ? document.getElementById('prodSubcategoryCustom').value : subSelect;

  if (!finalCategory || !finalSubcategory) {
    alert("Please select or enter both Category and Subcategory.");
    btn.disabled = false;
    return;
  }

  const editId = document.getElementById('editProductId').value;
  const fileInput = document.getElementById('prodImageFile');
  let imageUrl = document.getElementById('existingImageUrl').value;

  try {
    if (fileInput.files.length > 0) {
      btn.textContent = "Uploading Image to ImgBB...";
      const formData = new FormData();
      formData.append("image", fileInput.files[0]);

      const imgbbRes = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, { method: "POST", body: formData });
      const imgbbData = await imgbbRes.json();
      if (!imgbbData.success) throw new Error("ImgBB Upload Failed.");
      imageUrl = imgbbData.data.url;
    }

    btn.textContent = "Saving to Database...";

    const payload = {
      action: editId ? "editProduct" : "addProduct",
      adminKey: adminKey,
      data: {
        productId: editId || ("PROD_" + Date.now()),
        title: document.getElementById('prodTitle').value,
        price: document.getElementById('prodPrice').value,
        category: finalCategory,
        subcategory: finalSubcategory,
        stock: document.getElementById('prodStock').value,
        keywords: document.getElementById('prodKeywords').value,
        description: document.getElementById('prodDescription').value,
        imageUrl: imageUrl || "https://via.placeholder.com/300"
      }
    };

    const scriptRes = await fetch(API_URL, { method: "POST", body: JSON.stringify(payload) });
    const result = await scriptRes.json();

    if (result.status === "success") {
      alert("Product saved successfully!");
      closeProductModal();
      fetchAdminProducts();
    } else {
      alert("Error: " + result.message);
    }
  } catch (err) {
    alert("Operation failed: " + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "Save Product";
  }
}

function editProduct(productId) {
  const product = adminProductsCache.find(p => p.ProductID === productId);
  if (!product) return;

  openProductModal('edit');

  document.getElementById('editProductId').value = product.ProductID;
  document.getElementById('prodIdDisplay').value = product.ProductID;
  document.getElementById('prodTitle').value = product.Title;
  document.getElementById('prodPrice').value = product.Price;
  document.getElementById('prodStock').value = product.Stock || 50;
  document.getElementById('prodKeywords').value = product.Keywords || "";
  document.getElementById('prodDescription').value = product.Description;
  document.getElementById('existingImageUrl').value = product.ImageURL;

  const catSelect = document.getElementById('prodCategorySelect');
  if (Array.from(catSelect.options).some(o => o.value === product.Category)) {
    catSelect.value = product.Category;
  } else {
    catSelect.value = "__NEW__";
    handleCategorySelectChange();
    document.getElementById('prodCategoryCustom').value = product.Category;
  }

  populateSubcategoriesForCategory(product.Category);
  const subSelect = document.getElementById('prodSubcategorySelect');
  if (Array.from(subSelect.options).some(o => o.value === product.Subcategory)) {
    subSelect.value = product.Subcategory;
  } else {
    subSelect.value = "__NEW__";
    handleSubcategorySelectChange();
    document.getElementById('prodSubcategoryCustom').value = product.Subcategory;
  }

  document.getElementById('productFormTitle').textContent = `Edit Product (${product.ProductID})`;
}

async function deleteProduct(productId) {
  if (!confirm(`Delete Product ID: ${productId}?`)) return;

  try {
    const res = await fetch(API_URL, {
      method: "POST",
      body: JSON.stringify({ action: "deleteProduct", adminKey: adminKey, data: { productId } })
    });
    const result = await res.json();
    if (result.status === "success") {
      alert("Product deleted!");
      fetchAdminProducts();
    }
  } catch (err) {
    alert("Failed to delete product.");
  }
}

// ==========================================
// 2. ORDERS MANAGEMENT & EXPORT ENGINE
// ==========================================
async function fetchAdminOrders() {
  const container = document.getElementById('ordersTableContainer');
  try {
    const res = await fetch(`${API_URL}?action=getOrders&adminKey=${encodeURIComponent(adminKey)}`);
    const result = await res.json();

    if (result.status === "success") {
      adminOrdersCache = result.orders;
      renderOrdersTable(adminOrdersCache);
      updateDashboardStats();
    }
  } catch (err) {
    container.innerHTML = '<p class="text-center py-10 text-xs text-rose-500 font-medium">Failed to load orders.</p>';
  }
}

function renderOrdersTable(orders) {
  const container = document.getElementById('ordersTableContainer');
  if (orders.length === 0) {
    container.innerHTML = '<p class="text-center py-10 text-xs text-slate-400 font-medium">No orders found.</p>';
    return;
  }

  let html = `
    <table class="w-full text-left text-xs border-collapse">
      <thead>
        <tr class="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider">
          <th class="p-4">Order ID</th>
          <th class="p-4">User Email</th>
          <th class="p-4">Total</th>
          <th class="p-4">Method</th>
          <th class="p-4">UTR Ref</th>
          <th class="p-4">Status</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-100 font-medium text-slate-700">
  `;

  orders.forEach(o => {
    html += `
      <tr class="hover:bg-slate-50/50 transition">
        <td class="p-4 font-mono font-bold text-slate-900">${o.OrderID}</td>
        <td class="p-4 font-semibold">${o.UserEmail || o.UserID}</td>
        <td class="p-4 font-black text-slate-900">₹${parseFloat(o.TotalAmount).toFixed(2)}</td>
        <td class="p-4"><span class="px-2 py-0.5 rounded bg-slate-100 font-bold">${o.PaymentType}</span></td>
        <td class="p-4 font-mono text-slate-500">${o.UTR_ID}</td>
        <td class="p-4">
          <select onchange="updateOrderStatus('${o.OrderID}', this.value)" class="p-1.5 border border-slate-200 rounded-lg text-xs font-bold bg-white focus:ring-2 focus:ring-indigo-500/20">
            <option value="${o.Status}" selected disabled>${o.Status}</option>
            <option value="Paid / Confirmed">Paid / Confirmed</option>
            <option value="Dispatched">Dispatched</option>
            <option value="Delivered">Delivered</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </td>
      </tr>
    `;
  });

  html += `</tbody></table>`;
  container.innerHTML = html;
}

async function updateOrderStatus(orderId, newStatus) {
  try {
    const res = await fetch(API_URL, {
      method: "POST",
      body: JSON.stringify({ action: "updateOrderStatus", adminKey: adminKey, data: { orderId, newStatus } })
    });
    const result = await res.json();
    if (result.status === "success") {
      alert(`Order ${orderId} updated to: ${newStatus}`);
      fetchAdminOrders();
    }
  } catch (err) {
    alert("Failed to update status.");
  }
}

function exportOrdersCSV() {
  if (adminOrdersCache.length === 0) return alert("No orders to export.");

  let csvContent = "data:text/csv;charset=utf-8,OrderID,UserID,UserEmail,TotalAmount,PaymentType,UTR_ID,Status,CreatedAt\n";
  adminOrdersCache.forEach(o => {
    csvContent += `"${o.OrderID}","${o.UserID}","${o.UserEmail}","${o.TotalAmount}","${o.PaymentType}","${o.UTR_ID}","${o.Status}","${o.CreatedAt}"\n`;
  });

  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `Order_Report_${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// ==========================================
// 3. PROMOTIONAL BANNERS ENGINE
// ==========================================
async function fetchAdminBanners() {
  const container = document.getElementById('bannersListContainer');
  try {
    const res = await fetch(`${API_URL}?action=getBanners`);
    const result = await res.json();

    if (result.status === "success") {
      adminBannersCache = result.banners;
      renderBannersList(adminBannersCache);
    }
  } catch (err) {
    container.innerHTML = '<p class="text-xs text-rose-500 font-medium">Failed to load banners.</p>';
  }
}

function renderBannersList(banners) {
  const container = document.getElementById('bannersListContainer');
  if (banners.length === 0) {
    container.innerHTML = '<p class="text-xs text-slate-400 font-medium">No active banners.</p>';
    return;
  }

  container.innerHTML = banners.map(b => `
    <div class="relative rounded-xl overflow-hidden border border-slate-200 group">
      <img src="${b.ImageURL}" class="w-full h-28 object-cover">
      <div class="absolute inset-0 bg-slate-900/60 flex items-center justify-between p-3 opacity-0 group-hover:opacity-100 transition">
        <span class="text-xs font-bold text-white truncate">${b.Title}</span>
        <button onclick="deleteBanner('${b.BannerID}')" class="px-2.5 py-1 bg-rose-500 text-white font-bold rounded-lg text-xs"><i class="fa-solid fa-trash"></i></button>
      </div>
    </div>
  `).join('');
}

async function handleAddBannerSubmit(e) {
  e.preventDefault();
  const btn = document.getElementById('submitBannerBtn');
  const fileInput = document.getElementById('bannerImageFile');
  const title = document.getElementById('bannerTitleInput').value;

  btn.disabled = true;
  btn.textContent = "Uploading to ImgBB...";

  try {
    const formData = new FormData();
    formData.append("image", fileInput.files[0]);

    const imgbbRes = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, { method: "POST", body: formData });
    const imgbbData = await imgbbRes.json();
    if (!imgbbData.success) throw new Error("ImgBB Upload Failed.");

    const res = await fetch(API_URL, {
      method: "POST",
      body: JSON.stringify({
        action: "addBanner",
        adminKey: adminKey,
        data: { title: title, imageUrl: imgbbData.data.url }
      })
    });
    const result = await res.json();

    if (result.status === "success") {
      alert("Banner published!");
      e.target.reset();
      fetchAdminBanners();
    }
  } catch (err) {
    alert("Failed to add banner.");
  } finally {
    btn.disabled = false;
    btn.textContent = "Upload & Publish Banner";
  }
}

async function deleteBanner(bannerId) {
  if (!confirm("Delete this banner?")) return;

  try {
    const res = await fetch(API_URL, {
      method: "POST",
      body: JSON.stringify({ action: "deleteBanner", adminKey: adminKey, data: { bannerId } })
    });
    const result = await res.json();
    if (result.status === "success") {
      alert("Banner deleted!");
      fetchAdminBanners();
    }
  } catch (err) {
    alert("Failed to delete banner.");
  }
}

// DASHBOARD METRICS UPDATE
function updateDashboardStats() {
  document.getElementById('statTotalProducts').textContent = adminProductsCache.length;
  document.getElementById('statLowStock').textContent = adminProductsCache.filter(p => parseInt(p.Stock || 0) <= 5).length;
  document.getElementById('statTotalOrders').textContent = adminOrdersCache.length;

  const totalRev = adminOrdersCache.reduce((sum, o) => sum + parseFloat(o.TotalAmount || 0), 0);
  document.getElementById('statTotalRevenue').textContent = `₹${totalRev.toFixed(2)}`;
}

// BULK CSV IMPORT
function handleBulkUploadSubmit(e) {
  e.preventDefault();
  const fileInput = document.getElementById('csvFileInput');
  const file = fileInput.files[0];

  const reader = new FileReader();
  reader.onload = async function (evt) {
    const lines = evt.target.result.split("\n");
    let bulkItems = [];

    for (let i = 1; i < lines.length; i++) {
      if (!lines[i].trim()) continue;
      const cols = lines[i].split(",");
      bulkItems.push({
        productId: "PROD_" + Date.now() + "_" + i,
        title: cols[0]?.trim(),
        category: cols[1]?.trim(),
        subcategory: cols[2]?.trim(),
        price: cols[3]?.trim(),
        description: cols[4]?.trim(),
        imageUrl: cols[5]?.trim() || "https://via.placeholder.com/300",
        stock: cols[6]?.trim() || 50,
        keywords: cols[7]?.trim() || ""
      });
    }

    const btn = document.getElementById('bulkUploadBtn');
    btn.disabled = true;
    btn.textContent = "Uploading Products...";

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        body: JSON.stringify({ action: "bulkAddProducts", adminKey: adminKey, data: { products: bulkItems } })
      });
      const result = await res.json();
      if (result.status === "success") {
        alert("Bulk import complete!");
        fileInput.value = "";
        refreshAllData();
        switchAdminSection('products');
      }
    } catch (err) {
      alert("CSV upload failed.");
    } finally {
      btn.disabled = false;
      btn.textContent = "Upload CSV Products";
    }
  };
  reader.readAsText(file);
}