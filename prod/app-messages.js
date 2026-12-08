(function () {
  'use strict';
  // messages modülü. app.js içinden window.MHMods.messages(ctx) ile kurulur.
  window.MHMods = window.MHMods || {};
  window.MHMods.messages = function (ctx) {
    var esc = ctx.esc, icon = ctx.icon, siteConfirm = ctx.siteConfirm, toast = ctx.toast, timeAgo = ctx.timeAgo, initials = ctx.initials, publicName = ctx.publicName, api = ctx.api, ensureWriteAccess = ctx.ensureWriteAccess, renderApp = ctx.renderApp, activeGroupContext = ctx.activeGroupContext, groupBelongsToContext = ctx.groupBelongsToContext, state = ctx.state;
    async function loadMessages() {
      state.messages.loading = true;
      state.messages.error = '';
      renderApp();
      try {
        var gm = await api('/rest/v1/group_members?select=group_id,role,group:groups(id,name,kind,institution_id,business_id,hood_id)&profile_id=eq.' + encodeURIComponent(state.session.user_id) + '&status=eq.active');
        var msgCtx = activeGroupContext();
        var convos = (gm || []).filter(function (x) { return x.group && groupBelongsToContext(x.group, msgCtx); }).map(function (x) {
          return { group_id: x.group_id, name: x.group.name, kind: x.group.kind, role: x.role, last: null };
        });
        var ids = convos.map(function (x) { return x.group_id; });
        var latest = {};
        if (ids.length) {
          var msgs = await api('/rest/v1/group_messages?select=group_id,sender_display,body,created_at&group_id=in.(' + encodeURIComponent(ids.join(',')) + ')&order=created_at.desc&limit=300');
          (msgs || []).forEach(function (m) { if (!latest[m.group_id]) latest[m.group_id] = m; });
        }
        convos.forEach(function (c) { c.last = latest[c.group_id] || null; });
        convos.sort(function (a, b) {
          var at = a.last ? new Date(a.last.created_at).getTime() : 0;
          var bt = b.last ? new Date(b.last.created_at).getTime() : 0;
          return bt - at || a.name.localeCompare(b.name, 'tr');
        });
        state.messages.conversations = convos;
      } catch (e) {
        state.messages.error = e.message || 'Mesajlar yüklenemedi.';
        state.messages.conversations = [];
      } finally {
        state.messages.loading = false;
        renderApp();
      }
    }

    function unreadOf(gid) { return Number((state.groupUnread || {})[gid]) || 0; }

    function renderMessages() {
      var m = state.messages;
      var list = m.conversations.length ? m.conversations.map(function (c) {
        var preview = c.last ? (publicName(c.last.sender_display || 'Komşu') + ': ' + c.last.body) : 'Henüz mesaj yok. İlk mesajı sen yaz.';
        var role = c.role === 'kurucu' ? 'Kurucu' : c.role === 'yonetici' ? 'Yönetici' : '';
        return '<button type="button" class="chat-convo" data-chat-open="' + c.group_id + '" data-chat-name="' + esc(c.name) + '" data-chat-kind="' + esc(c.kind || '') + '">' +
          '<span class="chat-convo-ic ' + (c.kind === 'site' ? 'site' : '') + '">' + (c.kind === 'site' ? '🏢' : '👥') + '</span>' +
          '<span class="chat-convo-b"><b>' + esc(c.name) + (role ? ' <i>' + role + '</i>' : '') + '</b><small>' + esc(preview) + '</small></span>' +
          '<span class="chat-convo-side"><small>' + (c.last ? timeAgo(c.last.created_at) : 'Yeni') + '</small>' + (unreadOf(c.group_id) ? '<span class="prod-nav-badge" aria-label="' + unreadOf(c.group_id) + ' okunmamış mesaj">' + (unreadOf(c.group_id) > 99 ? '99+' : unreadOf(c.group_id)) + '</span>' : '') + icon('arrow', 14) + '</span></button>';
      }).join('') : '<section class="prod-card"><div class="prod-empty"><b>Henüz grup sohbetin yok</b>Bir gruba katıldığında grup sohbeti burada görünecek.<div class="prod-row" style="justify-content:center;margin-top:12px"><button class="prod-btn sm" data-view="groups">Gruplarım</button></div></div></section>';
      return '<div class="prod-page-h"><div><p class="prod-eyebrow">İletişim</p><h1 class="prod-title">Mesajlar</h1>' +
        '<p class="prod-sub">Grup içi sohbetlerin. Mesajlar yalnızca ilgili grubun üyelerine görünür.</p></div>' + (m.conversations.length ? '<span class="prod-badge">' + m.conversations.length + ' sohbet</span>' : '') + '</div>' +
        (window.MHDM ? window.MHDM.tabsHtml('groups') : '') +
        (m.error ? '<p class="prod-error">' + esc(m.error) + '</p>' : '') +
        (m.loading ? '<div class="prod-card"><div class="prod-empty">Sohbetler yükleniyor…</div></div>' : '<div class="prod-feed-list">' + list + '</div>');
    }

    function bindMessages() {
      document.querySelectorAll('[data-chat-open]').forEach(function (b) {
        b.onclick = function () { openGroupChat(b.dataset.chatOpen, b.dataset.chatName, 'messages', b.dataset.chatKind || ''); };
      });
    }

    async function openGroupChat(groupId, groupName, returnView, groupKind) {
      state.messages.chat = {
        groupId: groupId, groupName: groupName || 'Grup', returnView: returnView || 'messages', groupKind: groupKind || '',
        messages: [], loading: true, error: '', editId: null
      };
      state.view = 'groupChat';
      renderApp();
      await loadGroupChat();
    }

    async function loadGroupChat() {
      var c = state.messages.chat;
      if (!c) return;
      c.loading = true; c.error = '';
      renderApp();
      try {
        c.messages = await api('/rest/v1/rpc/group_chat_messages', { method: 'POST', body: JSON.stringify({ p_group_id: c.groupId, p_limit: 100 }) }) || [];
      } catch (e) {
        c.error = e.message || 'Mesajlar yüklenemedi.';
      } finally {
        c.loading = false;
        renderApp();
      }
      if (!c.error) {
        try { await api('/rest/v1/rpc/mark_group_read', { method: 'POST', body: JSON.stringify({ p_group_id: c.groupId }) }); } catch (e2) {}
        state.groupUnread = state.groupUnread || {};
        state.groupUnread[c.groupId] = 0;
        if (window.MHBadges) window.MHBadges();
      }
    }

    function chatDayLabel(iso) {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      var today = new Date();
      var a = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      var b = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      var diff = Math.round((b - a) / 86400000);
      if (diff === 0) return 'Bugün';
      if (diff === 1) return 'Dün';
      return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
    }

    var CHAT_EMOJIS = ['😀','😃','😄','😁','😆','😅','😂','🤣','😊','😇','🙂','😉','😍','🤩','😘','😋','😜','🤪','🤨','🧐','🤓','😎','🥳','😏','😒','😞','😔','😟','😕','🙁','😣','😖','😫','😩','🥺','😢','😭','😤','😠','😡','🤯','😳','🥵','🥶','😱','😨','😰','😥','🤔','🤭','🤫','😶','😐','😑','😬','🙄','😮','😲','🥱','😴','🤤','😪','😵','🤐','🥴','🤢','🤮','🤧','😷','🤒','🤕','🤑','🤠','😈','👻','💀','👽','🤖','💩','👍','👎','👌','✌️','🤞','🤟','🤘','🤙','👈','👉','👆','👇','☝️','👋','🤚','🖐️','🖖','🙌','👏','🙏','💪','❤️','🧡','💛','💚','💙','💜','🖤','🤍','💔','💯','✅','❌','🎉','🎊','🔥','⭐','🌟','✨','🎂','☕','🌸','🌹','🌞','🌙'];
    function chatEmojiPickerHtml() {
      return '<div class="chat-emoji-panel" id="chat-emoji-panel" hidden><div class="chat-emoji-title">Emoji seç</div><div class="chat-emoji-grid">' +
        CHAT_EMOJIS.map(function (e) { return '<button type="button" data-emoji="' + esc(e) + '" aria-label="' + esc(e) + '">' + e + '</button>'; }).join('') + '</div></div>';
    }

    function renderGroupChat() {
      var c = state.messages.chat;
      if (!c) return '<div class="prod-card"><div class="prod-empty">Sohbet bulunamadı.</div></div>';
      var lastDay = '';
      var thread = c.messages.length ? c.messages.map(function (m) {
        var mine = !!m.is_mine;
        var senderKey = m.org_kind ? m.org_kind + ':' + m.org_id : (m.sender_ref ? 'resident:' + m.sender_ref : '');
        var senderName = m.org_kind ? (m.sender_display || 'Kurum') : publicName(m.sender_display || 'Komşu');
        var day = chatDayLabel(m.created_at);
        var sep = day !== lastDay ? '<div class="chat-day"><span>' + esc(day) + '</span></div>' : '';
        lastDay = day;
        var time = new Date(m.created_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) + (m.edited_at ? ' · düzenlendi' : '');
        var bodyHtml;
        if (c.editId === m.id) {
          bodyHtml = '<form class="chat-edit-form" data-chat-edit-form="' + m.id + '"><input class="prod-input" id="chat-edit-input" maxlength="2000" value="' + esc(m.body) + '" required><div class="chat-edit-actions"><button class="prod-btn sm" type="submit">Kaydet</button><button class="prod-btn ghost sm" type="button" data-chat-edit-cancel="1">Vazgeç</button></div></form>';
        } else {
          bodyHtml = '<p>' + esc(m.body) + '</p><time>' + esc(time) + '</time>' +
            (mine ? '<div class="chat-actions"><button type="button" class="prod-linkbtn" data-chat-edit="' + m.id + '">Düzenle</button><button type="button" class="prod-linkbtn site-danger-link" data-chat-delete="' + m.id + '">Sil</button></div>' : '');
        }
        return sep + '<div class="chat-row ' + (mine ? 'mine' : '') + '">' +
          (mine ? '' : '<span class="chat-avatar">' + esc(initials(m.sender_display)) + '</span>') +
          '<div class="chat-bubble">' +
          (mine ? '' : '<div class="chat-sender">' + (senderKey ? '<button type="button" class="acct-link" data-acct="' + esc(senderKey) + '">' + esc(senderName) + '</button>' : esc(senderName)) + (m.org_kind ? ' <span class="chat-org-badge">' + (m.org_kind === 'institution' ? 'Kurum' : 'İşletme') + '</span>' : '') + '</div>') +
          bodyHtml + '</div></div>';
      }).join('') : '<div class="chat-empty-wrap"><div class="chat-empty-ic">' + icon('message', 26) + '</div><b>Henüz mesaj yok</b><p>Grubun ilk mesajını sen yaz. Mesajlar yalnızca bu grubun üyelerine görünür.</p></div>';
      var backLabel = (c.returnView === 'groupDetail' || c.returnView === 'groupSite') ? 'Gruba dön' : 'Mesajlar';
      var headIcon = c.groupKind === 'site' ? '🏢' : '👥';
      return '<div class="chat-screen"><div class="chat-head">' +
        '<button type="button" class="chat-back" data-nav-back="1" data-chat-back="1" aria-label="Geri">' + icon('chevron-left', 20) + '</button>' +
        '<span class="chat-head-avatar">' + headIcon + '</span>' +
        '<div class="chat-head-b"><h1>' + esc(c.groupName) + '</h1><small>Grup sohbeti · yalnızca üyeler</small></div>' +
        '<button class="chat-refresh" type="button" data-chat-refresh="1" aria-label="Yenile">↻</button></div>' +
        (c.error ? '<p class="prod-error">' + esc(c.error) + '</p>' : '') +
        (c.loading ? '<div class="chat-thread chat-loading"><div class="prod-empty">Mesajlar yükleniyor…</div></div>' : '<div class="chat-thread" id="chat-thread">' + thread + '</div>') +
        '<form id="chat-form" class="chat-composer"><div class="chat-composer-in"><div class="chat-emoji-wrap"><button type="button" class="chat-emoji-btn" data-emoji-toggle="1" aria-label="Emoji ekle" aria-expanded="false">☺️</button>' + chatEmojiPickerHtml() + '</div><input class="prod-input" id="chat-body" maxlength="2000" placeholder="Gruba mesaj yaz…" autocomplete="off">' +
        '<button class="chat-send" type="submit" aria-label="Gönder">' + icon('send', 18) + '</button></div>' +
        '<small class="chat-hint">Grup üyeleri bu mesajı görebilir.</small></form></div>';
    }

    async function sendGroupChatMessage() {
      var c = state.messages.chat;
      var input = document.getElementById('chat-body');
      if (!c || !input) return;
      var body = input.value.trim();
      if (!body) return;
      if (!(await ensureWriteAccess('Mesaj göndermek için'))) return;
      var btn = document.querySelector('#chat-form button[type="submit"]');
      if (btn) btn.disabled = true;
      try {
        await api('/rest/v1/rpc/send_group_message', { method: 'POST', body: JSON.stringify({ p_group_id: c.groupId, p_body: body }) });
        await loadGroupChat();
      } catch (e) {
        toast(e.message || 'Mesaj gönderilemedi.');
        if (btn) btn.disabled = false;
      }
    }

    async function editGroupChatMessage(messageId, body) {
      var c = state.messages.chat;
      if (!c) return;
      var text = String(body || '').trim();
      if (!text) { toast('Mesaj boş olamaz.'); return; }
      try {
        await api('/rest/v1/rpc/edit_group_message', { method: 'POST', body: JSON.stringify({ p_message_id: messageId, p_body: text }) });
        c.editId = null;
        await loadGroupChat();
        toast('Mesaj güncellendi.');
      } catch (e) {
        toast(e.message || 'Mesaj güncellenemedi.');
      }
    }

    async function deleteGroupChatMessage(messageId) {
      var c = state.messages.chat;
      if (!c) return;
      var sure = await siteConfirm({ title: 'Mesajı sil?', text: 'Bu mesaj gruptan kalıcı olarak silinecek.', confirmLabel: 'Mesajı sil', cancelLabel: 'Vazgeç', danger: true });
      if (!sure) return;
      try {
        await api('/rest/v1/rpc/delete_group_message', { method: 'POST', body: JSON.stringify({ p_message_id: messageId }) });
        c.editId = null;
        await loadGroupChat();
        toast('Mesaj silindi.');
      } catch (e) {
        toast(e.message || 'Mesaj silinemedi.');
      }
    }

    document.addEventListener('click', function (e) {
      var panel = document.getElementById('chat-emoji-panel');
      if (!panel || panel.hidden) return;
      if (e.target.closest && e.target.closest('.chat-emoji-wrap')) return;
      panel.hidden = true;
      var toggle = document.querySelector('[data-emoji-toggle]');
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
    });

    function bindGroupChat() {
      document.querySelectorAll('[data-chat-back]').forEach(function (b) {
        b.onclick = function () {
          var c = state.messages.chat;
          if (c && (c.returnView === 'groupDetail' || c.returnView === 'groupSite')) {
            state.view = c.returnView; renderApp();
          } else {
            state.view = 'messages'; loadMessages();
          }
        };
      });
      document.querySelectorAll('[data-chat-refresh]').forEach(function (b) {
        b.onclick = function () { b.disabled = true; loadGroupChat(); };
      });
      document.querySelectorAll('[data-chat-edit]').forEach(function (b) {
        b.onclick = function () {
          var c = state.messages.chat;
          if (!c) return;
          c.editId = b.dataset.chatEdit;
          renderApp();
          var input = document.getElementById('chat-edit-input');
          if (input) { input.focus(); input.select(); }
        };
      });
      document.querySelectorAll('[data-chat-edit-cancel]').forEach(function (b) {
        b.onclick = function () { if (state.messages.chat) state.messages.chat.editId = null; renderApp(); };
      });
      document.querySelectorAll('[data-chat-edit-form]').forEach(function (form) {
        form.onsubmit = function (e) {
          e.preventDefault();
          var input = document.getElementById('chat-edit-input');
          editGroupChatMessage(form.dataset.chatEditForm, input ? input.value : '');
        };
      });
      document.querySelectorAll('[data-chat-delete]').forEach(function (b) {
        b.onclick = function () { deleteGroupChatMessage(b.dataset.chatDelete); };
      });
      document.querySelectorAll('[data-emoji-toggle]').forEach(function (b) {
        b.onclick = function (e) {
          e.preventDefault();
          var panel = document.getElementById('chat-emoji-panel');
          if (!panel) return;
          panel.hidden = !panel.hidden;
          b.setAttribute('aria-expanded', panel.hidden ? 'false' : 'true');
        };
      });
      document.querySelectorAll('[data-emoji]').forEach(function (b) {
        b.onclick = function (e) {
          e.preventDefault();
          var input = document.getElementById('chat-body');
          if (!input) return;
          var emoji = b.dataset.emoji || '';
          var start = typeof input.selectionStart === 'number' ? input.selectionStart : input.value.length;
          var end = typeof input.selectionEnd === 'number' ? input.selectionEnd : start;
          if (input.value.length + emoji.length > 2000) { toast('Mesaj çok uzun.'); return; }
          input.value = input.value.slice(0, start) + emoji + input.value.slice(end);
          input.focus();
          var pos = start + emoji.length;
          try { input.setSelectionRange(pos, pos); } catch (err) {}
          var panel = document.getElementById('chat-emoji-panel');
          if (panel) panel.hidden = true;
          var toggle = document.querySelector('[data-emoji-toggle]');
          if (toggle) toggle.setAttribute('aria-expanded', 'false');
        };
      });
      var form = document.getElementById('chat-form');
      if (form) form.onsubmit = function (e) { e.preventDefault(); sendGroupChatMessage(); };
      var thread = document.getElementById('chat-thread');
      if (thread) thread.scrollTop = thread.scrollHeight;
    }

    return { loadMessages: loadMessages, renderMessages: renderMessages, bindMessages: bindMessages, openGroupChat: openGroupChat, renderGroupChat: renderGroupChat, bindGroupChat: bindGroupChat };
  };
})();
