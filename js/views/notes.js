/* ==========================================================================
   View: Quick Notes / Inspiration Inbox (快速筆記／靈感收集箱)
   ========================================================================== */

(function (global) {
  'use strict';

  const LWD = (global.LWD = global.LWD || {});

  var filters = {
    tag: '',
    query: ''
  };

  function openNoteEditor(existingNote) {
    var u = LWD.utils;
    var n = existingNote;
    LWD.modals.open({
      title: '編輯筆記',
      bodyHtml:
        '<form id="note-editor-form">' +
          '<div class="form-group">' +
            '<label class="form-label" for="nf-title">標題（選填）</label>' +
            '<input type="text" class="input" id="nf-title" value="' + u.escapeHtml(n.title) + '">' +
          '</div>' +
          '<div class="form-group">' +
            '<label class="form-label" for="nf-content">內容 *</label>' +
            '<textarea class="textarea" id="nf-content" required style="min-height:130px;">' + u.escapeHtml(n.content) + '</textarea>' +
          '</div>' +
          '<div class="form-row">' +
            '<div class="form-group" style="margin:0;">' +
              '<label class="form-label" for="nf-tags">標籤（逗號或空白分隔）</label>' +
              '<input type="text" class="input" id="nf-tags" value="' + u.escapeHtml((n.tags || []).join(', ')) + '">' +
            '</div>' +
            '<div class="form-group" style="margin:0;justify-content:flex-end;">' +
              '<label class="checkbox-row" style="height:35px;">' +
                '<input type="checkbox" id="nf-pinned" ' + (n.pinned ? 'checked' : '') + '>' +
                '<span>置頂此筆記</span>' +
              '</label>' +
            '</div>' +
          '</div>' +
        '</form>',
      footerHtml:
        '<button type="button" class="btn btn-secondary" data-modal-close>取消</button>' +
        '<button type="submit" form="note-editor-form" class="btn btn-primary">儲存變更</button>',
      onMount: function (root) {
        root.querySelector('#note-editor-form').addEventListener('submit', function (e) {
          e.preventDefault();
          var content = root.querySelector('#nf-content').value.trim();
          if (!content) return;
          LWD.store.updateNote(n.id, {
            title: root.querySelector('#nf-title').value.trim(),
            content: content,
            tags: u.parseTags(root.querySelector('#nf-tags').value),
            pinned: root.querySelector('#nf-pinned').checked
          });
          u.toast('筆記已更新', 'success');
          LWD.modals.close();
        });
      }
    });
  }

  function getAllTags(notes) {
    var counts = {};
    notes.forEach(function (n) {
      (n.tags || []).forEach(function (tag) {
        counts[tag] = (counts[tag] || 0) + 1;
      });
    });
    return Object.keys(counts)
      .sort(function (a, b) { return counts[b] - counts[a] || a.localeCompare(b); })
      .map(function (t) { return { tag: t, count: counts[t] }; });
  }

  function getFilteredNotes(notes) {
    var q = filters.query.trim().toLowerCase();
    return notes
      .filter(function (n) {
        if (filters.tag && (n.tags || []).indexOf(filters.tag) === -1) return false;
        if (q) {
          var hay = (n.title + ' ' + n.content + ' ' + (n.tags || []).join(' ')).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      })
      .sort(function (a, b) {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return (b.updatedAt || '').localeCompare(a.updatedAt || '');
      });
  }

  function renderNotesGridHtml(list) {
    var u = LWD.utils;
    if (list.length === 0) {
      return (
        '<div class="surface-panel"><div class="empty-state">' +
          '<div class="empty-state-icon">' + u.icon('lightbulb', 18) + '</div>' +
          '<p class="empty-state-title">沒有符合條件的筆記或靈感</p>' +
          '<p class="empty-state-desc">在上方快速記下一則想法，需要執行時可一鍵轉為待辦任務。</p>' +
        '</div></div>'
      );
    }

    return (
      '<div class="notes-grid">' +
      list.map(function (n) {
        var dateLabel = u.formatRelativeTime(n.updatedAt || n.createdAt);
        return (
          '<article class="note-card ' + (n.pinned ? 'is-pinned' : '') + '">' +
            '<div class="note-card-head">' +
              '<div style="min-width:0;flex:1;">' +
                (n.title ? '<h3 class="note-card-title">' + u.escapeHtml(n.title) + '</h3>' : '') +
              '</div>' +
              '<div style="display:flex;gap:2px;flex-shrink:0;">' +
                '<button type="button" class="icon-btn ' + (n.pinned ? 'active' : '') + '" data-pin-note="' + u.escapeHtml(n.id) + '" title="' + (n.pinned ? '取消置頂' : '置頂筆記') + '" aria-label="切換置頂">' + u.icon('pin', 14) + '</button>' +
                '<button type="button" class="icon-btn" data-edit-note="' + u.escapeHtml(n.id) + '" title="編輯筆記" aria-label="編輯筆記">' + u.icon('edit', 14) + '</button>' +
                '<button type="button" class="icon-btn danger" data-del-note="' + u.escapeHtml(n.id) + '" title="刪除筆記" aria-label="刪除筆記">' + u.icon('trash', 14) + '</button>' +
              '</div>' +
            '</div>' +
            '<p class="note-card-body">' + u.escapeHtml(n.content) + '</p>' +
            ((n.tags && n.tags.length)
              ? '<div style="display:flex;gap:5px;flex-wrap:wrap;">' + n.tags.map(function (tag) {
                  return '<button type="button" class="tag-pill ' + (filters.tag === tag ? 'active' : '') + '" data-note-pick-tag="' + u.escapeHtml(tag) + '">#' + u.escapeHtml(tag) + '</button>';
                }).join('') + '</div>'
              : '') +
            '<div class="note-card-footer">' +
              '<span class="note-card-meta">' + u.escapeHtml(dateLabel) + (n.convertedTaskId ? '・已轉待辦' : '') + '</span>' +
              '<button type="button" class="btn btn-secondary btn-sm" data-convert-note="' + u.escapeHtml(n.id) + '" title="一鍵轉為待辦任務">' +
                u.icon('check-circle', 13) + ' 轉為待辦' +
              '</button>' +
            '</div>' +
          '</article>'
        );
      }).join('') +
      '</div>'
    );
  }

  function render(container) {
    var u = LWD.utils;
    var store = LWD.store;
    var notes = store.getState().notes;
    var pinnedCount = notes.filter(function (n) { return n.pinned; }).length;
    var allTags = getAllTags(notes);

    container.innerHTML =
      '<div class="page-header">' +
        '<div class="page-title-group">' +
          '<h1 class="page-title">靈感收集箱</h1>' +
          '<p class="page-subtitle tabular">共 ' + notes.length + ' 則筆記・' + pinnedCount + ' 則已置頂（按 Ctrl/⌘ + Enter 快速儲存）</p>' +
        '</div>' +
      '</div>' +

      // Fast Capture Composer
      '<form class="note-composer" id="note-composer-form">' +
        '<input type="text" class="note-composer-title" id="nc-title" placeholder="筆記標題（選填）" autocomplete="off">' +
        '<textarea class="note-composer-body" id="nc-content" placeholder="快速記下靈感、會議片語、閱讀摘錄或待確認想法..."></textarea>' +
        '<div class="note-composer-footer">' +
          '<div class="note-composer-tags">' +
            '<input type="text" class="input" id="nc-tags" placeholder="標籤（空白或逗號分隔，如：產品, 閱讀）" autocomplete="off">' +
          '</div>' +
          '<div style="display:flex;align-items:center;gap:8px;">' +
            '<label class="checkbox-row" style="font-size:12.5px;">' +
              '<input type="checkbox" id="nc-pinned"> 置頂' +
            '</label>' +
            '<button type="submit" class="btn btn-primary btn-sm">' + u.icon('plus', 14) + ' 存入收集箱</button>' +
          '</div>' +
        '</div>' +
      '</form>' +

      // Search & Tag Filter
      '<div class="toolbar">' +
        '<div class="search-box">' +
          '<span class="search-box-icon">' + u.icon('search', 15) + '</span>' +
          '<input type="search" class="input" id="notes-search" placeholder="搜尋筆記標題、內容或標籤..." value="' + u.escapeHtml(filters.query) + '">' +
        '</div>' +
      '</div>' +

      (allTags.length > 0
        ? '<div class="tag-bar">' +
            '<button type="button" class="tag-pill ' + (!filters.tag ? 'active' : '') + '" data-note-filter-tag="">全部標籤</button>' +
            allTags.map(function (item) {
              return '<button type="button" class="tag-pill ' + (filters.tag === item.tag ? 'active' : '') + '" data-note-filter-tag="' + u.escapeHtml(item.tag) + '">#' + u.escapeHtml(item.tag) + ' <span class="tabular" style="opacity:0.7;">' + item.count + '</span></button>';
            }).join('') +
          '</div>'
        : '') +

      '<div id="notes-grid-mount"></div>';

    var gridMount = container.querySelector('#notes-grid-mount');

    function updateGridOnly() {
      var list = getFilteredNotes(store.getState().notes);
      gridMount.innerHTML = renderNotesGridHtml(list);

      container.querySelectorAll('[data-note-filter-tag]').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-note-filter-tag') === filters.tag);
      });

      gridMount.querySelectorAll('[data-pin-note]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var updated = store.toggleNotePin(btn.getAttribute('data-pin-note'));
          if (updated) u.toast(updated.pinned ? '已置頂筆記' : '已取消置頂', 'info');
        });
      });

      gridMount.querySelectorAll('[data-edit-note]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-edit-note');
          var target = store.getState().notes.find(function (x) { return x.id === id; });
          if (target) openNoteEditor(target);
        });
      });

      gridMount.querySelectorAll('[data-del-note]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          var id = btn.getAttribute('data-del-note');
          var ok = await LWD.modals.confirm({
            title: '刪除筆記',
            message: '確定要刪除這則靈感筆記嗎？',
            confirmText: '刪除',
            danger: true
          });
          if (ok) {
            store.deleteNote(id);
            u.toast('已刪除筆記', 'info');
          }
        });
      });

      gridMount.querySelectorAll('[data-convert-note]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-convert-note');
          var task = store.convertNoteToTask(id);
          if (task) {
            u.toast('已轉為待辦任務：「' + task.title.slice(0, 22) + (task.title.length > 22 ? '…' : '') + '」', 'success', {
              label: '前往任務',
              onClick: function () { LWD.app.navigate('tasks'); }
            });
          }
        });
      });

      gridMount.querySelectorAll('[data-note-pick-tag]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var tag = btn.getAttribute('data-note-pick-tag');
          filters.tag = filters.tag === tag ? '' : tag;
          updateGridOnly();
        });
      });
    }

    // Composer submission
    var form = container.querySelector('#note-composer-form');
    var titleEl = container.querySelector('#nc-title');
    var contentEl = container.querySelector('#nc-content');
    var tagsEl = container.querySelector('#nc-tags');
    var pinnedEl = container.querySelector('#nc-pinned');

    function submitComposer(e) {
      if (e) e.preventDefault();
      var content = contentEl.value.trim();
      var title = titleEl.value.trim();
      if (!content && !title) return;
      store.addNote({
        title: title,
        content: content || title,
        tags: u.parseTags(tagsEl.value),
        pinned: pinnedEl.checked
      });
      u.toast('已存入靈感收集箱', 'success');
    }

    form.addEventListener('submit', submitComposer);
    contentEl.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        submitComposer();
      }
    });

    container.querySelector('#notes-search').addEventListener('input', function (e) {
      filters.query = e.target.value;
      updateGridOnly();
    });

    container.querySelectorAll('[data-note-filter-tag]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        filters.tag = btn.getAttribute('data-note-filter-tag');
        updateGridOnly();
      });
    });

    updateGridOnly();
  }

  LWD.views = LWD.views || {};
  LWD.views.notes = {
    render: render
  };
})(window);
