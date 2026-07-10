/* ========================================================
   MC Dev v2 — Self-Injecting Navigation Bar
   Waits for MCDev.onReady(), then renders guest or
   logged-in nav with dropdowns, mobile drawer, badges.
   ======================================================== */

(function () {
  'use strict';

  // ── Skip wizard / onboarding pages ──
  var path = location.pathname;
  var skipPrefixes = ['/create/product', '/create/service', '/create/model', '/create/mix'];
  for (var i = 0; i < skipPrefixes.length; i++) {
    if (path.indexOf(skipPrefixes[i]) === 0) return;
  }

  // ── Helpers ──
  function esc(s) {
    return (typeof MCDev !== 'undefined' && MCDev.escapeHTML)
      ? MCDev.escapeHTML(s)
      : (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function safeColor(c) {
    return /^#[0-9a-fA-F]{3,8}$/.test(c) ? c : '#1A8049';
  }

  function safeAvatar(url) {
    return (url && typeof url === 'string' && url.indexOf('https://') === 0) ? url : '';
  }

  function isActive(href) {
    // Normalise both to compare
    var current = path.replace(/\/index\.html$/, '').replace(/\.html$/, '').replace(/\/$/, '') || '/';
    var target = href.replace(/\/$/, '') || '/';
    return current === target;
  }

  function activeClass(href) {
    return isActive(href) ? ' active' : '';
  }

  // ── SVG Icons ──
  var LOGO = '<svg class="nav-logo-mark" width="26" height="26" viewBox="0 0 40 40" fill="none">'
    + '<path d="M8 13L17 20L8 27" stroke="#1A8049" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>'
    + '<line x1="20" y1="28" x2="32" y2="28" stroke="#1A8049" stroke-width="4.5" stroke-linecap="round"/>'
    + '</svg>';

  var ICON_SEARCH = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
    + '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';

  var ICON_BELL = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
    + '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>'
    + '<path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>';

  var ICON_CART = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
    + '<path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>'
    + '<line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>';

  var ICON_CHEVRON = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">'
    + '<polyline points="6 9 12 15 18 9"/></svg>';

  // ── Menu item icons (15×15 inline SVGs) ──
  var MI = {
    dashboard: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>',
    library:   '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    wishlist:  '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
    messages:  '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    creator:   '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>',
    settings:  '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-3 3l-.06-.06a1.65 1.65 0 0 0-2.82 1.17V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1.08-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-3-3l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1.08H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 3-3l.06.06A1.65 1.65 0 0 0 9 4.68c0-.6.33-1.16.88-1.45V3a2 2 0 0 1 4 0v.09c.55.29.88.85.88 1.45a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 3 3l-.06.06A1.65 1.65 0 0 0 19.4 9c.6 0 1.16.33 1.45.88H21a2 2 0 0 1 0 4h-.09c-.29.55-.85.88-1.45.88z"/></svg>',
    signout:   '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>'
  };

  // ── Build the full nav HTML ──
  function buildNav(isLoggedIn, user, notifications, cartCount) {
    user = user || {};
    notifications = notifications || [];
    var unreadCount = notifications.filter(function (n) { return n.unread; }).length;
    var isCreator = (typeof MCDev !== 'undefined' && MCDev.auth && MCDev.auth.isCreator && MCDev.auth.isCreator());

    // — Avatar rendering —
    var avatarUrl = safeAvatar(user.avatar);
    var initial = user.name ? esc(user.name).charAt(0).toUpperCase() : '';
    var avatarInner = avatarUrl
      ? '<img src="' + avatarUrl + '" alt="" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">'
      : initial;

    // — Notification items —
    var notifItems = notifications.map(function (n) {
      var color = safeColor(n.color);
      return '<div class="gn-notif-item' + (n.unread ? ' unread' : '') + '">'
        + '<div class="gn-notif-icon" style="background:' + color + '20;color:' + color + ';">' + esc(n.icon) + '</div>'
        + '<div class="gn-notif-body">'
        +   '<span class="gn-notif-text">' + esc(n.text) + '</span>'
        +   '<span class="gn-notif-time">' + esc(n.time) + '</span>'
        + '</div>'
        + (n.unread ? '<span class="gn-notif-dot"></span>' : '')
        + '</div>';
    }).join('');

    // ── Guest nav links ──
    var guestLinks = ''
      + '<div class="gn-links">'
      +   '<a href="/home" class="gn-link' + activeClass('/home') + '">Browse</a>'
      +   '<a href="/browse/mixes" class="gn-link' + activeClass('/browse/mixes') + '">Mixes</a>'
      +   '<a href="/browse/models" class="gn-link' + activeClass('/browse/models') + '">3D Models</a>'
      +   '<a href="/news" class="gn-link' + activeClass('/news') + '">News</a>'
      +   '<a href="/pricing" class="gn-link' + activeClass('/pricing') + '">Pricing</a>'
      + '</div>'
      + '<div class="gn-actions">'
      +   '<a href="/auth/signin" class="gn-link gn-signin">Sign in</a>'
      +   '<a href="/auth/signup" class="btn btn-primary btn-sm">Get Started</a>'
      + '</div>';

    // ── Logged-in nav links ──
    var loggedInLinks = ''
      + '<div class="gn-links">'
      +   '<a href="/home" class="gn-link' + activeClass('/home') + '">Browse</a>'
      +   '<a href="/browse/mixes" class="gn-link' + activeClass('/browse/mixes') + '">Mixes</a>'
      +   '<a href="/browse/models" class="gn-link' + activeClass('/browse/models') + '">3D Models</a>'
      +   '<a href="/news" class="gn-link' + activeClass('/news') + '">News</a>'
      + '</div>'
      + '<div class="gn-icons">'
      +   '<a href="/search" class="gn-icon-btn" title="Search">' + ICON_SEARCH + '</a>'
      // Bell
      +   '<div class="gn-bell" id="gn-bell">'
      +     '<button class="gn-icon-btn" title="Notifications">'
      +       ICON_BELL
      +       (unreadCount > 0 ? '<span class="gn-badge">' + unreadCount + '</span>' : '')
      +     '</button>'
      +     '<div class="gn-notif-panel">'
      +       '<div class="gn-notif-header">'
      +         '<span class="gn-notif-title">Notifications</span>'
      +         '<button class="gn-notif-mark" id="gn-mark-read">Mark all read</button>'
      +       '</div>'
      +       '<div class="gn-notif-list">' + notifItems + '</div>'
      +       '<a href="/dashboard/notifications" class="gn-notif-footer">View all notifications</a>'
      +     '</div>'
      +   '</div>'
      // Cart
      +   '<a href="/dashboard/cart" class="gn-icon-btn" title="Cart">'
      +     ICON_CART
      +     (cartCount > 0 ? '<span class="gn-badge">' + cartCount + '</span>' : '')
      +   '</a>'
      // Avatar
      +   '<div class="gn-avatar-wrap" id="gn-avatar-wrap">'
      +     '<button class="gn-avatar-btn" title="Account">'
      +       '<div class="gn-avatar">' + avatarInner + '</div>'
      +       ICON_CHEVRON
      +     '</button>'
      +     '<div class="gn-avatar-menu">'
      +       '<div class="gn-menu-user">'
      +         '<div class="gn-avatar" style="width:32px;height:32px;font-size:0.72rem;">' + avatarInner + '</div>'
      +         '<div><span class="gn-menu-name">' + esc(user.name || '') + '</span>'
      +         '<span class="gn-menu-email">' + esc(user.email || '') + '</span></div>'
      +       '</div>'
      +       '<div class="gn-menu-sep"></div>'
      +       '<a href="/dashboard" class="gn-menu-item">' + MI.dashboard + ' Dashboard</a>'
      +       '<a href="/dashboard/library" class="gn-menu-item">' + MI.library + ' Library</a>'
      +       '<a href="/dashboard/wishlist" class="gn-menu-item">' + MI.wishlist + ' Wishlist</a>'
      +       '<a href="/dashboard/messages" class="gn-menu-item">' + MI.messages + ' Messages</a>'
      +       (isCreator
          ? '<a href="/creator" class="gn-menu-item gn-menu-creator">' + MI.creator + ' Creator Panel</a>'
          : '<a href="/become-creator" class="gn-menu-item">' + MI.creator + ' Become a Creator</a>')
      +       '<a href="/dashboard/settings" class="gn-menu-item">' + MI.settings + ' Settings</a>'
      +       '<div class="gn-menu-sep"></div>'
      +       '<button class="gn-menu-item gn-menu-signout" id="gn-signout">' + MI.signout + ' Sign out</button>'
      +     '</div>'
      +   '</div>'
      + '</div>';

    // ── Mobile drawer ──
    var mobileGuest = ''
      + '<a href="/home">Browse</a>'
      + '<a href="/browse/mixes">Mixes</a>'
      + '<a href="/browse/models">3D Models</a>'
      + '<a href="/news">News</a>'
      + '<a href="/pricing">Pricing</a>'
      + '<div class="gn-mobile-sep"></div>'
      + '<a href="/auth/signin">Sign in</a>'
      + '<a href="/auth/signup">Get Started</a>';

    var mobileLoggedIn = ''
      + '<a href="/home">Browse</a>'
      + '<a href="/browse/mixes">Mixes</a>'
      + '<a href="/browse/models">3D Models</a>'
      + '<a href="/news">News</a>'
      + '<div class="gn-mobile-sep"></div>'
      + '<a href="/dashboard">Dashboard</a>'
      + '<a href="/dashboard/library">Library</a>'
      + '<a href="/dashboard/wishlist">Wishlist</a>'
      + '<a href="/dashboard/messages">Messages</a>'
      + '<a href="/dashboard/notifications">Notifications</a>'
      + '<a href="/dashboard/cart">Cart</a>'
      + '<div class="gn-mobile-sep"></div>'
      + (isCreator
          ? '<a href="/creator">Creator Panel</a>'
          : '<a href="/become-creator">Become a Creator</a>')
      + '<a href="/dashboard/settings">Settings</a>'
      + '<button id="gn-mobile-signout" style="background:none;border:none;color:#ef4444;font-family:var(--display);font-size:1.4rem;font-weight:700;cursor:pointer;">Sign out</button>';

    // ── Assemble full markup ──
    return ''
      + '<nav class="gn" id="gn-nav">'
      +   '<a href="/" class="gn-logo">'
      +     LOGO
      +     '<span>MC <strong>Dev</strong></span>'
      +   '</a>'
      +   (isLoggedIn ? loggedInLinks : guestLinks)
      +   '<button class="gn-hamburger" id="gn-hamburger" aria-label="Menu">'
      +     '<span></span><span></span>'
      +   '</button>'
      + '</nav>'
      + '<div class="gn-mobile" id="gn-mobile">'
      +   (isLoggedIn ? mobileLoggedIn : mobileGuest)
      + '</div>';
  }

  // ── Inject & bind events ──
  function inject(isLoggedIn, user, notifications, cartCount) {
    // Remove any v1 remnants
    var oldNav = document.getElementById('top-nav');
    var oldMobile = document.getElementById('mobile-menu');
    var oldBell = document.getElementById('nav-bell');
    if (oldNav) oldNav.remove();
    if (oldMobile) oldMobile.remove();
    if (oldBell) oldBell.remove();

    // Remove previous wrapper if re-rendering
    var prev = document.getElementById('gn-wrapper');
    if (prev) prev.remove();

    // Create wrapper
    var wrapper = document.createElement('div');
    wrapper.id = 'gn-wrapper';
    wrapper.innerHTML = buildNav(isLoggedIn, user, notifications, cartCount);
    document.body.insertBefore(wrapper, document.body.firstChild);

    // ── Active link highlighting in mobile drawer ──
    var mobileLinks = wrapper.querySelectorAll('.gn-mobile a');
    mobileLinks.forEach(function (link) {
      var href = link.getAttribute('href');
      if (href && isActive(href)) link.classList.add('active');
    });

    // ── Hamburger toggle ──
    var hamburger = document.getElementById('gn-hamburger');
    var mobile = document.getElementById('gn-mobile');
    if (hamburger && mobile) {
      hamburger.addEventListener('click', function () {
        var open = mobile.classList.toggle('open');
        hamburger.classList.toggle('active', open);
        document.body.style.overflow = open ? 'hidden' : '';
      });
    }

    // ── Bell dropdown ──
    var bell = document.getElementById('gn-bell');
    if (bell) {
      var bellBtn = bell.querySelector('.gn-icon-btn');
      bellBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        bell.classList.toggle('open');
        var av = document.getElementById('gn-avatar-wrap');
        if (av) av.classList.remove('open');
      });

      document.addEventListener('click', function (e) {
        if (!bell.contains(e.target)) bell.classList.remove('open');
      });

      var markBtn = document.getElementById('gn-mark-read');
      if (markBtn) {
        markBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          if (typeof MCDev !== 'undefined' && MCDev.notifications) {
            MCDev.notifications.markAllRead();
          }
          bell.querySelectorAll('.gn-notif-item.unread').forEach(function (el) { el.classList.remove('unread'); });
          bell.querySelectorAll('.gn-notif-dot').forEach(function (d) { d.remove(); });
          var badge = bell.querySelector('.gn-badge');
          if (badge) badge.style.display = 'none';
        });
      }
    }

    // ── Avatar dropdown ──
    var avatarWrap = document.getElementById('gn-avatar-wrap');
    if (avatarWrap) {
      var avatarBtn = avatarWrap.querySelector('.gn-avatar-btn');
      avatarBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        avatarWrap.classList.toggle('open');
        if (bell) bell.classList.remove('open');
      });

      document.addEventListener('click', function (e) {
        if (!avatarWrap.contains(e.target)) avatarWrap.classList.remove('open');
      });
    }

    // ── Escape key closes everything ──
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (bell) bell.classList.remove('open');
        if (avatarWrap) avatarWrap.classList.remove('open');
        if (mobile && mobile.classList.contains('open')) {
          mobile.classList.remove('open');
          hamburger.classList.remove('active');
          document.body.style.overflow = '';
        }
      }
    });

    // ── Sign out ──
    function doSignout() {
      if (typeof MCDev !== 'undefined' && MCDev.auth) {
        MCDev.auth.logout();
        // logout() is async — it handles redirect itself
        // (to /banned, /suspended, or /auth/signin after sign-out)
      } else {
        localStorage.removeItem('mcdev_logged_in');
        window.location.href = '/auth/signin';
      }
    }

    var signoutBtn = document.getElementById('gn-signout');
    var mobileSignout = document.getElementById('gn-mobile-signout');
    if (signoutBtn) signoutBtn.addEventListener('click', doSignout);
    if (mobileSignout) mobileSignout.addEventListener('click', doSignout);
  }

  // ── Bootstrap: wait for MCDev.onReady if available, else fallback ──
  function boot() {
    if (typeof MCDev !== 'undefined' && typeof MCDev.onReady === 'function') {
      MCDev.onReady(function () {
        var loggedIn = MCDev.auth ? MCDev.auth.isLoggedIn() : false;
        var user = (MCDev.auth && loggedIn) ? MCDev.auth.getUser() : {};

        // Email verification guard: redirect unverified users
        if (loggedIn && typeof firebase !== 'undefined' && firebase.auth) {
          var fbUser = firebase.auth().currentUser;
          var onAuthPage = window.location.pathname.indexOf('/auth/') !== -1;
          if (fbUser && !fbUser.emailVerified && !onAuthPage) {
            window.location.href = '/auth/verify-email';
            return;
          }
        }

        var notifs = MCDev.notifications ? MCDev.notifications.getAll() : [];
        var cart = MCDev.cart ? MCDev.cart.getCount() : 0;
        inject(loggedIn, user, notifs, cart);
      });
    } else {
      // Fallback: read localStorage directly (matches v1 behaviour)
      var loggedIn = localStorage.getItem('mcdev_logged_in') === 'true';
      var user = {};
      var notifs = [];
      var cart = 0;
      try { user = JSON.parse(localStorage.getItem('mcdev_user')) || {}; } catch (e) { /* skip */ }
      try { notifs = JSON.parse(localStorage.getItem('mcdev_notifications')) || []; } catch (e) { /* skip */ }
      try { cart = (JSON.parse(localStorage.getItem('mcdev_cart')) || []).length; } catch (e) { /* skip */ }
      inject(loggedIn, user, notifs, cart);
    }
  }

  // Run after DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  // ── Announcement Banner System ──
  var _bannerColors = {
    info:     '#3b82f6',
    warning:  '#eab308',
    success:  '#22c55e',
    critical: '#ef4444'
  };

  function simpleHash(str) {
    var hash = 0;
    for (var i = 0; i < str.length; i++) {
      var ch = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + ch;
      hash = hash & hash; // Convert to 32-bit int
    }
    return Math.abs(hash).toString(36);
  }

  function loadAnnouncementBanner() {
    if (typeof firebase === 'undefined' || !firebase.firestore) return;

    var db = firebase.firestore();
    db.collection('site_config').doc('announcements').get().then(function (doc) {
      if (!doc.exists) return;
      var data = doc.data();
      if (!data.enabled || !data.text) return;

      var bannerText = data.text;
      var bannerType = data.type || 'info';
      var linkUrl    = data.linkUrl || '';
      var dismissible = typeof data.dismissible !== 'undefined' ? !!data.dismissible : true;
      var bgColor    = _bannerColors[bannerType] || _bannerColors.info;

      // Check if user already dismissed this exact banner
      var bannerHash = simpleHash(bannerText + '|' + bannerType);
      var storageKey = 'mcdev_banner_dismissed_' + bannerHash;
      if (dismissible && localStorage.getItem(storageKey) === '1') return;

      // Build banner element
      var banner = document.createElement('div');
      banner.id = 'mcdev-announcement-banner';
      banner.setAttribute('style',
        'position:fixed;top:0;left:0;right:0;z-index:99999;' +
        'background:' + bgColor + ';color:#fff;' +
        'display:flex;align-items:center;justify-content:center;' +
        'padding:10px 16px;font-size:13px;font-weight:500;' +
        'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;' +
        'text-align:center;line-height:1.4;box-shadow:0 2px 8px rgba(0,0,0,0.15);'
      );

      // Banner content
      var content = document.createElement('span');
      content.style.cssText = 'flex:1;text-align:center;';

      if (linkUrl) {
        var link = document.createElement('a');
        link.href = linkUrl;
        link.style.cssText = 'color:#fff;text-decoration:underline;text-underline-offset:2px;';
        link.textContent = bannerText;
        content.appendChild(link);
      } else {
        content.textContent = bannerText;
      }
      banner.appendChild(content);

      // Close button
      if (dismissible) {
        var closeBtn = document.createElement('button');
        closeBtn.setAttribute('style',
          'background:none;border:none;color:#fff;cursor:pointer;' +
          'font-size:16px;line-height:1;padding:0 0 0 12px;opacity:0.85;flex-shrink:0;'
        );
        closeBtn.setAttribute('aria-label', 'Dismiss announcement');
        closeBtn.textContent = '\u2715';
        closeBtn.addEventListener('click', function () {
          banner.parentNode.removeChild(banner);
          document.body.style.paddingTop = '';
          localStorage.setItem(storageKey, '1');
        });
        banner.appendChild(closeBtn);
      }

      // Insert at very top of body
      document.body.insertBefore(banner, document.body.firstChild);

      // Push content down by banner height
      function adjustPadding() {
        var h = banner.offsetHeight;
        document.body.style.paddingTop = h + 'px';
      }
      adjustPadding();
      window.addEventListener('resize', adjustPadding);

    }).catch(function () {
      // Silently fail — banner is non-critical
    });
  }

  // Load banner after DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadAnnouncementBanner);
  } else {
    loadAnnouncementBanner();
  }

})();
