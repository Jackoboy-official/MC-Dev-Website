/* ================================================================
   MC Dev â€” Browse Page Logic  (browse.js)
   IIFE that auto-detects the current page and runs the correct init.
   Relies on: MCDev core (products, services, mixes, models, reviews,
              auth, cart, wishlist, escapeHTML, toast, formatPriceDollars)
   ================================================================ */
(function () {
  'use strict';

  /* â”€â”€ Helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
  var esc   = function (s) { return MCDev.escapeHTML(s); };
  var price = function (v) { return MCDev.formatPriceDollars(v); };
  var toast = function (m) { MCDev.toast(m); };
  var qp    = function (k) { return new URLSearchParams(location.search).get(k); };

  function ratingStars(r) {
    var n = Math.round((r || 0) * 2) / 2;
    var f = Math.floor(n), h = n % 1 >= 0.5 ? 1 : 0, e = 5 - f - h;
    return '\u2605'.repeat(f) + (h ? '\u00bd' : '') + '\u2606'.repeat(e);
  }

  function starsHtml(rating) {
    var full = Math.round(rating || 0), html = '';
    for (var i = 0; i < 5; i++) {
      html += '<svg width="12" height="12" viewBox="0 0 24 24" fill="' +
        (i < full ? '#8FC740' : 'var(--text-3)') +
        '" stroke="none"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>';
    }
    return html;
  }

  function timeAgo(ts) {
    if (!ts) return '';
    var d = ts.toDate ? ts.toDate() : new Date(ts);
    var diff = (Date.now() - d.getTime()) / 1000;
    if (diff < 60) return 'Just now';
    if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
    if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
    if (diff < 2592000) return Math.floor(diff / 86400) + 'd ago';
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function formatDate(ts) {
    if (!ts) return '\u2014';
    var d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function formatNum(n) {
    return (n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function formatShort(n) {
    if (!n) return '0';
    if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    return String(n);
  }

  function emptyState(icon, text) {
    return '<div style="grid-column:1/-1;text-align:center;padding:60px 20px;color:var(--text-3);font-size:0.88rem;">' +
      icon + '<p>' + text + '</p></div>';
  }

  var productIcon = '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" style="margin-bottom:12px;opacity:0.3;"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>';
  var serviceIcon = '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" style="margin-bottom:12px;opacity:0.3;"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';
  var creatorIcon = '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" style="margin-bottom:12px;opacity:0.3;"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>';
  var mixIcon = '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" style="margin-bottom:12px;opacity:0.3;"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 8v8"/><path d="M8 12h8"/></svg>';
  var modelIcon = '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" style="margin-bottom:12px;opacity:0.3;"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>';

  /* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
     PAGE DETECTION
     â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
  function detectPage() {
    var path = location.pathname.replace(/\/+$/, '').split('/').pop() || '';
    var body = document.body.className || '';
    if (body.indexOf('page-home') !== -1 || path === 'home') return 'home';
    if (path === 'search') return 'search';
    if (path === 'product') return 'product';
    if (path === 'service') return 'service';
    if (path === 'creator') return 'creator';
    if (path === 'model') return 'model';
    if (path === 'mix') return 'mix';
    if (path === 'mixes') return 'mixes';
    if (path === 'models') return 'models';
    return null;
  }

  /* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
     HOME PAGE
     â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
  function initHome() {
    /* â”€â”€ Hero search â”€â”€ */
    var heroSection = document.getElementById('discover');
    if (heroSection) {
      var heroInput = heroSection.querySelector('.search-bar input');
      var heroSvg = heroSection.querySelector('.search-bar svg');
      if (heroInput) {
        heroInput.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') {
            var q = heroInput.value.trim();
            if (q) location.href = '/search?q=' + encodeURIComponent(q);
          }
        });
      }
      if (heroSvg && heroInput) {
        heroSvg.style.cursor = 'pointer';
        heroSvg.addEventListener('click', function () {
          var q = heroInput.value.trim();
          if (q) location.href = '/search?q=' + encodeURIComponent(q);
        });
      }
    }

    /* â”€â”€ Products â”€â”€ */
    var productGrid = document.getElementById('product-grid');
    if (productGrid) {
      console.log('[MCDev:browse] Loading products... db:', !!MCDev._fbDb);
      MCDev.products.getRecent(8).then(function (items) {
        console.log('[MCDev:browse] Products loaded:', items ? items.length : 'null');
        if (!items || !items.length) {
          productGrid.innerHTML = emptyState(productIcon,
            'No products yet. Be the first to <a href="/create/product" style="color:var(--grove-400);text-decoration:none;">list on MC Dev</a>!');
          return;
        }
        productGrid.innerHTML = items.map(function (p) {
          var href = '/browse/product?id=' + encodeURIComponent(p.id);
          var cHref = p.creatorId ? '/creator/' + encodeURIComponent(p.creatorUsername || p.creatorId) : '#';
          var thumbUrl = p.thumbnail || (p.images && p.images.length > 0 ? p.images[0] : '') || p.image || '';
          var thumbHtml = thumbUrl
            ? '<div class="pc-thumb"><img src="' + esc(thumbUrl) + '" alt="" loading="lazy"></div>'
            : '<div class="pc-thumb"></div>';
          return '<a href="' + href + '" class="product-card" style="display:flex;flex-direction:column;text-decoration:none;color:inherit;overflow:hidden;">' +
            thumbHtml +
            '<div class="pc-body">' +
            '<span class="pc-title">' + esc(p.name) + '</span>' +
            '<span class="pc-creator">by <span class="pc-creator-link" data-href="' + cHref + '" style="color:var(--grove-400);cursor:pointer;" onclick="event.preventDefault();event.stopPropagation();window.location.href=this.dataset.href;">' + esc(p.creatorName || 'Unknown') + '</span></span>' +
            '<span class="pc-meta">' +
            (p.category ? '<span class="scan-badge">' + esc(p.category) + '</span>' : '') +
            '<span style="color:var(--lime);">' + ratingStars(p.rating) + '</span>' +
            '</span></div>' +
            '<div class="pc-foot">' +
            '<span class="pc-price">' + price(p.price) + '</span>' +
            '<span class="pc-downloads">' + (p.downloads || 0).toLocaleString() + ' downloads</span>' +
            '</div></a>';
        }).join('');
      }).catch(function (err) {
        console.error('[MCDev:browse] Product load FAILED:', err);
        productGrid.innerHTML = emptyState(productIcon, 'Unable to load products. Please try again later.');
      });
    }

    /* â”€â”€ Services â”€â”€ */
    var serviceGrid = document.getElementById('service-grid');
    if (serviceGrid) {
      MCDev.services.search('').then(function (items) {
        if (!items || !items.length) {
          serviceGrid.innerHTML = emptyState(serviceIcon, 'No services available yet. Check back soon.');
          return;
        }
        serviceGrid.innerHTML = items.slice(0, 6).map(function (s) {
          var desc = esc(s.description || '');
          if (desc.length > 120) desc = desc.substring(0, 117) + '\u2026';
          var rawPrice = s.packages ? (s.packages.basic ? s.packages.basic.price : (s.packages.starter ? s.packages.starter.price : 0)) : 0;
          var priceDisplay = rawPrice ? 'From ' + price(rawPrice) : 'Contact';
          var href = '/browse/service?id=' + encodeURIComponent(s.id);
          var cHref = s.creatorId ? '/creator/' + encodeURIComponent(s.creatorUsername || s.creatorId) : '#';
          return '<a href="' + href + '" class="service-card" style="text-decoration:none;color:inherit;">' +
            '<div class="sc-top">' +
            '<div class="sc-avatar" style="background:var(--grove-700);"></div>' +
            '<div>' +
            '<div class="sc-creator"><span style="color:var(--grove-400);">' + esc(s.creatorName || 'Unknown') + '</span></div>' +
            '<div class="sc-role">Creator</div></div></div>' +
            '<h3>' + esc(s.name || 'Untitled Service') + '</h3>' +
            '<p>' + desc + '</p>' +
            '<div class="sc-foot">' +
            '<span class="sc-price">' + priceDisplay + '</span>' +
            (s.category || s.type ? '<span class="sc-tag">' + esc(s.category || s.type || '') + '</span>' : '') +
            '</div></a>';
        }).join('');
      }).catch(function () {
        serviceGrid.innerHTML = emptyState(serviceIcon, 'Unable to load services. Please try again later.');
      });
    }

    /* â”€â”€ Creators â”€â”€ */
    var creatorGrid = document.getElementById('creator-grid');
    if (creatorGrid && window.MCDev && window.MCDev._fbDb) {
      window.MCDev._fbDb.collection('users').where('isCreator', '==', true).limit(8).get()
        .then(function (snap) {
          var creators = snap.docs.map(function (doc) { var d = doc.data(); d.id = doc.id; return d; });
          if (!creators.length) {
            creatorGrid.innerHTML = emptyState(creatorIcon,
              'No verified creators yet. Be the first to <a href="/become-creator" style="color:var(--grove-400);">become a creator</a>.');
            return;
          }
          creatorGrid.innerHTML = creators.map(function (u) {
            var name = esc(u.name || u.displayName || 'Unknown');
            var avatar = u.avatar || u.photoURL || '';
            var avatarHTML = avatar
              ? '<img src="' + esc(avatar) + '" alt="' + name + '" style="width:48px;height:48px;border-radius:50%;object-fit:cover;">'
              : '<div style="width:48px;height:48px;border-radius:50%;background:var(--grove-700);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:1.1rem;">' + name.charAt(0).toUpperCase() + '</div>';
            var href = '/creator/' + encodeURIComponent(u.username || u.usernameLower || u.id);
            return '<a href="' + href + '" class="creator-card" style="text-decoration:none;color:inherit;display:flex;flex-direction:column;align-items:center;text-align:center;padding:20px;background:var(--bg-card);border:1px solid var(--border);border-radius:14px;">' +
              avatarHTML +
              '<span style="margin-top:10px;font-weight:600;font-size:0.9rem;">' + name + '</span></a>';
          }).join('');
        })
        .catch(function () {
          creatorGrid.innerHTML = emptyState(creatorIcon, 'Unable to load creators. Please try again later.');
        });
    }

    /* â”€â”€ Mixes â”€â”€ */
    var mixesGrid = document.getElementById('home-mixes-grid');
    if (mixesGrid) {
      MCDev.mixes.getRecent(6).then(function (items) {
        if (!items || !items.length) {
          mixesGrid.innerHTML = '<div style="text-align:center;padding:2rem;color:var(--text-3);font-size:0.85rem;grid-column:1/-1;background:var(--bg-card);border:1px solid var(--border);border-radius:14px"><p style="margin:0 0 8px">No mixes yet. Be the first!</p><a href="/create/mix" style="color:var(--grove-400);font-size:0.82rem">Create a Mix \u2192</a></div>';
          return;
        }
        mixesGrid.innerHTML = items.map(function (mix) {
          var href = '/browse/mix?id=' + encodeURIComponent(mix.id);
          return '<a href="' + href + '" style="text-decoration:none;color:inherit;background:var(--bg-card);border:1px solid var(--border);border-radius:14px;padding:16px;display:block;">' +
            '<div style="font-weight:700;margin-bottom:4px;font-size:0.95rem;">' + esc(mix.name || 'Untitled Mix') + '</div>' +
            '<div style="font-size:0.8rem;color:var(--text-3);margin-bottom:8px;">by ' + esc(mix.creatorName || 'Unknown') + '</div>' +
            '<div style="font-size:0.78rem;color:var(--text-3);">\u2193 ' + (mix.downloads || 0).toLocaleString() + ' downloads</div></a>';
        }).join('');
      }).catch(function () {
        mixesGrid.innerHTML = emptyState(mixIcon, 'Unable to load mixes.');
      });
    }

    /* â”€â”€ Models â”€â”€ */
    var modelsGrid = document.getElementById('home-models-grid');
    if (modelsGrid) {
      MCDev.models.getRecent(6).then(function (items) {
        if (!items || !items.length) {
          modelsGrid.innerHTML = '<div style="text-align:center;padding:2rem;color:var(--text-3);font-size:0.85rem;grid-column:1/-1;background:var(--bg-card);border:1px solid var(--border);border-radius:14px"><p style="margin:0 0 8px">No models yet.</p><a href="/create/model" style="color:#8B5CF6;font-size:0.82rem">Upload a Model \u2192</a></div>';
          return;
        }
        modelsGrid.innerHTML = items.map(function (model) {
          var href = '/browse/model?id=' + encodeURIComponent(model.id);
          return '<a href="' + href + '" style="text-decoration:none;color:inherit;background:var(--bg-card);border:1px solid var(--border);border-radius:14px;padding:16px;display:block;">' +
            '<div style="font-weight:700;margin-bottom:4px;font-size:0.95rem;">' + esc(model.name || 'Untitled Model') + '</div>' +
            '<div style="font-size:0.8rem;color:var(--text-3);margin-bottom:8px;">by ' + esc(model.creatorName || 'Unknown') + '</div>' +
            '<div style="font-size:0.78rem;color:var(--text-3);">' + (model.price ? price(model.price) : 'Free') + '</div></a>';
        }).join('');
      }).catch(function () {
        modelsGrid.innerHTML = emptyState(modelIcon, 'Unable to load models.');
      });
    }
  }

  /* -------------------------------------------------------------------------
     SEARCH PAGE (Premium Redesign)
     ------------------------------------------------------------------------- */
  function initSearch() {
    var searchInput = document.getElementById('search-input');
    var toolbar = document.getElementById('search-toolbar');
    var resultCount = document.getElementById('result-count');
    var resultsGrid = document.getElementById('results-grid');
    var sortSelect = document.getElementById('sort-by');
    var trendingTrack = document.getElementById('trending-track');
    var trendingSection = document.getElementById('trending-section');
    var activeFiltersEl = document.getElementById('active-filters');
    var searchHero = document.getElementById('search-hero');
    var debounceTimer = null;
    var allProducts = [], allServices = [], lastQuery = '';
    var currentView = 'grid';

    if (!searchInput || !toolbar || !resultCount) return;

    // ── Load promoted listings ──
    if (MCDev.credits && MCDev.credits.getPromoted) {
      MCDev.credits.getPromoted().then(function (promos) {
        window._promotedListings = promos;
      }).catch(function () { window._promotedListings = []; });
    } else {
      window._promotedListings = [];
    }

    var emptySearchHTML = '<div class="search-empty-state">' +
      '<div class="ses-icon"><svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg></div>' +
      '<p class="ses-text">Search for plugins, mods, services & creators</p>' +
      '<p class="ses-hint">or click a suggestion above to get started</p></div>';

    // -- Trending runway (JS-driven infinite marquee) --
    function loadTrending() {
      if (!trendingTrack) return;
      MCDev.products.getRecent(20).then(function (products) {
        if (!products || !products.length) {
          if (trendingSection) trendingSection.style.display = 'none';
          return;
        }
        var top = products.sort(function (a, b) { return (b.downloads || 0) - (a.downloads || 0); }).slice(0, 10);
        var cardHtml = top.map(function (p) {
          var thumbUrl = p.thumbnail || (p.images && p.images[0]) || p.image || '';
          var thumbHtml = thumbUrl ? '<img src="' + esc(thumbUrl) + '" alt="" loading="lazy">' : '';
          var pr = p.price ? price(p.price) : 'Free';
          return '<a href="/browse/product?id=' + p.id + '" class="trending-card">' +
            '<div class="tc-thumb">' + thumbHtml + '</div>' +
            '<div class="tc-body"><div class="tc-name">' + esc(p.name) + '</div>' +
            '<div class="tc-creator">by ' + esc(p.creatorName || 'Unknown') + '</div>' +
            '<div class="tc-price">' + pr + '</div></div></a>';
        }).join('');
        trendingTrack.innerHTML = cardHtml + cardHtml + cardHtml;

        // Card width 200px + 16px gap = 216px per card
        var oneSetWidth = top.length * 216;

        var pos = 0, paused = false;
        trendingTrack.addEventListener('mouseenter', function () { paused = true; });
        trendingTrack.addEventListener('mouseleave', function () { paused = false; });

        function tick() {
          if (!paused) {
            pos -= 0.5;
            if (Math.abs(pos) >= oneSetWidth) pos += oneSetWidth;
            trendingTrack.style.transform = 'translateX(' + pos + 'px)';
          }
          requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      }).catch(function () {
        if (trendingSection) trendingSection.style.display = 'none';
      });
    }
    loadTrending();

    // â”€â”€ Suggestion chips â”€â”€
    document.querySelectorAll('.suggestion-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        searchInput.value = chip.getAttribute('data-query');
        searchInput.focus();
        handleSearch();
      });
    });

    // â”€â”€ Filter chips â”€â”€
    var allChips = document.querySelectorAll('.filter-chip');
    allChips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        var filterType = chip.getAttribute('data-filter');
        if (filterType === 'price') {
          var wasActive = chip.classList.contains('active');
          document.querySelectorAll('.filter-chip[data-filter="price"]').forEach(function (c) { c.classList.remove('active'); });
          if (!wasActive) chip.classList.add('active');
        } else {
          chip.classList.toggle('active');
        }
        updateActiveFilters();
        filterResults();
      });
    });

    // â”€â”€ Active filter tags â”€â”€
    function updateActiveFilters() {
      if (!activeFiltersEl) return;
      var active = document.querySelectorAll('.filter-chip.active');
      var nonDefault = [];
      active.forEach(function (c) {
        if (c.getAttribute('data-filter') === 'type' && c.getAttribute('data-value') === 'plugins') return;
        nonDefault.push(c);
      });
      if (nonDefault.length === 0) {
        activeFiltersEl.style.display = 'none';
        activeFiltersEl.innerHTML = '';
        return;
      }
      var html = nonDefault.map(function (c) {
        var label = c.textContent.trim();
        var val = c.getAttribute('data-value');
        var ft = c.getAttribute('data-filter');
        return '<span class="active-tag" data-chip-filter="' + ft + '" data-chip-value="' + val + '">' + esc(label) + ' <span class="at-remove">\u2715</span></span>';
      }).join('');
      html += '<button class="clear-all-btn" id="clear-all-filters">Clear all</button>';
      activeFiltersEl.innerHTML = html;
      activeFiltersEl.style.display = 'flex';

      activeFiltersEl.querySelectorAll('.at-remove').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var tag = btn.parentElement;
          var tf = tag.getAttribute('data-chip-filter');
          var tv = tag.getAttribute('data-chip-value');
          var match = document.querySelector('.filter-chip[data-filter="' + tf + '"][data-value="' + tv + '"]');
          if (match) match.classList.remove('active');
          updateActiveFilters();
          filterResults();
        });
      });
      var clearBtn = document.getElementById('clear-all-filters');
      if (clearBtn) clearBtn.addEventListener('click', function () {
        allChips.forEach(function (c) {
          if (c.getAttribute('data-filter') !== 'type' || c.getAttribute('data-value') !== 'plugins') {
            c.classList.remove('active');
          }
        });
        var pluginsChip = document.querySelector('.filter-chip[data-value="plugins"]');
        if (pluginsChip) pluginsChip.classList.add('active');
        updateActiveFilters();
        filterResults();
      });
    }

    // â”€â”€ View toggle â”€â”€
    document.querySelectorAll('.vt-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.vt-btn').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        currentView = btn.getAttribute('data-view');
        if (currentView === 'list') {
          resultsGrid.classList.add('list-view');
        } else {
          resultsGrid.classList.remove('list-view');
        }
      });
    });

    // â”€â”€ Filter logic (from chips) â”€â”€
    function getActiveFilters() {
      var filters = { types: [], price: 'any', platforms: [], versions: [], trust: [] };
      document.querySelectorAll('.filter-chip.active').forEach(function (chip) {
        var ft = chip.getAttribute('data-filter');
        var val = chip.getAttribute('data-value');
        if (ft === 'type') filters.types.push(val);
        else if (ft === 'price') {
          switch (val) {
            case 'free': filters.price = 'Free'; break;
            case 'under10': filters.price = 'Under $10'; break;
            case '10to25': filters.price = '$10 \u2013 $25'; break;
            case '25plus': filters.price = '$25+'; break;
          }
        }
        else if (ft === 'platform') filters.platforms.push(val);
        else if (ft === 'version') filters.versions.push(val);
        else if (ft === 'trust') filters.trust.push(val);
      });
      return filters;
    }

    function applyFilters(products, services, filters) {
      var showPlugins = filters.types.length === 0 || filters.types.indexOf('plugins') !== -1;
      var showServices = filters.types.length === 0 || filters.types.indexOf('services') !== -1;
      var fp = showPlugins ? products.slice() : [];
      var fs = showServices ? services.slice() : [];

      function priceMatch(p) {
        switch (filters.price) {
          case 'Free': return !p || p === 0;
          case 'Under $10': return typeof p === 'number' && p > 0 && p < 10;
          case '$10 \u2013 $25': return typeof p === 'number' && p >= 10 && p <= 25;
          case '$25+': return typeof p === 'number' && p > 25;
          default: return true;
        }
      }
      if (filters.price !== 'any') {
        fp = fp.filter(function (p) { return priceMatch(p.price || 0); });
        fs = fs.filter(function (s) { return priceMatch(s.startingPrice || s.price || 0); });
      }
      if (filters.platforms.length > 0) {
        fp = fp.filter(function (p) {
          if (!p.platforms || !p.platforms.length) return false;
          var pl = p.platforms.map(function (x) { return x.toLowerCase(); });
          return filters.platforms.some(function (f) { return pl.indexOf(f) !== -1; });
        });
      }
      if (filters.versions.length > 0) {
        fp = fp.filter(function (p) {
          var pv = p.versions || (p.version ? [p.version] : []);
          if (!pv.length) return false;
          var pl = pv.map(function (x) { return x.toLowerCase(); });
          return filters.versions.some(function (fv) {
            var fvl = fv.toLowerCase();
            return pl.some(function (v) { return v.indexOf(fvl) !== -1 || fvl.indexOf(v) !== -1; });
          });
        });
      }
      if (filters.trust.indexOf('verified') !== -1) {
        fp = fp.filter(function (p) { return p.verified; });
        fs = fs.filter(function (s) { return s.verified; });
      }
      if (filters.trust.indexOf('scanned') !== -1) {
        fp = fp.filter(function (p) { return p.scanned || p.isScanned; });
      }
      return { products: fp, services: fs };
    }

    function sortItems(products, services) {
      var val = sortSelect ? sortSelect.value : 'relevance';
      var combined = [];
      products.forEach(function (p) { combined.push({ item: p, type: 'product' }); });
      services.forEach(function (s) { combined.push({ item: s, type: 'service' }); });

      switch (val) {
        case 'newest':
          combined.sort(function (a, b) {
            var ta = a.item.createdAt && a.item.createdAt.toMillis ? a.item.createdAt.toMillis() : (a.item.createdAt || 0);
            var tb = b.item.createdAt && b.item.createdAt.toMillis ? b.item.createdAt.toMillis() : (b.item.createdAt || 0);
            return tb - ta;
          }); break;
        case 'popular':
          combined.sort(function (a, b) { return (b.item.downloads || 0) - (a.item.downloads || 0); }); break;
        case 'price-low':
          combined.sort(function (a, b) { return (a.item.price || 0) - (b.item.price || 0); }); break;
        case 'price-high':
          combined.sort(function (a, b) { return (b.item.price || 0) - (a.item.price || 0); }); break;
      }
      return combined;
    }

    function renderProductCard(p) {
      var pr = p.price ? price(p.price) : 'Free';
      var thumbUrl = p.thumbnail || (p.images && p.images.length > 0 ? p.images[0] : '') || p.image || '';
      var desc = p.description || p.shortDescription || '';
      var descSnip = desc.length > 80 ? desc.substring(0, 80) + '\u2026' : desc;
      var isFree = !p.price || p.price === 0;
      var btnLabel = isFree ? 'Download' : 'Add to Cart';
      var btnDoneLabel = isFree ? 'Opening...' : 'Added!';
      var btnAction = isFree
        ? 'event.preventDefault();event.stopPropagation();window.location.href=\x27/browse/product?id=' + p.id + '\x27;'
        : 'event.preventDefault();event.stopPropagation();MCDev.cart.add({id:\x27' + p.id + '\x27,name:\x27' + esc(p.name).replace(/'/g,'\\\x27') + '\x27,price:' + (p.price||0) + ',type:\x27plugin\x27});this.textContent=\x27' + btnDoneLabel + '\x27;';
      var previewHtml = '<div class="pc-preview">' +
          (descSnip ? '<p class="pc-preview-text">' + esc(descSnip) + '</p>' : '') +
          '<button class="pc-quick-cart" data-id="' + p.id + '" onclick="' + btnAction + '">' + btnLabel + '</button></div>';
      var thumbHtml = thumbUrl
        ? '<div class="pc-thumb" style="position:relative;"><img src="' + esc(thumbUrl) + '" alt="" loading="lazy">' + previewHtml + '</div>'
        : '<div class="pc-thumb" style="position:relative;">' + previewHtml + '</div>';
      return '<a href="/browse/product?id=' + p.id + '" class="product-card" style="display:flex;flex-direction:column;text-decoration:none;color:inherit;overflow:hidden;">' +
        thumbHtml +
        '<div class="pc-body"><div class="pc-title">' + esc(p.name) + '</div>' +
        '<div class="pc-creator">by ' + esc(p.creatorName || 'Unknown') + '</div>' +
        (desc ? '<div class="pc-description">' + esc(descSnip) + '</div>' : '') +
        '<div class="pc-meta"><span class="pc-tag">' + esc(p.category || '') + '</span><span>\u2605 ' + (p.rating ? p.rating.toFixed(1) : '0.0') + '</span></div>' +
        '<div class="pc-foot"><span class="pc-price">' + pr + '</span><span class="pc-downloads">\u2193 ' + (p.downloads || 0) + '</span></div></div></a>';
    }

    function renderSponsoredCard(p) {
      var pr = p.price ? price(p.price) : 'Free';
      var thumbUrl = p.thumbnail || p.image || '';
      var thumbHtml = thumbUrl
        ? '<div class="pc-thumb" style="position:relative;"><img src="' + esc(thumbUrl) + '" alt="" loading="lazy"><span class="pc-sponsored">Sponsored</span></div>'
        : '<div class="pc-thumb" style="position:relative;"><span class="pc-sponsored">Sponsored</span></div>';
      return '<a href="/browse/product?id=' + p.productId + '" class="product-card" style="display:flex;flex-direction:column;text-decoration:none;color:inherit;overflow:hidden;">' +
        thumbHtml +
        '<div class="pc-body"><div class="pc-title">' + esc(p.productName) + '</div>' +
        '<div class="pc-creator">by ' + esc(p.creatorName || 'Unknown') + '</div>' +
        '<div class="pc-meta"><span class="pc-tag">' + esc(p.category || '') + '</span><span>\u2605 ' + (p.rating ? p.rating.toFixed(1) : '0.0') + '</span></div>' +
        '<div class="pc-foot"><span class="pc-price">' + pr + '</span><span class="pc-downloads">\u2193 ' + (p.downloads || 0) + '</span></div></div></a>';
    }

    function renderServiceCard(s) {
      var rawP = s.packages ? (s.packages.basic ? s.packages.basic.price : (s.packages.starter ? s.packages.starter.price : 0)) : 0;
      var pr = rawP ? 'From ' + price(rawP) : (s.startingPrice ? 'From ' + price(s.startingPrice) : 'Contact');
      var thumbUrl = s.thumbnail || (s.images && s.images.length > 0 ? s.images[0] : '') || s.image || '';
      var thumbHtml = thumbUrl
        ? '<div class="pc-thumb"><img src="' + esc(thumbUrl) + '" alt="" loading="lazy"></div>'
        : '<div class="pc-thumb"></div>';
      return '<a href="/browse/service?id=' + s.id + '" class="product-card" style="display:flex;flex-direction:column;text-decoration:none;color:inherit;overflow:hidden;">' +
        thumbHtml +
        '<div class="pc-body"><div class="pc-title">' + esc(s.name) + ' <span style="font-size:0.7rem;background:rgba(99,102,241,0.15);color:#818cf8;padding:2px 8px;border-radius:4px;font-weight:600;">Service</span></div>' +
        '<div class="pc-creator">by ' + esc(s.creatorName || 'Unknown') + '</div>' +
        '<div class="pc-foot"><span class="pc-price">' + pr + '</span><span class="pc-downloads">' + (s.completedOrders || 0) + ' orders</span></div></div></a>';
    }

    function filterResults() {
      if (!allProducts.length && !allServices.length && lastQuery.length === 0) return;
      var filters = getActiveFilters();
      var filtered = applyFilters(allProducts, allServices, filters);
      var sorted = sortItems(filtered.products, filtered.services);
      var total = sorted.length;

      if (lastQuery.length > 0) {
        toolbar.style.display = '';
        resultCount.innerHTML = total + ' result' + (total !== 1 ? 's' : '') + ' for "<strong>' + esc(lastQuery) + '</strong>"';
      }
      if (total === 0) {
        resultsGrid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:60px 20px;color:var(--text-3);font-size:0.88rem;">' +
          '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" style="margin-bottom:12px;opacity:0.3;"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
          '<p>No results match your filters' + (lastQuery ? ' for "' + esc(lastQuery) + '"' : '') + '</p>' +
          '<p style="font-size:0.78rem;margin-top:8px;">Try adjusting filters or browse the <a href="/home" style="color:var(--grove-400);">marketplace</a></p></div>';
        return;
      }
      // Sponsored
      var sponsoredHtml = '';
      var sponsoredIds = {};
      if (window._promotedListings && window._promotedListings.length > 0) {
        var shown = 0;
        for (var si = 0; si < window._promotedListings.length && shown < 2; si++) {
          var sp = window._promotedListings[si];
          if (!sp.thumbnail) {
            for (var pi = 0; pi < allProducts.length; pi++) {
              if (allProducts[pi].id === sp.productId) {
                sp.thumbnail = allProducts[pi].thumbnail || (allProducts[pi].images && allProducts[pi].images[0]) || allProducts[pi].image || '';
                break;
              }
            }
          }
          sponsoredHtml += renderSponsoredCard(sp);
          sponsoredIds[sp.productId] = true;
          shown++;
        }
      }
      var organicHtml = sorted.filter(function (e) {
        return !(e.type === 'product' && sponsoredIds[e.item.id]);
      }).map(function (e) {
        return e.type === 'product' ? renderProductCard(e.item) : renderServiceCard(e.item);
      }).join('');
      resultsGrid.innerHTML = sponsoredHtml + organicHtml;
    }

    function handleSearch() {
      var query = searchInput.value.trim();
      lastQuery = query;
      if (!query.length) {
        toolbar.style.display = 'none';
        resultsGrid.innerHTML = emptySearchHTML;
        allProducts = []; allServices = [];
        if (trendingSection) trendingSection.style.display = '';
        return;
      }
      if (trendingSection) trendingSection.style.display = 'none';
      toolbar.style.display = '';
      resultCount.innerHTML = '<span style="color:var(--text-3);">Searching\u2026</span>';
      resultsGrid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--text-3);">Searching\u2026</div>';

      Promise.all([
        MCDev.products.search(query),
        MCDev.services.search(query)
      ]).then(function (res) {
        allProducts = res[0] || [];
        allServices = res[1] || [];
        filterResults();
      }).catch(function () {
        resultsGrid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--text-3);">Search error. Please try again.</div>';
      });
    }

    searchInput.addEventListener('input', function () {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(handleSearch, 300);
    });
    searchInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); clearTimeout(debounceTimer); handleSearch(); }
    });
    if (sortSelect) sortSelect.addEventListener('change', filterResults);

    // Auto-search from URL
    var q = qp('q'), cat = qp('category');
    if (q) { searchInput.value = q; handleSearch(); }
    else if (cat) { searchInput.value = cat; handleSearch(); }
  }


  /* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
     PRODUCT PAGE
     â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
  function initProduct() {
    var productId = qp('id');
    if (!productId) return;
    var currentProduct = null;

    function getProductId() { return productId; }

    /* â”€â”€ Build item for cart/wishlist â”€â”€ */
    window.buildItem = function () {
      var title = document.getElementById('product-title');
      var creator = document.getElementById('product-creator');
      return {
        id: getProductId(),
        name: (title && title.textContent !== '\u2014') ? title.textContent : 'Untitled Product',
        price: 0, type: 'plugin',
        creator: (creator && creator.textContent !== '\u2014') ? creator.textContent : '',
        image: '', href: location.href
      };
    };

    /* â”€â”€ Cart button â”€â”€ */
    var cartBtn = document.getElementById('add-to-cart-btn');
    if (cartBtn) {
      if (MCDev.cart.has(productId)) {
        cartBtn.innerHTML = '\u2713 In cart';
        cartBtn.style.borderColor = 'var(--grove-400)';
        cartBtn.style.color = 'var(--grove-400)';
      }
      cartBtn.addEventListener('click', function () {
        var item = window.buildItem();
        if (MCDev.cart.has(item.id)) { location.href = '/dashboard/cart'; return; }
        MCDev.cart.add(item);
        cartBtn.innerHTML = '\u2713 Added to cart';
        cartBtn.style.borderColor = 'var(--grove-400)';
        cartBtn.style.color = 'var(--grove-400)';
        toast('Added to cart');
        var badge = document.querySelector('.cart-count');
        if (badge) { var c = MCDev.cart.getCount(); badge.textContent = c; badge.style.display = c > 0 ? 'flex' : 'none'; }
      });
    }

    /* â”€â”€ Buy now â”€â”€ */
    var buyBtn = document.getElementById('buy-now-btn');
    if (buyBtn) {
      buyBtn.addEventListener('click', function () {
        var item = window.buildItem();
        if (!MCDev.cart.has(item.id)) MCDev.cart.add(item);
        location.href = '/dashboard/cart';
      });
    }

    /* â”€â”€ Wishlist â”€â”€ */
    var wishBtn = document.getElementById('add-to-wishlist-btn');
    if (wishBtn) {
      if (MCDev.wishlist.has(productId)) {
        wishBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="var(--grove-400)" stroke="var(--grove-400)" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg> Wishlisted';
        wishBtn.style.borderColor = 'var(--grove-400)';
        wishBtn.style.color = 'var(--grove-400)';
      }
      wishBtn.addEventListener('click', function () {
        var item = window.buildItem();
        if (MCDev.wishlist.has(item.id)) {
          MCDev.wishlist.remove(item.id);
          wishBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg> Wishlist';
          wishBtn.style.borderColor = ''; wishBtn.style.color = '';
          toast('Removed from wishlist');
        } else {
          MCDev.wishlist.add(item);
          wishBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="var(--grove-400)" stroke="var(--grove-400)" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg> Wishlisted';
          wishBtn.style.borderColor = 'var(--grove-400)'; wishBtn.style.color = 'var(--grove-400)';
          toast('Added to wishlist');
        }
      });
    }

    /* â”€â”€ Load product data â”€â”€ */
    MCDev.products.get(productId).then(function (p) {
      if (!p) { document.getElementById('product-title').textContent = 'Product not found'; return; }
      currentProduct = p;

      document.getElementById('product-title').textContent = p.name || 'Untitled';
      document.title = (p.name || 'Product') + ' \u2014 MC Dev';
      var creatorLink = document.getElementById('product-creator');
      if (creatorLink) { creatorLink.textContent = p.creatorName || 'Unknown Creator'; creatorLink.href = '/browse/creator?id=' + (p.creatorId || ''); }

      var ratingEl = document.getElementById('product-rating');
      if (ratingEl) ratingEl.textContent = (p.rating || 0).toFixed(1) + ' (' + (p.reviewCount || 0) + ')';

      var released = p.createdAt && p.createdAt.toDate ? p.createdAt.toDate() : null;
      var updated = p.updatedAt && p.updatedAt.toDate ? p.updatedAt.toDate() : null;
      var relEl = document.getElementById('product-released');
      var updEl = document.getElementById('product-updated');
      if (relEl && released) relEl.textContent = 'Released ' + released.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      if (updEl && updated) updEl.textContent = 'Updated ' + updated.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

      var priceStr = p.price > 0 ? price(p.price) : 'Free';
      var pkgPrice = document.getElementById('pkg-price-full');
      if (pkgPrice) pkgPrice.textContent = priceStr;

      var descEl = document.getElementById('product-description');
      if (descEl && p.description) descEl.innerHTML = '<p>' + esc(p.description).replace(/\n/g, '</p><p>') + '</p>';

      var platEl = document.getElementById('compat-platform');
      if (platEl && p.platforms) platEl.textContent = Array.isArray(p.platforms) ? p.platforms.join(', ') : p.platforms;
      var verEl = document.getElementById('compat-versions');
      if (verEl && p.versions) verEl.textContent = Array.isArray(p.versions) ? p.versions.join(', ') : p.versions;
      var javaEl = document.getElementById('compat-java');
      if (javaEl) javaEl.textContent = p.javaVersion || p.java || '\u2014';

      var detVer = document.getElementById('detail-version');
      if (detVer) detVer.textContent = p.version || '1.0.0';
      var detRel = document.getElementById('detail-released');
      if (detRel && released) detRel.textContent = released.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      var detSize = document.getElementById('detail-filesize');
      if (detSize) detSize.textContent = p.fileSize || '\u2014';
      var detCat = document.getElementById('detail-category');
      if (detCat) { detCat.textContent = p.category || '\u2014'; detCat.href = '/search?category=' + (p.category || ''); }
      var detLicense = document.getElementById('detail-license');
      if (detLicense) {
        var labels = { 'all-rights-reserved': 'All Rights Reserved', 'single-server': 'Single Server', 'multi-server': 'Multi Server', 'source-available': 'Source Available', 'mit': 'Open Source (MIT)' };
        detLicense.innerHTML = '<a href="/license-templates" style="color:var(--grove-400);text-decoration:none">' + esc(labels[p.license] || p.license || '\u2014') + '</a>';
      }
      var detDeps = document.getElementById('detail-deps');
      if (detDeps) detDeps.textContent = (p.dependencies || []).length > 0 ? p.dependencies.join(', ') : 'None';

      var sideCreator = document.getElementById('sidebar-creator-name');
      if (sideCreator) sideCreator.innerHTML = esc(p.creatorName || 'Creator') + ' <span class="tier-tag expert">\u2605 Expert</span>';
      var sideLink = document.querySelector('.creator-sidebar .btn');
      if (sideLink) sideLink.href = '/browse/creator?id=' + (p.creatorId || '');

      /* Gallery */
      var galleryImages = p.images || p.screenshots || p.gallery || [];
      if (galleryImages.length > 0) {
        var galleryMain = document.querySelector('.gallery-main');
        var galleryThumbs = document.querySelector('.gallery-thumbs');
        if (galleryMain && galleryThumbs) {
          galleryMain.innerHTML = '';
          galleryThumbs.innerHTML = '';
          galleryImages.forEach(function (url, idx) {
            var div = document.createElement('div');
            div.className = 'gallery-image' + (idx === 0 ? ' active' : '');
            div.id = 'gal-' + idx;
            div.innerHTML = '<img src="' + esc(url) + '" alt="Screenshot ' + (idx + 1) + '" style="width:100%;height:100%;object-fit:cover;display:block;">';
            galleryMain.appendChild(div);
            var btn = document.createElement('button');
            btn.className = 'thumb' + (idx === 0 ? ' active' : '');
            btn.setAttribute('data-index', idx);
            btn.innerHTML = '<img src="' + esc(url) + '" alt="" style="width:100%;height:100%;object-fit:cover;display:block;">';
            galleryThumbs.appendChild(btn);
          });
          galleryThumbs.querySelectorAll('.thumb').forEach(function (thumb) {
            thumb.addEventListener('click', function () {
              var i = parseInt(thumb.getAttribute('data-index'));
              galleryThumbs.querySelectorAll('.thumb').forEach(function (t) { t.classList.remove('active'); });
              galleryMain.querySelectorAll('.gallery-image').forEach(function (img) { img.classList.remove('active'); });
              thumb.classList.add('active');
              var target = document.getElementById('gal-' + i);
              if (target) target.classList.add('active');
            });
          });
        }
      }

      /* Creator sidebar stats */
      if (p.creatorId) {
        MCDev.products.getByCreator(p.creatorId).then(function (cp) {
          var csStats = document.querySelector('.cs-stats');
          if (!csStats) return;
          var divs = csStats.querySelectorAll('div');
          var total = cp.length;
          var totalDl = cp.reduce(function (s, x) { return s + (x.downloads || 0); }, 0);
          var rated = cp.filter(function (x) { return x.rating > 0; });
          var avg = rated.length > 0 ? (rated.reduce(function (s, x) { return s + x.rating; }, 0) / rated.length).toFixed(1) : '\u2014';
          if (divs[0]) divs[0].innerHTML = '<strong>' + total + '</strong> product' + (total !== 1 ? 's' : '');
          if (divs[1]) divs[1].innerHTML = '<strong>' + avg + '</strong> avg rating';
          if (divs[2]) divs[2].innerHTML = '<strong>' + totalDl + '</strong> total downloads';
        });
      }

      /* Update buildItem with real data */
      window.buildItem = function () {
        return {
          id: p.id, name: p.name || 'Untitled', price: p.price || 0, type: 'plugin',
          creator: p.creatorName || '', image: (galleryImages.length > 0 ? galleryImages[0] : ''),
          href: '/browse/product?id=' + p.id
        };
      };
      window._loadedProduct = p;

      /* â”€â”€ Free product: show Download button instead of Buy/Cart â”€â”€ */
      if (!p.price || p.price === 0) {
        var _cartBtn = document.getElementById('add-to-cart-btn');
        if (_cartBtn) _cartBtn.style.display = 'none';

        var _buyBtn = document.getElementById('buy-now-btn');
        if (_buyBtn) {
          _buyBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;margin-right:6px;"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>Download \u2014 Free';
          // Remove old listeners by cloning
          var _newBtn = _buyBtn.cloneNode(true);
          _buyBtn.parentNode.replaceChild(_newBtn, _buyBtn);
          _newBtn.addEventListener('click', function () {
            if (!MCDev.auth.isLoggedIn()) {
              window.location.href = '/auth/signin';
              return;
            }
            var item = window.buildItem();
            item.downloadUrl = currentProduct.downloadUrl || currentProduct.fileUrl || '';
            item.image = currentProduct.thumbnail || (currentProduct.images && currentProduct.images.length > 0 ? currentProduct.images[0] : '') || currentProduct.image || '';
            MCDev.library.add(item);
            // Increment download count in Firestore
            if (MCDev.products.update) {
              MCDev.products.update(currentProduct.id, {
                downloads: firebase.firestore.FieldValue.increment(1)
              }).catch(function (e) { console.warn('Download increment failed:', e.message); });
            }
            toast('Added to library!');
            if (item.downloadUrl) {
              window.open(item.downloadUrl, '_blank');
            } else {
              toast('No download file available yet. Check back later.');
            }
          });
        }
      }

      /* Reviews */
      return MCDev.reviews.getForProduct(productId);
    }).then(function (reviews) {
      if (!reviews || !reviews.length) return;
      var reviewList = document.getElementById('review-list');
      if (!reviewList) return;
      reviewList.innerHTML = reviews.map(function (r) {
        var stars = '';
        for (var i = 0; i < 5; i++) stars += i < r.rating ? '\u2605' : '\u2606';
        var date = r.createdAt && r.createdAt.toDate ? r.createdAt.toDate().toLocaleDateString() : '';
        return '<div class="review-card" style="padding:16px;background:var(--bg-card);border:1px solid var(--border);border-radius:10px;margin-bottom:12px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
          '<strong style="font-size:0.85rem;">' + esc(r.reviewerName || 'Anonymous') + '</strong>' +
          '<span style="font-size:0.75rem;color:var(--text-3);">' + date + '</span></div>' +
          '<div style="color:var(--grove-400);font-size:0.85rem;margin-bottom:6px;">' + stars + '</div>' +
          '<p style="font-size:0.82rem;color:var(--text-2);line-height:1.5;">' + esc(r.text || '') + '</p></div>';
      }).join('');
    }).then(function () {
      if (!currentProduct || !currentProduct.creatorId) return;
      MCDev.products.getByCreator(currentProduct.creatorId).then(function (products) {
        var others = products.filter(function (p) { return p.id !== productId; });
        if (!others.length) return;
        var grid = document.getElementById('more-by-grid');
        if (!grid) return;
        var seeAll = document.querySelector('#more-by .see-all');
        if (seeAll) seeAll.href = '/browse/creator?id=' + currentProduct.creatorId;
        grid.innerHTML = others.slice(0, 4).map(function (p) {
          var pr = p.price ? price(p.price) : 'Free';
          return '<a href="/browse/product?id=' + p.id + '" class="product-card-sm" style="display:block;background:var(--bg-card);border:1px solid var(--border);border-radius:10px;padding:16px;text-decoration:none;">' +
            '<div style="font-weight:600;font-size:0.85rem;color:var(--text-1);margin-bottom:4px;">' + esc(p.name) + '</div>' +
            '<div style="font-size:0.78rem;color:var(--text-3);margin-bottom:8px;">' + esc(p.category || '') + '</div>' +
            '<div style="font-size:0.85rem;font-weight:700;color:var(--grove-400);">' + pr + '</div></a>';
        }).join('');
      });
    }).catch(function (err) { console.error('Product load error:', err); });

    /* Report */
    window.reportListing = function (e) {
      e.preventDefault();
      if (!MCDev.auth.isLoggedIn()) { alert('Please sign in to report a listing.'); return; }
      var reason = prompt('Why are you reporting this listing?');
      if (!reason || !reason.trim()) return;
      var p = window._loadedProduct || {};
      MCDev._fbDb.collection('reports').add({
        listingId: p.id || productId, listingType: 'product', listingName: p.name || '',
        reason: reason.trim(), reporterId: MCDev.auth.getUser().uid || '',
        reporterName: MCDev.auth.getUser().name || '',
        createdAt: firebase.firestore.FieldValue.serverTimestamp(), status: 'pending'
      }).then(function () {
        var btn = document.getElementById('report-btn');
        btn.textContent = '\u2713 Report submitted'; btn.style.pointerEvents = 'none'; btn.style.color = 'var(--text-3)';
      }).catch(function (err) { alert('Error: ' + err.message); });
    };
  }

  /* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
     SERVICE PAGE
     â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
  function initService() {
    var serviceId = qp('id');
    var titleEl = document.querySelector('.svc-info h1');
    var shortDesc = document.querySelector('.svc-short-desc');
    if (titleEl) titleEl.textContent = 'Loading\u2026';
    if (!serviceId) { if (titleEl) titleEl.textContent = 'Service not found'; return; }

    MCDev.services.get(serviceId).then(function (svc) {
      if (!svc) { if (titleEl) titleEl.textContent = 'Service not found'; return; }

      document.title = (svc.name || 'Service') + ' \u2014 MC Dev';
      if (titleEl) titleEl.textContent = svc.name || 'Untitled Service';
      if (shortDesc) shortDesc.textContent = svc.shortDescription || svc.description || '';
      var longDesc = document.querySelector('.service-desc p');
      if (longDesc) longDesc.textContent = svc.description || svc.shortDescription || '';
      var breadcrumbLast = document.querySelector('.breadcrumb .container span:last-child');
      if (breadcrumbLast) breadcrumbLast.textContent = svc.name || '';

      var creatorName = document.querySelector('.sh-creator-name');
      if (creatorName) { creatorName.textContent = svc.creatorName || 'Creator'; creatorName.href = '/browse/creator?id=' + (svc.creatorId || ''); }
      if (svc.creatorAvatar) {
        var avatar = document.querySelector('.sh-avatar');
        if (avatar) avatar.style.background = 'url(' + svc.creatorAvatar + ') center/cover';
      }

      /* Message button */
      var msgBtn = document.querySelector('.svc-msg-btn');
      if (msgBtn && svc.creatorId) {
        msgBtn.addEventListener('click', function (e) { e.preventDefault(); if (window.openChatWith) openChatWith(svc.creatorId, svc.creatorName || ''); });
      }

      /* Rating & meta */
      var ratingEl = document.querySelector('.sqm-rating');
      if (ratingEl) ratingEl.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="#8FC740" stroke="none"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg> ' + (svc.rating > 0 ? svc.rating.toFixed(1) : '\u2014');
      var quickMeta = document.querySelector('.svc-quick-meta');
      if (quickMeta) {
        var spans = quickMeta.querySelectorAll('span');
        if (spans[1]) spans[1].textContent = (svc.completedOrders || 0) + ' completed';
        if (spans[2]) spans[2].textContent = svc.reviewCount > 0 ? svc.reviewCount + ' review' + (svc.reviewCount !== 1 ? 's' : '') : '\u2014';
      }

      /* Packages */
      var packages = svc.packages || svc.pricing || {};
      var tierKeys = ['basic', 'standard', 'premium'];
      var pkgLabels = document.querySelectorAll('.svc-pkg');
      pkgLabels.forEach(function (label, i) {
        var pkg = packages[tierKeys[i]] || {};
        var priceEl = label.querySelector('.svc-pkg-price');
        var noteEl = label.querySelector('.svc-pkg-note');
        var nameEl = label.querySelector('.svc-pkg-name');
        var p = pkg.price !== undefined ? pkg.price : null;
        if (priceEl) priceEl.textContent = p !== null ? (p > 0 ? price(p) : 'Free') : '\u2014';
        if (noteEl) noteEl.textContent = pkg.description || pkg.note || '';
        if (nameEl && pkg.name) nameEl.textContent = pkg.name;
      });

      /* Gallery */
      if (svc.images && svc.images.length > 0) {
        var mainGallery = document.querySelector('.sg-main');
        var thumbs = document.querySelector('.sg-thumbs');
        if (mainGallery && thumbs) {
          mainGallery.innerHTML = ''; thumbs.innerHTML = '';
          svc.images.forEach(function (url, idx) {
            var div = document.createElement('div');
            div.className = 'sg-image' + (idx === 0 ? ' active' : '');
            div.innerHTML = '<img src="' + esc(url) + '" alt="Screenshot ' + (idx + 1) + '" style="width:100%;height:100%;object-fit:cover;display:block;">';
            mainGallery.appendChild(div);
            var btn = document.createElement('button');
            btn.className = 'sg-thumb' + (idx === 0 ? ' active' : '');
            btn.innerHTML = '<img src="' + esc(url) + '" alt="" style="width:100%;height:100%;object-fit:cover;display:block;">';
            btn.setAttribute('data-index', idx);
            thumbs.appendChild(btn);
          });
        }
      }

      var buyBtn = document.querySelector('.svc-buy-btn');
      if (buyBtn) buyBtn.href = '/request-quote?service=' + serviceId;

      return MCDev.reviews.getForService(serviceId);
    }).then(function (revs) {
      var reviewList = document.querySelector('.review-list');
      if (!revs || !revs.length || !reviewList) return;
      reviewList.style = ''; reviewList.innerHTML = '';
      revs.forEach(function (r) {
        var card = document.createElement('div');
        card.className = 'review-card';
        card.style.cssText = 'padding:1.25rem;border:1px solid var(--border);border-radius:12px;margin-bottom:.75rem;';
        card.innerHTML = '<div style="display:flex;align-items:center;gap:.75rem;">' +
          '<div style="width:36px;height:36px;border-radius:50%;background:var(--grove-500);flex-shrink:0;"></div>' +
          '<div><strong style="font-size:.85rem;">' + esc(r.reviewerName || 'Anonymous') + '</strong>' +
          '<span style="font-size:.8rem;color:var(--text-3);display:block;">' + timeAgo(r.createdAt) + '</span></div>' +
          '<div style="margin-left:auto;">' + starsHtml(r.rating) + '</div></div>' +
          '<p style="margin:.75rem 0 0;font-size:.9rem;color:var(--text-2);line-height:1.55;">' + esc(r.comment || r.text || r.body || '') + '</p>';
        reviewList.appendChild(card);
      });
    }).catch(function (err) {
      console.error('Service load error:', err);
      if (titleEl) titleEl.textContent = 'Error loading service';
    });
  }

  /* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
     CREATOR PAGE
     â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
  function initCreator() {
    var creatorId = qp('id');
    var nameEl = document.querySelector('.cp-name-row h1');
    var bioEl = document.querySelector('.cp-bio');
    if (nameEl) nameEl.textContent = 'Loading\u2026';
    if (!creatorId) { if (nameEl) nameEl.textContent = 'Creator not found'; return; }

    var avatarEl = document.querySelector('.cp-avatar');
    var metaEl = document.querySelector('.cp-meta span');
    var statsInline = document.querySelector('.cp-stats-inline');
    var tierTag = document.querySelector('.cp-name-row .tier-tag');
    var bannerEl = document.querySelector('.creator-banner');
    var productPanel = document.getElementById('panel-products');
    var servicePanel = document.getElementById('panel-services');
    var reviewPanel = document.getElementById('panel-reviews');
    var storeGrid = productPanel ? productPanel.querySelector('.store-grid') : null;
    var serviceList = servicePanel ? servicePanel.querySelector('.service-list') : null;
    var productCount = productPanel ? productPanel.querySelector('.panel-count') : null;
    var serviceCount = servicePanel ? servicePanel.querySelector('.panel-count') : null;
    var msgBtn = document.querySelector('.cp-actions .btn-outline');

    var profilePromise = MCDev._fbDb.collection('users').doc(creatorId).get().then(function (doc) {
      if (!doc.exists) { if (nameEl) nameEl.textContent = 'Creator not found'; return null; }
      var user = doc.data(); user.id = doc.id;
      document.title = (user.name || 'Creator') + ' \u2014 MC Dev';
      if (nameEl) nameEl.textContent = user.name || 'Unknown Creator';
      if (bioEl) bioEl.textContent = user.bio || user.tagline || '';
      if (metaEl) {
        var d = user.createdAt && user.createdAt.toDate ? user.createdAt.toDate() : null;
        metaEl.textContent = d ? 'Joined ' + d.toLocaleDateString('en-US', { year: 'numeric', month: 'short' }) : '\u2014';
      }
      if (user.avatar && avatarEl) avatarEl.innerHTML = '<img src="' + esc(user.avatar) + '" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block;">';
      if (user.banner && bannerEl) bannerEl.innerHTML = '<img src="' + esc(user.banner) + '" alt="" style="width:100%;height:100%;object-fit:cover;display:block;position:absolute;top:0;left:0;">';
      if (tierTag && user.tier) {
        tierTag.className = 'tier-tag ' + user.tier.toLowerCase();
        tierTag.innerHTML = '<svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg> ' + esc(user.tier.charAt(0).toUpperCase() + user.tier.slice(1));
      }
      if (msgBtn && user.name) {
        msgBtn.addEventListener('click', function (e) { e.preventDefault(); if (window.openChatWith) openChatWith(creatorId, user.name || ''); });
      }
      var bookBtn = document.getElementById('book-btn');
      if (bookBtn) { bookBtn.href = '/calendar?creator=' + encodeURIComponent(creatorId); if (user.calendarSlots && user.calendarSlots.length > 0) bookBtn.style.display = ''; }
      var quoteBtn = document.getElementById('quote-btn');
      if (quoteBtn) quoteBtn.href = '/request-quote?creator=' + encodeURIComponent(creatorId);

      /* About panel */
      var hasAbout = false;
      if (user.availability) {
        var ab = document.getElementById('about-availability');
        var badge = document.getElementById('avail-badge');
        if (ab && badge) {
          ab.style.display = '';
          var isAvail = user.availability === 'Available Now' || user.availability === 'available';
          badge.style.background = isAvail ? 'rgba(26,128,73,0.15)' : 'rgba(239,68,68,0.15)';
          badge.style.color = isAvail ? 'var(--grove-400)' : '#ef4444';
          badge.innerHTML = '<span style="width:8px;height:8px;border-radius:50%;background:currentColor;display:inline-block"></span> ' + esc(user.availability);
          hasAbout = true;
        }
      }
      if (user.skills && user.skills.length) {
        var sw = document.getElementById('about-skills'), st = document.getElementById('skills-tags');
        if (sw && st) { sw.style.display = ''; st.innerHTML = user.skills.map(function (s) { return '<span style="padding:4px 12px;border-radius:100px;font-size:0.72rem;font-weight:500;background:var(--bg-3);color:var(--text-2);border:1px solid var(--border)">' + esc(s) + '</span>'; }).join(''); hasAbout = true; }
      }
      if (user.extendedBio || user.bio) {
        var bw = document.getElementById('about-bio'), bt = document.getElementById('bio-text');
        if (bw && bt) { bw.style.display = ''; bt.textContent = user.extendedBio || user.bio; hasAbout = true; }
      }
      if (hasAbout) { var emp = document.getElementById('about-empty'); if (emp) emp.style.display = 'none'; }
      return user;
    });

    var productsPromise = MCDev.products.getByCreator(creatorId);
    var servicesPromise = MCDev.services.getByCreator(creatorId);

    Promise.all([profilePromise, productsPromise, servicesPromise]).then(function (res) {
      var user = res[0], products = res[1] || [], services = res[2] || [];
      if (!user) return;

      if (statsInline) {
        var totalDl = products.reduce(function (s, p) { return s + (p.downloads || 0); }, 0);
        var rated = products.filter(function (p) { return p.rating > 0; });
        var avg = rated.length > 0 ? (rated.reduce(function (s, p) { return s + p.rating; }, 0) / rated.length).toFixed(1) : '\u2014';
        var spans = statsInline.querySelectorAll('span');
        if (spans[0]) spans[0].innerHTML = '<strong>' + products.length + '</strong> product' + (products.length !== 1 ? 's' : '');
        if (spans[1]) spans[1].innerHTML = '<strong>' + totalDl + '</strong> download' + (totalDl !== 1 ? 's' : '');
        if (spans[2]) spans[2].innerHTML = '<strong>' + (user.followers || 0) + '</strong> follower' + ((user.followers || 0) !== 1 ? 's' : '');
        if (spans[3]) spans[3].innerHTML = '<strong>' + avg + '</strong> avg rating';
      }

      if (storeGrid && products.length > 0) {
        storeGrid.style = ''; storeGrid.innerHTML = '';
        products.forEach(function (p) {
          var card = document.createElement('a');
          card.href = '/browse/product?id=' + p.id; card.className = 'product-card';
          var thumbUrl = p.thumbnail || (p.images && p.images.length > 0 ? p.images[0] : '') || p.image || '';
          var thumbStyle = thumbUrl
            ? 'background-image:url(' + thumbUrl + ');background-size:cover;background-position:center;'
            : 'background:linear-gradient(135deg,var(--grove-800),var(--bg-3));';
          var priceStr = (!p.price || p.price === 0) ? '<span style="color:var(--grove-400)">Free</span>' : price(p.price);
          card.innerHTML = '<div class="pc-thumb" style="' + thumbStyle + '"></div>' +
            '<div class="pc-body"><h3 class="pc-name">' + esc(p.name || 'Untitled') + '</h3>' +
            '<span class="pc-creator">' + esc(p.creatorName || user.name || '') + '</span></div>' +
            '<div class="pc-footer"><span class="pc-price">' + priceStr + '</span>' +
            '<span class="pc-stat">' + starsHtml(p.rating) + '</span></div>';
          storeGrid.appendChild(card);
        });
        if (productCount) productCount.textContent = products.length + ' product' + (products.length !== 1 ? 's' : '');
      }

      if (serviceList && services.length > 0) {
        serviceList.style = ''; serviceList.innerHTML = '';
        services.forEach(function (s) {
          var card = document.createElement('a');
          card.href = '/browse/service?id=' + s.id; card.className = 'service-card';
          var sp = 'â€”';
          if (s.packages && s.packages.basic && s.packages.basic.price !== undefined) sp = 'From ' + price(s.packages.basic.price);
          else if (s.startingPrice) sp = 'From ' + price(s.startingPrice);
          var desc = esc(s.description || '');
          if (desc.length > 140) desc = desc.substring(0, 137) + '\u2026';
          card.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:20px;">' +
            '<div style="flex:1;min-width:0;">' +
            '<h3 style="font-family:var(--display);font-size:1rem;font-weight:700;margin:0 0 6px;">' + esc(s.name || 'Untitled') + '</h3>' +
            '<p style="font-size:0.82rem;color:var(--text-2);line-height:1.5;margin:0 0 10px;">' + desc + '</p>' +
            '<div style="display:flex;gap:6px;align-items:center;font-size:0.72rem;color:var(--text-3);">' +
            (s.category ? '<span style="background:var(--bg-3);padding:2px 8px;border-radius:4px;">' + esc(s.category) + '</span>' : '') +
            '<span>' + starsHtml(s.rating) + '</span>' +
            '</div></div>' +
            '<div style="text-align:right;flex-shrink:0;">' +
            '<span style="font-family:var(--mono);font-size:0.62rem;text-transform:uppercase;letter-spacing:0.06em;color:var(--text-3);display:block;margin-bottom:2px;">Starting at</span>' +
            '<span style="font-family:var(--display);font-size:1.2rem;font-weight:800;">' + sp + '</span>' +
            '</div></div>';
          serviceList.appendChild(card);
        });
        if (serviceCount) serviceCount.textContent = services.length + ' service' + (services.length !== 1 ? 's' : '');
      }

      /* Tab switching */
      var tabs = document.querySelectorAll('.tab');
      var panels = document.querySelectorAll('.tab-panel');
      tabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
          tabs.forEach(function (t) { t.classList.remove('active'); });
          panels.forEach(function (p) { p.classList.remove('active'); });
          tab.classList.add('active');
          var target = document.getElementById('panel-' + tab.getAttribute('data-tab'));
          if (target) target.classList.add('active');
        });
      });
    }).catch(function (err) {
      console.error('Creator load error:', err);
      if (nameEl) nameEl.textContent = 'Error loading creator';
    });
  }

  /* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
     MODEL PAGE
     â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
  function initModel() {
    var modelId = qp('id');
    if (!modelId) {
      var loading = document.getElementById('model-loading');
      var notfound = document.getElementById('model-404');
      if (loading) loading.style.display = 'none';
      if (notfound) notfound.style.display = '';
      return;
    }

    /* Lightbox */
    window.openLightbox = function (src) {
      var lb = document.getElementById('lightbox'), img = document.getElementById('lightbox-img');
      if (lb && img) { img.src = src; lb.classList.add('active'); document.body.style.overflow = 'hidden'; }
    };
    window.closeLightbox = function () {
      var lb = document.getElementById('lightbox');
      if (lb) { lb.classList.remove('active'); document.body.style.overflow = ''; }
    };
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') window.closeLightbox(); });

    var loadedModel = null;
    MCDev.models.get(modelId).then(function (model) {
      if (!model) {
        document.getElementById('model-loading').style.display = 'none';
        document.getElementById('model-404').style.display = '';
        return;
      }
      loadedModel = model; window._loadedModel = model;
      document.getElementById('model-loading').style.display = 'none';
      document.getElementById('model-content').style.display = '';

      document.getElementById('model-title').textContent = model.name || 'Untitled Model';
      var bcName = document.getElementById('breadcrumb-name');
      if (bcName) bcName.textContent = model.name || 'Model';
      document.title = (model.name || 'Model') + ' \u2014 MC Dev';

      var creatorLink = document.getElementById('model-creator');
      if (creatorLink) { creatorLink.textContent = model.creatorName || 'Unknown Creator'; creatorLink.href = '/browse/creator?id=' + (model.creatorId || ''); }

      var dlEl = document.getElementById('model-downloads');
      if (dlEl) dlEl.textContent = formatNum(model.downloads);

      /* Badges */
      var badgesEl = document.getElementById('model-badges');
      if (badgesEl) {
        var bh = '';
        (model.compatibility || []).forEach(function (c) {
          var cl = c.toLowerCase();
          if (cl === 'modelengine' || cl === 'model engine') bh += '<span class="badge badge-me">ModelEngine</span>';
          else if (cl === 'itemsadder' || cl === 'items adder') bh += '<span class="badge badge-ia">ItemsAdder</span>';
          else if (cl === 'nexo') bh += '<span class="badge badge-nexo">Nexo</span>';
        });
        if (model.category) bh += '<span class="badge badge-cat">' + esc(model.category) + '</span>';
        badgesEl.innerHTML = bh;
      }

      /* Price */
      var priceEl = document.getElementById('model-price');
      if (priceEl) {
        priceEl.textContent = price(model.price);
        priceEl.classList.toggle('free', !(model.price > 0));
      }

      /* Description */
      var descEl = document.getElementById('model-description');
      if (descEl && model.description) descEl.innerHTML = '<p>' + esc(model.description).replace(/\n/g, '</p><p>') + '</p>';

      /* Sidebar details */
      var df = document.getElementById('detail-format');
      if (df) df.textContent = model.format || 'Blockbench (.bbmodel)';
      var dp = document.getElementById('detail-polycount');
      if (dp) dp.textContent = model.polyCount ? formatNum(model.polyCount) : '\u2014';
      var dt = document.getElementById('detail-texres');
      if (dt) dt.textContent = model.textureRes || '\u2014';
      var dc = document.getElementById('detail-category');
      if (dc) { dc.textContent = model.category || '\u2014'; if (model.category) dc.href = '/browse/models?category=' + encodeURIComponent(model.category); }
      var dd = document.getElementById('detail-downloads');
      if (dd) dd.textContent = formatNum(model.downloads);
      var dpub = document.getElementById('detail-published');
      if (dpub) { var cr = model.createdAt && model.createdAt.toDate ? model.createdAt.toDate() : null; if (cr) dpub.textContent = formatDate(model.createdAt); }

      var sn = document.getElementById('sidebar-creator-name');
      if (sn) sn.textContent = model.creatorName || 'Creator';
      var ca = document.getElementById('creator-avatar');
      if (ca && model.creatorName) ca.textContent = model.creatorName.charAt(0).toUpperCase();
      var sl = document.getElementById('creator-storefront-link');
      if (sl) sl.href = '/browse/creator?id=' + (model.creatorId || '');

      /* Screenshots */
      var ss = model.screenshots || [];
      if (ss.length > 0) {
        var sec = document.getElementById('screenshots-section'), grid = document.getElementById('screenshots-grid');
        if (sec && grid) {
          sec.style.display = '';
          grid.innerHTML = ss.map(function (url, i) {
            return '<div class="screenshot-item" onclick="openLightbox(\'' + esc(url) + '\')"><img src="' + esc(url) + '" alt="Screenshot ' + (i + 1) + '" loading="lazy"></div>';
          }).join('');
        }
      }
    }).catch(function (err) {
      console.error('Model load error:', err);
      document.getElementById('model-loading').style.display = 'none';
      document.getElementById('model-404').style.display = '';
    });

    /* Download button */
    var dlBtn = document.getElementById('download-btn');
    if (dlBtn) {
      dlBtn.addEventListener('click', function () {
        if (!window._loadedModel) return;
        var m = window._loadedModel;
        if (m.price > 0) {
          MCDev.cart.add({ id: m.id, name: m.name || 'Model', price: m.price, type: 'model', creator: m.creatorName || '', image: '', href: '/browse/model?id=' + m.id });
          toast('Added to cart');
        } else {
          if (MCDev.models.incrementDownloads) MCDev.models.incrementDownloads(modelId);
          if (m.fileUrl) {
            var a = document.createElement('a'); a.href = m.fileUrl; a.download = (m.name || 'model') + '.bbmodel'; a.target = '_blank';
            document.body.appendChild(a); a.click(); document.body.removeChild(a);
          }
          toast('Download started');
        }
      });
    }

    /* Report */
    window.reportListing = function (e) {
      e.preventDefault();
      if (!MCDev.auth.isLoggedIn()) { alert('Please sign in to report a listing.'); return; }
      var reason = prompt('Why are you reporting this listing?');
      if (!reason || !reason.trim()) return;
      var m = window._loadedModel || {};
      MCDev._fbDb.collection('reports').add({
        listingId: m.id || modelId, listingType: 'model', listingName: m.name || '',
        reason: reason.trim(), reporterId: MCDev.auth.getUser().uid || '',
        reporterName: MCDev.auth.getUser().name || '',
        createdAt: firebase.firestore.FieldValue.serverTimestamp(), status: 'pending'
      }).then(function () {
        var btn = document.getElementById('report-btn');
        btn.textContent = '\u2713 Report submitted'; btn.style.pointerEvents = 'none'; btn.style.color = 'var(--text-3)';
      }).catch(function (err) { alert('Error: ' + err.message); });
    };
  }

  /* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
     MIX PAGE
     â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
  function initMix() {
    var mixId = qp('id');
    if (!mixId) {
      var l = document.getElementById('mix-loading'); if (l) l.style.display = 'none';
      var f = document.getElementById('mix-404'); if (f) f.style.display = 'block';
      return;
    }

    var currentMix = null, allMods = [];

    MCDev._fbDb.collection('mixes').doc(mixId).get().then(function (doc) {
      var l = document.getElementById('mix-loading'); if (l) l.style.display = 'none';
      if (!doc.exists) { var f = document.getElementById('mix-404'); if (f) f.style.display = 'block'; return; }
      var mix = doc.data(); mix.id = doc.id;
      currentMix = mix; allMods = mix.mods || [];
      var page = document.getElementById('mix-page'); if (page) page.style.display = 'block';

      var name = mix.name || 'Untitled Mix';
      document.getElementById('mix-title').textContent = name;
      var bcName = document.getElementById('bc-name'); if (bcName) bcName.textContent = name;
      document.title = name + ' \u2014 MC Dev';

      var cl = document.getElementById('mix-creator-link');
      var cn = document.getElementById('mix-creator-name');
      var ca = document.getElementById('mix-creator-avatar');
      var cName = mix.creatorName || 'Unknown';
      if (cn) cn.textContent = cName;
      if (ca) ca.textContent = cName.charAt(0).toUpperCase();
      if (cl && mix.creatorId) cl.href = '/browse/creator?id=' + encodeURIComponent(mix.creatorId);

      var dl = document.getElementById('mix-downloads'); if (dl) dl.textContent = formatShort(mix.downloads);
      var cr = document.getElementById('mix-created'); if (cr) cr.textContent = 'Created ' + formatDate(mix.createdAt);

      var loader = mix.loader || mix.modLoader || '\u2014';
      var mcVer = mix.mcVersion || '\u2014';
      document.getElementById('compat-loader').textContent = loader;
      document.getElementById('compat-version').textContent = mcVer;
      document.getElementById('compat-modcount').textContent = allMods.length;

      var descEl = document.getElementById('mix-description');
      if (descEl && mix.description) descEl.innerHTML = '<p>' + esc(mix.description).replace(/\n/g, '</p><p>') + '</p>';

      document.getElementById('detail-loader').textContent = loader;
      document.getElementById('detail-version').textContent = mcVer;
      document.getElementById('detail-modcount').textContent = allMods.length;
      document.getElementById('detail-filesize').textContent = mix.fileSize || '\u2014';
      document.getElementById('detail-downloads').textContent = formatShort(mix.downloads);
      document.getElementById('detail-created').textContent = formatDate(mix.createdAt);

      renderModList('');
    }).catch(function () {
      var l = document.getElementById('mix-loading'); if (l) l.style.display = 'none';
      var f = document.getElementById('mix-404'); if (f) f.style.display = 'block';
    });

    function renderModList(query) {
      var table = document.getElementById('mod-table');
      var countEl = document.getElementById('mod-count');
      var q = (query || '').toLowerCase().trim();
      var loader = currentMix ? (currentMix.loader || currentMix.modLoader || '') : '';
      var filtered = allMods.filter(function (mod) { return !q || (mod.name || '').toLowerCase().indexOf(q) !== -1; });
      countEl.textContent = filtered.length + ' mod' + (filtered.length !== 1 ? 's' : '') + (q ? ' matching "' + query.trim() + '"' : '');

      var html = '<div class="mod-table-head"><span>Name</span><span>Description</span><span>Version</span><span>Loader</span></div>';
      if (!filtered.length) {
        html += '<div class="mod-empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg><p>' +
          (q ? 'No mods matching "' + esc(q) + '"' : 'No mods in this mix.') + '</p></div>';
      } else {
        filtered.forEach(function (mod) {
          var ml = esc(mod.loader || loader || '\u2014');
          html += '<div class="mod-row"><div class="mod-name">' + esc(mod.name || 'Unknown Mod') + '</div>' +
            '<div class="mod-desc-snippet">' + esc(mod.description || 'No description') + '</div>' +
            '<div><span class="mod-version">' + esc(mod.version || '\u2014') + '</span></div>' +
            '<div><span class="mod-loader-badge ' + ml.toLowerCase().replace(/[^a-z]/g, '') + '">' + ml + '</span></div></div>';
        });
      }
      table.innerHTML = html;
    }

    var modSearchInput = document.getElementById('mod-search');
    if (modSearchInput) modSearchInput.addEventListener('input', function () { renderModList(this.value); });

    /* Download */
    var dlBtn = document.getElementById('download-btn');
    if (dlBtn) {
      dlBtn.addEventListener('click', function () {
        if (!currentMix) return;
        MCDev._fbDb.collection('mixes').doc(mixId).update({ downloads: firebase.firestore.FieldValue.increment(1) }).catch(function () {});
        if (currentMix.downloadUrl) { window.open(currentMix.downloadUrl, '_blank'); }
        else {
          var manifest = { name: currentMix.name, loader: currentMix.loader || currentMix.modLoader, mcVersion: currentMix.mcVersion, mods: allMods.map(function (m) { return { name: m.name, id: m.id, version: m.version }; }) };
          var blob = new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' });
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a'); a.href = url; a.download = (currentMix.name || 'mix').replace(/[^a-zA-Z0-9_-]/g, '_') + '.json';
          document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
        }
        toast('Download started');
      });
    }

    /* Share */
    var shareBtn = document.getElementById('share-btn');
    if (shareBtn) {
      shareBtn.addEventListener('click', function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(location.href).then(function () { toast('Link copied to clipboard'); }).catch(function () { prompt('Copy this link:', location.href); });
        } else { prompt('Copy this link:', location.href); }
      });
    }

    /* Report */
    window.reportMix = function (e) {
      e.preventDefault();
      if (!MCDev.auth.isLoggedIn()) { alert('Please sign in to report a listing.'); return; }
      var reason = prompt('Why are you reporting this mix?');
      if (!reason || !reason.trim()) return;
      var user = MCDev.auth.getUser() || {};
      MCDev._fbDb.collection('reports').add({
        listingId: mixId, listingType: 'mix', listingName: currentMix ? currentMix.name : '',
        reason: reason.trim(), reporterId: user.uid || '', reporterName: user.name || '',
        createdAt: firebase.firestore.FieldValue.serverTimestamp(), status: 'pending'
      }).then(function () {
        var btn = document.getElementById('report-btn');
        btn.textContent = '\u2713 Report submitted'; btn.style.pointerEvents = 'none'; btn.style.color = 'var(--text-3)';
        toast('Report submitted \u2014 thank you');
      }).catch(function (err) { alert('Error: ' + err.message); });
    };
  }

  /* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
     MIXES LISTING PAGE
     â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
  function initMixes() {
    var allMixes = [], activeLoader = '';

    /* Creator action button */
    setTimeout(function () {
      if (MCDev.auth.isCreator()) {
        var actions = document.getElementById('hero-actions');
        if (actions) actions.innerHTML = '<a href="/create/mix" class="btn btn-primary">Create a Mix</a>' + actions.innerHTML;
      }
    }, 400);

    MCDev.mixes.getRecent(100).then(function (mixes) {
      allMixes = mixes; renderMixes();
    }).catch(function () { renderMixes(); });

    var loaderPills = document.getElementById('loader-pills');
    if (loaderPills) loaderPills.addEventListener('click', function (e) {
      var pill = e.target.closest('.filter-pill');
      if (!pill) return;
      this.querySelectorAll('.filter-pill').forEach(function (p) { p.classList.remove('active'); });
      pill.classList.add('active');
      activeLoader = pill.dataset.loader || '';
      renderMixes();
    });
    var vf = document.getElementById('version-filter'); if (vf) vf.addEventListener('change', function () { renderMixes(); });
    var cf = document.getElementById('category-filter'); if (cf) cf.addEventListener('change', function () { renderMixes(); });
    var ms = document.getElementById('mix-search'); if (ms) ms.addEventListener('input', function () { renderMixes(); });

    function renderMixes() {
      var grid = document.getElementById('mix-grid');
      var ver = (document.getElementById('version-filter') || {}).value || '';
      var cat = (document.getElementById('category-filter') || {}).value || '';
      var q = (document.getElementById('mix-search') || {}).value || '';
      q = q.toLowerCase().trim();

      var filtered = allMixes.filter(function (m) {
        if (activeLoader && (m.modLoader || '').toLowerCase() !== activeLoader) return false;
        if (ver && (m.mcVersion || '') !== ver) return false;
        if (cat && (m.category || '') !== cat) return false;
        if (q) {
          var n = (m.name || '').toLowerCase(), d = (m.description || '').toLowerCase();
          if (n.indexOf(q) === -1 && d.indexOf(q) === -1) return false;
        }
        return true;
      });

      if (!filtered.length) {
        grid.innerHTML = '<div class="empty-state"><svg class="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg><p class="empty-title">No mixes yet</p><p class="empty-desc">Be the first to create a Mix.</p></div>';
        return;
      }
      grid.innerHTML = filtered.map(function (m) {
        var href = '/browse/mix?id=' + encodeURIComponent(m.id);
        var cHref = m.creatorId ? '/browse/creator?id=' + encodeURIComponent(m.creatorId) : '#';
        return '<a href="' + href + '" class="mix-card"><div class="mix-thumb"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>' +
          '<div class="mix-badges"><span class="mix-badge loader">' + esc(m.modLoader || 'Fabric') + '</span>' +
          (m.mcVersion ? '<span class="mix-badge version">' + esc(m.mcVersion) + '</span>' : '') + '</div></div>' +
          '<div class="mix-body"><div class="mix-name">' + esc(m.name || 'Untitled Mix') + '</div>' +
          '<div class="mix-meta"><span>' + ((m.mods && m.mods.length) || 0) + ' mods</span><span>' + (m.downloads || 0) + ' downloads</span></div>' +
          '<div class="mix-creator">by <span style="color:var(--grove-400)">' + esc(m.creatorName || 'Unknown') + '</span></div></div></a>';
      }).join('');
    }
  }

  /* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
     MODELS LISTING PAGE
     â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
  function initModels() {
    var allModels = [], activePlugin = '', activeCat = '';

    setTimeout(function () {
      if (MCDev.auth.isCreator()) {
        var a = document.getElementById('hero-actions');
        if (a) a.innerHTML = '<a href="/create/model" class="btn btn-primary" style="background:#7c3aed;border-color:#7c3aed">Upload a Model</a>' + a.innerHTML;
      }
    }, 400);

    MCDev.models.getRecent(100).then(function (models) {
      allModels = models; renderModels();
    }).catch(function () { renderModels(); });

    var pp = document.getElementById('plugin-pills');
    if (pp) pp.addEventListener('click', function (e) {
      var pill = e.target.closest('.filter-pill');
      if (!pill) return;
      this.querySelectorAll('.filter-pill').forEach(function (p) { p.classList.remove('active'); });
      pill.classList.add('active');
      activePlugin = pill.dataset.plugin || '';
      renderModels();
    });
    var cp = document.getElementById('cat-pills');
    if (cp) cp.addEventListener('click', function (e) {
      var pill = e.target.closest('.filter-pill');
      if (!pill) return;
      this.querySelectorAll('.filter-pill').forEach(function (p) { p.classList.remove('active'); });
      pill.classList.add('active');
      activeCat = pill.dataset.cat || '';
      renderModels();
    });
    var ms = document.getElementById('mdl-search'); if (ms) ms.addEventListener('input', function () { renderModels(); });

    function renderModels() {
      var grid = document.getElementById('mdl-grid');
      var q = ((document.getElementById('mdl-search') || {}).value || '').toLowerCase().trim();
      var filtered = allModels.filter(function (m) {
        if (activePlugin) {
          var targets = (m.compatibility || []).map(function (t) { return t.toLowerCase(); });
          if (targets.indexOf(activePlugin) === -1) return false;
        }
        if (activeCat && (m.category || '') !== activeCat) return false;
        if (q) {
          var n = (m.name || '').toLowerCase(), d = (m.description || '').toLowerCase();
          if (n.indexOf(q) === -1 && d.indexOf(q) === -1) return false;
        }
        return true;
      });

      if (!filtered.length) {
        grid.innerHTML = '<div class="empty-state"><svg class="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg><p class="empty-title">No models yet</p><p class="empty-desc">Upload your Blockbench creations and reach thousands of server owners.</p></div>';
        return;
      }
      grid.innerHTML = filtered.map(function (m) {
        var href = '/browse/model?id=' + encodeURIComponent(m.id);
        var cHref = m.creatorId ? '/browse/creator?id=' + encodeURIComponent(m.creatorId) : '#';
        var targets = m.compatibility || [];
        var img = (m.images && m.images[0])
          ? '<img src="' + esc(m.images[0]) + '" alt="">'
          : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>';
        var ch = '';
        if (targets.some(function (t) { return t.toLowerCase() === 'modelengine'; })) ch += '<span class="mdl-compat me">ME</span>';
        if (targets.some(function (t) { return t.toLowerCase() === 'itemsadder'; })) ch += '<span class="mdl-compat ia">IA</span>';
        if (targets.some(function (t) { return t.toLowerCase() === 'nexo'; })) ch += '<span class="mdl-compat nexo">Nexo</span>';

        return '<a href="' + href + '" class="mdl-card"><div class="mdl-thumb">' + img +
          (ch ? '<div class="mdl-compat-badges">' + ch + '</div>' : '') + '</div>' +
          '<div class="mdl-body"><div class="mdl-name">' + esc(m.name || 'Untitled Model') + '</div>' +
          '<div class="mdl-price">' + price(m.price) + '</div>' +
          '<div class="mdl-meta"><span>' + (m.downloads || 0) + ' downloads</span></div>' +
          '<div class="mdl-creator">by <span style="color:var(--grove-400)">' + esc(m.creatorName || 'Unknown') + '</span></div></div></a>';
      }).join('');
    }
  }

  /* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
     BOOTSTRAP
     â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
  var pageMap = {
    home: initHome,
    search: initSearch,
    product: initProduct,
    service: initService,
    creator: initCreator,
    model: initModel,
    mix: initMix,
    mixes: initMixes,
    models: initModels
  };

  var page = detectPage();
  if (page && pageMap[page]) {
    if (window.MCDev && MCDev.onReady) {
      MCDev.onReady(pageMap[page]);
    } else {
      document.addEventListener('DOMContentLoaded', pageMap[page]);
    }
  }

})();
