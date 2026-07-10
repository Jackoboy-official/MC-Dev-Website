/* ============================================================
   MC Dev v2 — Core Data Layer
   
   Replaces both firebase-init.js AND mcdev-data.js from v1.
   
   Architecture:
   - Firebase is initialized inline (no separate file)
   - MCDev.onReady(cb) pattern eliminates auth race conditions
   - localStorage is the CACHE (fast, synchronous reads for UI)
   - Firestore is the SOURCE OF TRUTH (async, persistent)
   - On writes: update localStorage immediately, sync to Firestore
   - On auth change: pull Firestore data → merge into localStorage
   
   Style rules:
   - var (not const/let) for maximum browser compat
   - .then() chains (not async/await) in core code
   - Every Firestore write has a .catch() handler
   - Everything wrapped in an IIFE
   ============================================================ */
(function () {
  'use strict';

  // ════════════════════════════════════════════════════════════
  //  SECTION 1 — Firebase Initialization
  //  Runs immediately when the script loads.
  // ════════════════════════════════════════════════════════════
  var firebaseConfig = {
    apiKey:            'AIzaSyAr02CI4xCxf9TKoYStQhKn9LbeqrfmK-8',
    authDomain:        'mc-dev-6f0f2.firebaseapp.com',
    projectId:         'mc-dev-6f0f2',
    storageBucket:     'mc-dev-6f0f2.firebasestorage.app',
    messagingSenderId: '447193776468',
    appId:             '1:447193776468:web:5edae07059a77279ffc8c1'
  };

  var _fbAuth      = null;
  var _fbDb        = null;
  var _fbStorage   = null;
  var _fbFunctions = null;

  if (typeof firebase !== 'undefined') {
    firebase.initializeApp(firebaseConfig);
    _fbAuth    = firebase.auth();
    _fbDb      = firebase.firestore();
    _fbStorage = firebase.storage();
    // Only pages that load firebase-functions-compat.js get a working
    // Cloud Functions client (checkout/credits/Connect onboarding pages).
    if (typeof firebase.functions === 'function') {
      _fbFunctions = firebase.functions();
    }

    // Enable offline persistence (safe to fail)
    _fbDb.enablePersistence({ synchronizeTabs: true }).catch(function (err) {
      if (err.code === 'failed-precondition') {
        console.warn('[MCDev] Firestore persistence failed: multiple tabs open');
      } else if (err.code === 'unimplemented') {
        console.warn('[MCDev] Firestore persistence not available in this browser');
      }
    });
  } else {
    console.error('[MCDev] Firebase SDK not loaded. Check CDN scripts in <head>.');
  }

  // ── Maintenance Mode Check ──
  // Waits for auth state to resolve so admins can bypass.
  // Skip on admin pages, maintenance page, banned/suspended pages.
  var _currentPath = window.location.pathname;
  var _skipMaintCheck = (
    _currentPath.indexOf('/admin') === 0 ||
    _currentPath.indexOf('/maintenance') === 0 ||
    _currentPath.indexOf('/banned') === 0 ||
    _currentPath.indexOf('/suspended') === 0 ||
    _currentPath.indexOf('/appeal') === 0
  );

  if (_fbDb && !_skipMaintCheck) {
    _fbDb.collection('site_config').doc('global').get().then(function (doc) {
      if (!doc.exists || doc.data().maintenanceMode !== true) return;

      // Maintenance is ON — wait for auth to resolve before redirecting
      _fbAuth.onAuthStateChanged(function _maintCheck(user) {
        // Unsubscribe after first call so this only runs once
        _fbAuth.onAuthStateChanged(function () {});

        if (user) {
          // Check custom claims first
          user.getIdTokenResult().then(function (tokenResult) {
            if (tokenResult.claims.admin === true) return; // Admin bypasses

            // Fallback: check Firestore user doc
            _fbDb.collection('users').doc(user.uid).get().then(function (userDoc) {
              if (userDoc.exists && (userDoc.data().role === 'admin' || userDoc.data().isAdmin === true)) {
                return; // Admin bypasses
              }
              window.location.href = '/maintenance';
            }).catch(function () {
              window.location.href = '/maintenance';
            });
          }).catch(function () {
            window.location.href = '/maintenance';
          });
        } else {
          // Not logged in — redirect
          window.location.href = '/maintenance';
        }
      });
    }).catch(function () { /* Config doc doesn't exist yet */ });
  }


  // -- Site config cache (for moderation checks) --
  var _siteConfig = null;
  function _getSiteConfig() {
    if (_siteConfig) return Promise.resolve(_siteConfig);
    if (!db()) return Promise.resolve({});
    return db().collection('site_config').doc('global').get()
      .then(function (doc) {
        _siteConfig = doc.exists ? doc.data() : {};
        return _siteConfig;
      })
      .catch(function () { return {}; });
  }
  function _isUserAdmin() {
    var u = getLocalObj('user');
    return u.role === 'admin' || u.isAdmin === true;
  }

  // ════════════════════════════════════════════════════════════
  //  SECTION 2 — Internal Helpers
  // ════════════════════════════════════════════════════════════

  // -- Shorthand references (null-safe) --
  function db()        { return _fbDb; }
  function fbauth()    { return _fbAuth; }
  function storage()   { return _fbStorage; }
  function functions() { return _fbFunctions; }
  function uid() {
    var a = fbauth();
    return (a && a.currentUser) ? a.currentUser.uid : null;
  }

  // -- localStorage cache helpers --
  function getLocal(key) {
    try { return JSON.parse(localStorage.getItem('mcdev_' + key)) || []; }
    catch (e) { return []; }
  }
  function setLocal(key, data) {
    localStorage.setItem('mcdev_' + key, JSON.stringify(data));
  }
  function getLocalObj(key) {
    try { return JSON.parse(localStorage.getItem('mcdev_' + key)) || {}; }
    catch (e) { return {}; }
  }
  function setLocalObj(key, data) {
    localStorage.setItem('mcdev_' + key, JSON.stringify(data));
  }

  // -- Firestore sync helpers --
  function syncToFirestore(collection, data) {
    var u = uid();
    if (!u || !db()) return;
    db().collection('users').doc(u).collection(collection).doc('data')
      .set({ items: data, updatedAt: firebase.firestore.FieldValue.serverTimestamp() })
      .catch(function (e) { console.warn('[MCDev] Sync failed (' + collection + '):', e.message); });
  }

  function syncUserDoc(userData) {
    var u = uid();
    if (!u || !db()) return;
    db().collection('users').doc(u).set(userData, { merge: true })
      .catch(function (e) { console.warn('[MCDev] User sync failed:', e.message); });
  }

  function pullFromFirestore(collection, localKey) {
    var u = uid();
    if (!u || !db()) return Promise.resolve();
    return db().collection('users').doc(u).collection(collection).doc('data')
      .get()
      .then(function (doc) {
        if (doc.exists && doc.data().items) {
          setLocal(localKey, doc.data().items);
        }
      })
      .catch(function (e) { console.warn('[MCDev] Pull failed (' + collection + '):', e.message); });
  }

  // -- Client-side sort helper (avoids composite indexes) --
  function sortByCreatedAtDesc(arr) {
    arr.sort(function (a, b) {
      var ta = (a.createdAt && a.createdAt.toMillis) ? a.createdAt.toMillis() : 0;
      var tb = (b.createdAt && b.createdAt.toMillis) ? b.createdAt.toMillis() : 0;
      return tb - ta;
    });
    return arr;
  }

  // -- Map Firestore snapshot docs → plain objects with .id --
  function mapDocs(snap) {
    return snap.docs.map(function (doc) {
      var d = doc.data();
      d.id = doc.id;
      return d;
    });
  }

  // -- Sanitize a filename for Storage paths --
  function sanitizeFilename(name) {
    return name.replace(/[^a-zA-Z0-9._-]/g, '_').substring(0, 100);
  }

  // -- File validation (shared by all upload helpers) --
  function validateFile(file, opts) {
    opts = opts || {};
    var maxSize      = opts.maxSize || 50 * 1024 * 1024; // 50 MB default
    var allowedTypes = opts.types || null;
    var name         = file.name || '';

    // Path-traversal protection
    if (name.indexOf('..') !== -1 || name.indexOf('/') !== -1 ||
        name.indexOf('\\') !== -1 || name.indexOf('\0') !== -1) {
      return 'Invalid filename: contains forbidden characters';
    }
    if (name.length > 100) {
      return 'Filename too long (max 100 characters)';
    }
    if (file.size > maxSize) {
      var maxMB = Math.round(maxSize / (1024 * 1024));
      return 'File too large (max ' + maxMB + 'MB, got ' + Math.round(file.size / (1024 * 1024)) + 'MB)';
    }
    if (allowedTypes && allowedTypes.length > 0) {
      var match = allowedTypes.some(function (t) {
        if (t.indexOf('/*') !== -1) return file.type.indexOf(t.replace('/*', '/')) === 0;
        return file.type === t;
      });
      if (!match) return 'Invalid file type: ' + (file.type || 'unknown') + '. Allowed: ' + allowedTypes.join(', ');
    }
    return null; // valid
  }


  // ════════════════════════════════════════════════════════════
  //  SECTION 3 — onReady() Pattern
  //  Pages call MCDev.onReady(fn). Callbacks fire ONCE after
  //  onAuthStateChanged first resolves (logged-in OR not).
  // ════════════════════════════════════════════════════════════
  var _readyCallbacks = [];
  var _isReady        = false;

  function onReady(callback) {
    if (typeof callback !== 'function') return;
    if (_isReady) {
      // Already resolved — fire immediately
      try { callback(); } catch (e) { console.error('[MCDev] onReady callback error:', e); }
    } else {
      _readyCallbacks.push(callback);
    }
  }

  function _fireReady() {
    _isReady = true;
    var cbs = _readyCallbacks.slice(); // snapshot
    _readyCallbacks = [];
    for (var i = 0; i < cbs.length; i++) {
      try { cbs[i](); } catch (e) { console.error('[MCDev] onReady callback error:', e); }
    }
  }

  // Bootstrap: listen for auth state, fire onReady on first event
  var _authFiredOnce = false;

  if (fbauth()) {
    fbauth().onAuthStateChanged(function (firebaseUser) {
      if (firebaseUser) {
        // User is signed in — pull data, then fire ready
        localStorage.setItem('mcdev_logged_in', 'true');
        auth._onAuthSuccess(firebaseUser)
          .then(function () {
            if (!_authFiredOnce) { _authFiredOnce = true; _fireReady(); }
            // Notify any manual onAuthChanged listeners
            _authListeners.forEach(function (fn) { try { fn(true); } catch (e) { console.error(e); } });
          })
          .catch(function (e) {
            console.error('[MCDev] Auth bootstrap failed:', e);
            if (!_authFiredOnce) { _authFiredOnce = true; _fireReady(); }
          });
      } else {
        // Not signed in
        localStorage.removeItem('mcdev_logged_in');
        if (!_authFiredOnce) { _authFiredOnce = true; _fireReady(); }
        _authListeners.forEach(function (fn) { try { fn(false); } catch (e) { console.error(e); } });
      }
    });
  } else {
    // Firebase not loaded — fire ready immediately so pages still work
    _fireReady();
  }

  // Manual auth-change listeners (registered via auth.onAuthChanged)
  var _authListeners = [];


  // ════════════════════════════════════════════════════════════
  //  SECTION 4 — AUTH
  // ════════════════════════════════════════════════════════════
  var auth = {
    isLoggedIn: function () {
      var a = fbauth();
      if (a && a.currentUser) return true;
      return localStorage.getItem('mcdev_logged_in') === 'true';
    },

    getUser: function () {
      return getLocalObj('user');
    },

    setUser: function (data) {
      setLocalObj('user', data);
      syncUserDoc(data);
    },

    isCreator: function () {
      return getLocalObj('user').isCreator === true;
    },

    // -- Email / Password Sign In --
    signInWithEmail: function (email, password) {
      var a = fbauth();
      if (!a) return Promise.reject(new Error('Firebase not loaded'));
      return a.signInWithEmailAndPassword(email, password)
        .then(function (result) {
          return auth._onAuthSuccess(result.user);
        });
    },

    // -- Email / Password Sign Up --
    signUpWithEmail: function (email, password, name) {
      var a = fbauth();
      if (!a) return Promise.reject(new Error('Firebase not loaded'));
      return a.createUserWithEmailAndPassword(email, password)
        .then(function (result) {
          return result.user.updateProfile({ displayName: name || '' })
            .then(function () { return auth._onAuthSuccess(result.user, name); });
        });
    },

    // -- Google Sign In --
    signInWithGoogle: function () {
      var a = fbauth();
      if (!a) return Promise.reject(new Error('Firebase not loaded'));
      var provider = new firebase.auth.GoogleAuthProvider();
      return a.signInWithPopup(provider)
        .then(function (result) {
          return auth._onAuthSuccess(result.user);
        });
    },

    // -- Sign Out --
    logout: function () {
      // Check localStorage cache first (fast path)
      var cached = getLocalObj('user');
      if (cached.banned === true) {
        window.location.href = '/banned';
        return;
      }
      if (cached.suspended === true) {
        window.location.href = '/suspended';
        return;
      }

      // Also check Firestore in real-time (catches bans applied while user is browsing)
      var u = uid();
      if (u && db()) {
        db().collection('users').doc(u).get().then(function (doc) {
          if (doc.exists) {
            var data = doc.data();
            if (data.banned === true) {
              setLocalObj('user', data);
              sessionStorage.setItem('mcdev_ban_reason', data.banReason || '');
              window.location.href = '/banned';
              return;
            }
            if (data.suspended === true) {
              setLocalObj('user', data);
              sessionStorage.setItem('mcdev_suspend_reason', data.suspendReason || '');
              sessionStorage.setItem('mcdev_suspend_expires', data.suspendExpiresAt ? (data.suspendExpiresAt.toDate ? data.suspendExpiresAt.toDate().toISOString() : data.suspendExpiresAt) : '');
              window.location.href = '/suspended';
              return;
            }
          }
          // Not banned — proceed with normal sign out
          auth._doSignOut();
        }).catch(function () {
          // Firestore failed — allow sign out as fallback
          auth._doSignOut();
        });
      } else {
        auth._doSignOut();
      }
    },

    // -- Internal: actual sign-out logic --
    _doSignOut: function () {
      var a = fbauth();
      if (a) a.signOut().catch(function (e) { console.warn('[MCDev] Sign-out error:', e.message); });
      localStorage.removeItem('mcdev_logged_in');
      localStorage.removeItem('mcdev_user');
      localStorage.removeItem('mcdev_cart');
      localStorage.removeItem('mcdev_wishlist');
      localStorage.removeItem('mcdev_library');
      localStorage.removeItem('mcdev_orders');
      localStorage.removeItem('mcdev_notifications');
      localStorage.removeItem('mcdev_messages');
      window.location.href = '/auth/signin';
    },

    // -- Register a listener for auth state changes --
    onAuthChanged: function (callback) {
      if (typeof callback === 'function') {
        _authListeners.push(callback);
      }
    },

    // ── Internal: Process successful authentication ──
    _onAuthSuccess: function (firebaseUser, displayName) {
      if (!db()) return Promise.reject(new Error('Firestore not loaded'));

      localStorage.setItem('mcdev_logged_in', 'true');
      // Null-safe email access
      var email = (firebaseUser && firebaseUser.email) ? firebaseUser.email : '';
      var name  = displayName || (firebaseUser && firebaseUser.displayName)
                  || (email ? email.split('@')[0] : 'User');

      return db().collection('users').doc(firebaseUser.uid).get()
        .then(function (doc) {
          var userData;
          if (doc.exists) {
            userData       = doc.data();
            userData.name  = userData.name || name;
            userData.email = userData.email || email;

            // ── Ban/Suspend Check ──
            // Skip redirect on admin pages (admins manage bans there)
            // On /banned, /suspended, and /appeal pages, still load data but don't redirect
            var path = window.location.pathname;
            var onBanPage = (path.indexOf('/banned') === 0 || path.indexOf('/suspended') === 0 || path.indexOf('/appeal') === 0);
            var isAdminPage = (path.indexOf('/admin') === 0);

            if (!isAdminPage) {
              // Check if user is banned
              if (userData.banned === true) {
                // Store in localStorage so logout() can check it
                setLocalObj('user', userData);
                sessionStorage.setItem('mcdev_ban_reason', userData.banReason || '');
                if (!onBanPage) {
                  window.location.href = '/banned';
                  return Promise.reject(new Error('Account banned'));
                }
              }

              // Check if user is suspended
              if (userData.suspended === true) {
                var expiresAt = userData.suspendExpiresAt;
                var expired = false;
                if (expiresAt) {
                  var expiryDate = expiresAt.toDate ? expiresAt.toDate() : new Date(expiresAt);
                  if (expiryDate <= new Date()) {
                    expired = true;
                    // Auto-unsuspend: suspension has expired
                    db().collection('users').doc(firebaseUser.uid).update({
                      suspended: false, suspendReason: '', suspendExpiresAt: null
                    }).catch(function () {});
                    userData.suspended = false;
                  }
                }
                if (!expired && userData.suspended) {
                  setLocalObj('user', userData);
                  sessionStorage.setItem('mcdev_suspend_reason', userData.suspendReason || '');
                  sessionStorage.setItem('mcdev_suspend_expires', expiresAt ? (expiresAt.toDate ? expiresAt.toDate().toISOString() : expiresAt) : '');
                  if (!onBanPage) {
                    window.location.href = '/suspended';
                    return Promise.reject(new Error('Account suspended'));
                  }
                }
              }
            }
          } else {
            userData = {
              name:      name,
              email:     email,
              avatar:    '',
              isCreator: false,
              createdAt: firebase.firestore.FieldValue.serverTimestamp()
            };
            db().collection('users').doc(firebaseUser.uid).set(userData)
              .catch(function (e) { console.warn('[MCDev] User doc create failed:', e.message); });
          }
          setLocalObj('user', userData);
          return userData;
        })
        .then(function (userData) {
          return Promise.all([
            pullFromFirestore('cart',          'cart'),
            pullFromFirestore('wishlist',      'wishlist'),
            pullFromFirestore('library',       'library'),
            pullFromFirestore('orders',        'orders'),
            pullFromFirestore('notifications', 'notifications'),
            pullFromFirestore('messages',      'messages')
          ]).then(function () { return userData; });
        })
        .catch(function (e) {
          console.error('[MCDev] _onAuthSuccess failed:', e);
          // Still set minimal user data so the UI isn't broken
          setLocalObj('user', { name: name, email: email, avatar: '', isCreator: false });
          return getLocalObj('user');
        });
    }
  };


  // ════════════════════════════════════════════════════════════
  //  SECTION 5 — CART
  // ════════════════════════════════════════════════════════════
  var cart = {
    getAll: function ()  { return getLocal('cart'); },
    getCount: function () { return getLocal('cart').length; },
    getTotal: function () {
      return getLocal('cart').reduce(function (sum, item) { return sum + (item.price || 0); }, 0);
    },
    add: function (item) {
      var items = getLocal('cart');
      if (items.some(function (i) { return i.id === item.id; })) return false;
      items.push(item);
      setLocal('cart', items);
      syncToFirestore('cart', items);
      return true;
    },
    remove: function (id) {
      var items = getLocal('cart').filter(function (i) { return i.id !== id; });
      setLocal('cart', items);
      syncToFirestore('cart', items);
      return items;
    },
    clear: function () {
      setLocal('cart', []);
      syncToFirestore('cart', []);
    },
    has: function (id) {
      return getLocal('cart').some(function (i) { return i.id === id; });
    }
  };


  // ════════════════════════════════════════════════════════════
  //  SECTION 6 — WISHLIST
  // ════════════════════════════════════════════════════════════
  var wishlist = {
    getAll: function ()  { return getLocal('wishlist'); },
    getCount: function () { return getLocal('wishlist').length; },
    add: function (item) {
      var items = getLocal('wishlist');
      if (items.some(function (i) { return i.id === item.id; })) return false;
      items.push(item);
      setLocal('wishlist', items);
      syncToFirestore('wishlist', items);
      return true;
    },
    remove: function (id) {
      var items = getLocal('wishlist').filter(function (i) { return i.id !== id; });
      setLocal('wishlist', items);
      syncToFirestore('wishlist', items);
      return items;
    },
    has: function (id) {
      return getLocal('wishlist').some(function (i) { return i.id === id; });
    },
    clear: function () {
      setLocal('wishlist', []);
      syncToFirestore('wishlist', []);
    }
  };


  // ════════════════════════════════════════════════════════════
  //  SECTION 7 — LIBRARY (purchased items)
  // ════════════════════════════════════════════════════════════
  var library = {
    getAll: function ()  { return getLocal('library'); },
    getCount: function () { return getLocal('library').length; },
    add: function (item) {
      var items = getLocal('library');
      if (items.some(function (i) { return i.id === item.id; })) return false;
      items.push(item);
      setLocal('library', items);
      syncToFirestore('library', items);
      return true;
    },
    has: function (id) {
      return getLocal('library').some(function (i) { return i.id === id; });
    }
  };


  // ════════════════════════════════════════════════════════════
  //  SECTION 8 — NOTIFICATIONS
  //  Schema: { text, icon, color, time, type, unread, refId }
  //  Deduplication: skip if text + refId already exists
  // ════════════════════════════════════════════════════════════
  var notifications = {
    getAll: function () { return getLocal('notifications'); },

    getUnreadCount: function () {
      return getLocal('notifications').filter(function (n) { return n.unread; }).length;
    },

    add: function (notif) {
      var items = getLocal('notifications');
      // Deduplication: same text + refId (or same text + time as fallback)
      var isDupe = items.some(function (n) {
        if (notif.refId && n.refId) return n.refId === notif.refId && n.text === notif.text;
        return n.text === notif.text && n.time === notif.time;
      });
      if (isDupe) return;
      // Ensure standardised schema
      var entry = {
        text:   notif.text   || '',
        icon:   notif.icon   || '🔔',
        color:  notif.color  || '#555',
        time:   notif.time   || new Date().toLocaleString(),
        type:   notif.type   || 'general',
        unread: notif.unread !== undefined ? notif.unread : true,
        refId:  notif.refId  || ''
      };
      items.unshift(entry);
      setLocal('notifications', items);
      syncToFirestore('notifications', items);
    },

    markAllRead: function () {
      var items = getLocal('notifications').map(function (n) {
        return Object.assign({}, n, { unread: false });
      });
      setLocal('notifications', items);
      syncToFirestore('notifications', items);
    },

    clear: function () {
      setLocal('notifications', []);
      syncToFirestore('notifications', []);
    }
  };


  // ════════════════════════════════════════════════════════════
  //  SECTION 9 — MESSAGES
  // ════════════════════════════════════════════════════════════
  var messages = {
    getAll: function () { return getLocal('messages'); },

    getUnreadCount: function () {
      return getLocal('messages').filter(function (m) { return m.unread; }).length;
    },

    add: function (convo) {
      var items = getLocal('messages');
      items.push(convo);
      setLocal('messages', items);
      syncToFirestore('messages', items);
    },

    update: function (convoList) {
      setLocal('messages', convoList);
      syncToFirestore('messages', convoList);
    },

    clear: function () {
      setLocal('messages', []);
      syncToFirestore('messages', []);
    }
  };


  // ════════════════════════════════════════════════════════════
  //  SECTION 10 — ORDERS
  // ════════════════════════════════════════════════════════════
  var orders = {
    getAll: function ()  { return getLocal('orders'); },
    getCount: function () { return getLocal('orders').length; },

    getLast: function () {
      var items = getLocal('orders');
      return items.length ? items[items.length - 1] : null;
    },

    add: function (order) {
      var items = getLocal('orders');
      items.push(order);
      setLocal('orders', items);
      syncToFirestore('orders', items);

      // Also write to global orders collection for seller dashboards
      if (db() && uid()) {
        var globalOrder        = Object.assign({}, order);
        globalOrder.buyerId    = uid();
        globalOrder.buyerName  = auth.getUser().name || '';
        globalOrder.buyerEmail = auth.getUser().email || '';
        globalOrder.createdAt  = firebase.firestore.FieldValue.serverTimestamp();
        db().collection('orders').add(globalOrder)
          .catch(function (e) { console.warn('[MCDev] Global order write failed:', e.message); });
      }
    }
  };


  // ════════════════════════════════════════════════════════════
  //  SECTION 11 — PRODUCTS (Firestore CRUD)
  // ════════════════════════════════════════════════════════════
  var products = {
    create: function (productData) {
      if (!db() || !uid()) return Promise.reject(new Error('Not authenticated'));
      productData.creatorId   = uid();
      productData.creatorName = auth.getUser().name || '';
      productData.downloads   = 0;
      productData.rating      = 0;
      productData.reviewCount = 0;
      productData.status      = _isUserAdmin() ? 'active' : 'pending_review';
      productData.createdAt   = firebase.firestore.FieldValue.serverTimestamp();
      productData.updatedAt   = firebase.firestore.FieldValue.serverTimestamp();
      return db().collection('products').add(productData);
    },

    get: function (productId) {
      if (!db()) return Promise.reject(new Error('Firestore not loaded'));
      return db().collection('products').doc(productId).get()
        .then(function (doc) {
          if (!doc.exists) return null;
          var data = doc.data(); data.id = doc.id; return data;
        });
    },

    getByCreator: function (creatorId, includeAll) {
      if (!db()) return Promise.resolve([]);
      var q = db().collection('products')
        .where('creatorId', '==', creatorId || uid());
      if (!includeAll) q = q.where('status', '==', 'active');
      return q.get()
        .then(function (snap) { return sortByCreatedAtDesc(mapDocs(snap)); });
    },

    search: function (query, filters) {
      if (!db()) return Promise.resolve([]);
      return db().collection('products').where('status', '==', 'active').limit(200).get()
        .then(function (snap) {
          var results = sortByCreatedAtDesc(mapDocs(snap));
          if (filters && filters.category) {
            results = results.filter(function (p) { return p.category === filters.category; });
          }
          if (filters && filters.platform) {
            results = results.filter(function (p) {
              return p.platforms && p.platforms.indexOf(filters.platform) !== -1;
            });
          }
          if (query) {
            var q = query.toLowerCase();
            results = results.filter(function (p) {
              return (p.name && p.name.toLowerCase().indexOf(q) !== -1) ||
                     (p.description && p.description.toLowerCase().indexOf(q) !== -1) ||
                     (p.category && p.category.toLowerCase().indexOf(q) !== -1);
            });
          }
          return results.slice(0, 50);
        });
    },

    getRecent: function (limit) {
      if (!db()) return Promise.resolve([]);
      return db().collection('products').where('status', '==', 'active').limit(200).get()
        .then(function (snap) {
          return sortByCreatedAtDesc(mapDocs(snap)).slice(0, limit || 12);
        });
    },

    update: function (productId, data) {
      if (!db()) return Promise.reject(new Error('Firestore not loaded'));
      data.updatedAt = firebase.firestore.FieldValue.serverTimestamp();
      return db().collection('products').doc(productId).update(data);
    },

    remove: function (productId) {
      if (!db()) return Promise.reject(new Error('Firestore not loaded'));
      return db().collection('products').doc(productId).delete();
    }
  };


  // ════════════════════════════════════════════════════════════
  //  SECTION 12 — SERVICES (Firestore CRUD)
  // ════════════════════════════════════════════════════════════
  var services = {
    create: function (serviceData) {
      if (!db() || !uid()) return Promise.reject(new Error('Not authenticated'));
      serviceData.creatorId       = uid();
      serviceData.creatorName     = auth.getUser().name || '';
      serviceData.completedOrders = 0;
      serviceData.rating          = 0;
      serviceData.reviewCount     = 0;
      serviceData.status          = _isUserAdmin() ? 'active' : 'pending_review';
      serviceData.createdAt       = firebase.firestore.FieldValue.serverTimestamp();
      return db().collection('services').add(serviceData);
    },

    get: function (serviceId) {
      if (!db()) return Promise.reject(new Error('Firestore not loaded'));
      return db().collection('services').doc(serviceId).get()
        .then(function (doc) {
          if (!doc.exists) return null;
          var data = doc.data(); data.id = doc.id; return data;
        });
    },

    getByCreator: function (creatorId, includeAll) {
      if (!db()) return Promise.resolve([]);
      var q = db().collection('services')
        .where('creatorId', '==', creatorId || uid());
      if (!includeAll) q = q.where('status', '==', 'active');
      return q.get()
        .then(function (snap) { return sortByCreatedAtDesc(mapDocs(snap)); });
    },

    search: function (query) {
      if (!db()) return Promise.resolve([]);
      return db().collection('services').where('status', '==', 'active').limit(200).get()
        .then(function (snap) {
          var results = sortByCreatedAtDesc(mapDocs(snap));
          if (query) {
            var q = query.toLowerCase();
            results = results.filter(function (s) {
              return (s.name && s.name.toLowerCase().indexOf(q) !== -1) ||
                     (s.description && s.description.toLowerCase().indexOf(q) !== -1);
            });
          }
          return results;
        });
    },

    update: function (serviceId, data) {
      if (!db()) return Promise.reject(new Error('Firestore not loaded'));
      data.updatedAt = firebase.firestore.FieldValue.serverTimestamp();
      return db().collection('services').doc(serviceId).update(data);
    },

    remove: function (serviceId) {
      if (!db()) return Promise.reject(new Error('Firestore not loaded'));
      return db().collection('services').doc(serviceId).delete();
    }
  };


  // ════════════════════════════════════════════════════════════
  //  SECTION 13 — REVIEWS (Firestore)
  //  Uses client-side sort (no .orderBy) to avoid index issues.
  // ════════════════════════════════════════════════════════════
  var reviews = {
    add: function (review) {
      if (!db() || !uid()) return Promise.reject(new Error('Not authenticated'));
      review.reviewerId   = uid();
      review.reviewerName = auth.getUser().name || 'Anonymous';
      review.createdAt    = firebase.firestore.FieldValue.serverTimestamp();
      return db().collection('reviews').add(review);
    },

    getForProduct: function (productId) {
      if (!db()) return Promise.resolve([]);
      return db().collection('reviews')
        .where('productId', '==', productId)
        .limit(50)
        .get()
        .then(function (snap) { return sortByCreatedAtDesc(mapDocs(snap)); });
    },

    getForService: function (serviceId) {
      if (!db()) return Promise.resolve([]);
      return db().collection('reviews')
        .where('serviceId', '==', serviceId)
        .limit(50)
        .get()
        .then(function (snap) { return sortByCreatedAtDesc(mapDocs(snap)); });
    }
  };


  // ════════════════════════════════════════════════════════════
  //  SECTION 14 — QUOTES (Scoping Forms / Quote Requests)
  // ════════════════════════════════════════════════════════════
  var quotes = {
    submit: function (data) {
      if (!db() || !uid()) return Promise.reject(new Error('Not authenticated'));
      data.clientId    = uid();
      data.clientName  = auth.getUser().name || '';
      data.clientEmail = auth.getUser().email || '';
      data.status      = 'pending';
      data.createdAt   = firebase.firestore.FieldValue.serverTimestamp();
      return db().collection('quotes').add(data);
    },

    getForCreator: function (creatorId) {
      if (!db()) return Promise.resolve([]);
      return db().collection('quotes')
        .where('creatorId', '==', creatorId || uid())
        .limit(100)
        .get()
        .then(function (snap) { return sortByCreatedAtDesc(mapDocs(snap)); });
    },

    getByClient: function () {
      if (!db() || !uid()) return Promise.resolve([]);
      return db().collection('quotes')
        .where('clientId', '==', uid())
        .limit(50)
        .get()
        .then(function (snap) { return mapDocs(snap); });
    },

    update: function (quoteId, data) {
      if (!db()) return Promise.reject(new Error('Firestore not loaded'));
      data.updatedAt = firebase.firestore.FieldValue.serverTimestamp();
      return db().collection('quotes').doc(quoteId).update(data);
    }
  };


  // ════════════════════════════════════════════════════════════
  //  SECTION 15 — MIXES (Modpacks / Mix System)
  // ════════════════════════════════════════════════════════════
  var mixes = {
    create: function (mixData) {
      if (!db() || !uid()) return Promise.reject(new Error('Not authenticated'));
      mixData.creatorId   = uid();
      mixData.creatorName = auth.getUser().name || '';
      mixData.downloads   = 0;
      mixData.rating      = 0;
      mixData.reviewCount = 0;
      mixData.status      = _isUserAdmin() ? 'active' : 'pending_review';
      mixData.createdAt   = firebase.firestore.FieldValue.serverTimestamp();
      mixData.updatedAt   = firebase.firestore.FieldValue.serverTimestamp();
      return db().collection('mixes').add(mixData);
    },

    get: function (mixId) {
      if (!db()) return Promise.reject(new Error('Firestore not loaded'));
      return db().collection('mixes').doc(mixId).get()
        .then(function (doc) {
          if (!doc.exists) return null;
          var data = doc.data(); data.id = doc.id; return data;
        });
    },

    getRecent: function (limit) {
      if (!db()) return Promise.resolve([]);
      return db().collection('mixes').where('status', '==', 'active').limit(200).get()
        .then(function (snap) {
          return sortByCreatedAtDesc(mapDocs(snap)).slice(0, limit || 12);
        });
    },

    search: function (query) {
      if (!db()) return Promise.resolve([]);
      return db().collection('mixes').where('status', '==', 'active').limit(200).get()
        .then(function (snap) {
          var results = mapDocs(snap);
          if (query) {
            var q = query.toLowerCase();
            results = results.filter(function (m) {
              return (m.name && m.name.toLowerCase().indexOf(q) !== -1) ||
                     (m.description && m.description.toLowerCase().indexOf(q) !== -1);
            });
          }
          return sortByCreatedAtDesc(results);
        });
    },

    getByCreator: function (creatorId, includeAll) {
      if (!db()) return Promise.resolve([]);
      var q = db().collection('mixes')
        .where('creatorId', '==', creatorId || uid());
      if (!includeAll) q = q.where('status', '==', 'active');
      return q.get()
        .then(function (snap) { return mapDocs(snap); });
    },

    update: function (mixId, data) {
      if (!db()) return Promise.reject(new Error('Firestore not loaded'));
      data.updatedAt = firebase.firestore.FieldValue.serverTimestamp();
      return db().collection('mixes').doc(mixId).update(data);
    },

    remove: function (mixId) {
      if (!db()) return Promise.reject(new Error('Firestore not loaded'));
      return db().collection('mixes').doc(mixId).delete();
    },

    incrementDownloads: function (mixId) {
      if (!db()) return Promise.resolve();
      return db().collection('mixes').doc(mixId).update({
        downloads: firebase.firestore.FieldValue.increment(1)
      }).catch(function (e) { console.warn('[MCDev] Mix download increment failed:', e.message); });
    }
  };


  // ════════════════════════════════════════════════════════════
  //  SECTION 16 — MODELS (3D Models)
  // ════════════════════════════════════════════════════════════
  var models = {
    create: function (modelData) {
      if (!db() || !uid()) return Promise.reject(new Error('Not authenticated'));
      modelData.creatorId   = uid();
      modelData.creatorName = auth.getUser().name || '';
      modelData.downloads   = 0;
      modelData.rating      = 0;
      modelData.reviewCount = 0;
      modelData.status      = _isUserAdmin() ? 'active' : 'pending_review';
      modelData.createdAt   = firebase.firestore.FieldValue.serverTimestamp();
      modelData.updatedAt   = firebase.firestore.FieldValue.serverTimestamp();
      return db().collection('models').add(modelData);
    },

    get: function (modelId) {
      if (!db()) return Promise.reject(new Error('Firestore not loaded'));
      return db().collection('models').doc(modelId).get()
        .then(function (doc) {
          if (!doc.exists) return null;
          var data = doc.data(); data.id = doc.id; return data;
        });
    },

    getRecent: function (limit) {
      if (!db()) return Promise.resolve([]);
      return db().collection('models').where('status', '==', 'active').limit(200).get()
        .then(function (snap) {
          return sortByCreatedAtDesc(mapDocs(snap)).slice(0, limit || 12);
        });
    },

    search: function (query) {
      if (!db()) return Promise.resolve([]);
      return db().collection('models').where('status', '==', 'active').limit(200).get()
        .then(function (snap) {
          var results = mapDocs(snap);
          if (query) {
            var q = query.toLowerCase();
            results = results.filter(function (m) {
              return (m.name && m.name.toLowerCase().indexOf(q) !== -1) ||
                     (m.description && m.description.toLowerCase().indexOf(q) !== -1);
            });
          }
          return sortByCreatedAtDesc(results);
        });
    },

    getByCreator: function (creatorId, includeAll) {
      if (!db()) return Promise.resolve([]);
      var q = db().collection('models')
        .where('creatorId', '==', creatorId || uid());
      if (!includeAll) q = q.where('status', '==', 'active');
      return q.get()
        .then(function (snap) { return mapDocs(snap); });
    },

    update: function (modelId, data) {
      if (!db()) return Promise.reject(new Error('Firestore not loaded'));
      data.updatedAt = firebase.firestore.FieldValue.serverTimestamp();
      return db().collection('models').doc(modelId).update(data);
    },

    remove: function (modelId) {
      if (!db()) return Promise.reject(new Error('Firestore not loaded'));
      return db().collection('models').doc(modelId).delete();
    },

    incrementDownloads: function (modelId) {
      if (!db()) return Promise.resolve();
      return db().collection('models').doc(modelId).update({
        downloads: firebase.firestore.FieldValue.increment(1)
      }).catch(function (e) { console.warn('[MCDev] Model download increment failed:', e.message); });
    }
  };


  // ════════════════════════════════════════════════════════════
  //  SECTION 17 — APPOINTMENTS (Calendar / Booking)
  // ════════════════════════════════════════════════════════════
  var appointments = {
    setAvailability: function (slots) {
      if (!db() || !uid()) return Promise.reject(new Error('Not authenticated'));
      return db().collection('users').doc(uid()).update({
        calendarSlots:     slots,
        calendarUpdatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }).catch(function (e) { console.warn('[MCDev] setAvailability failed:', e.message); });
    },

    getAvailability: function (creatorId) {
      if (!db()) return Promise.resolve([]);
      return db().collection('users').doc(creatorId).get()
        .then(function (doc) {
          if (!doc.exists) return [];
          return doc.data().calendarSlots || [];
        });
    },

    book: function (data) {
      if (!db() || !uid()) return Promise.reject(new Error('Not authenticated'));
      data.clientId    = uid();
      data.clientName  = auth.getUser().name || '';
      data.clientEmail = auth.getUser().email || '';
      data.status      = 'pending';
      data.createdAt   = firebase.firestore.FieldValue.serverTimestamp();
      return db().collection('appointments').add(data);
    },

    getForCreator: function (creatorId) {
      if (!db()) return Promise.resolve([]);
      return db().collection('appointments')
        .where('creatorId', '==', creatorId || uid())
        .limit(100)
        .get()
        .then(function (snap) { return mapDocs(snap); });
    },

    getForClient: function () {
      if (!db() || !uid()) return Promise.resolve([]);
      return db().collection('appointments')
        .where('clientId', '==', uid())
        .limit(50)
        .get()
        .then(function (snap) { return mapDocs(snap); });
    },

    update: function (appointmentId, data) {
      if (!db()) return Promise.reject(new Error('Firestore not loaded'));
      data.updatedAt = firebase.firestore.FieldValue.serverTimestamp();
      return db().collection('appointments').doc(appointmentId).update(data);
    }
  };


  // ════════════════════════════════════════════════════════════
  //  SECTION 18 — FILE UPLOADS (Firebase Storage)
  // ════════════════════════════════════════════════════════════
  var files = {
    // Core upload — returns a Promise that resolves to the download URL
    upload: function (path, file, onProgress) {
      if (!storage()) return Promise.reject(new Error('Storage not loaded'));
      var ref  = storage().ref(path);
      var task = ref.put(file);

      return new Promise(function (resolve, reject) {
        task.on('state_changed',
          function (snapshot) {
            if (onProgress) {
              var pct = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
              onProgress(pct);
            }
          },
          function (error) { reject(error); },
          function () {
            task.snapshot.ref.getDownloadURL().then(resolve).catch(reject);
          }
        );
      });
    },

    // Upload with validation wrapper
    uploadValidated: function (path, file, opts, onProgress) {
      var err = validateFile(file, opts);
      if (err) return Promise.reject(new Error(err));
      return files.upload(path, file, onProgress);
    },

    // -- Convenience uploaders with pre-set validation --

    uploadProductImage: function (productId, file) {
      var err = validateFile(file, { maxSize: 10 * 1024 * 1024, types: ['image/*'] });
      if (err) return Promise.reject(new Error(err));
      var path = 'products/' + productId + '/images/' + Date.now() + '_' + sanitizeFilename(file.name);
      return files.upload(path, file);
    },

    uploadProductFile: function (productId, file) {
      var err = validateFile(file, { maxSize: 50 * 1024 * 1024 });
      if (err) return Promise.reject(new Error(err));
      var path = 'products/' + productId + '/files/' + sanitizeFilename(file.name);
      return files.upload(path, file);
    },

    uploadAvatar: function (file) {
      var u = uid();
      if (!u) return Promise.reject(new Error('Not authenticated'));
      var err = validateFile(file, { maxSize: 5 * 1024 * 1024, types: ['image/*'] });
      if (err) return Promise.reject(new Error(err));
      var path = 'avatars/' + u + '/' + Date.now() + '_' + sanitizeFilename(file.name);
      return files.upload(path, file);
    },

    uploadBanner: function (file) {
      var u = uid();
      if (!u) return Promise.reject(new Error('Not authenticated'));
      var err = validateFile(file, { maxSize: 10 * 1024 * 1024, types: ['image/*'] });
      if (err) return Promise.reject(new Error(err));
      var path = 'banners/' + u + '/' + Date.now() + '_' + sanitizeFilename(file.name);
      return files.upload(path, file);
    },

    uploadServiceImage: function (serviceId, file) {
      var err = validateFile(file, { maxSize: 10 * 1024 * 1024, types: ['image/*'] });
      if (err) return Promise.reject(new Error(err));
      var path = 'services/' + serviceId + '/images/' + Date.now() + '_' + sanitizeFilename(file.name);
      return files.upload(path, file);
    },

    uploadMixFile: function (mixId, file) {
      var err = validateFile(file, { maxSize: 100 * 1024 * 1024 });
      if (err) return Promise.reject(new Error(err));
      var path = 'mixes/' + mixId + '/' + Date.now() + '_' + sanitizeFilename(file.name);
      return files.upload(path, file);
    },

    uploadPortfolio: function (file) {
      var u = uid();
      if (!u) return Promise.reject(new Error('Not authenticated'));
      var err = validateFile(file, { maxSize: 10 * 1024 * 1024, types: ['image/*'] });
      if (err) return Promise.reject(new Error(err));
      var path = 'portfolios/' + u + '/' + Date.now() + '_' + sanitizeFilename(file.name);
      return files.upload(path, file);
    },

    uploadModel: function (file) {
      var u = uid();
      if (!u) return Promise.reject(new Error('Not authenticated'));
      var err = validateFile(file, { maxSize: 25 * 1024 * 1024 });
      if (err) return Promise.reject(new Error(err));
      var path = 'models/' + u + '/' + Date.now() + '_' + sanitizeFilename(file.name);
      return files.upload(path, file);
    },

    // Expose the validator so pages can check before upload
    validate: validateFile
  };


  // ════════════════════════════════════════════════════════════
  //  SECTION 19 — CHECKOUT
  //  Real money now flows through Stripe Checkout (Cloud Functions),
  //  not a client-side fabricated order. This resolves to a Stripe
  //  Checkout URL — the caller must redirect the browser there.
  //  orders/library/cart/promotionCredits are written server-side by
  //  functions/webhook.js's stripeWebhookHandler once payment
  //  confirms, NOT here.
  //
  //  v1 limitation: a single Checkout Session supports one payout
  //  destination, so all non-credits items in the cart must belong
  //  to the same creator. Mixed-seller carts are rejected — callers
  //  should prompt the user to check out one seller at a time.
  // ════════════════════════════════════════════════════════════
  function checkout() {
    var cartItems = cart.getAll();
    if (!cartItems.length) return Promise.reject(new Error('Cart is empty'));
    if (!functions()) return Promise.reject(new Error('Checkout is not available on this page'));

    var creditsItem = cartItems.filter(function (i) { return i.type === 'credits' && i.creditAmount; })[0];
    var listingItems = cartItems.filter(function (i) { return !(i.type === 'credits' && i.creditAmount); });

    if (creditsItem && listingItems.length) {
      return Promise.reject(new Error('Please check out promotion credits separately from other items'));
    }

    var call = functions().httpsCallable('createCheckoutSession');
    var payload = creditsItem
      ? { type: 'credits', creditAmount: creditsItem.creditAmount }
      : { items: listingItems.map(function (i) { return { id: i.id, type: i.type }; }) };

    return call(payload).then(function (result) { return result.data; }); // { url: 'https://checkout.stripe.com/...' }
  }


  // ════════════════════════════════════════════════════════════
  //  SECTION 20 — FORMAT HELPERS
  // ════════════════════════════════════════════════════════════
  function formatPrice(cents) {
    if (!cents || cents === 0) return 'Free';
    return '$' + (cents / 100).toFixed(2);
  }

  function formatPriceDollars(dollars) {
    if (!dollars || dollars === 0) return 'Free';
    return '$' + Number(dollars).toFixed(2);
  }


  // ════════════════════════════════════════════════════════════
  //  SECTION 21 — GLOBAL UTILITIES
  // ════════════════════════════════════════════════════════════

  /** XSS-safe HTML escaping */
  function escapeHTML(str) {
    if (!str) return '';
    var div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  /**
   * Toast notification — creates/reuses a fixed-position element.
   * @param {string}  message  - Text to display
   * @param {boolean} isError  - If true, shows red; otherwise green
   */
  function toast(message, type) {
    var el = document.getElementById('mcdev-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'mcdev-toast';
      el.style.cssText = 'position:fixed;bottom:32px;left:50%;transform:translateX(-50%);' +
        'padding:14px 28px;border-radius:10px;color:#fff;font-size:15px;font-weight:600;' +
        'z-index:99999;opacity:0;transition:opacity .35s ease;pointer-events:none;' +
        'box-shadow:0 4px 20px rgba(0,0,0,.25);max-width:90vw;text-align:center;';
      document.body.appendChild(el);
    }
    var isError = (type === 'error' || type === true);
    el.textContent        = message;
    el.style.background   = isError ? '#D32F2F' : '#1A8049';
    el.style.opacity      = '1';
    el.style.pointerEvents = 'auto';

    // Clear any existing timer
    if (el._timer) clearTimeout(el._timer);
    el._timer = setTimeout(function () {
      el.style.opacity       = '0';
      el.style.pointerEvents = 'none';
    }, 3500);
  }

  /** Returns the current page name without .html extension */
  function getPageName() {
    var path = window.location.pathname;
    var file = path.substring(path.lastIndexOf('/') + 1);
    return file.replace(/\.html$/i, '') || 'index';
  }


  // ════════════════════════════════════════════════════════════
  //  SECTION 21b — CREDITS (Promotion Credits)
  // ════════════════════════════════════════════════════════════
  var credits = {
    getBalance: function () {
      if (!_fbDb || !_fbAuth || !_fbAuth.currentUser) return Promise.resolve(0);
      return _fbDb.collection('users').doc(_fbAuth.currentUser.uid).get().then(function (doc) {
        return (doc.exists && doc.data().promotionCredits) ? doc.data().promotionCredits : 0;
      });
    },
    purchase: function (amount) {
      // Grants real credits only after a Stripe payment confirms — see
      // functions/webhook.js. This resolves to a Stripe Checkout URL;
      // the caller must redirect the browser there (mirrors
      // MCDev.checkout()'s contract). Firestore rules no longer allow
      // a client to write promotionCredits directly.
      if (!functions()) return Promise.reject(new Error('Checkout is not available on this page'));
      return functions().httpsCallable('createCheckoutSession')({ type: 'credits', creditAmount: amount })
        .then(function (result) { return result.data; }); // { url }
    },
    promote: function (product, days) {
      // Spends existing credits via a Cloud Function transaction (balance
      // check + debit + promoted_listings write must be atomic and
      // server-trusted) — see functions/promote.js. Firestore rules no
      // longer allow a client to write promotionCredits/promoted_listings
      // directly.
      if (!functions()) return Promise.reject(new Error('Not available on this page'));
      return functions().httpsCallable('promoteListing')({ product: product, days: days })
        .then(function (result) { return result.data; }); // { id }
    },
    getActive: function (userId) {
      if (!_fbDb) return Promise.resolve([]);
      var uid = userId || (_fbAuth && _fbAuth.currentUser ? _fbAuth.currentUser.uid : null);
      if (!uid) return Promise.resolve([]);
      return _fbDb.collection('promoted_listings')
        .where('creatorId', '==', uid)
        .limit(20)
        .get()
        .then(function (snap) {
          var results = [];
          snap.forEach(function (doc) { var d = doc.data(); d._id = doc.id; results.push(d); });
          results.sort(function (a, b) {
            var ta = a.startDate && a.startDate.toMillis ? a.startDate.toMillis() : 0;
            var tb = b.startDate && b.startDate.toMillis ? b.startDate.toMillis() : 0;
            return tb - ta;
          });
          return results;
        });
    },
    getPromoted: function () {
      if (!_fbDb) return Promise.resolve([]);
      return _fbDb.collection('promoted_listings')
        .where('status', '==', 'active')
        .limit(10)
        .get()
        .then(function (snap) {
          var now = new Date();
          var results = [];
          snap.forEach(function (doc) {
            var d = doc.data(); d._id = doc.id;
            var end = d.endDate && d.endDate.toDate ? d.endDate.toDate() : new Date(0);
            if (end > now) results.push(d);
          });
          return results;
        });
    }
  };


  // ════════════════════════════════════════════════════════════
  //  SECTION 21c — USERS (Profile lookups)
  // ════════════════════════════════════════════════════════════
  var users = {
    getById: function (userId) {
      return db().collection('users').doc(userId).get()
        .then(function (doc) {
          if (!doc.exists) return null;
          var data = doc.data(); data.id = doc.id;
          return data;
        });
    },
    getByUsername: function (username) {
      var lower = (username || '').toLowerCase();
      return db().collection('usernames').doc(lower).get()
        .then(function (doc) {
          if (!doc.exists) return null;
          return users.getById(doc.data().uid);
        });
    },
    updateStorefront: function (data) {
      var u = uid();
      if (!u) return Promise.reject(new Error('Not logged in'));
      var update = {};
      if (data.links !== undefined)              update.links = data.links;
      if (data.storefront !== undefined)         update.storefront = data.storefront;
      if (data.bio !== undefined)                update.bio = data.bio;
      if (data.extendedBio !== undefined)        update.extendedBio = data.extendedBio;
      if (data.skills !== undefined)             update.skills = data.skills;
      if (data.availability !== undefined)       update.availability = data.availability;
      update.updatedAt = firebase.firestore.FieldValue.serverTimestamp();
      return db().collection('users').doc(u).update(update);
    }
  };


  // ════════════════════════════════════════════════════════════
  //  SECTION 22 — PUBLIC API
  //  Everything exposed on window.MCDev
  // ════════════════════════════════════════════════════════════
  window.MCDev = {
    // Ready pattern
    onReady: onReady,

    // Namespaces
    auth:          auth,
    cart:          cart,
    wishlist:      wishlist,
    library:       library,
    notifications: notifications,
    messages:      messages,
    orders:        orders,
    products:      products,
    services:      services,
    reviews:       reviews,
    credits:       credits,
    quotes:        quotes,
    mixes:         mixes,
    models:        models,
    appointments:  appointments,
    files:         files,
    users:         users,

    // Standalone functions
    checkout:          checkout,
    formatPrice:       formatPrice,
    formatPriceDollars: formatPriceDollars,

    // Global utilities
    escapeHTML:   escapeHTML,
    toast:        toast,
    getPageName:  getPageName,

    // Firebase references (for page scripts that need direct access)
    _fbAuth:      _fbAuth,
    _fbDb:        _fbDb,
    _fbStorage:   _fbStorage,
    _fbFunctions: _fbFunctions
  };

  // Also set window.fbDb for backwards compat with page scripts
  window.fbDb      = _fbDb;
  window.fbAuth    = _fbAuth;
  window.fbStorage = _fbStorage;

})();
