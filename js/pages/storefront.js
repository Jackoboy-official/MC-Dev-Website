/**
 * storefront.js — MC Dev Creator Storefront
 *
 * Handles:
 * - Username-based URL resolution (/creator/{username})
 * - Dynamic accent color theming
 * - Social links rendering
 * - Featured products
 * - Product/service/review tab loading
 * - About section population
 */
(function () {
  'use strict';

  // ── Helpers ──
  function esc(s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
  function qp(name) {
    return (new URLSearchParams(window.location.search)).get(name);
  }
  function price(cents) {
    if (!cents || cents === 0) return '<span style="color:var(--accent)">Free</span>';
    return '$' + (cents / 100).toFixed(2);
  }
  function starsHtml(rating) {
    if (!rating) return '';
    var full = Math.round(rating);
    var html = '';
    for (var i = 0; i < 5; i++) {
      html += '<svg width="12" height="12" viewBox="0 0 24 24" fill="' + (i < full ? 'var(--accent)' : 'none') + '" stroke="var(--accent)" stroke-width="2"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>';
    }
    return html;
  }

  // ── Platform icons (SVG) ──
  var platformIcons = {
    discord: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/></svg>',
    github: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>',
    twitter: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>',
    twitch: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714z"/></svg>',
    website: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
    spigot: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="10"/></svg>',
    builtbybit: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="2" y="2" width="20" height="20" rx="4"/></svg>',
    polymart: '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="12,2 22,8.5 22,15.5 12,22 2,15.5 2,8.5"/></svg>',
    kofi: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M23.881 8.948c-.773-4.085-4.859-4.593-4.859-4.593H.723c-.604 0-.679.798-.679.798s-.082 7.324-.022 11.822c.164 2.424 2.586 2.672 2.586 2.672s8.267-.023 11.966-.049c2.438-.426 2.683-2.566 2.658-3.734 4.352.24 7.422-2.831 6.649-6.916zm-11.062 3.511c-1.246 1.453-4.011 3.976-4.011 3.976s-.121.119-.31.023c-.076-.057-.108-.09-.108-.09-.443-.441-3.368-3.049-4.034-3.954-.709-.965-1.041-2.7-.091-3.71.951-1.01 3.005-1.086 4.363.407 0 0 1.565-1.782 3.468-.963 1.904.82 1.832 3.011.723 4.311z"/></svg>',
    custom: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>'
  };

  var platformLabels = {
    discord: 'Discord', github: 'GitHub', youtube: 'YouTube',
    twitter: 'X', twitch: 'Twitch', website: 'Website',
    spigot: 'Spigot', builtbybit: 'BuiltByBit', polymart: 'Polymart',
    kofi: 'Ko-fi', custom: 'Link'
  };

  // ── Resolve username from URL ──
  function getUsernameFromUrl() {
    // URL pattern: /creator/{username} or /creator/{username}/
    var parts = window.location.pathname.replace(/\/+$/, '').split('/');
    // parts = ['', 'creator', 'username']
    if (parts.length >= 3 && parts[1] === 'creator' && parts[2]) {
      return parts[2];
    }
    // Fallback: ?id= query param (legacy support)
    return qp('id');
  }

  // ── Apply accent color ──
  function applyAccent(color) {
    if (!color) return;
    var shell = document.getElementById('storefront');
    if (shell) {
      shell.style.setProperty('--accent', color);
      shell.style.setProperty('--accent-soft', hexToRgba(color, 0.12));
      shell.style.setProperty('--accent-glow', hexToRgba(color, 0.25));
    }
  }

  function hexToRgba(hex, alpha) {
    hex = hex.replace('#', '');
    if (hex.length === 3) hex = hex[0]+hex[0]+hex[1]+hex[1]+hex[2]+hex[2];
    var r = parseInt(hex.substring(0, 2), 16);
    var g = parseInt(hex.substring(2, 4), 16);
    var b = parseInt(hex.substring(4, 6), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
  }

  // ── Render links ──
  function renderLinks(links) {
    var section = document.getElementById('sf-links-section');
    var container = document.getElementById('sf-links');
    if (!links || !links.length || !container) return;

    section.style.display = '';
    container.innerHTML = links.map(function (link) {
      var platform = link.platform || 'custom';
      var icon = platformIcons[platform] || platformIcons.custom;
      var label = link.label || platformLabels[platform] || 'Link';
      return '<a class="sf-link" data-platform="' + esc(platform) + '" href="' + esc(link.url) + '" target="_blank" rel="noopener">' +
        icon + '<span>' + esc(label) + '</span></a>';
    }).join('');
  }

  // ── Render featured products ──
  function renderFeatured(products, featuredIds) {
    if (!featuredIds || !featuredIds.length) return;
    var section = document.getElementById('sf-featured');
    var grid = document.getElementById('sf-featured-grid');
    if (!section || !grid) return;

    var featured = [];
    featuredIds.forEach(function (id) {
      var found = products.filter(function (p) { return p.id === id; })[0];
      if (found) featured.push(found);
    });

    if (!featured.length) return;
    section.style.display = '';
    grid.innerHTML = featured.map(function (p) {
      var thumbUrl = p.thumbnail || (p.images && p.images.length > 0 ? p.images[0] : '') || p.image || '';
      var thumbStyle = thumbUrl
        ? 'background-image:url(' + thumbUrl + ');background-size:cover;background-position:center;'
        : '';
      var priceStr = (!p.price || p.price === 0) ? '<span style="color:var(--accent)">Free</span>' : price(p.price);
      return '<a href="/browse/product?id=' + p.id + '" class="sf-featured-card">' +
        '<div class="sf-featured-thumb" style="' + thumbStyle + '"></div>' +
        '<div class="sf-featured-body">' +
        '<div class="sf-featured-name">' + esc(p.name || 'Untitled') + '</div>' +
        '<div class="sf-featured-price">' + priceStr + '</div>' +
        '</div></a>';
    }).join('');
  }

  // ── Render products grid ──
  function renderProducts(products, user) {
    var grid = document.getElementById('sf-product-grid');
    var countEl = document.getElementById('product-count');
    if (!grid) return;

    if (!products.length) return;
    countEl.textContent = products.length + ' product' + (products.length !== 1 ? 's' : '');
    grid.innerHTML = '';
    products.forEach(function (p) {
      var card = document.createElement('a');
      card.href = '/browse/product?id=' + p.id;
      card.className = 'product-card';
      var thumbUrl = p.thumbnail || (p.images && p.images.length > 0 ? p.images[0] : '') || p.image || '';
      var thumbStyle = thumbUrl
        ? 'background-image:url(' + thumbUrl + ');background-size:cover;background-position:center;'
        : 'background:linear-gradient(135deg,var(--accent-soft),var(--bg-3));';
      var priceStr = (!p.price || p.price === 0) ? '<span style="color:var(--accent)">Free</span>' : price(p.price);
      card.innerHTML = '<div class="pc-thumb" style="' + thumbStyle + '"></div>' +
        '<div class="pc-body"><h3 class="pc-name">' + esc(p.name || 'Untitled') + '</h3>' +
        '<span class="pc-creator">' + esc(p.creatorName || user.name || '') + '</span></div>' +
        '<div class="pc-footer"><span class="pc-price">' + priceStr + '</span>' +
        '<span class="pc-stat">' + starsHtml(p.rating) + '</span></div>';
      grid.appendChild(card);
    });
  }

  // ── Render services ──
  function renderServices(services) {
    var list = document.getElementById('sf-service-list');
    var countEl = document.getElementById('service-count');
    if (!list) return;

    if (!services.length) return;
    countEl.textContent = services.length + ' service' + (services.length !== 1 ? 's' : '');
    list.innerHTML = '';
    services.forEach(function (s) {
      var card = document.createElement('a');
      card.href = '/browse/service?id=' + s.id;
      card.className = 'sf-service-card';
      var sp = '\u2014';
      if (s.packages && s.packages.basic && s.packages.basic.price !== undefined) sp = 'From ' + price(s.packages.basic.price);
      else if (s.startingPrice) sp = 'From ' + price(s.startingPrice);
      var desc = esc(s.description || '');
      if (desc.length > 140) desc = desc.substring(0, 137) + '\u2026';
      card.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:20px">' +
        '<div style="flex:1;min-width:0">' +
        '<h3 style="font-family:var(--display);font-size:1rem;font-weight:700;margin:0 0 6px">' + esc(s.name || 'Untitled') + '</h3>' +
        '<p style="font-size:0.82rem;color:var(--text-2);line-height:1.5;margin:0 0 10px">' + desc + '</p>' +
        '</div>' +
        '<div style="text-align:right;flex-shrink:0">' +
        '<span style="font-family:var(--mono);font-size:0.62rem;text-transform:uppercase;letter-spacing:0.06em;color:var(--text-3);display:block;margin-bottom:2px">Starting at</span>' +
        '<span style="font-family:var(--display);font-size:1.2rem;font-weight:800">' + sp + '</span>' +
        '</div></div>';
      list.appendChild(card);
    });
  }

  // ── About section ──
  function renderAbout(user) {
    var aboutSection = document.getElementById('sf-about');
    var hasAbout = false;

    if (user.availability) {
      var ab = document.getElementById('sf-about-availability');
      var badge = document.getElementById('sf-avail-badge');
      if (ab && badge) {
        ab.style.display = '';
        var isAvail = user.availability === 'Available Now' || user.availability === 'available';
        badge.style.background = isAvail ? 'rgba(34,197,94,0.12)' : 'rgba(239,68,68,0.12)';
        badge.style.color = isAvail ? '#22c55e' : '#ef4444';
        badge.innerHTML = '<span style="width:8px;height:8px;border-radius:50%;background:currentColor;display:inline-block"></span> ' + esc(user.availability);
        hasAbout = true;
      }
    }

    if (user.extendedBio || user.bio) {
      var bw = document.getElementById('sf-about-bio');
      var bt = document.getElementById('sf-bio-text');
      if (bw && bt) {
        bw.style.display = '';
        bt.textContent = user.extendedBio || user.bio;
        hasAbout = true;
      }
    }

    if (user.skills && user.skills.length) {
      var sw = document.getElementById('sf-about-skills');
      var st = document.getElementById('sf-skills-tags');
      if (sw && st) {
        sw.style.display = '';
        st.innerHTML = user.skills.map(function (s) {
          return '<span class="sf-skill-tag">' + esc(s) + '</span>';
        }).join('');
        hasAbout = true;
      }
    }

    if (hasAbout && aboutSection) aboutSection.style.display = '';
  }

  // ── Tab switching ──
  function initTabs() {
    var tabs = document.querySelectorAll('.sf-tab');
    var panels = document.querySelectorAll('.sf-panel');
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        tabs.forEach(function (t) { t.classList.remove('active'); });
        panels.forEach(function (p) { p.classList.remove('active'); });
        tab.classList.add('active');
        var target = document.getElementById('panel-' + tab.getAttribute('data-tab'));
        if (target) target.classList.add('active');
      });
    });
  }

  // ── Share dropdown ──
  function initShare() {
    var btn = document.getElementById('sf-share-btn');
    var dropdown = document.getElementById('sf-share-dropdown');
    var copyBtn = document.getElementById('sf-copy-link');
    var xBtn = document.getElementById('sf-share-x');

    if (btn && dropdown) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        dropdown.classList.toggle('show');
      });
      document.addEventListener('click', function () {
        dropdown.classList.remove('show');
      });
    }
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        navigator.clipboard.writeText(window.location.href).then(function () {
          copyBtn.textContent = 'Copied!';
          setTimeout(function () { copyBtn.textContent = 'Copy link'; dropdown.classList.remove('show'); }, 1500);
        });
      });
    }
    if (xBtn) {
      xBtn.addEventListener('click', function () {
        window.open('https://x.com/intent/tweet?url=' + encodeURIComponent(window.location.href) + '&text=Check+out+this+creator+on+MC+Dev', '_blank');
        dropdown.classList.remove('show');
      });
    }
  }

  // ══════════════════════════════════════════════════════
  //  MAIN: Load storefront
  // ══════════════════════════════════════════════════════
  function init() {
    initTabs();
    initShare();

    var identifier = getUsernameFromUrl();
    if (!identifier) {
      showNotFound();
      return;
    }

    // Determine if identifier is a username or UID
    var profilePromise;
    if (identifier.length > 20 || identifier.indexOf(' ') !== -1) {
      // Likely a Firebase UID (legacy URL with ?id=)
      profilePromise = MCDev.users.getById(identifier);
    } else {
      // Try username first, fall back to UID
      profilePromise = MCDev.users.getByUsername(identifier)
        .then(function (user) {
          if (user) return user;
          return MCDev.users.getById(identifier);
        });
    }

    profilePromise.then(function (user) {
      if (!user) { showNotFound(); return; }

      // Apply branding
      var sf = user.storefront || {};
      if (sf.accentColor) applyAccent(sf.accentColor);

      // Banner
      var bannerEl = document.getElementById('sf-banner');
      if (sf.bannerUrl && bannerEl) {
        bannerEl.style.backgroundImage = 'url(' + sf.bannerUrl + ')';
        bannerEl.style.backgroundSize = 'cover';
        bannerEl.style.backgroundPosition = 'center';
      }

      // Avatar
      var avatarEl = document.getElementById('sf-avatar');
      if (avatarEl) {
        if (sf.avatarShape === 'circle') avatarEl.classList.add('circle');
        if (user.avatar) avatarEl.innerHTML = '<img src="' + esc(user.avatar) + '" alt="">';
      }

      // Name, username, bio
      var nameEl = document.getElementById('sf-name');
      if (nameEl) nameEl.textContent = user.name || user.displayName || user.username || 'Unknown Creator';
      document.title = (user.name || user.username || 'Creator') + ' \u2014 MC Dev';

      var usernameEl = document.getElementById('sf-username');
      if (usernameEl && user.username) usernameEl.textContent = '@' + user.username;

      var bioEl = document.getElementById('sf-bio');
      if (bioEl) bioEl.textContent = user.bio || user.tagline || '';

      // Badge & tier
      if (user.verified) {
        var badge = document.getElementById('sf-badge');
        if (badge) badge.style.display = '';
      }
      if (user.tier) {
        var tierEl = document.getElementById('sf-tier');
        if (tierEl) {
          tierEl.className = 'sf-tier ' + user.tier.toLowerCase();
          tierEl.innerHTML = '<svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg> ' + esc(user.tier.charAt(0).toUpperCase() + user.tier.slice(1));
          tierEl.style.display = '';
        }
      }

      // Meta (join date)
      var metaEl = document.getElementById('sf-meta');
      if (metaEl) {
        var d = user.createdAt && user.createdAt.toDate ? user.createdAt.toDate() : null;
        metaEl.textContent = d ? 'Joined ' + d.toLocaleDateString('en-US', { year: 'numeric', month: 'short' }) : '';
      }

      // Links
      renderLinks(user.links);

      // CTA
      if (sf.ctaText && sf.ctaLink) {
        var ctaSection = document.getElementById('sf-cta');
        var ctaBtn = document.getElementById('sf-cta-btn');
        if (ctaSection && ctaBtn) {
          ctaSection.style.display = '';
          ctaBtn.textContent = sf.ctaText;
          ctaBtn.href = sf.ctaLink;
        }
      }

      // Message button
      var msgBtn = document.getElementById('sf-msg-btn');
      if (msgBtn && user.name) {
        msgBtn.addEventListener('click', function () {
          if (window.openChatWith) window.openChatWith(user.id, user.name || '');
        });
      }

      // Follow button
      var followBtn = document.getElementById('sf-follow-btn');
      if (followBtn) {
        followBtn.addEventListener('click', function () {
          followBtn.classList.toggle('following');
          followBtn.textContent = followBtn.classList.contains('following') ? 'Following' : 'Follow';
        });
      }

      // Load products & services
      var productsPromise = MCDev.products.getByCreator(user.id);
      var servicesPromise = MCDev.services.getByCreator(user.id);

      Promise.all([productsPromise, servicesPromise]).then(function (res) {
        var products = res[0] || [];
        var services = res[1] || [];

        // Stats
        var statsEl = document.getElementById('sf-stats');
        if (statsEl) {
          var totalDl = products.reduce(function (s, p) { return s + (p.downloads || 0); }, 0);
          var rated = products.filter(function (p) { return p.rating > 0; });
          var avg = rated.length > 0 ? (rated.reduce(function (s, p) { return s + p.rating; }, 0) / rated.length).toFixed(1) : '\u2014';
          var spans = statsEl.querySelectorAll('span');
          if (spans[0]) spans[0].innerHTML = '<strong>' + products.length + '</strong> product' + (products.length !== 1 ? 's' : '');
          if (spans[1]) spans[1].innerHTML = '<strong>' + totalDl + '</strong> download' + (totalDl !== 1 ? 's' : '');
          if (spans[2]) spans[2].innerHTML = '<strong>' + (user.followers || 0) + '</strong> follower' + ((user.followers || 0) !== 1 ? 's' : '');
          if (spans[3]) spans[3].innerHTML = '<strong>' + avg + '</strong> avg rating';
        }

        // Featured
        renderFeatured(products, sf.featuredProductIds);

        // Products tab
        renderProducts(products, user);

        // Services tab
        renderServices(services);

        // About section
        renderAbout(user);

      }).catch(function (err) {
        console.error('Storefront products/services error:', err);
      });

    }).catch(function (err) {
      console.error('Storefront load error:', err);
      showNotFound();
    });
  }

  function showNotFound() {
    var storefront = document.getElementById('storefront');
    var notFound = document.getElementById('sf-not-found');
    if (storefront) storefront.style.display = 'none';
    if (notFound) notFound.style.display = '';
  }

  // ── Boot ──
  if (typeof MCDev !== 'undefined' && MCDev.onReady) {
    MCDev.onReady(init);
  } else {
    document.addEventListener('DOMContentLoaded', init);
  }

})();
