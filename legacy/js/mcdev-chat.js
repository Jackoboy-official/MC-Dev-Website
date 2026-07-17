/* ================================================================
   MC Dev v2 — Chat Widget  (mcdev-chat.js)
   ────────────────────────────────────────────────────────────────
   Self-injecting messaging popup.  Loaded on every page except
   auth/*, create/*, and the landing page (index).

   Features:
     • Floating action button (bottom-right) with unread badge
     • Chat panel with conversation list + chat thread views
     • Conversation management (list, create, open)
     • Message rendering with sender/receiver bubbles + timestamps
     • Send messages via input bar
     • window.openChatWith(userName, avatarColor)  — global API
     • Listens for 'open-chat' custom events
     • Persists data through MCDev.messages (not raw localStorage)
   ================================================================ */
;(function () {
  'use strict';

  // ── Gate: skip pages where the widget should not appear ──
  var path = window.location.pathname;

  // Normalise — strip trailing slash and .html extension
  var page = path.replace(/\/+$/, '').split('/').pop() || 'index';
  page = page.replace(/\.html$/, '');

  // Skip auth pages, create pages, and the landing page
  if (page === 'index' || page === '') return;
  if (/^(signin|signup|forgot-password|reset-password)$/.test(page)) return;
  if (/^create-/.test(page)) return;

  // Also skip by directory prefix (auth/*, create/*)
  if (/\/(auth|create)(\/|$)/.test(path)) return;

  // ── Helpers ──
  function escapeHTML(str) {
    if (!str) return '';
    var div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function getConversations() {
    if (typeof MCDev !== 'undefined' && MCDev.messages) {
      return MCDev.messages.getAll();
    }
    return [];
  }

  function saveConversations(list) {
    if (typeof MCDev !== 'undefined' && MCDev.messages) {
      MCDev.messages.update(list);
    }
  }

  // ── Load chat-widget stylesheet ──
  var link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = '/css/chat-widget.css';
  document.head.appendChild(link);

  // ── SVG icons ──
  var icons = {
    chat:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    back:  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>',
    send:  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>',
    empty: '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>'
  };

  // ── Build widget DOM ──
  var widget = document.createElement('div');
  widget.id = 'chat-widget';
  widget.innerHTML =
    '<!-- FAB -->' +
    '<button class="chat-fab" aria-label="Open messages">' +
      '<span class="chat-fab-badge" style="display:none;">0</span>' +
      icons.chat +
    '</button>' +

    '<!-- Panel -->' +
    '<div class="chat-panel" data-view="list">' +

      '<!-- Header -->' +
      '<div class="chat-header">' +
        '<button class="chat-header-back" aria-label="Back to conversations">' +
          icons.back +
        '</button>' +
        '<span class="chat-header-title">Messages</span>' +
      '</div>' +

      '<!-- Views -->' +
      '<div class="chat-views">' +

        '<!-- Conversation list -->' +
        '<div class="chat-view chat-view-list">' +
          '<div class="chat-convos" id="chat-convo-list"></div>' +
        '</div>' +

        '<!-- Chat thread -->' +
        '<div class="chat-view chat-view-chat">' +
          '<div class="chat-messages" id="chat-messages"></div>' +
          '<div class="chat-input">' +
            '<input type="text" id="chat-msg-input" placeholder="Type a message\u2026" autocomplete="off" />' +
            '<button class="chat-input-send" aria-label="Send message" disabled>' +
              icons.send +
            '</button>' +
          '</div>' +
        '</div>' +

      '</div>' +
    '</div>';

  document.body.appendChild(widget);

  // ── Element references ──
  var fab        = widget.querySelector('.chat-fab');
  var fabBadge   = widget.querySelector('.chat-fab-badge');
  var panel      = widget.querySelector('.chat-panel');
  var headerTitle = widget.querySelector('.chat-header-title');
  var backBtn    = widget.querySelector('.chat-header-back');
  var convoList  = widget.querySelector('#chat-convo-list');
  var messagesEl = widget.querySelector('#chat-messages');
  var msgInput   = widget.querySelector('#chat-msg-input');
  var sendBtn    = widget.querySelector('.chat-input-send');

  // Prevent CSS-transition flash on initial load
  panel.classList.add('no-transition');
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      panel.classList.remove('no-transition');
    });
  });

  var isOpen      = false;
  var activeConvo = null;   // reference into the conversations array

  // ────────────────────────────────────────────────────────────
  //  Render: conversation list
  // ────────────────────────────────────────────────────────────

  function renderConvoList() {
    var conversations = getConversations();

    if (conversations.length === 0) {
      convoList.innerHTML =
        '<div style="text-align:center;padding:40px 16px;color:var(--text-3);">' +
          '<div style="margin-bottom:12px;opacity:0.3;">' + icons.empty + '</div>' +
          '<p style="font-size:0.82rem;margin-bottom:4px;">No messages yet</p>' +
          '<p style="font-size:0.72rem;">Conversations with creators and buyers will appear here.</p>' +
        '</div>';
      return;
    }

    convoList.innerHTML = conversations.map(function (c) {
      return (
        '<div class="chat-convo ' + (c.unread ? 'unread' : '') + '" data-convo-id="' + escapeHTML(c.id) + '">' +
          '<div class="chat-convo-avatar" style="background:' + escapeHTML(c.avatarColor) + ';">' + escapeHTML(c.initials) + '</div>' +
          '<div class="chat-convo-body">' +
            '<div class="chat-convo-top">' +
              '<span class="chat-convo-name">' + escapeHTML(c.name) + '</span>' +
              '<span class="chat-convo-time">' + escapeHTML(c.time) + '</span>' +
            '</div>' +
            '<div class="chat-convo-preview">' + escapeHTML(c.preview) + '</div>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    // Delegate clicks on conversation items
    convoList.querySelectorAll('.chat-convo').forEach(function (el) {
      el.addEventListener('click', function () {
        openConvo(el.dataset.convoId);
      });
    });
  }

  // ────────────────────────────────────────────────────────────
  //  Open a conversation thread
  // ────────────────────────────────────────────────────────────

  function openConvo(id) {
    var conversations = getConversations();
    var convo = conversations.find(function (c) { return c.id === id; });
    if (!convo) return;

    activeConvo = convo;

    // Mark read
    if (convo.unread) {
      convo.unread = false;
      saveConversations(conversations);
      updateBadge();
    }

    headerTitle.textContent = convo.name;
    panel.setAttribute('data-view', 'chat');

    // Render messages
    var msgs = convo.messages || [];
    messagesEl.innerHTML = msgs.map(function (m, i) {
      var timeHtml = '';
      if (i === 0 || msgs[i - 1].time !== m.time) {
        timeHtml = '<div class="chat-msg-time">' + escapeHTML(m.time) + '</div>';
      }
      return timeHtml + '<div class="chat-msg ' + escapeHTML(m.type) + '">' + escapeHTML(m.text) + '</div>';
    }).join('');

    // Scroll to bottom
    requestAnimationFrame(function () {
      messagesEl.scrollTop = messagesEl.scrollHeight;
    });

    msgInput.value = '';
    sendBtn.disabled = true;
  }

  // ────────────────────────────────────────────────────────────
  //  Go back to conversation list
  // ────────────────────────────────────────────────────────────

  function goBack() {
    panel.setAttribute('data-view', 'list');
    headerTitle.textContent = 'Messages';
    activeConvo = null;
    renderConvoList();
  }

  // ────────────────────────────────────────────────────────────
  //  Toggle panel open / close
  // ────────────────────────────────────────────────────────────

  function togglePanel() {
    isOpen = !isOpen;
    panel.classList.toggle('open', isOpen);
    fab.classList.toggle('open', isOpen);

    // Swap FAB icon
    fab.querySelector('svg').outerHTML = isOpen ? icons.close : icons.chat;

    if (isOpen) goBack();
  }

  // ────────────────────────────────────────────────────────────
  //  Unread badge
  // ────────────────────────────────────────────────────────────

  function updateBadge() {
    var count = getConversations().filter(function (c) { return c.unread; }).length;
    fabBadge.textContent = count;
    fabBadge.style.display = count > 0 ? 'flex' : 'none';
  }

  // ────────────────────────────────────────────────────────────
  //  Send a message
  // ────────────────────────────────────────────────────────────

  function sendMessage() {
    var text = msgInput.value.trim();
    if (!text || !activeConvo) return;

    var conversations = getConversations();
    var convo = conversations.find(function (c) { return c.id === activeConvo.id; });
    if (!convo) return;

    convo.messages = convo.messages || [];
    convo.messages.push({ type: 'outgoing', text: text, time: 'Now' });
    convo.preview = text;
    convo.time = 'Now';

    saveConversations(conversations);
    openConvo(convo.id);

    msgInput.value = '';
    sendBtn.disabled = true;
  }

  // ────────────────────────────────────────────────────────────
  //  Event listeners
  // ────────────────────────────────────────────────────────────

  fab.addEventListener('click', togglePanel);
  backBtn.addEventListener('click', goBack);
  sendBtn.addEventListener('click', sendMessage);

  msgInput.addEventListener('input', function () {
    sendBtn.disabled = !msgInput.value.trim();
  });

  msgInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && msgInput.value.trim()) {
      sendMessage();
    }
  });

  // Close panel on outside click
  document.addEventListener('click', function (e) {
    if (isOpen && !widget.contains(e.target)) {
      togglePanel();
    }
  });

  // Close on Escape
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen) {
      togglePanel();
    }
  });

  // ────────────────────────────────────────────────────────────
  //  Initial render
  // ────────────────────────────────────────────────────────────

  renderConvoList();
  updateBadge();

  // ────────────────────────────────────────────────────────────
  //  Global API: window.openChatWith(userName, avatarColor)
  // ────────────────────────────────────────────────────────────
  //  Called by "Message" buttons on creator / service pages.
  //  Finds an existing conversation or creates a new one, then
  //  opens the panel and navigates to that thread.

  window.openChatWith = function (userName, avatarColor) {
    avatarColor = avatarColor || '#1A8049';
    var initials = userName
      .split(/\s+/)
      .map(function (w) { return w[0]; })
      .join('')
      .toUpperCase()
      .slice(0, 2);

    var conversations = getConversations();
    var convo = conversations.find(function (c) {
      return c.name.toLowerCase() === userName.toLowerCase();
    });

    if (!convo) {
      convo = {
        id: userName.toLowerCase().replace(/\s+/g, '-'),
        name: userName,
        avatarColor: avatarColor,
        initials: initials,
        preview: 'Start a conversation\u2026',
        time: 'Now',
        unread: false,
        messages: []
      };
      conversations.unshift(convo);
      saveConversations(conversations);
    }

    // Ensure the panel is open
    if (!isOpen) {
      isOpen = true;
      panel.classList.add('open');
      fab.classList.add('open');
      fab.querySelector('svg').outerHTML = icons.close;
    }

    openConvo(convo.id);
    msgInput.focus();
  };

  // ── Listen for custom 'open-chat' events ──
  document.addEventListener('open-chat', function (e) {
    var detail = e.detail || {};
    if (detail.userName) {
      window.openChatWith(detail.userName, detail.avatarColor);
    }
  });
})();
