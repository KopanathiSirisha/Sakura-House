// =============================================
// SAKURA HOUSE — MAIN JAVASCRIPT
// =============================================

// ---- THEME TOGGLE ----
const html = document.documentElement;
const themeToggle = document.getElementById('themeToggle');

const savedTheme = localStorage.getItem('sakura-theme') || 'dark';
html.setAttribute('data-theme', savedTheme);

if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    const current = html.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', next);
    localStorage.setItem('sakura-theme', next);
  });
}

// ---- MOBILE NAV ----
const mobileToggle = document.getElementById('mobileToggle');
const mobileMenu = document.getElementById('mobileMenu');

if (mobileToggle && mobileMenu) {
  mobileToggle.addEventListener('click', () => {
    mobileToggle.classList.toggle('open');
    mobileMenu.classList.toggle('open');
  });
  mobileMenu.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      mobileToggle.classList.remove('open');
      mobileMenu.classList.remove('open');
    });
  });
}

// ---- NAV SCROLL EFFECT ----
const nav = document.getElementById('nav');
if (nav) {
  window.addEventListener('scroll', () => {
    nav.style.borderBottomColor = window.scrollY > 40
      ? 'var(--border)'
      : 'transparent';
  });
}

// ---- FADE UP ANIMATION ----
const fadeEls = document.querySelectorAll('.fade-up');
if (fadeEls.length) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });
  fadeEls.forEach(el => observer.observe(el));
}

// ---- TOAST ----
function showToast(msg) {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

// ---- CART (order page) ----
let cart = JSON.parse(localStorage.getItem('sakura-cart') || '[]');

function renderCart() {
  const cartItems = document.getElementById('cartItems');
  const cartTotal = document.getElementById('cartTotal');
  const cartEmpty = document.getElementById('cartEmpty');
  const checkoutBtn = document.getElementById('checkoutBtn');
  if (!cartItems) return;

  if (cart.length === 0) {
    cartItems.innerHTML = '';
    if (cartEmpty) cartEmpty.style.display = 'block';
    if (cartTotal) cartTotal.style.display = 'none';
    if (checkoutBtn) checkoutBtn.disabled = true;
    return;
  }
  if (cartEmpty) cartEmpty.style.display = 'none';
  if (cartTotal) cartTotal.style.display = 'flex';
  if (checkoutBtn) checkoutBtn.disabled = false;

  cartItems.innerHTML = cart.map((item, i) => `
    <div class="cart-item">
      <div>
        <div class="cart-item-name">${item.name}</div>
        <div style="font-size:0.8rem;color:var(--text-muted)">x${item.qty}</div>
      </div>
      <div style="display:flex;align-items:center;gap:0.75rem">
        <span class="cart-item-price">&#8377;${(item.price * item.qty).toLocaleString()}</span>
        <button onclick="removeFromCart(${i})" style="background:none;border:none;cursor:pointer;color:var(--text-muted);font-size:1rem;line-height:1">&times;</button>
      </div>
    </div>
  `).join('');

  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const totalEl = document.getElementById('cartTotalAmount');
  if (totalEl) totalEl.textContent = '₹' + total.toLocaleString();
}

function addToCart(name, price) {
  const existing = cart.find(i => i.name === name);
  if (existing) {
    existing.qty++;
  } else {
    cart.push({ name, price, qty: 1 });
  }
  localStorage.setItem('sakura-cart', JSON.stringify(cart));
  renderCart();
  showToast(name + ' added to order');
}

function removeFromCart(index) {
  cart.splice(index, 1);
  localStorage.setItem('sakura-cart', JSON.stringify(cart));
  renderCart();
}

window.addToCart = addToCart;
window.removeFromCart = removeFromCart;

renderCart();

// ---- MENU FILTER ----
const filterBtns = document.querySelectorAll('.filter-btn');
const menuItems = document.querySelectorAll('.menu-item[data-cuisine]');

filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const filter = btn.dataset.filter;
    menuItems.forEach(item => {
      if (filter === 'all' || item.dataset.cuisine === filter) {
        item.style.display = '';
      } else {
        item.style.display = 'none';
      }
    });
  });
});

// ---- RESERVATION FORM ----
const resForm = document.getElementById('reservationForm');
if (resForm) {
  resForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const btn = resForm.querySelector('.form-submit');
    btn.textContent = 'Booking...';
    btn.disabled = true;
    setTimeout(() => {
      showToast('Table reserved! Confirmation sent to your email.');
      resForm.reset();
      btn.textContent = 'Confirm Reservation';
      btn.disabled = false;
    }, 1500);
  });
}

// ---- ORDER FORM ----
const orderForm = document.getElementById('orderForm');
if (orderForm) {
  orderForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (cart.length === 0) { showToast('Please add items to your order first.'); return; }
    const btn = orderForm.querySelector('.form-submit');
    btn.textContent = 'Placing Order...';
    btn.disabled = true;
    setTimeout(() => {
      showToast('Order placed! We will contact you shortly.');
      cart = [];
      localStorage.setItem('sakura-cart', JSON.stringify(cart));
      renderCart();
      orderForm.reset();
      btn.textContent = 'Place Order';
      btn.disabled = false;
    }, 1800);
  });
}

// ---- AUTH NAV UPDATE ----
// AUTH is loaded via auth.js (included in every page before main.js)
if (typeof AUTH !== 'undefined') {
  AUTH.updateNav();
}

// ---- APPLY FADE-UPS TO SECTIONS ----
document.querySelectorAll('.section-header, .dish-card, .cuisine-card, .testimonial-card, .menu-item, .team-card, .value-card').forEach((el, i) => {
  el.classList.add('fade-up');
  el.style.transitionDelay = (i % 4) * 0.08 + 's';
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });
  io.observe(el);
});
