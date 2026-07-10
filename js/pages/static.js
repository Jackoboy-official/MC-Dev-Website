/**
 * js/pages/static.js
 * Page-specific logic for public/marketing pages.
 * Auto-detects the current page and runs the appropriate init function.
 */
(function () {
  'use strict';

  var page = MCDev.getPageName();

  var handlers = {
    'contact': initContact,
    'become-creator': initBecomeCreator,
    'verification': initVerification,
    'dmca': initDmca,
    '404': init404,
    'news': initNews
  };

  if (handlers[page]) MCDev.onReady(handlers[page]);
  // Pages like about, pricing, terms, privacy, article, support,
  // license-templates, index don't need page-specific JS.

  /* ─── Contact ────────────────────────────────────────────── */

  function initContact() {
    var form = document.getElementById('contact-form');
    if (!form) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var name    = document.getElementById('ct-name').value.trim();
      var email   = document.getElementById('ct-email').value.trim();
      var subject = document.getElementById('ct-subject').value.trim();
      var message = document.getElementById('ct-message').value.trim();

      if (!name)                                      { MCDev.toast('Please enter your name'); return; }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { MCDev.toast('Please enter a valid email'); return; }
      if (!message)                                   { MCDev.toast('Please enter a message'); return; }

      var data = {
        name:      name,
        email:     email,
        subject:   subject,
        message:   message,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      };

      var db = MCDev._fbDb;
      if (!db) { MCDev.toast('Unable to connect. Please email us directly.'); return; }

      db.collection('contact_messages').add(data)
        .then(function () {
          MCDev.toast('Message sent! We\'ll get back to you soon.');
          form.reset();
        })
        .catch(function () {
          MCDev.toast('Failed to send. Please try again.');
        });
    });

    // Wire the submit button click (in case it doesn't trigger form submit natively)
    var btn = form.querySelector('.btn');
    if (btn) {
      btn.addEventListener('click', function () {
        form.dispatchEvent(new Event('submit'));
      });
    }
  }

  /* ─── Become Creator ─────────────────────────────────────── */

  function initBecomeCreator() {
    var form = document.querySelector('.bc-apply form, .form-card');
    if (!form) return;
    form.id = form.id || 'bc-form';

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var name      = document.getElementById('bc-name').value.trim();
      var experience = document.getElementById('bc-exp').value.trim();
      var portfolio = document.getElementById('bc-portfolio').value.trim();
      var reason    = document.getElementById('bc-why').value.trim();

      if (!name)   { MCDev.toast('Please enter your display name'); return; }
      if (!reason) { MCDev.toast('Please tell us why you want to sell on MC Dev'); return; }

      // Submit application for admin review — do NOT grant creator access instantly
      var db = MCDev._fbDb;
      var fbAuth = MCDev._fbAuth;
      var currentUid = (fbAuth && fbAuth.currentUser) ? fbAuth.currentUser.uid : null;
      var user = MCDev.auth ? MCDev.auth.getUser() : null;

      if (db && currentUid) {
        db.collection('creator_applications').add({
          uid:        currentUid,
          name:       name,
          email:      user ? (user.email || '') : '',
          experience: experience,
          portfolio:  portfolio,
          reason:     reason,
          status:     'pending',
          createdAt:  firebase.firestore.FieldValue.serverTimestamp()
        }).then(function () {
          form.reset();
          MCDev.toast('Application submitted! Our team will review it within 2-5 business days.');
          // Show a success message instead of redirecting
          var card = form.closest('.form-card, .bc-apply');
          if (card) {
            card.innerHTML = '<div style="text-align:center;padding:2rem;">'
              + '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-bottom:1rem;"><polyline points="20 6 9 17 4 12"/></svg>'
              + '<h3 style="margin-bottom:0.5rem;">Application Submitted</h3>'
              + '<p style="color:var(--text-secondary,#8a9a8a);font-size:0.9rem;">Our team will review your application and get back to you within 2–5 business days. You\'ll receive an email when a decision is made.</p>'
              + '</div>';
          }
        }).catch(function (err) {
          MCDev.toast('Failed to submit application. Please try again.');
          console.error('[MCDev] Creator application error:', err);
        });
      } else {
        MCDev.toast('Please sign in to apply');
      }
    });
  }

  /* ─── Verification ───────────────────────────────────────── */

  function initVerification() {
    // Tier card "Apply for …" buttons — select tier and scroll to form
    document.querySelectorAll('.verify-tier-card .btn').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        var tierName = this.textContent.replace('Apply for ', '').trim();
        var sel = document.getElementById('verify-tier');
        if (sel) {
          for (var i = 0; i < sel.options.length; i++) {
            if (sel.options[i].text.toLowerCase() === tierName.toLowerCase()) {
              sel.selectedIndex = i;
              break;
            }
          }
        }
        var applySection = document.getElementById('apply');
        if (applySection) applySection.scrollIntoView({ behavior: 'smooth' });
        MCDev.toast(tierName + ' tier selected — fill out the form below');
      });
    });

    // Submit application button
    var submitBtn = document.querySelector('.verify-actions .btn-primary');
    if (!submitBtn) return;

    submitBtn.addEventListener('click', function () {
      var tier   = document.getElementById('verify-tier').value;
      var reason = document.getElementById('verify-reason').value.trim();

      if (!tier)   { MCDev.toast('Please select a verification tier'); return; }
      if (!reason) { MCDev.toast('Please tell us why you qualify'); return; }

      var db = MCDev._fbDb;
      if (!db) { MCDev.toast('Unable to connect. Please try again later.'); return; }

      var user = (MCDev.auth && typeof MCDev.auth.getUser === 'function') ? MCDev.auth.getUser() : null;

      db.collection('verification_requests').add({
        tier:      tier,
        reason:    reason,
        userId:    user ? (user.uid || '') : '',
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      })
      .then(function () {
        document.getElementById('verify-tier').selectedIndex = 0;
        document.getElementById('verify-reason').value = '';
        MCDev.toast('Verification application submitted successfully!');
      })
      .catch(function () {
        MCDev.toast('Failed to submit. Please try again.');
      });
    });
  }

  /* ─── DMCA ───────────────────────────────────────────────── */

  function initDmca() {
    var form      = document.getElementById('dmca-form');
    var statusEl  = document.getElementById('dmca-status');
    var submitBtn = document.getElementById('dmca-submit-btn');
    if (!form) return;

    function showStatus(message, type) {
      if (!statusEl) return;
      statusEl.textContent = message;
      statusEl.className = 'dmca-status ' + type;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var name        = document.getElementById('dmca-name').value.trim();
      var email       = document.getElementById('dmca-email').value.trim();
      var url         = document.getElementById('dmca-url').value.trim();
      var description = document.getElementById('dmca-description').value.trim();
      var declaration = document.getElementById('dmca-declaration').checked;

      // Reset status
      if (statusEl) {
        statusEl.className = 'dmca-status';
        statusEl.style.display = 'none';
      }

      // Validation
      if (!name || !email || !url || !description) {
        showStatus('Please fill in all required fields.', 'error');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showStatus('Please enter a valid email address.', 'error');
        return;
      }
      if (!declaration) {
        showStatus('You must check the good faith declaration to submit a takedown request.', 'error');
        return;
      }

      // Disable submit
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting…';
      }

      var db = MCDev._fbDb || firebase.firestore();
      db.collection('dmca_requests').add({
        fullName:                name,
        email:                   email,
        infringingUrl:           url,
        originalWorkDescription: description,
        goodFaithDeclaration:    true,
        status:                  'pending',
        submittedAt:             firebase.firestore.FieldValue.serverTimestamp()
      })
      .then(function () {
        showStatus('Your DMCA takedown request has been submitted successfully. We will review it and respond within 3–5 business days.', 'success');
        form.reset();
      })
      .catch(function () {
        showStatus('Something went wrong. Please try again or contact dmca@mcdev.store directly.', 'error');
      })
      .finally(function () {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><path d="M22 2L15 22L11 13L2 9L22 2Z"/></svg> Submit Takedown Request';
        }
      });
    });
  }

  /* ─── 404 ────────────────────────────────────────────────── */

  function init404() {
    var input = document.querySelector('.search-404 input, .not-found input[type="text"]');
    if (!input) return;

    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        var q = this.value.trim();
        if (q) window.location.href = '/search?q=' + encodeURIComponent(q);
      }
    });
  }

  /* ─── News ───────────────────────────────────────────────── */

  function initNews() {
    var pills = document.querySelectorAll('.filter-pill');
    if (!pills.length) return;

    pills.forEach(function (pill) {
      pill.addEventListener('click', function () {
        // Toggle active state
        pills.forEach(function (p) { p.classList.remove('active'); });
        pill.classList.add('active');

        var cat = pill.dataset.cat;
        document.querySelectorAll('.blog-card').forEach(function (card) {
          card.style.display = (cat === 'all' || card.dataset.category === cat) ? '' : 'none';
        });
      });
    });
  }

})();
