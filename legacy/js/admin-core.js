/* ============================================================
   MC Dev v2 — SHIELD Admin Data Layer  (admin-core.js)

   Loaded after mcdev-core.js on every /admin/*.html page.
   Firebase is already initialized by mcdev-core.js — this file
   must NOT call firebase.initializeApp() again, it just reuses
   the already-initialized default app via firebase.auth() /
   firebase.firestore().

   Exposes window.MCAdmin — see each admin page's inline <script>
   for the exact call sites this contract must satisfy.
   ============================================================ */
(function () {
  'use strict';

  function db() { return firebase.firestore(); }
  function fbAuth() { return firebase.auth(); }

  var _currentAdmin = null;

  // ════════════════════════════════════════════════════════════
  //  escapeHTML
  // ════════════════════════════════════════════════════════════
  function escapeHTML(str) {
    if (!str) return '';
    var div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // ════════════════════════════════════════════════════════════
  //  Toast — richer than MCDev.toast, targets css/admin.css's
  //  .toast-container/.toast/.toast-icon/.toast-content/
  //  .toast-title/.toast-desc/.toast-close classes.
  // ════════════════════════════════════════════════════════════
  var TOAST_ICONS = {
    success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    error:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
    warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    info:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
  };

  function toast(message, type) {
    type = (type === 'error' || type === 'warning' || type === 'info') ? type : 'success';

    var container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    var el = document.createElement('div');
    el.className = 'toast ' + type;
    el.innerHTML =
      '<span class="toast-icon">' + (TOAST_ICONS[type] || TOAST_ICONS.success) + '</span>' +
      '<div class="toast-content"><div class="toast-title">' + escapeHTML(message) + '</div></div>' +
      '<button class="toast-close" aria-label="Dismiss">&#10005;</button>';
    container.appendChild(el);

    var timer = setTimeout(remove, 4500);
    el.querySelector('.toast-close').addEventListener('click', remove);

    function remove() {
      clearTimeout(timer);
      if (!el.parentNode) return;
      el.classList.add('removing');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 150);
    }
  }

  // ════════════════════════════════════════════════════════════
  //  Audit log — every mutation writes here so admin/index.html's
  //  Security Feed / Activity Feed (currently zero writers) show
  //  real data.
  // ════════════════════════════════════════════════════════════
  function logAction(type, action, message) {
    db().collection('admin_logs').add({
      type: type,
      action: action,
      message: message,
      adminName: (_currentAdmin && _currentAdmin.displayName) || 'Admin',
      timestamp: firebase.firestore.FieldValue.serverTimestamp()
    }).catch(function (e) { console.warn('[MCAdmin] audit log failed:', e.message); });
  }

  // ════════════════════════════════════════════════════════════
  //  init() — dual-check auth: custom claim first, then the
  //  Firestore users/{uid} doc (mirrors mcdev-core.js's existing
  //  maintenance-bypass precedence). No redirect on failure —
  //  callers show err.message inline in #auth-gate-msg.
  // ════════════════════════════════════════════════════════════
  function init() {
    return new Promise(function (resolve, reject) {
      var auth = fbAuth();
      if (!auth) { reject(new Error('Firebase not loaded.')); return; }

      var unsubscribe = auth.onAuthStateChanged(function (user) {
        if (typeof unsubscribe === 'function') unsubscribe();

        if (!user) {
          reject(new Error('Access denied — admin privileges required.'));
          return;
        }

        user.getIdTokenResult().then(function (tokenResult) {
          if (tokenResult.claims && tokenResult.claims.admin === true) return true;
          return db().collection('users').doc(user.uid).get().then(function (doc) {
            return !!(doc.exists && (doc.data().role === 'admin' || doc.data().isAdmin === true));
          });
        }).then(function (isAdmin) {
          if (!isAdmin) {
            reject(new Error('Access denied — admin privileges required.'));
            return;
          }
          var adminObj = {
            uid: user.uid,
            displayName: user.displayName || (user.email ? user.email.split('@')[0] : 'Admin'),
            photoURL: user.photoURL || ''
          };
          _currentAdmin = adminObj;
          resolve(adminObj);
        }).catch(function (err) {
          reject(new Error(err.message || 'Access denied — admin privileges required.'));
        });
      }, function (err) {
        reject(new Error(err.message || 'Access denied — admin privileges required.'));
      });
    });
  }

  // ════════════════════════════════════════════════════════════
  //  USERS
  // ════════════════════════════════════════════════════════════
  var users = {
    getAll: function (pageSize, startAfterDoc) {
      var q = db().collection('users').orderBy('createdAt', 'desc').limit(pageSize || 25);
      if (startAfterDoc) q = q.startAfter(startAfterDoc);
      return q.get().then(function (snap) {
        var list = [];
        var lastDoc = null;
        snap.forEach(function (doc) {
          var d = doc.data(); d.id = doc.id;
          list.push(d);
          lastDoc = doc;
        });
        return { users: list, lastDoc: lastDoc };
      });
    },

    search: function (query) {
      var q = (query || '').trim().toLowerCase();
      if (!q) return Promise.resolve([]);
      return db().collection('users').limit(500).get().then(function (snap) {
        var results = [];
        snap.forEach(function (doc) {
          var d = doc.data(); d.id = doc.id;
          var name = (d.name || d.displayName || '').toLowerCase();
          var email = (d.email || '').toLowerCase();
          if (name.indexOf(q) !== -1 || email.indexOf(q) !== -1) results.push(d);
        });
        return results;
      });
    },

    getById: function (uid) {
      return db().collection('users').doc(uid).get().then(function (doc) {
        if (!doc.exists) return null;
        var d = doc.data(); d.id = doc.id;
        return d;
      });
    },

    ban: function (uid, reason) {
      return db().collection('users').doc(uid).update({
        banned: true,
        banReason: reason || ''
      }).then(function () {
        logAction('moderation', 'ban_user', 'Banned user ' + uid + (reason ? ' — ' + reason : ''));
      });
    },

    suspend: function (uid, reason, expiryDateOrNull) {
      return db().collection('users').doc(uid).update({
        suspended: true,
        suspendReason: reason || '',
        suspendExpiresAt: expiryDateOrNull ? firebase.firestore.Timestamp.fromDate(expiryDateOrNull) : null
      }).then(function () {
        logAction('moderation', 'suspend_user', 'Suspended user ' + uid + (reason ? ' — ' + reason : ''));
      });
    },

    unban: function (uid) {
      return db().collection('users').doc(uid).update({
        banned: false,
        banReason: '',
        suspended: false,
        suspendReason: '',
        suspendExpiresAt: null
      }).then(function () {
        logAction('moderation', 'unban_user', 'Unbanned user ' + uid);
      });
    },

    setCreator: function (uid, bool) {
      return db().collection('users').doc(uid).update({ isCreator: !!bool }).then(function () {
        logAction('moderation', 'set_creator', (bool ? 'Promoted' : 'Demoted') + ' user ' + uid + (bool ? ' to creator' : ' from creator'));
      });
    },

    setRole: function (uid, role) {
      return db().collection('users').doc(uid).update({ role: role }).then(function () {
        logAction('security', 'set_role', 'Set role of user ' + uid + ' to ' + role);
      });
    }
  };

  // ════════════════════════════════════════════════════════════
  //  REPORTS
  // ════════════════════════════════════════════════════════════
  var reports = {
    getAll: function (pageSize, startAfterDoc) {
      var q = db().collection('reports').orderBy('createdAt', 'desc').limit(pageSize || 25);
      if (startAfterDoc) q = q.startAfter(startAfterDoc);
      return q.get().then(function (snap) {
        var list = [];
        var lastDoc = null;
        snap.forEach(function (doc) {
          var d = doc.data(); d.id = doc.id;
          list.push(d);
          lastDoc = doc;
        });
        return { reports: list, lastDoc: lastDoc };
      });
    },

    investigate: function (id, opts) {
      var update = { status: 'investigating' };
      if (opts && opts.adminNotes !== undefined) update.adminNotes = opts.adminNotes;
      return db().collection('reports').doc(id).update(update).then(function () {
        logAction('moderation', 'investigate_report', 'Marked report ' + id + ' as investigating');
      });
    },

    resolve: function (id, opts) {
      opts = opts || {};
      return db().collection('reports').doc(id).update({
        status: 'resolved',
        outcome: opts.outcome || '',
        adminNotes: opts.adminNotes || ''
      }).then(function () {
        logAction('moderation', 'resolve_report', 'Resolved report ' + id + ' — ' + (opts.outcome || 'no outcome'));
      });
    },

    dismiss: function (id, opts) {
      opts = opts || {};
      return db().collection('reports').doc(id).update({
        status: 'dismissed',
        dismissReason: opts.reason || '',
        adminNotes: opts.adminNotes || ''
      }).then(function () {
        logAction('moderation', 'dismiss_report', 'Dismissed report ' + id);
      });
    },

    updateNotes: function (id, notes) {
      return db().collection('reports').doc(id).update({ adminNotes: notes || '' });
    }
  };

  // ════════════════════════════════════════════════════════════
  //  DMCA
  // ════════════════════════════════════════════════════════════
  var dmca = {
    getAll: function (pageSize, startAfterDoc) {
      var q = db().collection('dmca_requests').orderBy('createdAt', 'desc').limit(pageSize || 25);
      if (startAfterDoc) q = q.startAfter(startAfterDoc);
      return q.get().then(function (snap) {
        var list = [];
        var lastDoc = null;
        snap.forEach(function (doc) {
          var d = doc.data(); d.id = doc.id;
          list.push(d);
          lastDoc = doc;
        });
        return { requests: list, lastDoc: lastDoc };
      });
    },

    validate: function (id) {
      return db().collection('dmca_requests').doc(id).update({ status: 'validated' }).then(function () {
        logAction('moderation', 'validate_dmca', 'Validated DMCA request ' + id);
      });
    },

    requestCounter: function (id) {
      return db().collection('dmca_requests').doc(id).update({ status: 'counter-filed' }).then(function () {
        logAction('moderation', 'dmca_counter', 'Requested counter-notice for DMCA ' + id);
      });
    },

    resolve: function (id) {
      return db().collection('dmca_requests').doc(id).update({ status: 'resolved' }).then(function () {
        logAction('moderation', 'resolve_dmca', 'Resolved DMCA request ' + id);
      });
    }
  };

  // ════════════════════════════════════════════════════════════
  //  CONFIG (site_config/global)
  // ════════════════════════════════════════════════════════════
  var config = {
    get: function () {
      return db().collection('site_config').doc('global').get().then(function (doc) {
        return doc.exists ? doc.data() : {};
      });
    },

    update: function (partialObj) {
      return db().collection('site_config').doc('global').set(partialObj, { merge: true }).then(function () {
        logAction('config', 'update_config', 'Updated site settings: ' + Object.keys(partialObj).join(', '));
      });
    },

    setMaintenance: function (enabled, message, endDateOrNull) {
      return db().collection('site_config').doc('global').set({
        maintenanceMode: !!enabled,
        maintenanceMessage: message || '',
        maintenanceEndTime: endDateOrNull ? firebase.firestore.Timestamp.fromDate(endDateOrNull) : null
      }, { merge: true }).then(function () {
        logAction('config', 'set_maintenance', enabled ? 'Enabled maintenance mode' : 'Disabled maintenance mode');
      });
    }
  };

  // ════════════════════════════════════════════════════════════
  //  PUBLIC API
  // ════════════════════════════════════════════════════════════
  window.MCAdmin = {
    init: init,
    escapeHTML: escapeHTML,
    toast: toast,
    users: users,
    reports: reports,
    dmca: dmca,
    config: config
  };

})();
