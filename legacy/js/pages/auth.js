/**
 * auth.js — MC Dev v2 Auth Page Logic
 *
 * IIFE that auto-detects the current auth page and runs
 * the appropriate initializer (signin, signup, forgot-password,
 * reset-password, or verify-email).
 */
(function () {
  'use strict';

  // ── Helpers ──────────────────────────────────────────────

  function showError(el, msg) {
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
  }

  function hideError(el) {
    if (!el) return;
    el.textContent = '';
    el.style.display = 'none';
  }

  function friendlyFirebaseError(error) {
    var code = error.code || '';
    switch (code) {
      case 'auth/user-not-found':       return 'No account found with that email.';
      case 'auth/wrong-password':        return 'Incorrect password.';
      case 'auth/invalid-email':         return 'Invalid email address.';
      case 'auth/too-many-requests':     return 'Too many attempts. Please try again later.';
      case 'auth/email-already-in-use':  return 'An account with that email already exists.';
      case 'auth/weak-password':         return 'Password must be at least 6 characters.';
      case 'auth/invalid-credential':    return 'Invalid credentials. Please check your email and password.';
      default:                           return error.message || 'An error occurred. Please try again.';
    }
  }

  // ── Password Strength Calculator ────────────────────────

  function calcPasswordStrength(pw) {
    if (!pw) return 0;
    var score = 0;
    if (pw.length >= 8) score++;
    if (pw.length >= 12) score++;
    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
    if (/\d/.test(pw)) score++;
    if (/[^a-zA-Z0-9]/.test(pw)) score++;
    if (score >= 5) return 4; // strong
    if (score >= 3) return 3; // good
    if (score >= 2) return 2; // fair
    return 1; // weak
  }

  var strengthLabels = { 0: '', 1: 'Weak', 2: 'Fair', 3: 'Good', 4: 'Strong' };
  var strengthColors = { 0: '', 1: '#ef4444', 2: '#f97316', 3: '#eab308', 4: '#22c55e' };

  function updateStrengthMeter(pw) {
    var fill = document.getElementById('strength-fill');
    var label = document.getElementById('strength-label');
    if (!fill || !label) return;
    var level = calcPasswordStrength(pw);
    fill.setAttribute('data-level', level);
    label.textContent = strengthLabels[level];
    label.style.color = strengthColors[level] || 'var(--text-3)';
  }

  // ── Username Validation ─────────────────────────────────

  var usernameRegex = /^[a-zA-Z][a-zA-Z0-9_]{2,19}$/;
  var usernameTimer = null;

  function checkUsername(username, statusEl, hintEl) {
    clearTimeout(usernameTimer);

    if (!username) {
      statusEl.textContent = '';
      statusEl.className = 'username-status';
      if (hintEl) hintEl.textContent = '3-20 characters. Letters, numbers, and underscores only.';
      return;
    }

    if (!usernameRegex.test(username)) {
      statusEl.textContent = '';
      statusEl.className = 'username-status invalid';
      if (hintEl) {
        if (username.length < 3) {
          hintEl.textContent = 'Username must be at least 3 characters.';
        } else if (!/^[a-zA-Z]/.test(username)) {
          hintEl.textContent = 'Username must start with a letter.';
        } else {
          hintEl.textContent = 'Only letters, numbers, and underscores allowed.';
        }
        hintEl.style.color = '#f59e0b';
      }
      return;
    }

    statusEl.textContent = '...';
    statusEl.className = 'username-status checking';
    if (hintEl) {
      hintEl.textContent = 'Checking availability...';
      hintEl.style.color = '';
    }

    usernameTimer = setTimeout(function () {
      if (typeof firebase !== 'undefined' && firebase.firestore) {
        firebase.firestore().collection('usernames').doc(username.toLowerCase()).get()
          .then(function (doc) {
            if (doc.exists) {
              statusEl.innerHTML = '&#10007;';
              statusEl.className = 'username-status taken';
              if (hintEl) {
                hintEl.textContent = 'This username is already taken.';
                hintEl.style.color = '#ef4444';
              }
            } else {
              statusEl.innerHTML = '&#10003;';
              statusEl.className = 'username-status available';
              if (hintEl) {
                hintEl.textContent = 'Username is available!';
                hintEl.style.color = '#22c55e';
              }
            }
          })
          .catch(function () {
            statusEl.textContent = '';
            statusEl.className = 'username-status';
            if (hintEl) {
              hintEl.textContent = '3-20 characters. Letters, numbers, and underscores only.';
              hintEl.style.color = '';
            }
          });
      }
    }, 500);
  }

  // ── Page detection ───────────────────────────────────────

  var path = window.location.pathname.replace(/\/$/, '');

  if (path.indexOf('verify-email') !== -1)         { initVerifyEmail(); }
  else if (path.indexOf('signin') !== -1)           { initSignin(); }
  else if (path.indexOf('signup') !== -1)           { initSignup(); }
  else if (path.indexOf('forgot-password') !== -1)  { initForgotPassword(); }
  else if (path.indexOf('reset-password') !== -1)   { initResetPassword(); }

  // ── Sign In ──────────────────────────────────────────────

  function initSignin() {
    var form       = document.getElementById('signin-form');
    var btnGoogle  = document.getElementById('btn-google');
    var errorDiv   = document.getElementById('auth-error');

    if (!form) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      hideError(errorDiv);

      var email    = document.getElementById('signin-email').value.trim();
      var password = document.getElementById('signin-password').value;

      if (!email || !password) {
        showError(errorDiv, 'Please enter both email and password.');
        return;
      }

      var submitBtn = form.querySelector('.auth-submit');
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Signing in\u2026'; }

      MCDev.auth.signInWithEmail(email, password)
        .then(function () {
          // Check email verification
          var user = firebase.auth().currentUser;
          if (user && !user.emailVerified) {
            window.location.href = '/auth/verify-email';
          } else {
            window.location.href = '/home';
          }
        })
        .catch(function (error) {
          showError(errorDiv, friendlyFirebaseError(error));
          if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Sign in'; }
        });
    });

    if (btnGoogle) {
      btnGoogle.addEventListener('click', function () {
        hideError(errorDiv);
        MCDev.auth.signInWithGoogle()
          .then(function () {
            window.location.href = '/home';
          })
          .catch(function (error) {
            showError(errorDiv, friendlyFirebaseError(error));
          });
      });
    }
  }

  // ── Sign Up ──────────────────────────────────────────────

  function initSignup() {
    var form       = document.getElementById('signup-form');
    var errorDiv   = document.getElementById('signup-error');
    var btnGoogle  = document.getElementById('btn-google');

    if (!form) return;

    // Password strength meter
    var pwInput = document.getElementById('signup-password');
    if (pwInput) {
      pwInput.addEventListener('input', function () {
        updateStrengthMeter(pwInput.value);
      });
    }

    // Confirm password check
    var confirmInput = document.getElementById('signup-confirm');
    var confirmError = document.getElementById('confirm-error');
    if (confirmInput && pwInput) {
      confirmInput.addEventListener('input', function () {
        if (confirmInput.value && confirmInput.value !== pwInput.value) {
          confirmError.style.display = 'block';
        } else {
          confirmError.style.display = 'none';
        }
      });
    }

    // Username availability check
    var usernameInput = document.getElementById('signup-username');
    var usernameStatus = document.getElementById('username-status');
    var usernameHint = document.getElementById('username-hint');
    if (usernameInput) {
      usernameInput.addEventListener('input', function () {
        checkUsername(usernameInput.value.trim(), usernameStatus, usernameHint);
      });
    }

    // Form submit
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      hideError(errorDiv);

      var username = document.getElementById('signup-username').value.trim();
      var email    = document.getElementById('signup-email').value.trim();
      var password = document.getElementById('signup-password').value;
      var confirm  = document.getElementById('signup-confirm').value;

      var individualCheck = document.getElementById('signup-individual');
      var ageCheck        = document.getElementById('signup-age');

      // Validation
      if (!email) { showError(errorDiv, 'Email address is required.'); return; }
      if (!username) { showError(errorDiv, 'Username is required.'); return; }
      if (!usernameRegex.test(username)) {
        showError(errorDiv, 'Username must be 3-20 characters, start with a letter, and use only letters, numbers, and underscores.');
        return;
      }
      if (usernameStatus && usernameStatus.classList.contains('taken')) {
        showError(errorDiv, 'That username is already taken. Please choose another.');
        return;
      }
      if (!individualCheck || !individualCheck.checked) {
        showError(errorDiv, 'You must confirm you are an individual.');
        return;
      }
      if (!ageCheck || !ageCheck.checked) {
        showError(errorDiv, 'You must confirm you are 13 or older.');
        return;
      }
      if (password.length < 8) {
        showError(errorDiv, 'Password must be at least 8 characters.');
        return;
      }
      if (password !== confirm) {
        showError(errorDiv, 'Passwords do not match.');
        return;
      }

      var submitBtn = form.querySelector('.auth-submit');
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Creating account\u2026'; }

      // First, reserve the username
      var usernameLower = username.toLowerCase();

      firebase.firestore().collection('usernames').doc(usernameLower).get()
        .then(function (doc) {
          if (doc.exists) {
            showError(errorDiv, 'That username was just taken. Please choose another.');
            if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Create account'; }
            return Promise.reject('username-taken');
          }
          return firebase.auth().createUserWithEmailAndPassword(email, password);
        })
        .then(function (result) {
          if (!result) return;
          var user = result.user;

          // Update profile with username
          return user.updateProfile({ displayName: username })
            .then(function () {
              // Create user doc
              return firebase.firestore().collection('users').doc(user.uid).set({
                username: username,
                usernameLower: usernameLower,
                email: email,
                displayName: username,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                role: 'user',
                banned: false,
                suspended: false
              }, { merge: true });
            })
            .then(function () {
              // Reserve username in usernames collection
              return firebase.firestore().collection('usernames').doc(usernameLower).set({
                uid: user.uid,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
              });
            })
            .then(function () {
              // Send verification email
              return user.sendEmailVerification();
            })
            .then(function () {
              // Redirect to verify page
              window.location.href = '/auth/verify-email';
            });
        })
        .catch(function (error) {
          if (error === 'username-taken') return;
          showError(errorDiv, friendlyFirebaseError(error));
          if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Create account'; }
        });
    });

    if (btnGoogle) {
      btnGoogle.addEventListener('click', function () {
        hideError(errorDiv);
        MCDev.auth.signInWithGoogle()
          .then(function () {
            window.location.href = '/home';
          })
          .catch(function (error) {
            showError(errorDiv, friendlyFirebaseError(error));
          });
      });
    }
  }

  // ── Verify Email ───────────────────────────────────────

  function initVerifyEmail() {
    var btnResend = document.getElementById('btn-resend');
    var btnCheck  = document.getElementById('btn-check-status');
    var btnDiff   = document.getElementById('btn-different-email');
    var cooldownEl = document.getElementById('resend-cooldown');
    var timerEl    = document.getElementById('cooldown-timer');
    var emailDisplay = document.getElementById('verify-email-display');
    var errorDiv   = document.getElementById('verify-error');
    var successDiv = document.getElementById('verify-success');

    // Wait for auth state
    firebase.auth().onAuthStateChanged(function (user) {
      if (!user) {
        window.location.href = '/auth/signin';
        return;
      }

      // Already verified? Send home
      if (user.emailVerified) {
        window.location.href = '/home';
        return;
      }

      // Show email
      if (emailDisplay) {
        emailDisplay.textContent = user.email;
      }
    });

    // Resend
    var cooldownActive = false;
    if (btnResend) {
      btnResend.addEventListener('click', function () {
        if (cooldownActive) return;
        var user = firebase.auth().currentUser;
        if (!user) return;

        btnResend.disabled = true;
        btnResend.textContent = 'Sending\u2026';

        user.sendEmailVerification()
          .then(function () {
            btnResend.style.display = 'none';
            cooldownEl.style.display = 'block';
            if (successDiv) {
              successDiv.textContent = 'Verification email sent!';
              successDiv.style.display = 'block';
            }
            hideError(errorDiv);

            // Start 60s cooldown
            cooldownActive = true;
            var seconds = 60;
            timerEl.textContent = seconds;
            var interval = setInterval(function () {
              seconds--;
              timerEl.textContent = seconds;
              if (seconds <= 0) {
                clearInterval(interval);
                cooldownActive = false;
                btnResend.style.display = '';
                btnResend.disabled = false;
                btnResend.textContent = 'Resend email';
                cooldownEl.style.display = 'none';
                if (successDiv) successDiv.style.display = 'none';
              }
            }, 1000);
          })
          .catch(function (err) {
            showError(errorDiv, err.message || 'Failed to send email. Try again later.');
            btnResend.disabled = false;
            btnResend.textContent = 'Resend email';
          });
      });
    }

    // Check verification status
    if (btnCheck) {
      btnCheck.addEventListener('click', function () {
        var user = firebase.auth().currentUser;
        if (!user) return;

        btnCheck.textContent = 'Checking\u2026';
        user.reload()
          .then(function () {
            if (firebase.auth().currentUser.emailVerified) {
              if (successDiv) {
                successDiv.textContent = 'Email verified! Redirecting\u2026';
                successDiv.style.display = 'block';
              }
              hideError(errorDiv);
              setTimeout(function () {
                window.location.href = '/home';
              }, 1000);
            } else {
              showError(errorDiv, 'Email not yet verified. Please check your inbox and click the link.');
              btnCheck.textContent = "I've verified my email";
            }
          })
          .catch(function () {
            showError(errorDiv, 'Could not check status. Please try again.');
            btnCheck.textContent = "I've verified my email";
          });
      });
    }

    // Different email
    if (btnDiff) {
      btnDiff.addEventListener('click', function () {
        firebase.auth().signOut().then(function () {
          window.location.href = '/auth/signup';
        });
      });
    }
  }

  // ── Forgot Password ─────────────────────────────────────

  function initForgotPassword() {
    var form = document.getElementById('forgot-form');
    var msg  = document.getElementById('forgot-msg');

    if (!form) return;

    function showMsg(text, isError) {
      if (!msg) return;
      msg.style.display = 'block';
      msg.textContent = text;
      msg.style.background = isError ? 'rgba(239,68,68,0.1)' : 'rgba(26,128,73,0.1)';
      msg.style.color = isError ? '#ef4444' : '#1A8049';
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var email = document.getElementById('forgot-email').value.trim();
      if (!email) { showMsg('Please enter your email address.', true); return; }

      var submitBtn = form.querySelector('.auth-submit');
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Sending\u2026'; }

      if (typeof firebase !== 'undefined' && firebase.auth) {
        firebase.auth().sendPasswordResetEmail(email)
          .then(function () {
            showMsg('Password reset email sent! Check your inbox.', false);
            form.reset();
            if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Send reset link'; }
          })
          .catch(function (err) {
            if (err.code === 'auth/user-not-found') {
              showMsg('No account found with that email.', true);
            } else if (err.code === 'auth/invalid-email') {
              showMsg('Invalid email address.', true);
            } else {
              showMsg(err.message || 'Something went wrong. Please try again.', true);
            }
            if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Send reset link'; }
          });
      } else {
        showMsg('Unable to connect to the server. Please try again later.', true);
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Send reset link'; }
      }
    });
  }

  // ── Reset Password ───────────────────────────────────────

  function initResetPassword() {
    var form = document.getElementById('reset-form');
    if (!form) return;

    var btn    = form.querySelector('.auth-submit');
    var params = new URLSearchParams(window.location.search);
    var oobCode = params.get('oobCode');

    // No code — invalid link
    if (!oobCode) {
      form.innerHTML =
        '<p style="color:#ef4444;text-align:center;">Invalid or expired reset link. Please request a new one.</p>' +
        '<a href="/auth/forgot-password" style="display:block;text-align:center;margin-top:1rem;color:#1A8049;">Request new link</a>';
      return;
    }

    function showMsg(text, isError) {
      var existing = document.getElementById('reset-msg');
      if (existing) existing.remove();
      var div = document.createElement('div');
      div.id = 'reset-msg';
      div.style.cssText = 'text-align:center;margin-top:1rem;font-size:0.85rem;color:' + (isError ? '#ef4444' : '#22c55e');
      div.textContent = text;
      form.appendChild(div);
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var newPw     = document.getElementById('reset-password').value;
      var confirmPw = document.getElementById('reset-confirm').value;

      if (newPw.length < 8) {
        showMsg('Password must be at least 8 characters.', true);
        return;
      }
      if (newPw !== confirmPw) {
        showMsg('Passwords do not match.', true);
        return;
      }

      if (btn) { btn.disabled = true; btn.textContent = 'Resetting\u2026'; }

      if (typeof firebase !== 'undefined' && firebase.auth) {
        firebase.auth().confirmPasswordReset(oobCode, newPw)
          .then(function () {
            showMsg('Password reset successful! Redirecting to sign in\u2026', false);
            setTimeout(function () {
              window.location.href = '/auth/signin';
            }, 2000);
          })
          .catch(function (err) {
            showMsg(err.message || 'Failed to reset password. The link may have expired.', true);
            if (btn) { btn.disabled = false; btn.textContent = 'Reset password'; }
          });
      } else {
        showMsg('Unable to connect. Please try again later.', true);
        if (btn) { btn.disabled = false; btn.textContent = 'Reset password'; }
      }
    });
  }

})();
