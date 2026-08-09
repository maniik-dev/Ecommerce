// CONFIGURATION
const API_URL = "https://script.google.com/macros/s/AKfycbzqPZnukMdEPYwtLk5sSFf6-NuEhro-dIKOcqg3vQW1cBBUT6Yfxw5x2H7eBywtszqATg/exec"; // Paste your Web App URL from Step 1
const MERCHANT_UPI_ID = "manik.jpb@ybl"; // Paste your business UPI ID
const MERCHANT_NAME = "Welcome to my store";

// GLOBAL STATES
let allProducts = [];
let cart = [];
let wishlist = JSON.parse(localStorage.getItem('wishlist')) || [];
let recentlyViewed = JSON.parse(localStorage.getItem('recentlyViewed')) || [];
let currentUser = JSON.parse(localStorage.getItem('user')) || null;
let activeBanners = [];
let bannerIndex = 0;
let currentAuthMode = 'login';
let currentDetailProduct = null;

document.addEventListener("DOMContentLoaded", () => {
  fetchBanners();
  fetchProducts();
  renderRecentlyViewed();
  updateAuthUI();
  updateCartUI();
});

// ==========================================
// 1. BANNER SLIDER ENGINE
// ==========================================
async function fetchBanners() {
  try {
    const res = await fetch(`${API_URL}?action=getBanners`);
    const result = await res.json();
    if (result.status === "success" && result.banners.length > 0) {
      activeBanners = result.banners;
      renderBanners();
      document.getElementById('bannerContainer').classList.remove('hidden');
    }
  } catch (err) {
    console.log("No banners loaded.");
  }
}

function renderBanners() {
  const container = document.getElementById('bannerSlides');
  if (!container || activeBanners.length === 0) return;

  container.innerHTML = activeBanners.map((b, i) => `
    <div class="absolute inset-0 transition-opacity duration-500 ${i === bannerIndex ? 'opacity-100' : 'opacity-0 pointer-events-none'}">
      <img src="${b.ImageURL}" alt="${b.Title}" class="w-full h-full object-cover">
      <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent flex items-end p-6">
        <h2 class="text-white text-lg font-black tracking-wide">${b.Title}</h2>
      </div>
    </div>
  `).join('');
}

function nextBanner() {
  if (activeBanners.length === 0) return;
  bannerIndex = (bannerIndex + 1) % activeBanners.length;
  renderBanners();
}

function prevBanner() {
  if (activeBanners.length === 0) return;
  bannerIndex = (bannerIndex - 1 + activeBanners.length) % activeBanners.length;
  renderBanners();
}

// ==========================================
// 2. PRODUCT CATALOG & KEYWORD SEARCH ENGINE
// ==========================================
async function fetchProducts() {
  try {
    const response = await fetch(`${API_URL}?action=getProducts`);
    const result = await response.json();
    if (result.status === "success") {
      allProducts = result.products;
      populateCategoryDropdowns();
      renderProducts(allProducts);
    }
  } catch (err) {
    alert("Failed to connect to backend server.");
  } finally {
    document.getElementById('loadingSpinner').classList.add('hidden');
    document.getElementById('productGrid').classList.remove('hidden');
  }
}

function renderProducts(products) {
  const grid = document.getElementById('productGrid');
  const noProductsMsg = document.getElementById('noProductsMsg');
  grid.innerHTML = '';

  if (products.length === 0) {
    noProductsMsg.classList.remove('hidden');
    return;
  }
  noProductsMsg.classList.add('hidden');

  products.forEach(p => {
    const isWishlisted = wishlist.includes(p.ProductID);
    const card = document.createElement('div');
    card.className = "bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition flex flex-col justify-between group relative cursor-pointer";
    card.innerHTML = `
      <button onclick="event.stopPropagation(); toggleWishlist('${p.ProductID}')" class="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white/80 backdrop-blur-md shadow-sm flex items-center justify-center text-xs transition ${isWishlisted ? 'text-rose-500' : 'text-slate-400 hover:text-rose-500'}">
        <i class="${isWishlisted ? 'fa-solid' : 'fa-regular'} fa-heart"></i>
      </button>

      <div onclick="openProductDetailModal('${p.ProductID}')">
        <div class="overflow-hidden bg-slate-100">
          <img src="${p.ImageURL || 'https://via.placeholder.com/300'}" alt="${p.Title}" class="w-full h-48 object-cover group-hover:scale-105 transition duration-300">
        </div>
        <div class="p-4">
          <span class="text-[10px] font-extrabold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md uppercase tracking-wider">${p.Category || 'General'}</span>
          <h3 class="font-bold text-slate-800 text-sm mt-2 truncate">${p.Title}</h3>
          <p class="text-slate-400 text-xs mt-1 line-clamp-2">${p.Description}</p>
        </div>
      </div>
      
      <div class="p-4 pt-0 flex items-center justify-between border-t border-slate-50 mt-2">
        <span class="text-base font-black text-slate-900">₹${parseFloat(p.Price).toFixed(2)}</span>
        <button onclick="event.stopPropagation(); addToCart('${p.ProductID}')" class="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs font-bold rounded-lg transition flex items-center gap-1.5 shadow-sm">
          <i class="fa-solid fa-cart-plus"></i> Add
        </button>
      </div>
    `;
    grid.appendChild(card);
  });
}

function filterProducts() {
  const cat = document.getElementById('categoryFilter').value;
  const sub = document.getElementById('subcategoryFilter').value;
  const search = document.getElementById('searchInput').value.toLowerCase().trim();

  const filtered = allProducts.filter(p => {
    const matchesCat = !cat || p.Category === cat;
    const matchesSub = !sub || p.Subcategory === sub;

    const searchTarget = `
      ${p.Title || ''} 
      ${p.Description || ''} 
      ${p.Category || ''} 
      ${p.Subcategory || ''} 
      ${p.Keywords || ''}
    `.toLowerCase();

    const matchesSearch = !search || searchTarget.includes(search);
    return matchesCat && matchesSub && matchesSearch;
  });

  renderProducts(filtered);
}

function populateCategoryDropdowns() {
  const catSelect = document.getElementById('categoryFilter');
  const categories = [...new Set(allProducts.map(p => p.Category))].filter(Boolean);
  catSelect.innerHTML = '<option value="">All Categories</option>';
  categories.forEach(cat => {
    catSelect.innerHTML += `<option value="${cat}">${cat}</option>`;
  });
}

function onCategoryChange() {
  const selectedCategory = document.getElementById('categoryFilter').value;
  const subcatSelect = document.getElementById('subcategoryFilter');

  if (!selectedCategory) {
    subcatSelect.innerHTML = '<option value="">All Subcategories</option>';
    subcatSelect.disabled = true;
  } else {
    const subcategories = [...new Set(allProducts.filter(p => p.Category === selectedCategory).map(p => p.Subcategory))].filter(Boolean);
    subcatSelect.innerHTML = '<option value="">All Subcategories</option>';
    subcategories.forEach(sub => {
      subcatSelect.innerHTML += `<option value="${sub}">${sub}</option>`;
    });
    subcatSelect.disabled = false;
  }
  filterProducts();
}

function toggleFilterSidebar() {
  const filterBox = document.getElementById('filterSidebar');
  const arrow = document.getElementById('filterArrow');
  filterBox.classList.toggle('hidden');
  arrow.classList.toggle('fa-chevron-up');
  arrow.classList.toggle('fa-chevron-down');
}

function resetFilters() {
  document.getElementById('categoryFilter').value = '';
  document.getElementById('subcategoryFilter').value = '';
  document.getElementById('subcategoryFilter').disabled = true;
  document.getElementById('searchInput').value = '';
  renderProducts(allProducts);
}

// ==========================================
// 3. PRODUCT DETAILS, REVIEWS & RECENTLY VIEWED
// ==========================================
function openProductDetailModal(productId) {
  const product = allProducts.find(p => p.ProductID === productId);
  if (!product) return;

  currentDetailProduct = product;

  // Track Recently Viewed
  if (!recentlyViewed.includes(productId)) {
    recentlyViewed.unshift(productId);
    if (recentlyViewed.length > 6) recentlyViewed.pop();
    localStorage.setItem('recentlyViewed', JSON.stringify(recentlyViewed));
    renderRecentlyViewed();
  }

  document.getElementById('modalProductCategory').textContent = product.Category || 'General';
  document.getElementById('modalProductTitle').textContent = product.Title;
  document.getElementById('modalProductPrice').textContent = `₹${parseFloat(product.Price).toFixed(2)}`;
  document.getElementById('modalProductDescription').textContent = product.Description;
  document.getElementById('modalProductImage').src = product.ImageURL || 'https://via.placeholder.com/300';
  document.getElementById('modalAddToCartBtn').setAttribute('onclick', `addToCart('${product.ProductID}')`);

  fetchProductReviews(productId);
  document.getElementById('productDetailModal').classList.remove('hidden');
}

function closeProductDetailModal() {
  document.getElementById('productDetailModal').classList.add('hidden');
}

async function fetchProductReviews(productId) {
  const reviewsContainer = document.getElementById('reviewsList');
  reviewsContainer.innerHTML = '<p class="text-xs text-slate-400 font-medium">Loading reviews...</p>';

  try {
    const res = await fetch(`${API_URL}?action=getReviews&productId=${encodeURIComponent(productId)}`);
    const result = await res.json();

    if (result.status === "success" && result.reviews.length > 0) {
      reviewsContainer.innerHTML = result.reviews.map(r => `
        <div class="p-3 bg-slate-50 border border-slate-100 rounded-xl space-y-1">
          <div class="flex justify-between items-center">
            <span class="font-bold text-xs text-slate-800">${r.UserName}</span>
            <span class="text-xs font-bold text-amber-500">${'⭐'.repeat(parseInt(r.Rating))}</span>
          </div>
          <p class="text-xs text-slate-500">${r.Comment}</p>
        </div>
      `).join('');
    } else {
      reviewsContainer.innerHTML = '<p class="text-xs text-slate-400 font-medium">No reviews for this product yet.</p>';
    }
  } catch (err) {
    reviewsContainer.innerHTML = '<p class="text-xs text-rose-500 font-medium">Failed to load reviews.</p>';
  }
}

async function submitProductReview() {
  if (!currentUser) return openAuthModal('login');
  if (!currentDetailProduct) return;

  const rating = document.getElementById('reviewRatingSelect').value;
  const comment = document.getElementById('reviewCommentInput').value.trim();

  if (!comment) return alert("Please enter a review comment.");

  const payload = {
    action: "addReview",
    data: {
      productId: currentDetailProduct.ProductID,
      userId: currentUser.userId,
      userName: currentUser.name,
      rating: rating,
      comment: comment
    }
  };

  try {
    const res = await fetch(API_URL, { method: "POST", body: JSON.stringify(payload) });
    const result = await res.json();

    if (result.status === "success") {
      alert("Review posted!");
      document.getElementById('reviewCommentInput').value = "";
      fetchProductReviews(currentDetailProduct.ProductID);
    } else {
      alert(result.message);
    }
  } catch (err) {
    alert("Review submission failed.");
  }
}

function renderRecentlyViewed() {
  const container = document.getElementById('recentlyViewedGrid');
  const section = document.getElementById('recentlyViewedSection');
  if (!container || recentlyViewed.length === 0) return;

  const items = allProducts.filter(p => recentlyViewed.includes(p.ProductID));
  if (items.length === 0) return;

  section.classList.remove('hidden');
  container.innerHTML = items.map(p => `
    <div onclick="openProductDetailModal('${p.ProductID}')" class="bg-white border rounded-xl overflow-hidden p-2 text-center cursor-pointer shadow-sm hover:shadow transition">
      <img src="${p.ImageURL}" class="w-full h-20 object-cover rounded-lg mb-2">
      <h4 class="font-bold text-[11px] text-slate-800 truncate">${p.Title}</h4>
      <p class="text-[10px] font-black text-indigo-600">₹${parseFloat(p.Price).toFixed(2)}</p>
    </div>
  `).join('');
}

// ==========================================
// 4. WISHLIST & CART MANAGEMENT
// ==========================================
function toggleWishlist(productId) {
  if (wishlist.includes(productId)) {
    wishlist = wishlist.filter(id => id !== productId);
  } else {
    wishlist.push(productId);
  }
  localStorage.setItem('wishlist', JSON.stringify(wishlist));
  renderProducts(allProducts);
  renderWishlistTab();
}

function addToCart(productId) {
  const product = allProducts.find(p => p.ProductID === productId);
  if (!product) return;

  const existingItem = cart.find(item => item.ProductID === productId);
  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push({ ...product, quantity: 1 });
  }
  updateCartUI();
}

function updateCartUI() {
  const countEl = document.getElementById('cartCount');
  const itemsList = document.getElementById('cartItemsList');
  const totalEl = document.getElementById('cartTotal');

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = cart.reduce((sum, item) => sum + (parseFloat(item.Price) * item.quantity), 0);

  countEl.textContent = totalItems;
  totalEl.textContent = `₹${totalAmount.toFixed(2)}`;

  itemsList.innerHTML = cart.length === 0 ? '<p class="text-center text-slate-400 py-12 text-sm font-medium">Your cart is empty</p>' : '';

  cart.forEach(item => {
    const itemEl = document.createElement('div');
    itemEl.className = "py-3 flex justify-between items-center gap-3";
    itemEl.innerHTML = `
      <div class="flex-grow">
        <h4 class="font-bold text-xs text-slate-800 truncate">${item.Title}</h4>
        <p class="text-[11px] font-semibold text-slate-400 mt-0.5">₹${parseFloat(item.Price).toFixed(2)} x ${item.quantity}</p>
      </div>
      <div class="flex items-center space-x-1 bg-slate-100 p-1 rounded-lg">
        <button onclick="changeQuantity('${item.ProductID}', -1)" class="w-6 h-6 bg-white shadow-sm text-xs font-bold rounded flex items-center justify-center hover:bg-slate-200">-</button>
        <span class="text-xs font-bold w-5 text-center">${item.quantity}</span>
        <button onclick="changeQuantity('${item.ProductID}', 1)" class="w-6 h-6 bg-white shadow-sm text-xs font-bold rounded flex items-center justify-center hover:bg-slate-200">+</button>
      </div>
    `;
    itemsList.appendChild(itemEl);
  });
}

function changeQuantity(productId, delta) {
  const item = cart.find(i => i.ProductID === productId);
  if (item) {
    item.quantity += delta;
    if (item.quantity <= 0) {
      cart = cart.filter(i => i.ProductID !== productId);
    }
  }
  updateCartUI();
}

function toggleCartModal() {
  document.getElementById('cartModal').classList.toggle('hidden');
}

// ==========================================
// 5. CHECKOUT & UPI PAYMENT ENGINE
// ==========================================
function openCheckoutModal() {
  if (cart.length === 0) return alert("Your cart is empty!");
  toggleCartModal();
  document.getElementById('checkoutModal').classList.remove('hidden');
  togglePaymentMethodUI();
}

function closeCheckoutModal() {
  document.getElementById('checkoutModal').classList.add('hidden');
}

function togglePaymentMethodUI() {
  const payType = document.getElementById('paymentType').value;
  const upiContainer = document.getElementById('upiContainer');
  const utrInput = document.getElementById('utrId');

  if (payType === "UPI") {
    upiContainer.classList.remove('hidden');
    utrInput.required = true;
    generateUPILinkAndQR();
  } else {
    upiContainer.classList.add('hidden');
    utrInput.required = false;
  }
}

function generateUPILinkAndQR() {
  const totalAmount = cart.reduce((sum, item) => sum + (parseFloat(item.Price) * item.quantity), 0).toFixed(2);
  const upiUri = `upi://pay?pa=${MERCHANT_UPI_ID}&pn=${encodeURIComponent(MERCHANT_NAME)}&am=${totalAmount}&cu=INR`;

  document.getElementById('upiDeepLink').href = upiUri;
  const qrcodeContainer = document.getElementById('qrcode');
  qrcodeContainer.innerHTML = '';
  new QRCode(qrcodeContainer, { text: upiUri, width: 130, height: 130 });
}

async function handleOrderSubmission(e) {
  e.preventDefault();
  const payType = document.getElementById('paymentType').value;
  const utr = document.getElementById('utrId').value;
  const totalAmount = cart.reduce((sum, item) => sum + (parseFloat(item.Price) * item.quantity), 0);

  const orderPayload = {
    action: "placeOrder",
    data: {
      userId: currentUser ? currentUser.userId : "GUEST",
      userEmail: currentUser ? currentUser.email : "GUEST",
      items: cart,
      totalAmount: totalAmount,
      paymentType: payType,
      utrId: payType === "UPI" ? utr : "N/A"
    }
  };

  const btn = document.getElementById('placeOrderBtn');
  btn.disabled = true;
  btn.textContent = "Processing Order...";

  try {
    const res = await fetch(API_URL, { method: 'POST', body: JSON.stringify(orderPayload) });
    const result = await res.json();

    if (result.status === "success") {
      alert(`Order placed successfully! Order ID: ${result.orderId}`);
      cart = [];
      updateCartUI();
      closeCheckoutModal();
      if (currentUser) openProfileModal();
    } else {
      alert("Order error: " + result.message);
    }
  } catch (err) {
    alert("Failed to submit order.");
  } finally {
    btn.disabled = false;
    btn.textContent = "Confirm & Place Order";
  }
}

// ==========================================
// 6. PROFILE, ORDERS CHECK & PRINTABLE INVOICES
// ==========================================
function openProfileModal() {
  if (!currentUser) return openAuthModal('login');

  document.getElementById('profileUserName').textContent = currentUser.name;
  document.getElementById('profileUserEmail').textContent = currentUser.email;

  document.getElementById('profileModal').classList.remove('hidden');
  switchProfileTab('orders');
}

function closeProfileModal() {
  document.getElementById('profileModal').classList.add('hidden');
}

function switchProfileTab(tab) {
  const ordersBtn = document.getElementById('tabOrdersBtn');
  const wishlistBtn = document.getElementById('tabWishlistBtn');
  const ordersContent = document.getElementById('ordersTabContent');
  const wishlistContent = document.getElementById('wishlistTabContent');

  if (tab === 'orders') {
    ordersBtn.className = "pb-2.5 px-4 text-xs font-bold border-b-2 border-indigo-600 text-indigo-600 transition";
    wishlistBtn.className = "pb-2.5 px-4 text-xs font-bold border-b-2 border-transparent text-slate-400 hover:text-slate-600 transition";
    ordersContent.classList.remove('hidden');
    wishlistContent.classList.add('hidden');
    fetchUserOrders();
  } else {
    wishlistBtn.className = "pb-2.5 px-4 text-xs font-bold border-b-2 border-indigo-600 text-indigo-600 transition";
    ordersBtn.className = "pb-2.5 px-4 text-xs font-bold border-b-2 border-transparent text-slate-400 hover:text-slate-600 transition";
    wishlistContent.classList.remove('hidden');
    ordersContent.classList.add('hidden');
    renderWishlistTab();
  }
}

async function fetchUserOrders() {
  const container = document.getElementById('ordersTabContent');
  container.innerHTML = '<p class="text-center py-10 text-xs text-slate-400 font-medium">Loading your orders...</p>';

  try {
    const res = await fetch(`${API_URL}?action=getOrders&userId=${encodeURIComponent(currentUser.userId)}`);
    const result = await res.json();

    if (result.status === "success" && result.orders.length > 0) {
      container.innerHTML = result.orders.map(o => {
        const isDelivered = o.Status === "Delivered";
        return `
             <div class="p-4 border border-slate-100 rounded-xl bg-slate-50/50 space-y-2">
            <div class="flex justify-between items-center">
              <span class="font-bold text-xs text-slate-800">${o.OrderID}</span>
              <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${isDelivered ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}">${o.Status}</span>
            </div>
            <div class="flex justify-between items-center text-xs text-slate-500">
              <span>Total: <strong>₹${parseFloat(o.TotalAmount).toFixed(2)}</strong></span>
              <span>Payment: ${o.PaymentType}</span>
            </div>
            ${isDelivered ? `
              <button onclick="printInvoice('${o.OrderID}', '${o.TotalAmount}', '${o.PaymentType}')" class="w-full mt-2 py-1.5 bg-indigo-600 text-white text-[11px] font-bold rounded-lg hover:bg-indigo-700 transition flex items-center justify-center gap-1.5">
                <i class="fa-solid fa-print"></i> Download Invoice
              </button>
            ` : ''}
          </div>
        `;
      }).join('');
    } else {
      container.innerHTML = '<p class="text-center py-10 text-xs text-slate-400 font-medium">No orders found.</p>';
    }
  } catch (err) {
    container.innerHTML = '<p class="text-center py-10 text-xs text-rose-500 font-medium">Error loading order history.</p>';
  }
}

function printInvoice(orderId, amount, paymentType) {
  const printWindow = window.open('', '', 'width=800,height=600');
  printWindow.document.write(`
    <html>
      <head>
        <title>Invoice - ${orderId}</title>
        <style>
          body { font-family: sans-serif; padding: 20px; }
          .header { border-bottom: 2px solid #333; padding-bottom: 10px; margin-bottom: 20px; }
          .title { font-size: 24px; font-weight: bold; }
          .details { margin-bottom: 20px; font-size: 14px; }
          .total { font-size: 18px; font-weight: bold; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="title">OFFICIAL INVOICE</div>
          <p>Store: ${MERCHANT_NAME}</p>
        </div>
        <div class="details">
          <p><strong>Order ID:</strong> ${orderId}</p>
          <p><strong>Customer Email:</strong> ${currentUser.email}</p>
          <p><strong>Payment Method:</strong> ${paymentType}</p>
          <p><strong>Fulfillment Status:</strong> Delivered</p>
        </div>
        <div class="total">
          Total Paid: ₹${parseFloat(amount).toFixed(2)}
        </div>
      </body>
    </html>
  `);
  printWindow.document.close();
  printWindow.print();
}

function renderWishlistTab() {
  const container = document.getElementById('wishlistTabContent');
  document.getElementById('wishlistCountText').textContent = wishlist.length;

  const wishlistedProducts = allProducts.filter(p => wishlist.includes(p.ProductID));

  if (wishlistedProducts.length === 0) {
    container.innerHTML = '<p class="text-center py-10 text-xs text-slate-400 font-medium">No items saved to your wishlist yet.</p>';
    return;
  }

  container.innerHTML = wishlistedProducts.map(p => `
    <div class="p-3 border border-slate-100 rounded-xl bg-slate-50/50 flex justify-between items-center gap-3">
      <div class="flex items-center gap-3">
        <img src="${p.ImageURL || 'https://via.placeholder.com/80'}" class="w-12 h-12 object-cover rounded-lg">
        <div>
          <h4 class="font-bold text-xs text-slate-800">${p.Title}</h4>
          <p class="text-[11px] font-black text-slate-900 mt-0.5">₹${parseFloat(p.Price).toFixed(2)}</p>
        </div>
      </div>
      <div class="flex items-center gap-2">
        <button onclick="addToCart('${p.ProductID}')" class="px-3 py-1.5 bg-indigo-600 text-white text-[11px] font-bold rounded-lg shadow-sm">Add to Cart</button>
        <button onclick="toggleWishlist('${p.ProductID}')" class="w-8 h-8 rounded-lg bg-rose-50 text-rose-500 flex items-center justify-center text-xs"><i class="fa-solid fa-trash"></i></button>
      </div>
    </div>
  `).join('');
}

// ==========================================
// 7. USER AUTHENTICATION
// ==========================================
function openAuthModal(mode) {
  currentAuthMode = mode;
  document.getElementById('authTitle').textContent = mode === 'login' ? 'Sign In' : 'Sign Up';
  document.getElementById('nameFieldContainer').classList.toggle('hidden', mode === 'login');
  document.getElementById('authModal').classList.remove('hidden');
}

function closeAuthModal() {
  document.getElementById('authModal').classList.add('hidden');
}

async function handleAuthSubmit(e) {
  e.preventDefault();
  const email = document.getElementById('authEmail').value;
  const password = document.getElementById('authPassword').value;
  const name = document.getElementById('authName').value;

  const action = currentAuthMode === 'login' ? "loginUser" : "registerUser";
  const payload = { action, data: { email, password, name } };

  try {
    const res = await fetch(API_URL, { method: 'POST', body: JSON.stringify(payload) });
    const result = await res.json();

    if (result.status === "success") {
      alert(result.message || "Authenticated successfully!");
      currentUser = result.user;
      localStorage.setItem('user', JSON.stringify(currentUser));
      updateAuthUI();
      closeAuthModal();
    } else {
      alert(result.message);
    }
  } catch (err) {
    alert("Authentication failed.");
  }
}

function updateAuthUI() {
  const container = document.getElementById('authContainer');
  if (currentUser) {
    container.innerHTML = `
      <button onclick="openProfileModal()" class="flex items-center gap-2 px-3 py-1.5 bg-indigo-500/30 hover:bg-indigo-500/50 rounded-xl text-xs font-bold transition">
        <i class="fa-solid fa-circle-user text-indigo-200 text-sm"></i>
        <span>${currentUser.name}</span>
        <i class="fa-solid fa-chevron-down text-[10px] text-indigo-200"></i>
      </button>
    `;
  } else {
    container.innerHTML = `
      <div class="flex items-center space-x-2 text-sm font-medium">
        <button onclick="openAuthModal('login')" class="hover:text-indigo-200 transition">Sign In</button>
        <span class="text-indigo-300">/</span>
        <button onclick="openAuthModal('signup')" class="hover:text-indigo-200 transition">Sign Up</button>
      </div>
    `;
  }
}

function logout() {
  localStorage.removeItem('user');
  currentUser = null;
  closeProfileModal();
  updateAuthUI();
}
          

