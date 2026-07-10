/* ================================================================
   MC Dev — Dashboard Page Logic  (js/pages/dashboard.js)
   IIFE with auto-detection. All pages require auth guard.
   ================================================================ */
(function () {
  'use strict';

  /* ── Helpers ────────────────────────────────────────────────── */
  function escapeHTML(str) {
    if (typeof MCDev !== 'undefined' && MCDev.escapeHTML) return MCDev.escapeHTML(str);
    var d = document.createElement('div');
    d.appendChild(document.createTextNode(str || ''));
    return d.innerHTML;
  }

  function showToast(msg, isError) {
    if (typeof MCDev !== 'undefined' && MCDev.toast) { MCDev.toast(msg, isError); return; }
    var t = document.createElement('div');
    t.textContent = msg;
    Object.assign(t.style, {
      position: 'fixed', bottom: '24px', left: '50%', transform: 'translateX(-50%)',
      background: isError ? '#ef4444' : 'var(--grove-500)', color: '#fff',
      padding: '12px 24px', borderRadius: '8px', fontSize: '0.85rem',
      zIndex: '10001', boxShadow: '0 4px 20px rgba(0,0,0,0.3)', transition: 'opacity 0.3s'
    });
    document.body.appendChild(t);
    setTimeout(function () { t.style.opacity = '0'; setTimeout(function () { t.remove(); }, 300); }, 3000);
  }

  /* ── Auth guard (universal) ────────────────────────────────── */
  function guardAuth() {
    if (typeof MCDev === 'undefined' || !MCDev.auth || !MCDev.auth.isLoggedIn()) {
      window.location.href = '/auth/signin';
      return false;
    }
    return true;
  }

  /* =============================================================
     PAGE: Dashboard index  (/dashboard/ or /dashboard/index.html)
     ============================================================= */
  function initDashboard() {
    if (!guardAuth()) return;

    var user = MCDev.auth.getUser();
    var nameEl  = document.querySelector('.ds-name');
    var emailEl = document.querySelector('.ds-email');
    var avatarEl = document.querySelector('.ds-avatar');

    if (nameEl)   nameEl.textContent = user.name || 'Guest';
    if (emailEl)  emailEl.textContent = user.email || '';
    if (avatarEl) {
      if (user.avatar) {
        avatarEl.innerHTML = '<img src="' + escapeHTML(user.avatar) + '" alt="" style="width:100%;height:100%;border-radius:50%;object-fit:cover;display:block;">';
      } else {
        avatarEl.textContent = (user.name || 'G').charAt(0).toUpperCase();
      }
    }

    // ── Stats ──
    var purchases  = MCDev.library.getCount ? MCDev.library.getCount() : 0;
    var allOrders  = MCDev.orders.getAll();
    var totalSpent = allOrders.reduce(function (sum, o) { return sum + (o.total || 0); }, 0);
    var downloads  = purchases;

    var statValues = document.querySelectorAll('.stat-value');
    if (statValues[0]) statValues[0].textContent = purchases;
    if (statValues[1]) statValues[1].textContent = MCDev.formatPriceDollars(totalSpent);
    if (statValues[2]) statValues[2].textContent = downloads;

    // ── Recent purchases (overview) ──
    var overviewList = document.querySelector('#panel-overview .purchase-list');
    if (overviewList) {
      if (allOrders.length) {
        var recent = allOrders.slice(-3).reverse();
        overviewList.innerHTML = recent.map(function (order) {
          return '<a href="/dashboard/order?id=' + encodeURIComponent(order.id) + '" class="purchase-row" style="display:flex;align-items:center;gap:12px;padding:12px 16px;border-bottom:1px solid var(--border);text-decoration:none;color:inherit;transition:background 0.15s;">' +
            '<div style="width:36px;height:36px;border-radius:8px;background:var(--grove-600);display:flex;align-items:center;justify-content:center;flex-shrink:0;">' +
              '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.6)" stroke-width="1.5"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>' +
            '</div>' +
            '<div style="flex:1;min-width:0;">' +
              '<div style="font-weight:600;font-size:0.85rem;">#' + escapeHTML(order.id) + '</div>' +
              '<div style="font-size:0.72rem;color:var(--text-3);">' + order.items.length + ' item' + (order.items.length !== 1 ? 's' : '') + ' · ' + escapeHTML(order.date) + '</div>' +
            '</div>' +
            '<span style="font-family:var(--mono);font-size:0.82rem;font-weight:600;">' + MCDev.formatPriceDollars(order.total) + '</span>' +
          '</a>';
        }).join('');
      } else {
        overviewList.innerHTML = '<div style="text-align:center;padding:40px 20px;color:var(--text-3);font-size:0.85rem;">No purchases yet. <a href="/home" style="color:var(--grove-400);">Browse the marketplace</a></div>';
      }
    }

    // ── All purchases tab ──
    var purchasesList = document.querySelector('#panel-purchases .purchase-list');
    if (purchasesList) {
      if (allOrders.length) {
        var sorted = allOrders.slice().reverse();
        purchasesList.innerHTML = sorted.map(function (order) {
          return '<a href="/dashboard/order?id=' + encodeURIComponent(order.id) + '" class="purchase-row" style="display:flex;align-items:center;gap:12px;padding:12px 16px;border-bottom:1px solid var(--border);text-decoration:none;color:inherit;transition:background 0.15s;">' +
            '<div style="width:36px;height:36px;border-radius:8px;background:var(--grove-600);display:flex;align-items:center;justify-content:center;flex-shrink:0;">' +
              '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.6)" stroke-width="1.5"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>' +
            '</div>' +
            '<div style="flex:1;min-width:0;">' +
              '<div style="font-weight:600;font-size:0.85rem;">#' + escapeHTML(order.id) + '</div>' +
              '<div style="font-size:0.72rem;color:var(--text-3);">' + order.items.map(function (i) { return escapeHTML(i.name); }).join(', ') + '</div>' +
              '<div style="font-size:0.68rem;color:var(--text-3);margin-top:2px;">' + escapeHTML(order.date) + '</div>' +
            '</div>' +
            '<span style="font-family:var(--mono);font-size:0.82rem;font-weight:600;">' + MCDev.formatPriceDollars(order.total) + '</span>' +
          '</a>';
        }).join('');
      } else {
        purchasesList.innerHTML = '<div style="text-align:center;padding:60px 20px;color:var(--text-3);font-size:0.85rem;">You haven\'t purchased anything yet. <a href="/home" style="color:var(--grove-400);">Start browsing</a></div>';
      }
    }

    // ── Settings: populate profile fields ──
    var sfName  = document.getElementById('sf-name');
    var sfEmail = document.getElementById('sf-email');
    if (sfName)  sfName.value = user.name || '';
    if (sfEmail) sfEmail.value = user.email || '';

    // Save profile changes
    var settingsBtns = document.querySelectorAll('#panel-settings .sf-actions .btn-primary');
    var profileSaveBtn = settingsBtns[0];
    var passwordBtn    = settingsBtns[1];

    if (profileSaveBtn) {
      profileSaveBtn.addEventListener('click', function () {
        var newName  = document.getElementById('sf-name').value.trim();
        var newEmail = document.getElementById('sf-email').value.trim();
        if (newName || newEmail) {
          MCDev.auth.setUser({ name: newName, email: newEmail, avatar: '' });
          if (nameEl)   nameEl.textContent = newName || 'Guest';
          if (emailEl)  emailEl.textContent = newEmail;
          if (avatarEl) avatarEl.textContent = (newName || 'G').charAt(0).toUpperCase();
          this.textContent = 'Saved!';
          var btn = this;
          setTimeout(function () { btn.textContent = 'Save changes'; }, 1500);
        }
      });
    }

    // Update password
    if (passwordBtn) {
      passwordBtn.addEventListener('click', function () {
        var currentPw = document.getElementById('sf-pass-current').value;
        var newPw     = document.getElementById('sf-pass-new').value;
        if (!currentPw) { alert('Please enter your current password.'); return; }
        if (!newPw)     { alert('Please enter a new password.'); return; }
        if (newPw.length < 6) { alert('New password must be at least 6 characters.'); return; }

        var pwBtn = this;
        if (typeof firebase !== 'undefined' && firebase.auth && firebase.auth().currentUser) {
          var fbUser     = firebase.auth().currentUser;
          var credential = firebase.auth.EmailAuthProvider.credential(fbUser.email, currentPw);
          fbUser.reauthenticateWithCredential(credential)
            .then(function () { return fbUser.updatePassword(newPw); })
            .then(function () {
              document.getElementById('sf-pass-current').value = '';
              document.getElementById('sf-pass-new').value = '';
              pwBtn.textContent = 'Updated!';
              setTimeout(function () { pwBtn.textContent = 'Update password'; }, 1500);
            })
            .catch(function (err) {
              if (err.code === 'auth/wrong-password') alert('Current password is incorrect.');
              else alert('Error: ' + err.message);
            });
        } else {
          document.getElementById('sf-pass-current').value = '';
          document.getElementById('sf-pass-new').value = '';
          pwBtn.textContent = 'Updated!';
          setTimeout(function () { pwBtn.textContent = 'Update password'; }, 1500);
        }
      });
    }

    // Delete account
    var deleteBtn = document.querySelector('#panel-settings .btn-danger');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', function () {
        if (!confirm('Are you sure you want to delete your account? This action cannot be undone.')) return;
        if (typeof firebase !== 'undefined' && firebase.auth && firebase.auth().currentUser) {
          firebase.auth().currentUser.delete().then(function () {
            MCDev.auth.logout();
            localStorage.clear();
            window.location.href = '/';
          }).catch(function (err) {
            if (err.code === 'auth/requires-recent-login') {
              alert('Please sign out and sign back in, then try again.');
            } else {
              alert('Error: ' + err.message);
            }
          });
        } else {
          MCDev.auth.logout();
          localStorage.clear();
          window.location.href = '/';
        }
      });
    }

    // Sign out
    var signOutLink = document.querySelector('.ds-signout');
    if (signOutLink) {
      signOutLink.addEventListener('click', function (e) {
        e.preventDefault();
        MCDev.auth.logout();
        window.location.href = '/auth/signin';
      });
    }

    // ── Tab switching ──
    document.querySelectorAll('[data-tab]').forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        var tab = link.dataset.tab;
        document.querySelectorAll('.ds-link').forEach(function (l) { l.classList.remove('active'); });
        var sideLink = document.querySelector('.ds-link[data-tab="' + tab + '"]');
        if (sideLink) sideLink.classList.add('active');
        document.querySelectorAll('.dash-panel').forEach(function (p) { p.classList.add('hidden'); });
        var panel = document.getElementById('panel-' + tab);
        if (panel) panel.classList.remove('hidden');
      });
    });
  }

  /* =============================================================
     PAGE: Library  (/dashboard/library.html)
     ============================================================= */
  function initLibrary() {
    if (!guardAuth()) return;

    var items = MCDev.library.getAll();
    var grid  = document.getElementById('lib-grid');

    if (items && items.length > 0) {
      grid.innerHTML = items.map(function (item, idx) {
        return '<div class="library-item" data-type="' + escapeHTML(item.type || 'product') + '" data-idx="' + idx + '">' +
          '<div class="library-thumb">' + (item.image ? '<img src="' + escapeHTML(item.image) + '" alt="" style="width:100%;height:100%;object-fit:cover;display:block;">' : '') + '</div>' +
          '<div class="library-info">' +
            '<h3>' + escapeHTML(item.name || 'Untitled') + '</h3>' +
            '<p>' + escapeHTML(item.creator || '') + '</p>' +
          '</div>' +
          '<div class="library-actions" style="display:flex;gap:6px;align-items:center;">' +
            '<button class="btn-sm btn-download" data-id="' + escapeHTML(item.id) + '" data-url="' + escapeHTML(item.downloadUrl || '') + '" style="background:var(--grove-600);color:#fff;border:none;padding:6px 14px;border-radius:8px;font-size:0.78rem;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:5px;">' +
              '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>' +
              'Download' +
            '</button>' +
            '<a href="' + escapeHTML(item.href || '/browse/product?id=' + item.id) + '" class="btn-sm" style="padding:6px 14px;border-radius:8px;font-size:0.78rem;text-decoration:none;color:var(--text-2);border:1px solid var(--border);">View</a>' +
          '</div>' +
        '</div>';
      }).join('');

      // Wire up download buttons
      grid.querySelectorAll('.btn-download').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var url = btn.getAttribute('data-url');
          var pid = btn.getAttribute('data-id');
          if (url) {
            window.open(url, '_blank');
            MCDev.toast('Download started');
          } else if (pid && MCDev.products && MCDev.products.get) {
            btn.textContent = 'Fetching…';
            MCDev.products.get(pid).then(function (p) {
              if (p && (p.downloadUrl || p.fileUrl)) {
                var dlUrl = p.downloadUrl || p.fileUrl;
                window.open(dlUrl, '_blank');
                btn.setAttribute('data-url', dlUrl);
                btn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> Download';
                MCDev.toast('Download started');
                // Update library with URL for next time
                var libItems = MCDev.library.getAll();
                libItems.forEach(function (li) { if (li.id === pid) li.downloadUrl = dlUrl; });
              } else {
                btn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> Download';
                MCDev.toast('No download file available yet');
              }
            }).catch(function () {
              btn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> Download';
              MCDev.toast('Unable to fetch download link');
            });
          } else {
            MCDev.toast('No download file available yet');
          }
        });
      });
    }

    // Tab filtering
    var tabs = document.querySelectorAll('.lib-tab');
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        tabs.forEach(function (t) { t.classList.remove('active'); });
        tab.classList.add('active');
        var filter   = tab.getAttribute('data-filter') || 'all';
        var allItems = grid ? grid.querySelectorAll('.library-item') : [];
        allItems.forEach(function (item) {
          if (filter === 'all' || item.getAttribute('data-type') === filter) {
            item.style.display = '';
          } else {
            item.style.display = 'none';
          }
        });
      });
    });

    // Search filtering
    var searchInput = document.getElementById('lib-search');
    if (searchInput) {
      searchInput.addEventListener('input', function (e) {
        var q = e.target.value.toLowerCase();
        var itemEls = grid.querySelectorAll('.library-item');
        itemEls.forEach(function (item) {
          var nameEl = item.querySelector('.library-info h3');
          var name   = nameEl ? nameEl.textContent.toLowerCase() : '';
          item.style.display = name.includes(q) ? '' : 'none';
        });
      });
    }
  }

  /* =============================================================
     PAGE: Wishlist  (/dashboard/wishlist.html)
     ============================================================= */
  function initWishlist() {
    if (!guardAuth()) return;

    var grid = document.getElementById('wl-grid');
    var gradients = [
      'linear-gradient(135deg, var(--grove-800), #0a2a16)',
      'linear-gradient(135deg, #1a2332, #0f1923)',
      'linear-gradient(135deg, #2d1b4e, #1a1030)',
      'linear-gradient(135deg, #1a3330, #0a201e)',
      'linear-gradient(135deg, #2a1a1a, #1a0f0f)',
      'linear-gradient(135deg, #1a2a3a, #0f1a25)'
    ];

    function render() {
      var items = MCDev.wishlist.getAll();
      if (!items.length) {
        grid.innerHTML = '<div style="grid-column:1/-1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:64px 20px;text-align:center;">' +
          '<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="var(--text-3)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="opacity:0.4;margin-bottom:16px;"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>' +
          '<p style="color:var(--text-2);font-size:0.95rem;font-weight:600;margin-bottom:6px;">Your wishlist is empty</p>' +
          '<p style="color:var(--text-3);font-size:0.82rem;margin-bottom:20px;">Browse the marketplace to save items you\'re interested in.</p>' +
          '<a href="/home" style="padding:8px 20px;background:var(--grove-500);color:#fff;border-radius:8px;font-family:var(--body);font-size:0.82rem;font-weight:600;text-decoration:none;">Browse Marketplace</a>' +
        '</div>';
        return;
      }

      grid.innerHTML = items.map(function (item, i) {
        var bg    = gradients[i % gradients.length];
        var price = MCDev.formatPriceDollars(item.price);
        var inCart = MCDev.cart.has(item.id);
        return '<div class="wl-card">' +
          '<div class="wl-thumb" style="background: ' + bg + ';">' +
            '<button class="wl-remove" title="Remove from wishlist" data-id="' + escapeHTML(item.id) + '">' +
              '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
            '</button>' +
          '</div>' +
          '<div class="wl-body">' +
            '<div class="wl-name"><a href="' + escapeHTML(item.href || '/browse/product') + '">' + escapeHTML(item.name) + '</a></div>' +
            '<div class="wl-author">by ' + escapeHTML(item.creator || 'Unknown') + '</div>' +
            '<div class="wl-foot">' +
              '<span class="wl-price">' + price + '</span>' +
              '<button class="wl-add" data-id="' + escapeHTML(item.id) + '"' + (inCart ? ' disabled style="opacity:0.5;cursor:default;"' : '') + '>' + (inCart ? 'In Cart' : 'Add to cart') + '</button>' +
            '</div>' +
          '</div>' +
        '</div>';
      }).join('');

      grid.querySelectorAll('.wl-remove').forEach(function (btn) {
        btn.addEventListener('click', function () {
          MCDev.wishlist.remove(btn.dataset.id);
          render();
        });
      });

      grid.querySelectorAll('.wl-add:not([disabled])').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id   = btn.dataset.id;
          var item = items.find(function (it) { return it.id === id; });
          if (item) {
            MCDev.cart.add(item);
            btn.textContent = 'In Cart';
            btn.disabled = true;
            btn.style.opacity = '0.5';
            btn.style.cursor  = 'default';
          }
        });
      });
    }

    render();
  }

  /* =============================================================
     PAGE: Cart  (/dashboard/cart.html)
     ============================================================= */
  function initCart() {
    var cartItemsEl = document.getElementById('cart-items');
    var osItemsEl   = document.getElementById('os-items');
    var countEl     = document.querySelector('.cart-count');
    var checkoutBtn = document.getElementById('checkout-btn');

    function renderCart() {
      var items = MCDev.cart.getAll();
      var total = MCDev.cart.getTotal();
      var count = items.length;

      if (countEl) countEl.textContent = count + ' item' + (count !== 1 ? 's' : '');

      if (!count) {
        cartItemsEl.innerHTML = '<div style="text-align:center;padding:60px 20px;background:var(--bg-card);border:1px solid var(--border);border-radius:14px;">' +
          '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text-3)" stroke-width="1.5" stroke-linecap="round" style="margin-bottom:16px;opacity:0.4;"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>' +
          '<p style="color:var(--text-2);font-size:0.92rem;font-weight:500;margin-bottom:6px;">Your cart is empty</p>' +
          '<p style="color:var(--text-3);font-size:0.78rem;">Discover plugins, mods, and services on the <a href="/home" style="color:var(--grove-400);">marketplace</a>.</p>' +
        '</div>';
        osItemsEl.innerHTML = '<p style="color:var(--text-3);font-size:0.78rem;text-align:center;padding:8px 0;">No items in cart</p>';
        var sidebar = document.querySelector('.cart-sidebar');
        if (sidebar) sidebar.style.display = 'none';
        updateTotals(0);
        return;
      }

      var sidebar = document.querySelector('.cart-sidebar');
      if (sidebar) sidebar.style.display = '';

      cartItemsEl.innerHTML = items.map(function (item) {
        var priceStr = MCDev.formatPriceDollars(item.price);
        return '<div class="cart-item-card" data-id="' + escapeHTML(item.id) + '">' +
          '<div class="cic-left">' +
            '<div class="cic-thumb" style="background:var(--grove-600);">' +
              (item.image ? '<img src="' + escapeHTML(item.image) + '" alt="">' : '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.6)" stroke-width="1.5"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>') +
            '</div>' +
            '<div class="cic-info">' +
              '<span class="cic-name">' + escapeHTML(item.name) + '</span>' +
              '<span class="cic-creator">' + escapeHTML(item.creator || '') + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="cic-right">' +
            '<span class="cic-price">' + priceStr + '</span>' +
            '<button class="cic-remove" data-id="' + escapeHTML(item.id) + '" title="Remove">' +
              '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
            '</button>' +
          '</div>' +
        '</div>';
      }).join('');

      osItemsEl.innerHTML = items.map(function (item) {
        var priceStr = MCDev.formatPriceDollars(item.price);
        return '<div class="os-item"><span>' + escapeHTML(item.name) + '</span><span>' + priceStr + '</span></div>';
      }).join('');

      updateTotals(total);
      bindRemoveButtons();
    }

    function updateTotals(total) {
      var totalStr = MCDev.formatPriceDollars(total);
      document.querySelectorAll('.os-line').forEach(function (line) {
        if (!line.classList.contains('small') && !line.classList.contains('total')) {
          var label = line.querySelector('span:first-child');
          if (label && label.textContent.trim() === 'Subtotal') {
            line.querySelector('span:last-child').textContent = totalStr;
          }
        }
      });
      document.querySelectorAll('.os-line.total span:last-child').forEach(function (el) { el.textContent = totalStr; });
      if (checkoutBtn) {
        checkoutBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg> Pay ' + totalStr;
      }
    }

    function bindRemoveButtons() {
      document.querySelectorAll('.cic-remove').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id   = this.dataset.id;
          var card = this.closest('.cart-item-card');
          card.style.transition = 'opacity 0.3s, transform 0.3s';
          card.style.opacity    = '0';
          card.style.transform  = 'translateX(-20px)';
          MCDev.cart.remove(id);
          setTimeout(function () { renderCart(); }, 300);
        });
      });
    }

    // Checkout — redirects to a Stripe-hosted Checkout page; the order/
    // library/cart are only written once payment confirms (see
    // functions/webhook.js), not here.
    if (checkoutBtn) {
      checkoutBtn.addEventListener('click', function (e) {
        e.preventDefault();
        if (!MCDev.cart.getCount || !MCDev.cart.getCount()) return;
        if (!MCDev.auth.isLoggedIn()) {
          alert('Please sign in to complete your purchase.');
          window.location.href = '/auth/signin';
          return;
        }
        checkoutBtn.disabled = true;
        var originalLabel = checkoutBtn.innerHTML;
        checkoutBtn.textContent = 'Redirecting to checkout…';
        MCDev.checkout().then(function (result) {
          window.location.href = result.url;
        }).catch(function (err) {
          checkoutBtn.disabled = false;
          checkoutBtn.innerHTML = originalLabel;
          alert(err.message || 'Checkout failed. Please try again.');
        });
      });
    }

    renderCart();
  }

  /* =============================================================
     PAGE: Messages  (/dashboard/messages.html)
     ============================================================= */
  function initMessages() {
    if (!guardAuth()) return;

    var convListEl     = document.getElementById('conv-list');
    var chatMessages   = document.getElementById('chat-messages');
    var chatHeader     = document.getElementById('chat-header');
    var chatHeaderAvatar = document.getElementById('chat-header-avatar');
    var chatHeaderName = document.getElementById('chat-header-name');
    var chatInput      = document.getElementById('chat-input');
    var chatMsgInput   = document.getElementById('chat-msg-input');
    var sendBtn        = document.getElementById('send-btn');
    var composeBtn     = document.getElementById('compose-btn');
    var searchInput    = document.getElementById('msg-search-input');
    var activeConvoIndex = -1;

    var avatarColors = ['var(--grove-500)', 'var(--grove-700)', 'var(--grove-800)', '#2a5a35', '#1a4a6a', '#4a2a5a'];

    function getConversations() { return MCDev.messages.getAll(); }

    function renderConvList(filter) {
      var convos = getConversations();
      if (!convos.length) {
        convListEl.innerHTML = '<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding:40px 16px;text-align:center;">' +
          '<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="var(--text-3)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="opacity:0.4;margin-bottom:12px;"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>' +
          '<p style="color:var(--text-2);font-size:0.85rem;font-weight:600;margin-bottom:4px;">No conversations yet</p>' +
          '<p style="color:var(--text-3);font-size:0.78rem;">Messages with creators and buyers will appear here.</p></div>';
        chatHeader.style.display = 'none';
        chatInput.style.display  = 'none';
        chatMessages.innerHTML   = '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:var(--text-3);font-size:0.88rem;">Select a conversation to start messaging</div>';
        return;
      }

      var filtered = convos;
      if (filter) {
        var q = filter.toLowerCase();
        filtered = convos.filter(function (c) { return (c.name || '').toLowerCase().includes(q); });
      }

      convListEl.innerHTML = filtered.map(function (convo) {
        var realIndex = convos.indexOf(convo);
        var initial   = (convo.name || '?').charAt(0).toUpperCase();
        var color     = avatarColors[realIndex % avatarColors.length];
        var lastMsg   = convo.messages && convo.messages.length ? convo.messages[convo.messages.length - 1] : null;
        var preview   = lastMsg ? lastMsg.text : '';
        if (preview.length > 35) preview = preview.substring(0, 35) + '...';
        var time     = lastMsg ? (lastMsg.time || '') : '';
        var isActive = realIndex === activeConvoIndex;
        return '<div class="conv-item' + (isActive ? ' active' : '') + '" data-index="' + realIndex + '">' +
          '<div class="conv-avatar" style="background:' + color + ';">' + initial + '</div>' +
          '<div class="conv-body">' +
            '<div class="conv-top"><span class="conv-name">' + escapeHTML(convo.name || 'Unknown') + '</span><span class="conv-time">' + escapeHTML(time) + '</span></div>' +
            '<p class="conv-preview">' + escapeHTML(preview) + '</p>' +
          '</div>' +
          (convo.unread ? '<span class="conv-unread"></span>' : '') +
        '</div>';
      }).join('');

      convListEl.querySelectorAll('.conv-item').forEach(function (el) {
        el.addEventListener('click', function () {
          selectConvo(parseInt(el.dataset.index));
        });
      });
    }

    function selectConvo(idx) {
      activeConvoIndex = idx;
      var convos = getConversations();
      var convo  = convos[idx];
      if (!convo) return;

      convListEl.querySelectorAll('.conv-item').forEach(function (el) {
        el.classList.toggle('active', parseInt(el.dataset.index) === idx);
      });

      chatHeader.style.display = 'flex';
      chatInput.style.display  = 'flex';
      var initial = (convo.name || '?').charAt(0).toUpperCase();
      var color   = avatarColors[idx % avatarColors.length];
      chatHeaderAvatar.textContent    = initial;
      chatHeaderAvatar.style.background = color;
      chatHeaderName.textContent      = convo.name || 'Unknown';

      var msgs = convo.messages || [];
      if (!msgs.length) {
        chatMessages.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:var(--text-3);font-size:0.85rem;">No messages in this conversation yet. Say hello!</div>';
      } else {
        chatMessages.innerHTML = msgs.map(function (m) {
          var dir = m.sent ? 'sent' : 'received';
          return '<div class="msg-group ' + dir + '">' +
            '<div class="msg-bubble">' + escapeHTML(m.text) + '</div>' +
            '<span class="msg-timestamp">' + escapeHTML(m.time || '') + '</span>' +
          '</div>';
        }).join('');
        chatMessages.scrollTop = chatMessages.scrollHeight;
      }
    }

    function sendMessage() {
      var text = chatMsgInput.value.trim();
      if (!text || activeConvoIndex < 0) return;

      var convos = getConversations();
      var convo  = convos[activeConvoIndex];
      if (!convo.messages) convo.messages = [];

      var now   = new Date();
      var hours = now.getHours();
      var mins  = now.getMinutes();
      var ampm  = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12 || 12;
      var timeStr = hours + ':' + (mins < 10 ? '0' : '') + mins + ' ' + ampm;

      convo.messages.push({ text: text, sent: true, time: timeStr });
      MCDev.messages.update(convos);
      chatMsgInput.value = '';
      selectConvo(activeConvoIndex);
      renderConvList(searchInput.value);
    }

    sendBtn.addEventListener('click', sendMessage);
    chatMsgInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') sendMessage(); });

    // Compose
    composeBtn.addEventListener('click', function () {
      var name = prompt('Enter recipient name:');
      if (!name || !name.trim()) return;
      name = name.trim();

      var convos   = getConversations();
      var existing = -1;
      convos.forEach(function (c, i) {
        if ((c.name || '').toLowerCase() === name.toLowerCase()) existing = i;
      });

      if (existing >= 0) {
        selectConvo(existing);
        renderConvList(searchInput.value);
        return;
      }

      convos.push({ name: name, unread: false, messages: [] });
      MCDev.messages.update(convos);
      renderConvList(searchInput.value);
      selectConvo(convos.length - 1);
    });

    searchInput.addEventListener('input', function () { renderConvList(searchInput.value); });
    renderConvList();
  }

  /* =============================================================
     PAGE: Notifications  (/dashboard/notifications.html)
     ============================================================= */
  function initNotifications() {
    if (!guardAuth()) return;

    var list         = document.getElementById('np-list');
    var tabs         = document.querySelectorAll('.notif-tab');
    var markBtn      = document.querySelector('.mark-all-btn');
    var activeFilter = 'all';

    var iconSVGs = {
      message: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
      order:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
      review:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
      payment: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>',
      update:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>',
      system:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>'
    };

    var iconClasses = {
      message: 'np-icon--message', order: 'np-icon--order', review: 'np-icon--review',
      payment: 'np-icon--payment', update: 'np-icon--update', system: 'np-icon--verify'
    };

    function inferType(notif) {
      if (notif.type) return notif.type;
      var t = ((notif.title || '') + ' ' + (notif.body || '')).toLowerCase();
      if (t.includes('order') || t.includes('confirmed') || t.includes('purchased')) return 'order';
      if (t.includes('message') || t.includes('replied')) return 'message';
      if (t.includes('review') || t.includes('star') || t.includes('rating')) return 'review';
      if (t.includes('payment') || t.includes('withdrawal') || t.includes('payout')) return 'payment';
      if (t.includes('version') || t.includes('update')) return 'update';
      return 'system';
    }

    function matchesFilter(notif, filter) {
      if (filter === 'all') return true;
      if (filter === 'unread') return !!notif.unread;
      var type = inferType(notif);
      if (filter === 'orders') return type === 'order' || type === 'payment';
      if (filter === 'messages') return type === 'message';
      if (filter === 'reviews') return type === 'review';
      return true;
    }

    function render() {
      var allNotifs = MCDev.notifications.getAll();
      var filtered  = allNotifs.filter(function (n) { return matchesFilter(n, activeFilter); });

      if (!allNotifs.length) {
        list.innerHTML = '<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding:64px 20px;text-align:center;">' +
          '<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="var(--text-3)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="opacity:0.4;margin-bottom:16px;"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>' +
          '<p style="color:var(--text-2);font-size:0.95rem;font-weight:600;margin-bottom:6px;">No notifications yet</p>' +
          '<p style="color:var(--text-3);font-size:0.82rem;">You\'re all caught up.</p></div>';
        return;
      }

      if (!filtered.length) {
        list.innerHTML = '<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding:48px 20px;text-align:center;">' +
          '<p style="color:var(--text-3);font-size:0.85rem;">No notifications in this category.</p></div>';
        return;
      }

      list.innerHTML = filtered.map(function (n, idx) {
        var type  = inferType(n);
        var svg   = iconSVGs[type] || iconSVGs.system;
        var cls   = iconClasses[type] || 'np-icon--verify';
        var title = n.text || n.body || n.title || '';
        return '<div class="np-item ' + (n.unread ? 'unread' : '') + '" data-index="' + idx + '" data-type="' + type + '" data-ref="' + escapeHTML(n.refId || '') + '">' +
          '<div class="np-icon ' + cls + '">' + svg + '</div>' +
          '<div class="np-body">' +
            '<p class="np-title">' + escapeHTML(title) + '</p>' +
            '<span class="np-time">' + escapeHTML(n.time || '') + '</span>' +
          '</div>' +
          '<span class="np-dot"></span>' +
        '</div>';
      }).join('');

      list.querySelectorAll('.np-item').forEach(function (el) {
        el.addEventListener('click', function () {
          var index = parseInt(el.getAttribute('data-index'));
          var type  = el.getAttribute('data-type');
          var refId = el.getAttribute('data-ref');

          // Mark as read
          var allN = MCDev.notifications.getAll();
          var filt = allN.filter(function (n2) { return matchesFilter(n2, activeFilter); });
          var target = filt[index];
          if (target && target.unread) {
            target.unread = false;
            for (var i = 0; i < allN.length; i++) {
              if (allN[i] === target || (allN[i].body === target.body && allN[i].time === target.time)) {
                allN[i].unread = false; break;
              }
            }
            try { localStorage.setItem('mcdev_notifications', JSON.stringify(allN)); } catch (e) {}
            render();
          }

          // Navigate
          var destinations = {
            order:   '/dashboard/order' + (refId ? '?id=' + encodeURIComponent(refId) : ''),
            message: '/dashboard/messages',
            review:  '/dashboard',
            payment: '/dashboard',
            update:  '/dashboard/library',
            system:  '/dashboard'
          };
          window.location.href = destinations[type] || '/dashboard';
        });
      });
    }

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        tabs.forEach(function (t) { t.classList.remove('active'); });
        tab.classList.add('active');
        activeFilter = tab.textContent.trim().toLowerCase();
        render();
      });
    });

    if (markBtn) {
      markBtn.addEventListener('click', function () {
        MCDev.notifications.markAllRead();
        render();
      });
    }

    render();
  }

  /* =============================================================
     PAGE: Settings  (/dashboard/settings.html)
     ============================================================= */
  function initSettings() {
    if (!guardAuth()) return;

    var user = MCDev.auth.getUser();
    if (user) {
      var d = document.getElementById('as-display');
      var u = document.getElementById('as-username');
      var e = document.getElementById('as-email-field');
      if (d) d.value = user.name || '';
      if (u) u.value = '@' + (user.name || '').toLowerCase().replace(/\s+/g, '');
      if (e) e.value = user.email || '';
      var nameEl = document.querySelector('.as-name');
      var emailEl = document.querySelector('.as-email');
      if (nameEl)  nameEl.textContent = user.name || '';
      if (emailEl) emailEl.textContent = user.email || '';
      var initial = (user.name || '?')[0].toUpperCase();
      document.querySelectorAll('.as-avatar, .avatar-large').forEach(function (el) {
        if (user.avatar) {
          el.innerHTML = '<img src="' + escapeHTML(user.avatar) + '" alt="" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">';
        } else {
          el.textContent = initial;
        }
      });
    }

    // Save profile
    var saveBtn = document.querySelector('.sf-actions .btn-primary');
    if (saveBtn) {
      saveBtn.addEventListener('click', function () {
        var display = document.getElementById('as-display').value.trim();
        var email   = document.getElementById('as-email-field').value.trim();
        if (!display) { MCDev.toast('Display name is required', true); return; }
        if (!email)   { MCDev.toast('Email is required', true); return; }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { MCDev.toast('Please enter a valid email', true); return; }

        var userData   = MCDev.auth.getUser();
        userData.name  = display;
        userData.email = email;
        MCDev.auth.setUser(userData);

        if (typeof firebase !== 'undefined' && firebase.auth && firebase.auth().currentUser) {
          firebase.auth().currentUser.updateProfile({ displayName: display })
            .then(function () {
              if (email !== firebase.auth().currentUser.email) {
                return firebase.auth().currentUser.updateEmail(email);
              }
            })
            .then(function () { MCDev.toast('Settings saved successfully'); })
            .catch(function (err) { MCDev.toast(err.message, true); });
        } else {
          MCDev.toast('Settings saved successfully');
        }
      });
    }

    // Update password
    var pwBtns = document.querySelectorAll('.sf-actions .btn-primary');
    var pwBtn  = pwBtns[1];
    if (pwBtn) {
      pwBtn.addEventListener('click', function () {
        var current = document.getElementById('as-current-pw').value;
        var newPw   = document.getElementById('as-new-pw').value;
        var confirmPw = document.getElementById('as-confirm-pw').value;
        if (!current) { MCDev.toast('Please enter your current password', true); return; }
        if (!newPw)   { MCDev.toast('Please enter a new password', true); return; }
        if (newPw.length < 6) { MCDev.toast('New password must be at least 6 characters', true); return; }
        if (newPw !== confirmPw) { MCDev.toast('Passwords do not match', true); return; }

        if (typeof firebase !== 'undefined' && firebase.auth && firebase.auth().currentUser) {
          var fbUser = firebase.auth().currentUser;
          var credential = firebase.auth.EmailAuthProvider.credential(fbUser.email, current);
          fbUser.reauthenticateWithCredential(credential)
            .then(function () { return fbUser.updatePassword(newPw); })
            .then(function () {
              document.getElementById('as-current-pw').value = '';
              document.getElementById('as-new-pw').value     = '';
              document.getElementById('as-confirm-pw').value = '';
              MCDev.toast('Password updated successfully');
            })
            .catch(function (err) {
              if (err.code === 'auth/wrong-password') MCDev.toast('Current password is incorrect', true);
              else MCDev.toast(err.message, true);
            });
        } else {
          MCDev.toast('Password updated successfully');
        }
      });
    }

    // Avatar upload
    var avatarInput = document.createElement('input');
    avatarInput.type    = 'file';
    avatarInput.accept  = 'image/*';
    avatarInput.style.display = 'none';
    document.body.appendChild(avatarInput);

    var avatarBtn = document.querySelector('.avatar-upload .btn');
    if (avatarBtn) {
      avatarBtn.addEventListener('click', function () { avatarInput.click(); });
    }
    avatarInput.addEventListener('change', function () {
      if (!this.files[0]) return;
      var file = this.files[0];
      if (typeof MCDev !== 'undefined' && MCDev.files) {
        MCDev.files.uploadAvatar(file)
          .then(function (url) {
            var ud = MCDev.auth.getUser();
            ud.avatar = url;
            MCDev.auth.setUser(ud);
            document.querySelectorAll('.as-avatar, .avatar-large').forEach(function (el) {
              el.innerHTML = '<img src="' + escapeHTML(url) + '" alt="" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">';
            });
            MCDev.toast('Avatar updated successfully');
          })
          .catch(function (err) { MCDev.toast('Upload failed: ' + err.message, true); });
      } else {
        MCDev.toast('Avatar updated successfully');
      }
    });

    // Connect buttons
    document.querySelectorAll('.connect-row .btn-outline').forEach(function (btn) {
      if (btn.tagName === 'A') return;
      btn.addEventListener('click', function () {
        if (this.classList.contains('connected')) {
          this.classList.remove('connected');
          this.textContent    = 'Connect';
          this.style.borderColor = '';
          this.style.color       = '';
          MCDev.toast('Account disconnected');
        } else {
          this.classList.add('connected');
          this.textContent    = 'Connected ✓';
          this.style.borderColor = 'var(--grove-500)';
          this.style.color       = 'var(--grove-400)';
          MCDev.toast('Account connected successfully');
        }
      });
    });

    // Delete account
    var deleteBtn = document.querySelector('.btn-danger');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', function () {
        if (!confirm('Are you sure? This action cannot be undone.')) return;
        if (typeof firebase !== 'undefined' && firebase.auth && firebase.auth().currentUser) {
          firebase.auth().currentUser.delete().then(function () {
            localStorage.clear();
            window.location.href = '/';
          }).catch(function (err) {
            if (err.code === 'auth/requires-recent-login') {
              alert('Please sign out and sign back in, then try again.');
            } else {
              alert('Error: ' + err.message);
            }
          });
        }
      });
    }

    /* ── Storefront settings ─────────────────────────────────── */
    (function initStorefront() {
      var PLATFORM_ORDER = ['discord','github','youtube','twitter','twitch','website','spigot','builtbybit','polymart','kofi','custom'];

      var PLATFORM_ICONS = {
        discord:    '<svg viewBox="0 0 24 24" fill="currentColor" style="color:#5865F2;"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/></svg>',
        github:     '<svg viewBox="0 0 24 24" fill="currentColor" style="color:var(--text-2);"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>',
        youtube:    '<svg viewBox="0 0 24 24" fill="currentColor" style="color:#FF0000;"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>',
        twitter:    '<svg viewBox="0 0 24 24" fill="currentColor" style="color:var(--text-2);"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>',
        twitch:     '<svg viewBox="0 0 24 24" fill="currentColor" style="color:#9146FF;"><path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714z"/></svg>',
        website:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--text-2);"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
        spigot:     '<svg viewBox="0 0 24 24" fill="currentColor" style="color:#EE8A18;"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z"/></svg>',
        builtbybit: '<svg viewBox="0 0 24 24" fill="currentColor" style="color:#3B82F6;"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 7h3.5a2.5 2.5 0 0 1 0 5H8zm0 5h4a2.5 2.5 0 0 1 0 5H8z" fill="#fff"/></svg>',
        polymart:   '<svg viewBox="0 0 24 24" fill="currentColor" style="color:#25D865;"><polygon points="12,2 22,8.5 22,15.5 12,22 2,15.5 2,8.5"/><path d="M9 9h6v2h-4v1h3v2h-3v2H9z" fill="#fff"/></svg>',
        kofi:       '<svg viewBox="0 0 24 24" fill="currentColor" style="color:#FF5E5B;"><path d="M23.881 8.948c-.773-4.085-4.859-4.593-4.859-4.593H.723c-.604 0-.679.798-.679.798s-.082 7.324-.022 11.822c.164 2.424 2.586 2.672 2.586 2.672s8.267-.023 11.966-.049c2.438-.426 2.683-2.566 2.658-3.734 4.352.24 7.422-2.831 6.649-6.916zm-11.062 3.511c-1.246 1.453-4.011 3.976-4.011 3.976s-.121.119-.31.023c-.076-.057-.108-.09-.108-.09-.443-.441-3.368-3.049-4.034-3.954-.709-.965-1.041-2.7-.091-3.71.951-1.01 3.005-1.086 4.363.407 0 0 1.565-1.782 3.468-.963 1.904.82 1.832 3.011.723 4.311zm6.173.478c-.928.116-1.682.028-1.682.028V7.284h1.77s1.971.551 1.971 2.638c0 1.913-.985 2.667-2.059 3.015z"/></svg>',
        custom:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--text-2);"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>'
      };

      var PLATFORM_LABELS = {
        discord: 'Discord', github: 'GitHub', youtube: 'YouTube', twitter: 'Twitter / X',
        twitch: 'Twitch', website: 'Website', spigot: 'Spigot', builtbybit: 'BuiltByBit',
        polymart: 'Polymart', kofi: 'Ko-fi', custom: 'Custom'
      };

      /* ── State ── */
      var sfLinks = [];
      var sfStorefront = { accentColor: '#1A8049', bannerUrl: '', avatarShape: 'square', featuredProductIds: [], ctaText: '', ctaLink: '' };
      var sfProducts = []; // all creator products for featured picker
      var sfDragIdx = -1;  // drag source index

      /* ── Load existing data from Firestore ── */
      var uid = user ? (user.uid || '') : '';
      if (uid && typeof firebase !== 'undefined' && firebase.firestore) {
        firebase.firestore().collection('users').doc(uid).get()
          .then(function (snap) {
            if (!snap.exists) return;
            var data = snap.data();
            if (Array.isArray(data.links)) sfLinks = data.links;
            if (data.storefront) {
              sfStorefront.accentColor      = data.storefront.accentColor || '#1A8049';
              sfStorefront.bannerUrl         = data.storefront.bannerUrl || '';
              sfStorefront.avatarShape       = data.storefront.avatarShape || 'square';
              sfStorefront.featuredProductIds = data.storefront.featuredProductIds || [];
              sfStorefront.ctaText           = data.storefront.ctaText || '';
              sfStorefront.ctaLink           = data.storefront.ctaLink || '';
            }
            renderLinks();
            applyBrandingUI();
            applyCTAUI();
            renderFeaturedChips();
          })
          .catch(function () { renderLinks(); });
      } else {
        renderLinks();
      }

      /* ── Load creator products for featured picker ── */
      if (typeof MCDev !== 'undefined' && MCDev.products && MCDev.products.getByCreator) {
        MCDev.products.getByCreator().then(function (products) {
          sfProducts = products || [];
          populateFeaturedSelect();
        }).catch(function () {});
      }

      /* ──────────────────────────────────────────────────────────
         LINKS EDITOR
         ────────────────────────────────────────────────────────── */
      var linksList  = document.getElementById('sf-links-list');
      var addRow     = document.getElementById('sf-add-row');
      var addBtn     = document.getElementById('sf-add-link-btn');
      var confirmBtn = document.getElementById('sf-link-confirm');
      var cancelBtn  = document.getElementById('sf-link-cancel');
      var saveLinksBtn = document.getElementById('sf-save-links');

      function renderLinks() {
        if (!linksList) return;
        if (!sfLinks.length) {
          linksList.innerHTML = '<div style="text-align:center;padding:16px;color:var(--text-3);font-size:0.78rem;">No links added yet.</div>';
          return;
        }
        linksList.innerHTML = sfLinks.map(function (link, i) {
          var icon = PLATFORM_ICONS[link.platform] || PLATFORM_ICONS.custom;
          var label = PLATFORM_LABELS[link.platform] || link.platform;
          return '<div class="sf-link-row" draggable="true" data-idx="' + i + '">' +
            '<div class="sf-link-drag"><span></span><span></span><span></span></div>' +
            '<div class="sf-link-icon">' + icon + '</div>' +
            '<div class="sf-link-body">' +
              '<span class="sf-link-platform">' + escapeHTML(label) + '</span>' +
              '<span class="sf-link-url">' + escapeHTML(link.url || '') + '</span>' +
              (link.label ? '<span class="sf-link-label">' + escapeHTML(link.label) + '</span>' : '') +
            '</div>' +
            '<button class="sf-link-del" data-idx="' + i + '" type="button" title="Remove link">' +
              '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
            '</button>' +
          '</div>';
        }).join('');
        bindLinkEvents();
      }

      function bindLinkEvents() {
        // Delete buttons
        linksList.querySelectorAll('.sf-link-del').forEach(function (btn) {
          btn.addEventListener('click', function (e) {
            e.stopPropagation();
            var idx = parseInt(btn.getAttribute('data-idx'));
            sfLinks.splice(idx, 1);
            renderLinks();
          });
        });

        // Drag-and-drop
        var rows = linksList.querySelectorAll('.sf-link-row');
        rows.forEach(function (row) {
          row.addEventListener('dragstart', function (e) {
            sfDragIdx = parseInt(row.getAttribute('data-idx'));
            row.classList.add('dragging');
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', sfDragIdx);
          });
          row.addEventListener('dragend', function () {
            row.classList.remove('dragging');
            sfDragIdx = -1;
            linksList.querySelectorAll('.sf-link-row').forEach(function (r) { r.classList.remove('drag-over'); });
          });
          row.addEventListener('dragover', function (e) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            linksList.querySelectorAll('.sf-link-row').forEach(function (r) { r.classList.remove('drag-over'); });
            row.classList.add('drag-over');
          });
          row.addEventListener('dragleave', function () {
            row.classList.remove('drag-over');
          });
          row.addEventListener('drop', function (e) {
            e.preventDefault();
            row.classList.remove('drag-over');
            var fromIdx = sfDragIdx;
            var toIdx   = parseInt(row.getAttribute('data-idx'));
            if (fromIdx < 0 || fromIdx === toIdx) return;
            var moved = sfLinks.splice(fromIdx, 1)[0];
            sfLinks.splice(toIdx, 0, moved);
            renderLinks();
          });

          // Touch drag fallback
          var touchStartY = 0;
          var touchClone  = null;
          row.addEventListener('touchstart', function (e) {
            sfDragIdx = parseInt(row.getAttribute('data-idx'));
            touchStartY = e.touches[0].clientY;
            row.classList.add('dragging');
          }, { passive: true });
          row.addEventListener('touchmove', function (e) {
            if (sfDragIdx < 0) return;
            e.preventDefault();
            var touch   = e.touches[0];
            var target  = document.elementFromPoint(touch.clientX, touch.clientY);
            var overRow = target ? target.closest('.sf-link-row') : null;
            linksList.querySelectorAll('.sf-link-row').forEach(function (r) { r.classList.remove('drag-over'); });
            if (overRow && overRow !== row) overRow.classList.add('drag-over');
          }, { passive: false });
          row.addEventListener('touchend', function (e) {
            row.classList.remove('dragging');
            var touch   = e.changedTouches[0];
            var target  = document.elementFromPoint(touch.clientX, touch.clientY);
            var overRow = target ? target.closest('.sf-link-row') : null;
            linksList.querySelectorAll('.sf-link-row').forEach(function (r) { r.classList.remove('drag-over'); });
            if (overRow && sfDragIdx >= 0) {
              var toIdx = parseInt(overRow.getAttribute('data-idx'));
              if (sfDragIdx !== toIdx) {
                var moved = sfLinks.splice(sfDragIdx, 1)[0];
                sfLinks.splice(toIdx, 0, moved);
                renderLinks();
              }
            }
            sfDragIdx = -1;
          });
        });
      }

      // Add link flow
      if (addBtn) {
        addBtn.addEventListener('click', function () {
          addRow.classList.add('visible');
          addBtn.style.display = 'none';
          document.getElementById('sf-link-platform').value = 'discord';
          document.getElementById('sf-link-url').value = '';
          document.getElementById('sf-link-label').value = '';
        });
      }
      if (cancelBtn) {
        cancelBtn.addEventListener('click', function () {
          addRow.classList.remove('visible');
          addBtn.style.display = '';
        });
      }
      if (confirmBtn) {
        confirmBtn.addEventListener('click', function () {
          var platform = document.getElementById('sf-link-platform').value;
          var url      = document.getElementById('sf-link-url').value.trim();
          var label    = document.getElementById('sf-link-label').value.trim();
          if (!url) { showToast('Please enter a URL', true); return; }

          var entry = { platform: platform, url: url };
          if (label) entry.label = label;
          sfLinks.push(entry);

          // Auto-sort by default platform order
          sfLinks.sort(function (a, b) {
            var ai = PLATFORM_ORDER.indexOf(a.platform);
            var bi = PLATFORM_ORDER.indexOf(b.platform);
            if (ai < 0) ai = PLATFORM_ORDER.length;
            if (bi < 0) bi = PLATFORM_ORDER.length;
            return ai - bi;
          });

          addRow.classList.remove('visible');
          addBtn.style.display = '';
          renderLinks();
        });
      }

      // Save links
      if (saveLinksBtn) {
        saveLinksBtn.addEventListener('click', function () {
          if (typeof MCDev !== 'undefined' && MCDev.users && MCDev.users.updateStorefront) {
            MCDev.users.updateStorefront({ links: sfLinks })
              .then(function () { showToast('Storefront updated'); })
              .catch(function (err) { showToast('Error: ' + err.message, true); });
          } else {
            showToast('Storefront updated');
          }
        });
      }

      /* ──────────────────────────────────────────────────────────
         BRANDING
         ────────────────────────────────────────────────────────── */
      var accentInput  = document.getElementById('sf-accent-color');
      var accentHex    = document.getElementById('sf-accent-hex');
      var bannerPreview = document.getElementById('sf-banner-preview');
      var uploadBannerBtn = document.getElementById('sf-upload-banner');
      var saveBrandingBtn = document.getElementById('sf-save-branding');

      function applyBrandingUI() {
        if (accentInput)  accentInput.value  = sfStorefront.accentColor;
        if (accentHex)    accentHex.textContent = sfStorefront.accentColor;
        if (bannerPreview) {
          if (sfStorefront.bannerUrl) {
            bannerPreview.style.backgroundImage = 'url(' + sfStorefront.bannerUrl + ')';
            bannerPreview.textContent = '';
          } else {
            bannerPreview.style.backgroundImage = '';
            bannerPreview.textContent = 'No banner uploaded';
          }
        }
        // Avatar shape
        document.querySelectorAll('.sf-shape-btn').forEach(function (btn) {
          btn.classList.toggle('active', btn.getAttribute('data-shape') === sfStorefront.avatarShape);
        });
      }

      if (accentInput) {
        accentInput.addEventListener('input', function () {
          sfStorefront.accentColor = accentInput.value;
          if (accentHex) accentHex.textContent = accentInput.value;
        });
      }

      // Avatar shape toggle
      document.querySelectorAll('.sf-shape-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          document.querySelectorAll('.sf-shape-btn').forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');
          sfStorefront.avatarShape = btn.getAttribute('data-shape');
        });
      });

      // Banner upload
      var bannerInput = document.createElement('input');
      bannerInput.type   = 'file';
      bannerInput.accept = 'image/*';
      bannerInput.style.display = 'none';
      document.body.appendChild(bannerInput);

      if (uploadBannerBtn) {
        uploadBannerBtn.addEventListener('click', function () { bannerInput.click(); });
      }
      bannerInput.addEventListener('change', function () {
        if (!this.files[0]) return;
        var file = this.files[0];
        var bannerBtn = uploadBannerBtn;
        if (bannerBtn) { bannerBtn.textContent = 'Uploading…'; bannerBtn.disabled = true; }

        if (typeof MCDev !== 'undefined' && MCDev.files && MCDev.files.uploadAvatar) {
          // Re-use the upload pattern but to a different path
          var storagePath = 'creators/' + uid + '/banner';
          var storageRef  = firebase.storage().ref(storagePath);
          storageRef.put(file).then(function (snapshot) {
            return snapshot.ref.getDownloadURL();
          }).then(function (url) {
            sfStorefront.bannerUrl = url;
            if (bannerPreview) {
              bannerPreview.style.backgroundImage = 'url(' + url + ')';
              bannerPreview.textContent = '';
            }
            if (bannerBtn) { bannerBtn.textContent = 'Upload banner'; bannerBtn.disabled = false; }
            showToast('Banner uploaded');
          }).catch(function (err) {
            if (bannerBtn) { bannerBtn.textContent = 'Upload banner'; bannerBtn.disabled = false; }
            showToast('Upload failed: ' + err.message, true);
          });
        } else {
          // Fallback: use local preview
          var reader = new FileReader();
          reader.onload = function (e) {
            sfStorefront.bannerUrl = e.target.result;
            if (bannerPreview) {
              bannerPreview.style.backgroundImage = 'url(' + e.target.result + ')';
              bannerPreview.textContent = '';
            }
            if (bannerBtn) { bannerBtn.textContent = 'Upload banner'; bannerBtn.disabled = false; }
            showToast('Banner uploaded');
          };
          reader.readAsDataURL(file);
        }
      });

      // Save branding
      if (saveBrandingBtn) {
        saveBrandingBtn.addEventListener('click', function () {
          var payload = {
            storefront: {
              accentColor: sfStorefront.accentColor,
              bannerUrl:   sfStorefront.bannerUrl,
              avatarShape: sfStorefront.avatarShape
            }
          };
          if (typeof MCDev !== 'undefined' && MCDev.users && MCDev.users.updateStorefront) {
            MCDev.users.updateStorefront(payload)
              .then(function () { showToast('Storefront updated'); })
              .catch(function (err) { showToast('Error: ' + err.message, true); });
          } else {
            showToast('Storefront updated');
          }
        });
      }

      /* ──────────────────────────────────────────────────────────
         FEATURED PRODUCTS
         ────────────────────────────────────────────────────────── */
      var featuredChips  = document.getElementById('sf-featured-chips');
      var featuredSelect = document.getElementById('sf-featured-select');
      var saveFeaturedBtn = document.getElementById('sf-save-featured');

      function populateFeaturedSelect() {
        if (!featuredSelect) return;
        var html = '<option value="">Select a product\u2026</option>';
        sfProducts.forEach(function (p) {
          html += '<option value="' + escapeHTML(p.id) + '">' + escapeHTML(p.name || p.title || p.id) + '</option>';
        });
        featuredSelect.innerHTML = html;
      }

      function renderFeaturedChips() {
        if (!featuredChips) return;
        if (!sfStorefront.featuredProductIds.length) {
          featuredChips.innerHTML = '<span style="font-size:0.72rem;color:var(--text-3);">No featured products selected.</span>';
          return;
        }
        featuredChips.innerHTML = sfStorefront.featuredProductIds.map(function (pid) {
          var product = sfProducts.find(function (p) { return p.id === pid; });
          var name = product ? (product.name || product.title || pid) : pid;
          return '<span class="sf-chip">' +
            escapeHTML(name) +
            '<button class="sf-chip-x" data-pid="' + escapeHTML(pid) + '" type="button" title="Remove">&times;</button>' +
          '</span>';
        }).join('');

        featuredChips.querySelectorAll('.sf-chip-x').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var pid = btn.getAttribute('data-pid');
            sfStorefront.featuredProductIds = sfStorefront.featuredProductIds.filter(function (id) { return id !== pid; });
            renderFeaturedChips();
          });
        });
      }

      if (featuredSelect) {
        featuredSelect.addEventListener('change', function () {
          var pid = featuredSelect.value;
          if (!pid) return;
          if (sfStorefront.featuredProductIds.length >= 3) {
            showToast('Maximum 3 featured products', true);
            featuredSelect.value = '';
            return;
          }
          if (sfStorefront.featuredProductIds.indexOf(pid) >= 0) {
            showToast('Product already featured', true);
            featuredSelect.value = '';
            return;
          }
          sfStorefront.featuredProductIds.push(pid);
          featuredSelect.value = '';
          renderFeaturedChips();
        });
      }

      if (saveFeaturedBtn) {
        saveFeaturedBtn.addEventListener('click', function () {
          var payload = { storefront: { featuredProductIds: sfStorefront.featuredProductIds } };
          if (typeof MCDev !== 'undefined' && MCDev.users && MCDev.users.updateStorefront) {
            MCDev.users.updateStorefront(payload)
              .then(function () { showToast('Storefront updated'); })
              .catch(function (err) { showToast('Error: ' + err.message, true); });
          } else {
            showToast('Storefront updated');
          }
        });
      }

      /* ──────────────────────────────────────────────────────────
         CTA
         ────────────────────────────────────────────────────────── */
      var ctaTextInput = document.getElementById('sf-cta-text');
      var ctaLinkInput = document.getElementById('sf-cta-link');
      var saveCTABtn   = document.getElementById('sf-save-cta');

      function applyCTAUI() {
        if (ctaTextInput) ctaTextInput.value = sfStorefront.ctaText;
        if (ctaLinkInput) ctaLinkInput.value = sfStorefront.ctaLink;
      }

      if (saveCTABtn) {
        saveCTABtn.addEventListener('click', function () {
          var text = ctaTextInput ? ctaTextInput.value.trim() : '';
          var link = ctaLinkInput ? ctaLinkInput.value.trim() : '';
          var payload = { storefront: { ctaText: text, ctaLink: link } };
          if (typeof MCDev !== 'undefined' && MCDev.users && MCDev.users.updateStorefront) {
            MCDev.users.updateStorefront(payload)
              .then(function () { showToast('Storefront updated'); })
              .catch(function (err) { showToast('Error: ' + err.message, true); });
          } else {
            showToast('Storefront updated');
          }
        });
      }
    })();

    /* ── Payouts (Stripe Connect) — creators only ────────────── */
    (function initPayouts() {
      var card = document.getElementById('payouts-card');
      var statusEl = document.getElementById('payouts-status');
      var connectBtn = document.getElementById('btn-connect-stripe');
      if (!card || !MCDev.auth.isCreator()) return;

      card.style.display = '';

      var uid = user ? user.uid : '';
      if (uid && typeof firebase !== 'undefined' && firebase.firestore) {
        firebase.firestore().collection('users').doc(uid).get().then(function (snap) {
          var data = snap.exists ? snap.data() : {};
          if (data.payoutsEnabled) {
            statusEl.textContent = '✓ Payouts connected — you’re all set to receive sales.';
            statusEl.style.color = 'var(--grove-400)';
            if (connectBtn) connectBtn.textContent = 'Manage Stripe account';
          } else if (data.stripeAccountId) {
            statusEl.textContent = 'Stripe account started but onboarding isn’t finished yet.';
            statusEl.style.color = 'var(--admin-orange, #eab308)';
          } else {
            statusEl.textContent = 'Not connected — you can’t receive payouts yet.';
            statusEl.style.color = 'var(--text-3)';
          }
        }).catch(function () {});
      }

      if (connectBtn) {
        connectBtn.addEventListener('click', function () {
          if (!MCDev._fbFunctions) {
            showToast('Payouts are not available on this page yet', true);
            return;
          }
          connectBtn.disabled = true;
          connectBtn.textContent = 'Redirecting…';
          MCDev._fbFunctions.httpsCallable('createConnectAccountLink')().then(function (result) {
            window.location.href = result.data.url;
          }).catch(function (err) {
            connectBtn.disabled = false;
            connectBtn.textContent = 'Connect with Stripe';
            showToast('Failed to start onboarding: ' + err.message, true);
          });
        });
      }
    })();

    // Sidebar nav active state
    document.querySelectorAll('.as-link').forEach(function (link) {
      link.addEventListener('click', function () {
        document.querySelectorAll('.as-link').forEach(function (l) { l.classList.remove('active'); });
        this.classList.add('active');
      });
    });
  }

  /* =============================================================
     PAGE: Order detail  (/dashboard/order.html)
     ============================================================= */
  function initOrder() {
    if (!guardAuth()) return;

    var params    = new URLSearchParams(window.location.search);
    var orderId   = params.get('id');
    var allOrders = MCDev.orders.getAll();

    var order = null;
    if (orderId) {
      order = allOrders.find(function (o) { return o.id === orderId; }) || null;
    } else if (allOrders.length) {
      order = allOrders[allOrders.length - 1];
    }

    if (!order) {
      document.getElementById('od-id').textContent = 'Order details will appear here.';
      document.getElementById('od-empty').style.display = '';
      document.title = 'Order Not Found — MC Dev';
      return;
    }

    document.getElementById('od-grid').style.display   = '';
    document.getElementById('od-status').style.display  = '';
    document.getElementById('od-id').textContent        = 'Order #' + order.id;
    document.title = 'Order #' + order.id + ' — MC Dev';

    // Items
    document.getElementById('od-items').innerHTML = order.items.map(function (item) {
      var priceStr = MCDev.formatPriceDollars(item.price);
      return '<div class="od-product">' +
        '<div class="od-prod-icon" style="background: var(--grove-700);">' +
          '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.6)" stroke-width="1.5"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>' +
        '</div>' +
        '<div>' +
          '<span class="od-prod-name"><a href="/browse/product?id=' + escapeHTML(item.id || item.productId) + '">' + escapeHTML(item.name) + '</a></span>' +
          '<span style="font-size: 0.7rem; color: var(--text-3);">' + escapeHTML((item.type || 'plugin').charAt(0).toUpperCase() + (item.type || 'plugin').slice(1)) + '</span>' +
        '</div>' +
        '<span class="od-prod-price">' + priceStr + '</span>' +
      '</div>';
    }).join('');

    // Payment summary
    var totalStr = MCDev.formatPriceDollars(order.total);
    document.getElementById('od-payment').innerHTML =
      '<div class="od-row"><span class="od-label">Subtotal</span><span class="od-value">' + totalStr + '</span></div>' +
      '<div class="od-row"><span class="od-label">Platform fee</span><span class="od-value" style="color: var(--grove-400);">$0.00</span></div>' +
      '<div class="od-row"><span class="od-label">Processing</span><span class="od-value">$0.00</span></div>' +
      '<div class="od-row"><span class="od-label" style="font-weight:600;">Total</span><span class="od-total">' + totalStr + '</span></div>';

    // Timeline
    document.getElementById('od-timeline').innerHTML =
      '<div class="od-event current"><div class="od-event-title">Order completed</div><div class="od-event-time">' + escapeHTML(order.date) + '</div></div>' +
      '<div class="od-event"><div class="od-event-title">Items delivered</div><div class="od-event-time">' + escapeHTML(order.date) + '</div></div>' +
      '<div class="od-event"><div class="od-event-title">Payment received</div><div class="od-event-time">' + escapeHTML(order.date) + '</div></div>' +
      '<div class="od-event"><div class="od-event-title">Order placed</div><div class="od-event-time">' + escapeHTML(order.date) + '</div></div>';

    // Buyer
    var u        = MCDev.auth.getUser();
    var userName = u.name || 'Guest';
    var userEmail = u.email || '';
    var initial   = userName.charAt(0).toUpperCase();
    document.getElementById('od-buyer').innerHTML =
      '<div class="od-buyer">' +
        '<div class="od-buyer-avatar">' + escapeHTML(initial) + '</div>' +
        '<div class="od-buyer-info">' +
          '<span class="od-buyer-name">' + escapeHTML(userName) + '</span>' +
          '<span class="od-buyer-email">' + escapeHTML(userEmail) + '</span>' +
        '</div>' +
      '</div>';

    // Order info
    document.getElementById('od-info').innerHTML =
      '<div class="od-row"><span class="od-label">Order ID</span><span class="od-value">#' + escapeHTML(order.id) + '</span></div>' +
      '<div class="od-row"><span class="od-label">Date</span><span class="od-value">' + escapeHTML(order.date) + '</span></div>' +
      '<div class="od-row"><span class="od-label">Items</span><span class="od-value">' + order.items.length + '</span></div>' +
      '<div class="od-row"><span class="od-label">Total</span><span class="od-value od-total">' + totalStr + '</span></div>';
  }

  /* =============================================================
     PAGE: Confirmation  (/dashboard/confirmation.html)
     ============================================================= */
  function initConfirmation() {
    if (!guardAuth()) return;

    var sessionId = new URLSearchParams(window.location.search).get('session_id');
    var statusEl  = document.getElementById('confirmation-status');
    var headerEl  = document.getElementById('confirmation-header');
    var receiptEl = document.getElementById('confirmation-receipt');

    if (!sessionId) {
      window.location.href = '/dashboard';
      return;
    }

    // Stripe's redirect can land here before the webhook has finished
    // writing the order — poll Firestore for a short window rather than
    // trusting a local cache (see functions/webhook.js for the write side).
    var attempts    = 0;
    var maxAttempts = 14; // ~21s at 1.5s intervals

    function poll() {
      attempts++;
      var uid = MCDev._fbAuth && MCDev._fbAuth.currentUser ? MCDev._fbAuth.currentUser.uid : null;
      if (!uid || !MCDev._fbDb) { retryOrGiveUp(); return; }

      MCDev._fbDb.collection('orders')
        .where('stripeSessionId', '==', sessionId)
        .where('buyerId', '==', uid)
        .limit(1)
        .get()
        .then(function (snap) {
          if (!snap.empty) { renderOrder(snap.docs[0].data()); return; }

          return MCDev._fbDb.collection('credit_transactions')
            .where('stripeSessionId', '==', sessionId)
            .where('userId', '==', uid)
            .limit(1)
            .get()
            .then(function (creditSnap) {
              if (!creditSnap.empty) { renderCredits(creditSnap.docs[0].data()); return; }
              retryOrGiveUp();
            });
        })
        .catch(function () { retryOrGiveUp(); });
    }

    function retryOrGiveUp() {
      if (attempts >= maxAttempts) {
        statusEl.innerHTML = '<p>Still finalizing your order — this can take a few extra seconds. ' +
          'Refresh this page, or check your <a href="/dashboard/library" style="color:var(--grove-400);">library</a> shortly.</p>';
        return;
      }
      setTimeout(poll, 1500);
    }

    function showContent() {
      statusEl.style.display  = 'none';
      headerEl.style.display  = '';
      receiptEl.style.display = '';
    }

    function renderOrder(order) {
      showContent();
      document.getElementById('receipt-header').innerHTML =
        '<div><span class="receipt-label">Order number</span><span class="receipt-value">#' + escapeHTML(order.id) + '</span></div>' +
        '<div><span class="receipt-label">Date</span><span class="receipt-value">' + escapeHTML(order.date) + '</span></div>' +
        '<div><span class="receipt-label">Items</span><span class="receipt-value">' + order.items.length + ' item' + (order.items.length !== 1 ? 's' : '') + '</span></div>';

      var colors = ['var(--grove-500)', 'var(--grove-600)', 'var(--grove-700)'];
      document.getElementById('receipt-items').innerHTML = order.items.map(function (item, i) {
        var priceStr  = MCDev.formatPriceDollars(item.price);
        var bg        = colors[i % colors.length];
        var typeLabel = (item.type || 'plugin').charAt(0).toUpperCase() + (item.type || 'plugin').slice(1);
        return '<div class="receipt-item">' +
          '<div class="ri-thumb" style="background: ' + bg + ';"></div>' +
          '<div class="ri-info">' +
            '<span class="ri-name">' + escapeHTML(item.name) + '</span>' +
            '<span class="ri-detail">' + escapeHTML(typeLabel) + '</span>' +
          '</div>' +
          '<span class="ri-price">' + priceStr + '</span>' +
        '</div>';
      }).join('');

      document.getElementById('receipt-total').innerHTML =
        '<span>Total paid</span><span>' + MCDev.formatPriceDollars(order.total) + '</span>';
    }

    function renderCredits(tx) {
      showContent();
      document.getElementById('receipt-header').innerHTML =
        '<div><span class="receipt-label">Transaction</span><span class="receipt-value">Promotion credits</span></div>';
      document.getElementById('receipt-items').innerHTML =
        '<div class="receipt-item"><div class="ri-info"><span class="ri-name">' + tx.amount + ' promotion credits</span>' +
        '<span class="ri-detail">Added to your account balance</span></div></div>';
      document.getElementById('receipt-total').innerHTML =
        '<span>Credits added</span><span>' + tx.amount + '</span>';
    }

    MCDev.onReady(poll);
  }

  /* =============================================================
     PAGE: Request Quote  (/dashboard/quote.html)
     ============================================================= */
  function initQuote() {
    if (!guardAuth()) return;

    var params    = new URLSearchParams(window.location.search);
    var creatorId = params.get('creator') || '';
    var serviceId = params.get('service') || '';

    // Pre-populate creator/service info if available
    var backLink = document.querySelector('.back-link');
    if (creatorId && backLink) {
      backLink.href = '/browse/creator?id=' + encodeURIComponent(creatorId);
    }

    var submitBtn = document.getElementById('rq-submit');
    if (submitBtn) {
      submitBtn.addEventListener('click', function (e) {
        e.preventDefault();
        var title = document.getElementById('rq-title').value.trim();
        var desc  = document.getElementById('rq-desc').value.trim();
        if (!title) { MCDev.toast('Please enter a project title', true); return; }
        if (!desc)  { MCDev.toast('Please describe what you need', true); return; }

        if (!MCDev.auth.isLoggedIn()) {
          MCDev.toast('Please sign in to submit a quote request', true);
          return;
        }

        var btn = this;
        btn.disabled    = true;
        btn.textContent = 'Submitting...';

        var quoteData = {
          creatorId:       creatorId,
          serviceId:       serviceId,
          title:           title,
          budget:          document.getElementById('rq-budget').value || '',
          timeline:        document.getElementById('rq-timeline').value || '',
          mcVersion:       document.getElementById('rq-version').value.trim() || '',
          targetApi:       document.getElementById('rq-api').value || '',
          existingPlugins: document.getElementById('rq-plugins').value.trim() || '',
          playerCount:     document.getElementById('rq-players').value || '',
          milestones:      Array.from(document.querySelectorAll('input[name="milestone"]:checked')).map(function (cb) { return cb.value; }),
          description:     desc,
          platforms:       Array.from(document.querySelectorAll('input[name="platform"]:checked')).map(function (cb) { return cb.value; })
        };

        MCDev.quotes.submit(quoteData)
          .then(function () {
            var form = document.getElementById('rq-form');
            if (form) form.reset();
            MCDev.toast('Quote request submitted! The creator will respond soon.');
            btn.disabled    = false;
            btn.textContent = 'Submit request';
          })
          .catch(function (err) {
            MCDev.toast('Error submitting request: ' + err.message, true);
            btn.disabled    = false;
            btn.textContent = 'Submit request';
          });
      });
    }
  }

  /* =============================================================
     Auto-detect page and initialise
     ============================================================= */
  var path = window.location.pathname.replace(/\/+$/, '').toLowerCase();

  var routes = {
    '/dashboard':              initDashboard,
    '/dashboard/index':        initDashboard,
    '/dashboard/index.html':   initDashboard,
    '/dashboard/library':      initLibrary,
    '/dashboard/library.html': initLibrary,
    '/dashboard/wishlist':      initWishlist,
    '/dashboard/wishlist.html': initWishlist,
    '/dashboard/cart':          initCart,
    '/dashboard/cart.html':     initCart,
    '/dashboard/messages':      initMessages,
    '/dashboard/messages.html': initMessages,
    '/dashboard/notifications':      initNotifications,
    '/dashboard/notifications.html': initNotifications,
    '/dashboard/settings':      initSettings,
    '/dashboard/settings.html': initSettings,
    '/dashboard/order':         initOrder,
    '/dashboard/order.html':    initOrder,
    '/dashboard/confirmation':      initConfirmation,
    '/dashboard/confirmation.html': initConfirmation,
    '/dashboard/quote':         initQuote,
    '/dashboard/quote.html':    initQuote
  };

  var handler = routes[path];
  if (handler) handler();
})();
