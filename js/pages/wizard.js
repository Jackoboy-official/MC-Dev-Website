/* ============================================================
   MC Dev v2 — Listing Wizard  (wizard.js)

   Generic entry point keyed off the [data-wizard] attribute on
   the onboarding page root, so this one file can grow to cover
   /create/product, /create/model, /create/mix later (see the
   skip-list in js/mcdev-nav.js which already anticipates all
   four routes). Only the "service" branch is implemented today.
   ============================================================ */
(function () {
  'use strict';

  // ── Wizard toast (distinct from MCDev.toast — see css/onboarding.css) ──
  var _toastTimer = null;
  function showToast(message, isError) {
    var el = document.getElementById('wizard-toast');
    if (!el) return;
    var iconEl = el.querySelector('.toast-icon');
    var msgEl = el.querySelector('.toast-msg');
    if (msgEl) msgEl.textContent = message;
    if (iconEl) {
      iconEl.innerHTML = isError
        ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>'
        : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2E955A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
    }
    el.style.borderLeftColor = isError ? '#ef4444' : '#2E955A';
    el.classList.add('show');
    if (_toastTimer) clearTimeout(_toastTimer);
    _toastTimer = setTimeout(function () { el.classList.remove('show'); }, 3500);
  }

  // ════════════════════════════════════════════════════════════
  //  SERVICE WIZARD
  // ════════════════════════════════════════════════════════════
  function initServiceWizard(root) {
    var TOTAL_STEPS = 3;
    var currentStep = 1;
    var portfolioFiles = []; // validated File objects, in order
    var tags = [];

    var progressEl = document.getElementById('ob-progress');
    var steps = root.querySelectorAll('.ob-step');
    var dotsGroups = root.querySelectorAll('.ob-dots');

    function setStep(n) {
      currentStep = n;
      steps.forEach(function (s) {
        s.classList.toggle('active', parseInt(s.getAttribute('data-step'), 10) === n);
      });
      dotsGroups.forEach(function (group) {
        var dots = group.querySelectorAll('.ob-dot');
        dots.forEach(function (dot, idx) {
          dot.classList.toggle('active', idx === n - 1);
        });
      });
      if (progressEl) progressEl.style.width = Math.round((n / TOTAL_STEPS) * 100) + '%';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // ── Step 1 fields ──
    var titleInput = document.getElementById('s-title');
    var catSelect = document.getElementById('s-cat');
    var descInput = document.getElementById('s-desc');

    function validateStep1() {
      if (!titleInput.value.trim()) { showToast('Please enter a service title', true); return false; }
      if (!catSelect.value) { showToast('Please choose a category', true); return false; }
      if (!descInput.value.trim()) { showToast('Please enter a description', true); return false; }
      return true;
    }

    // ── Navigation (delegated) ──
    root.addEventListener('click', function (e) {
      var nextBtn = e.target.closest('[data-next]');
      if (nextBtn) {
        if (currentStep === 1 && !validateStep1()) return;
        setStep(parseInt(nextBtn.getAttribute('data-next'), 10));
        return;
      }
      var prevBtn = e.target.closest('[data-prev]');
      if (prevBtn) {
        setStep(parseInt(prevBtn.getAttribute('data-prev'), 10));
      }
    });

    // ── Step 2: pricing tiers (read on submit, no live wiring needed) ──
    function readTier(tierName) {
      var block = root.querySelector('.tier-block[data-tier="' + tierName + '"]');
      if (!block) return null;
      function val(field) {
        var el = block.querySelector('[data-tier-field="' + field + '"]');
        return el ? el.value.trim() : '';
      }
      var featuresRaw = val('features');
      var features = featuresRaw
        ? featuresRaw.split(',').map(function (s) { return s.trim(); }).filter(function (s) { return s.length; })
        : [];
      return {
        name: val('name'),
        price: parseFloat(val('price')) || 0,
        description: val('description'),
        delivery: val('delivery'),
        revisions: parseInt(val('revisions'), 10) || 0,
        features: features
      };
    }

    // ── Step 3: portfolio upload ──
    var MAX_IMAGES = 6;
    var MAX_IMAGE_SIZE = 5 * 1024 * 1024;

    var uploadZone = root.querySelector('.ob-upload[data-upload-zone="portfolio"]');
    var fileInput = document.getElementById('s-portfolio');
    var chosenLabel = document.getElementById('portfolio-chosen');
    var previewEl = document.getElementById('screenshot-preview');

    if (uploadZone && fileInput) {
      uploadZone.addEventListener('click', function () { fileInput.click(); });
      uploadZone.addEventListener('dragover', function (e) { e.preventDefault(); uploadZone.classList.add('dragover'); });
      uploadZone.addEventListener('dragleave', function () { uploadZone.classList.remove('dragover'); });
      uploadZone.addEventListener('drop', function (e) {
        e.preventDefault();
        uploadZone.classList.remove('dragover');
        handleFiles(e.dataTransfer.files);
      });
      fileInput.addEventListener('change', function () {
        handleFiles(fileInput.files);
        fileInput.value = '';
      });
    }

    function handleFiles(fileList) {
      var incoming = Array.prototype.slice.call(fileList || []);
      if (!incoming.length) return;

      if (portfolioFiles.length + incoming.length > MAX_IMAGES) {
        showToast('Maximum ' + MAX_IMAGES + ' images allowed', true);
        incoming = incoming.slice(0, Math.max(0, MAX_IMAGES - portfolioFiles.length));
        if (!incoming.length) return;
      }

      if (!window.ContentScanner) {
        showToast('Content scanner failed to load — cannot accept images', true);
        return;
      }

      incoming.forEach(function (file) {
        window.ContentScanner.validateImage(file, { maxSize: MAX_IMAGE_SIZE }).then(function (result) {
          if (!result.valid) {
            showToast(file.name + ': ' + result.error, true);
            return;
          }
          portfolioFiles.push(file);
          renderPortfolio();
        });
      });
    }

    function renderPortfolio() {
      if (chosenLabel) {
        chosenLabel.style.display = portfolioFiles.length ? '' : 'none';
        chosenLabel.textContent = portfolioFiles.length + ' file' + (portfolioFiles.length !== 1 ? 's' : '') + ' selected';
      }
      if (!previewEl) return;
      previewEl.querySelectorAll('img').forEach(function (img) {
        if (img.dataset.blobUrl) URL.revokeObjectURL(img.dataset.blobUrl);
      });
      previewEl.innerHTML = '';
      portfolioFiles.forEach(function (file) {
        var url = URL.createObjectURL(file);
        var img = document.createElement('img');
        img.src = url;
        img.dataset.blobUrl = url;
        img.alt = file.name;
        previewEl.appendChild(img);
      });
    }

    // ── Step 3: tags ──
    var tagInput = document.getElementById('s-tags');
    var tagListEl = document.getElementById('tag-list-s-tags');
    var MAX_TAGS = parseInt((tagInput && tagInput.getAttribute('data-max')) || '6', 10);

    if (tagInput) {
      tagInput.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        var val = tagInput.value.trim();
        if (!val) return;
        if (tags.length >= MAX_TAGS) {
          showToast('Maximum ' + MAX_TAGS + ' tags allowed', true);
          return;
        }
        if (tags.indexOf(val) !== -1) { tagInput.value = ''; return; }
        tags.push(val);
        tagInput.value = '';
        renderTags();
      });
    }

    function renderTags() {
      if (!tagListEl) return;
      tagListEl.innerHTML = '';
      tags.forEach(function (tag, idx) {
        var chip = document.createElement('span');
        chip.className = 'tag-chip';
        var label = document.createElement('span');
        label.textContent = tag;
        var removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.setAttribute('aria-label', 'Remove tag');
        removeBtn.textContent = '✕';
        removeBtn.addEventListener('click', function () {
          tags.splice(idx, 1);
          renderTags();
        });
        chip.appendChild(label);
        chip.appendChild(removeBtn);
        tagListEl.appendChild(chip);
      });
    }

    // ── Step 3: FAQ rows (no template exists — built from scratch) ──
    var faqListEl = document.getElementById('faq-list');
    var addFaqBtn = document.getElementById('btn-add-faq');

    if (addFaqBtn) {
      addFaqBtn.addEventListener('click', function () { addFaqRow(); });
    }

    function addFaqRow() {
      if (!faqListEl) return;
      var row = document.createElement('div');
      row.className = 'faq-row';

      var qInput = document.createElement('input');
      qInput.type = 'text';
      qInput.placeholder = 'Question';
      qInput.className = 'faq-question';

      var aInput = document.createElement('textarea');
      aInput.placeholder = 'Answer';
      aInput.className = 'faq-answer';

      var removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'faq-row-remove';
      removeBtn.textContent = 'Remove';
      removeBtn.addEventListener('click', function () { faqListEl.removeChild(row); });

      row.appendChild(qInput);
      row.appendChild(aInput);
      row.appendChild(removeBtn);
      faqListEl.appendChild(row);
    }

    function readFaq() {
      if (!faqListEl) return [];
      var rows = faqListEl.querySelectorAll('.faq-row');
      var faq = [];
      rows.forEach(function (row) {
        var q = row.querySelector('.faq-question').value.trim();
        var a = row.querySelector('.faq-answer').value.trim();
        if (q && a) faq.push({ question: q, answer: a });
      });
      return faq;
    }

    // ── Publish overlay ──
    var overlayEl = document.getElementById('publish-overlay');
    var detailEl = document.getElementById('publish-detail');
    var barEl = document.getElementById('publish-bar');

    function showOverlay(detail, pct) {
      if (overlayEl) overlayEl.style.display = 'flex';
      if (detailEl) detailEl.textContent = detail;
      if (barEl) barEl.style.width = pct + '%';
    }
    function hideOverlay() {
      if (overlayEl) overlayEl.style.display = 'none';
    }

    // ── Publish ──
    var publishBtn = document.getElementById('btn-publish');
    if (publishBtn) {
      publishBtn.addEventListener('click', publish);
    }

    function publish() {
      if (!validateStep1()) { setStep(1); return; }

      var basic = readTier('basic');
      if (!basic || !basic.name || !basic.price) {
        showToast('Please fill out at least the Basic package (name and price)', true);
        setStep(2);
        return;
      }

      publishBtn.disabled = true;
      showOverlay('Validating uploads', 10);

      var serviceData = {
        title: titleInput.value.trim(),
        category: catSelect.value,
        description: descInput.value.trim(),
        packages: {
          basic: basic,
          standard: readTier('standard'),
          premium: readTier('premium')
        },
        tags: tags,
        faq: readFaq()
      };

      var serviceId = null;

      MCDev.services.create(serviceData)
        .then(function (docRef) {
          serviceId = docRef.id;
          if (!portfolioFiles.length) return [];

          showOverlay('Uploading portfolio images', 40);

          function uploadNext(index, urls) {
            if (index >= portfolioFiles.length) return Promise.resolve(urls);
            var pct = 40 + Math.round((index / portfolioFiles.length) * 40);
            showOverlay('Uploading image ' + (index + 1) + ' of ' + portfolioFiles.length, pct);
            return MCDev.files.uploadServiceImage(serviceId, portfolioFiles[index]).then(function (url) {
              urls.push(url);
              return uploadNext(index + 1, urls);
            });
          }
          return uploadNext(0, []);
        })
        .then(function (urls) {
          showOverlay('Finishing up', 90);
          return MCDev.services.update(serviceId, { portfolioImages: urls });
        })
        .then(function () {
          showOverlay('Done!', 100);
          setTimeout(function () {
            var user = MCDev.auth.getUser();
            var slug = (user && (user.username || user.usernameLower)) || '';
            window.location.href = slug ? ('/creator/' + slug + '#services') : '/creator';
          }, 500);
        })
        .catch(function (err) {
          hideOverlay();
          publishBtn.disabled = false;
          showToast('Failed to publish: ' + (err.message || 'Unknown error'), true);
        });
    }

    setStep(1);
  }

  // ════════════════════════════════════════════════════════════
  //  BOOT
  // ════════════════════════════════════════════════════════════
  function boot() {
    var root = document.querySelector('[data-wizard]');
    if (!root) return;
    var kind = root.getAttribute('data-wizard');
    if (kind === 'service') {
      initServiceWizard(root);
    }
    // product / model / mix wizards: not yet built (no corresponding
    // pages exist today — see js/mcdev-nav.js's skip-list for the
    // planned routes).
  }

  function waitForMCDev() {
    if (typeof MCDev === 'undefined') { setTimeout(waitForMCDev, 50); return; }
    boot();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', waitForMCDev);
  } else {
    waitForMCDev();
  }
})();
