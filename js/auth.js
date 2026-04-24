// =============================================
// SAKURA HOUSE — AUTH SYSTEM
// localStorage-based user DB + session management
// =============================================

const AUTH = {
  SESSION_KEY: 'sakura-session',
  USERS_KEY:   'sakura-users',
  SESSION_DURATION: 30 * 60 * 1000,   // 30 minutes
  WARN_BEFORE:       2 * 60 * 1000,   // warn 2 min before expiry

  // ---- PROTECTED PAGES (relative to root) ----
  PROTECTED: [
    'pages/reservations.html',
    'pages/order.html',
  ],

  // ---- SEED DEFAULT ADMIN IF DB IS EMPTY ----
  init() {
    let users = this.getUsers();
    if (!users.length) {
      // default admin account
      users.push({
        id: 'u_admin',
        username: 'admin',
        email: 'admin@sakurahouse.in',
        passwordHash: this.hash('Admin@123'),
        createdAt: Date.now(),
        role: 'admin',
      });
      this.saveUsers(users);
    }
    this._startSessionWatcher();
  },

  // ---- USER DB ----
  getUsers() {
    try { return JSON.parse(localStorage.getItem(this.USERS_KEY) || '[]'); }
    catch { return []; }
  },
  saveUsers(users) {
    localStorage.setItem(this.USERS_KEY, JSON.stringify(users));
  },
  findByUsername(username) {
    return this.getUsers().find(u => u.username.toLowerCase() === username.toLowerCase());
  },
  findByEmail(email) {
    return this.getUsers().find(u => u.email.toLowerCase() === email.toLowerCase());
  },

  // ---- SIMPLE HASH (djb2 — good enough for localStorage demo) ----
  hash(str) {
    let h = 5381;
    for (let i = 0; i < str.length; i++) {
      h = ((h << 5) + h) ^ str.charCodeAt(i);
    }
    return (h >>> 0).toString(16);
  },

  // ---- VALIDATION ----
  validateUsername(u) {
    if (!u || u.length < 3)      return 'Username must be at least 3 characters.';
    if (u.length > 24)           return 'Username must be 24 characters or fewer.';
    if (!/^[a-zA-Z0-9_]+$/.test(u)) return 'Username can only contain letters, numbers, and underscores.';
    if (/^\d+$/.test(u))         return 'Username cannot be all numbers.';
    return null;
  },
  validatePassword(p) {
    if (!p || p.length < 8)      return 'Password must be at least 8 characters.';
    if (p.length > 64)           return 'Password must be 64 characters or fewer.';
    if (!/[A-Z]/.test(p))        return 'Password must contain at least one uppercase letter.';
    if (!/[a-z]/.test(p))        return 'Password must contain at least one lowercase letter.';
    if (!/[0-9]/.test(p))        return 'Password must contain at least one number.';
    if (!/[^A-Za-z0-9]/.test(p)) return 'Password must contain at least one special character (!@#$ etc).';
    return null;
  },
  validateEmail(e) {
    if (!e) return 'Email is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return 'Enter a valid email address.';
    return null;
  },

  // ---- SIGNUP ----
  signup({ username, email, password, confirmPassword }) {
    const uErr = this.validateUsername(username);
    if (uErr) return { ok: false, field: 'username', msg: uErr };

    const eErr = this.validateEmail(email);
    if (eErr) return { ok: false, field: 'email', msg: eErr };

    const pErr = this.validatePassword(password);
    if (pErr) return { ok: false, field: 'password', msg: pErr };

    if (password !== confirmPassword)
      return { ok: false, field: 'confirmPassword', msg: 'Passwords do not match.' };

    if (this.findByUsername(username))
      return { ok: false, field: 'username', msg: 'Username is already taken.' };

    if (this.findByEmail(email))
      return { ok: false, field: 'email', msg: 'An account with this email already exists.' };

    const user = {
      id: 'u_' + Date.now(),
      username,
      email: email.toLowerCase(),
      passwordHash: this.hash(password),
      createdAt: Date.now(),
      role: 'user',
    };
    const users = this.getUsers();
    users.push(user);
    this.saveUsers(users);
    this._createSession(user);
    return { ok: true, user };
  },

  // ---- LOGIN ----
  login({ username, password }) {
    if (!username) return { ok: false, field: 'username', msg: 'Please enter your username.' };
    if (!password) return { ok: false, field: 'password', msg: 'Please enter your password.' };

    const user = this.findByUsername(username);
    if (!user) return { ok: false, field: 'username', msg: 'No account found with that username.' };
    if (user.passwordHash !== this.hash(password))
      return { ok: false, field: 'password', msg: 'Incorrect password.' };

    this._createSession(user);
    return { ok: true, user };
  },

  // ---- SESSION ----
  _createSession(user) {
    const session = {
      userId:    user.id,
      username:  user.username,
      role:      user.role,
      expiresAt: Date.now() + this.SESSION_DURATION,
    };
    localStorage.setItem(this.SESSION_KEY, JSON.stringify(session));
  },
  getSession() {
    try {
      const s = JSON.parse(localStorage.getItem(this.SESSION_KEY));
      if (!s) return null;
      if (Date.now() > s.expiresAt) { this.logout(); return null; }
      return s;
    } catch { return null; }
  },
  refreshSession() {
    const s = this.getSession();
    if (!s) return;
    s.expiresAt = Date.now() + this.SESSION_DURATION;
    localStorage.setItem(this.SESSION_KEY, JSON.stringify(s));
  },
  logout() {
    localStorage.removeItem(this.SESSION_KEY);
  },
  isLoggedIn() { return !!this.getSession(); },

  // ---- PROTECT PAGE ----
  // Call at top of any page that requires login
  requireAuth(redirectTo) {
    if (!this.isLoggedIn()) {
      const dest = redirectTo || window.location.href;
      window.location.href = this._loginUrl() + '?next=' + encodeURIComponent(dest);
    }
  },
  _loginUrl() {
    // work out relative path to login.html
    const depth = window.location.pathname.split('/').filter(Boolean).length;
    const isInPages = window.location.pathname.includes('/pages/');
    return isInPages ? '../pages/login.html' : 'pages/login.html';
  },

  // ---- SESSION TIMEOUT WATCHER ----
  _warningShown: false,
  _startSessionWatcher() {
    setInterval(() => {
      const s = this.getSession();
      if (!s) return;
      const left = s.expiresAt - Date.now();

      if (left <= this.WARN_BEFORE && !this._warningShown) {
        this._warningShown = true;
        this._showTimeoutWarning(Math.ceil(left / 60000));
      }
      if (left <= 0) {
        this.logout();
        this._showSessionExpired();
      }
    }, 10000); // check every 10s

    // Reset on user activity
    ['click','keydown','mousemove','scroll','touchstart'].forEach(ev => {
      document.addEventListener(ev, () => {
        if (this.isLoggedIn()) {
          this.refreshSession();
          this._warningShown = false;
          const w = document.getElementById('sakura-timeout-warning');
          if (w) w.remove();
        }
      }, { passive: true });
    });
  },

  _showTimeoutWarning(minutesLeft) {
    let el = document.getElementById('sakura-timeout-warning');
    if (!el) {
      el = document.createElement('div');
      el.id = 'sakura-timeout-warning';
      document.body.appendChild(el);
    }
    el.innerHTML = `
      <div class="timeout-warning-inner">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
        <span>Your session expires in <strong>${minutesLeft} min</strong>. Keep browsing to stay logged in.</span>
        <button onclick="AUTH.refreshSession();this.closest('#sakura-timeout-warning').remove();AUTH._warningShown=false;">Stay Logged In</button>
      </div>
    `;
  },

  _showSessionExpired() {
    let el = document.getElementById('sakura-timeout-warning');
    if (el) el.remove();
    showToast && showToast('Session expired. Please log in again.');
    setTimeout(() => {
      window.location.href = this._loginUrl();
    }, 2000);
  },

  // ---- NAV INJECTION ----
  // Call after DOM is ready to inject user state into nav
  updateNav() {
    const s = this.getSession();
    const navRight = document.querySelector('.nav-right');
    if (!navRight) return;

    // Remove old reserve button & add user controls
    const reserveBtn = navRight.querySelector('.btn-nav');
    if (s) {
      if (reserveBtn) reserveBtn.remove();
      // User dropdown
      if (!document.getElementById('navUserMenu')) {
        const isInPages = window.location.pathname.includes('/pages/');
        const base = isInPages ? '../' : '';
        navRight.insertAdjacentHTML('beforeend', `
          <div class="nav-user" id="navUserMenu">
            <button class="nav-user-btn" id="navUserBtn">
              <span class="nav-user-avatar">${s.username[0].toUpperCase()}</span>
              <span>${s.username}</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
            </button>
            <div class="nav-user-dropdown" id="navUserDropdown">
              <div class="nav-user-info">
                <strong>${s.username}</strong>
                <span>${s.role}</span>
              </div>
              <a href="${base}pages/reservations.html">Reserve a Table</a>
              <a href="${base}pages/order.html">Order Online</a>
              <button onclick="AUTH.logout();window.location.href='${base}pages/login.html'">Sign Out</button>
            </div>
          </div>
        `);
        document.getElementById('navUserBtn').addEventListener('click', () => {
          document.getElementById('navUserDropdown').classList.toggle('open');
        });
        document.addEventListener('click', e => {
          if (!e.target.closest('#navUserMenu'))
            document.getElementById('navUserDropdown')?.classList.remove('open');
        });
      }
    } else {
      // Not logged in — show Login button
      if (!navRight.querySelector('.btn-login-nav')) {
        const isInPages = window.location.pathname.includes('/pages/');
        const loginHref = isInPages ? 'login.html' : 'pages/login.html';
        if (reserveBtn) {
          reserveBtn.outerHTML = `<a href="${loginHref}" class="btn-nav btn-login-nav">Login</a>`;
        } else {
          navRight.insertAdjacentHTML('beforeend', `<a href="${loginHref}" class="btn-nav btn-login-nav">Login</a>`);
        }
      }
    }
  },
};

// Auto-init
AUTH.init();
