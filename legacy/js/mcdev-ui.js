/* ================================================================
   MC Dev v2 — Shared UI Utilities  (mcdev-ui.js)
   ────────────────────────────────────────────────────────────────
   Loaded on every page.  Provides:
     • Smooth-scroll for [data-scroll] links
     • Scroll-triggered reveal via IntersectionObserver (.animate-in)
     • Gallery thumbnail switching  (.thumb / .sg-thumb)
     • Package selector  (.package / .svc-pkg)
     • Generic tab system  ([data-tab] → #panel-{tab})
     • Search-bar navigation  (Enter → /search?q=…)
     • Hero-search → nav-search visibility toggle

   Does NOT include: chat widget (mcdev-chat.js), nav chrome (nav.js),
   mobile menu (removed in v2).
   ================================================================ */
;(function () {
  'use strict';

  // ────────────────────────────────────────────────────────────
  //  1. SMOOTH SCROLL — [data-scroll] links
  // ────────────────────────────────────────────────────────────
  //  Uses event delegation so links added after DOMContentLoaded
  //  (e.g. by nav.js or page scripts) still work.

  function initSmoothScroll() {
    document.addEventListener('click', function (e) {
      var link = e.target.closest('[data-scroll]');
      if (!link) return;

      e.preventDefault();
      var id = link.getAttribute('data-scroll');

      // Special case: empty or '#' scrolls to top (logo tap)
      if (!id || id === '#') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      var target = document.getElementById(id);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });

    // Back-to-top via scroll-nav logo (v1 compat)
    var scrollLogo = document.querySelector('.scroll-nav-logo');
    if (scrollLogo) {
      scrollLogo.addEventListener('click', function (e) {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
  }

  // ────────────────────────────────────────────────────────────
  //  2. SCROLL-TRIGGERED ANIMATIONS — .animate-in → .visible
  // ────────────────────────────────────────────────────────────
  //  Elements inside #hero or #discover are skipped — they use
  //  CSS @keyframes instead.

  function initScrollReveal() {
    // Show all .animate-in elements immediately (no scroll animations)
    document.querySelectorAll('.animate-in').forEach(function (el) {
      el.classList.add('visible');
    });
  }

  // ────────────────────────────────────────────────────────────
  //  3. GALLERY THUMBNAIL SWITCHING
  // ────────────────────────────────────────────────────────────
  //  Supports two gallery variants via delegation:
  //
  //  A)  .gallery-thumbs > .thumb[data-index]  ↔  #gal-{index}
  //      Used on product pages and model pages.
  //
  //  B)  .sg-thumb[data-index]  ↔  .sg-image  (by DOM order)
  //      Used on service pages.

  function initGalleries() {
    document.addEventListener('click', function (e) {
      // ── Variant A: .thumb inside .gallery-thumbs ──
      var thumb = e.target.closest('.gallery-thumbs .thumb');
      if (thumb) {
        var idx = thumb.getAttribute('data-index');
        var container = thumb.closest('.gallery-thumbs');

        // Deactivate siblings
        container.querySelectorAll('.thumb').forEach(function (t) {
          t.classList.remove('active');
        });
        thumb.classList.add('active');

        // Deactivate all gallery images in the same gallery wrapper
        var gallery = container.closest('.gallery') || container.parentElement;
        gallery.querySelectorAll('.gallery-image').forEach(function (img) {
          img.classList.remove('active');
        });

        var target = document.getElementById('gal-' + idx);
        if (target) target.classList.add('active');
        return;
      }

      // ── Variant B: .sg-thumb ──
      var sgThumb = e.target.closest('.sg-thumb');
      if (sgThumb) {
        var sgIdx = parseInt(sgThumb.dataset.index, 10);
        var sgContainer = sgThumb.closest('.service-gallery') || document;
        var sgThumbs = sgContainer.querySelectorAll('.sg-thumb');
        var sgImages = sgContainer.querySelectorAll('.sg-image');

        sgThumbs.forEach(function (t) { t.classList.remove('active'); });
        sgImages.forEach(function (i) { i.classList.remove('active'); });

        sgThumb.classList.add('active');
        if (sgImages[sgIdx]) sgImages[sgIdx].classList.add('active');
      }
    });
  }

  // ────────────────────────────────────────────────────────────
  //  4. PACKAGE SELECTOR
  // ────────────────────────────────────────────────────────────
  //  Clicking a .package or .svc-pkg card selects it (adds
  //  .selected), deselects siblings, and checks its nested
  //  <input> if present.  .svc-pkg also updates .svc-buy-price.

  function initPackageSelector() {
    document.addEventListener('click', function (e) {
      // ── Standard packages (.package) ──
      var pkg = e.target.closest('.package');
      if (pkg) {
        var siblings = (pkg.parentElement || document).querySelectorAll('.package');
        siblings.forEach(function (p) { p.classList.remove('selected'); });
        pkg.classList.add('selected');

        var input = pkg.querySelector('input');
        if (input) input.checked = true;
        return;
      }

      // ── Service packages (.svc-pkg) ──
      var svcPkg = e.target.closest('.svc-pkg');
      if (svcPkg) {
        var svcSiblings = (svcPkg.parentElement || document).querySelectorAll('.svc-pkg');
        svcSiblings.forEach(function (p) { p.classList.remove('selected'); });
        svcPkg.classList.add('selected');

        var svcInput = svcPkg.querySelector('input');
        if (svcInput) svcInput.checked = true;

        // Update price display
        if (svcPkg.dataset.price) {
          var priceEl = document.querySelector('.svc-buy-price');
          if (priceEl) priceEl.textContent = svcPkg.dataset.price;
        }
      }
    });
  }

  // ────────────────────────────────────────────────────────────
  //  5. TAB SWITCHING — [data-tab] → #panel-{tab}
  // ────────────────────────────────────────────────────────────
  //  Generic system.  Any element with `data-tab="foo"` toggles
  //  #panel-foo visible and marks itself .active.  Tabs and
  //  panels are scoped to the nearest common .tabs-container
  //  ancestor (falls back to document).

  function initTabs() {
    document.addEventListener('click', function (e) {
      var tab = e.target.closest('[data-tab]');
      if (!tab) return;

      var tabName = tab.getAttribute('data-tab');
      var scope = tab.closest('.tabs-container') || tab.parentElement || document;

      // Deactivate sibling tabs
      scope.querySelectorAll('[data-tab]').forEach(function (t) {
        t.classList.remove('active');
      });
      tab.classList.add('active');

      // Deactivate all panels in scope, activate target
      var panelScope = scope.closest('.tabs-container') || document;
      panelScope.querySelectorAll('.tab-panel').forEach(function (p) {
        p.classList.remove('active');
      });

      var panel = document.getElementById('panel-' + tabName);
      if (panel) panel.classList.add('active');
    });
  }

  // ────────────────────────────────────────────────────────────
  //  6. SEARCH BAR NAVIGATION
  // ────────────────────────────────────────────────────────────
  //  Enter key in:
  //    • #nav-search-input  (nav search bar)
  //    • [data-search-input] (any page search bar)
  //    • .search-bar input, .nav-search input  (v1 compat)
  //  → redirects to /search?q=<query>
  //
  //  On the search results page, pre-fills the search input
  //  from the ?q= URL parameter.

  function initSearch() {
    // Delegated keydown for all search inputs
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;

      var input = e.target;
      var isSearchInput =
        input.id === 'nav-search-input' ||
        input.hasAttribute('data-search-input') ||
        input.closest('.search-bar') ||
        input.closest('.nav-search');

      if (!isSearchInput) return;

      var query = input.value.trim();
      if (query) {
        window.location.href = '/search?q=' + encodeURIComponent(query);
      }
    });

    // Pre-fill search input on /search page
    var searchPageInput = document.getElementById('search-input');
    if (searchPageInput) {
      var params = new URLSearchParams(window.location.search);
      var q = params.get('q');
      if (q) searchPageInput.value = q;
    }
  }

  // ────────────────────────────────────────────────────────────
  //  7. HERO ↔ NAV SEARCH VISIBILITY
  // ────────────────────────────────────────────────────────────
  //  On the home page the nav search bar is hidden while the
  //  hero search bar is on-screen.  When the hero search scrolls
  //  out, the nav search fades in.

  function initHeroNavSearch() {
    var heroSearch = document.querySelector('.search-bar');
    var navSearch = document.querySelector('.nav-search');

    if (!heroSearch || !navSearch || !('IntersectionObserver' in window)) return;

    var searchObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          navSearch.classList.toggle('visible', !entry.isIntersecting);
        });
      },
      { threshold: 0 }
    );

    searchObserver.observe(heroSearch);
  }

  // ────────────────────────────────────────────────────────────
  //  INIT — wire everything up on DOMContentLoaded
  // ────────────────────────────────────────────────────────────

  function init() {
    initSmoothScroll();
    initScrollReveal();
    initGalleries();
    initPackageSelector();
    initTabs();
    initSearch();
    initHeroNavSearch();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    // DOM already ready (script loaded with defer/async or at end of body)
    init();
  }
})();
