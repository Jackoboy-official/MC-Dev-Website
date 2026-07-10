/* ========================================================
   MC Dev v2 — Self-Injecting Footer
   Dynamically builds and appends the site footer.
   Skips pages that manage their own layout.
   ======================================================== */

(function () {
  'use strict';

  // ── Skip pages that shouldn't have a footer ──
  var path = location.pathname;
  var skipPrefixes = [
    '/auth/',
    '/create/',
    '/dashboard/',
    '/creator/'
  ];
  var skipExact = ['/404', '/coming-soon', '/maintenance'];

  for (var i = 0; i < skipPrefixes.length; i++) {
    if (path.indexOf(skipPrefixes[i]) === 0) return;
  }
  var clean = path.replace(/\/index\.html$/, '').replace(/\.html$/, '').replace(/\/$/, '') || '/';
  for (var j = 0; j < skipExact.length; j++) {
    if (clean === skipExact[j]) return;
  }

  // ── SVG assets ──
  var LOGO = '<svg class="logo-mark" width="24" height="24" viewBox="0 0 40 40" fill="none">'
    + '<path d="M8 13L17 20L8 27" stroke="#1A8049" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>'
    + '<line x1="20" y1="28" x2="32" y2="28" stroke="#1A8049" stroke-width="4.5" stroke-linecap="round"/>'
    + '</svg>';

  var ICON_DISCORD = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">'
    + '<path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/>'
    + '</svg>';

  var ICON_X = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">'
    + '<path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>'
    + '</svg>';

  // ── Build footer HTML ──
  function buildFooter() {
    var year = new Date().getFullYear();

    return '<footer>'
      + '<div class="container">'
      +   '<div class="footer-grid">'

      // Brand column
      +     '<div class="footer-brand">'
      +       '<a href="/" class="nav-logo">'
      +         LOGO
      +         '<span>MC <strong>Dev</strong></span>'
      +       '</a>'
      +       '<p>Keep what you create.</p>'
      +     '</div>'

      // Platform column
      +     '<div class="footer-col">'
      +       '<h5>Platform</h5>'
      +       '<a href="/home">Products</a>'
      +       '<a href="/home">Services</a>'
      +       '<a href="/browse/mixes">Mixes</a>'
      +       '<a href="/browse/models">3D Models</a>'
      +     '</div>'

      // Creators column
      +     '<div class="footer-col">'
      +       '<h5>Creators</h5>'
      +       '<a href="/verification">Verification</a>'
      +       '<a href="/pricing">Pricing</a>'
      +       '<a href="/creator">Creator Tools</a>'
      +     '</div>'

      // Company column
      +     '<div class="footer-col">'
      +       '<h5>Company</h5>'
      +       '<a href="/news">Blog</a>'
      +       '<a href="/support">Support</a>'
      +       '<a href="/dmca">DMCA</a>'
      +       '<a href="/terms">Terms</a>'
      +       '<a href="/privacy">Privacy</a>'
      +     '</div>'

      +   '</div>'

      // Bottom bar
      +   '<div class="footer-bottom">'
      +     '<span>&copy; ' + year + ' MC Dev</span>'
      +     '<div class="footer-socials">'
      +       '<a href="#" aria-label="Discord">' + ICON_DISCORD + '</a>'
      +       '<a href="#" aria-label="X">' + ICON_X + '</a>'
      +     '</div>'
      +   '</div>'

      + '</div>'
      + '</footer>';
  }

  // ── Inject after DOM is ready ──
  function inject() {
    // Remove any existing footer to avoid duplicates
    var existing = document.querySelector('footer');
    if (existing) existing.remove();

    // Append to body
    var div = document.createElement('div');
    div.id = 'mcdev-footer-wrapper';
    div.innerHTML = buildFooter();
    document.body.appendChild(div);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inject);
  } else {
    inject();
  }

})();
