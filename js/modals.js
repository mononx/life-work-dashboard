/* ==========================================================================
   Modal Framework, Sync Settings Modal & Markdown Report Export Modal
   ========================================================================== */

(function (global) {
  'use strict';

  const LWD = (global.LWD = global.LWD || {});
  var activeCleanup = null;

  function openModal(options) {
    var root = document.getElementById('modal-root');
    if (!root) return;
    closeModal();

    var sizeClass = options.large ? ' modal-lg' : '';
    root.innerHTML =
      '<div class="modal-backdrop" data-modal-close></div>' +
      '<div class="modal-dialog' + sizeClass + '" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
        '<div class="modal-header">' +
          '<h2 class="modal-title" id="modal-title">' + LWD.utils.escapeHtml(options.title || '') + '</h2>' +
          '<button type="button" class="icon-btn" data-modal-close aria-label="關閉視窗">' + LWD.utils.icon('x', 18) + '</button>' +
        '</div>' +
        '<div class="modal-body" id="modal-body">' + (options.bodyHtml || '') + '</div>' +
        (options.footerHtml ? '<div class="modal-footer" id="modal-footer">' + options.footerHtml + '</div>' : '') +
      '</div>';

    root.classList.add('open');
    root.setAttribute('aria-hidden', 'false');

    var onCloseClick = function (e) {
      if (e.target.closest('[data-modal-close]')) {
        closeModal();
      }
    };
    var onKeyDown = function (e) {
      if (e.key === 'Escape') {
        closeModal();
      }
    };

    root.addEventListener('click', onCloseClick);
    document.addEventListener('keydown', onKeyDown);

    activeCleanup = function () {
      root.removeEventListener('click', onCloseClick);
      document.removeEventListener('keydown', onKeyDown);
      if (typeof options.onClose === 'function') options.onClose();
    };

    if (typeof options.onMount === 'function') {
      options.onMount(root);
    }

    // Focus first focusable input if present
    var firstInput = root.querySelector('input:not([type="hidden"]), textarea, select');
    if (firstInput && options.autoFocus !== false) {
      setTimeout(function () { firstInput.focus(); }, 30);
    }
  }

  function closeModal() {
    var root = document.getElementById('modal-root');
    if (!root) return;
    if (activeCleanup) {
      var fn = activeCleanup;
      activeCleanup = null;
      fn();
    }
    root.classList.remove('open');
    root.setAttribute('aria-hidden', 'true');
    root.innerHTML = '';
  }

  function confirmDialog(options) {
    return new Promise(function (resolve) {
      var settled = false;
      function finish(val) {
        if (settled) return;
        settled = true;
        closeModal();
        resolve(val);
      }

      openModal({
        title: options.title || '確認操作',
        autoFocus: false,
        bodyHtml: '<p style="margin:0;color:var(--text-secondary);line-height:1.65;">' + (options.messageHtml || LWD.utils.escapeHtml(options.message || '')) + '</p>',
        footerHtml:
          '<button type="button" class="btn btn-secondary" id="confirm-cancel-btn">' + LWD.utils.escapeHtml(options.cancelText || '取消') + '</button>' +
          '<button type="button" class="btn ' + (options.danger ? 'btn-danger' : 'btn-primary') + '" id="confirm-ok-btn">' + LWD.utils.escapeHtml(options.confirmText || '確定') + '</button>',
        onMount: function (root) {
          root.querySelector('#confirm-cancel-btn').addEventListener('click', function () { finish(false); });
          root.querySelector('#confirm-ok-btn').addEventListener('click', function () { finish(true); });
        },
        onClose: function () {
          if (!settled) {
            settled = true;
            resolve(false);
          }
        }
      });
    });
  }

  /* ========================================================================
     Markdown Weekly / Monthly Report Modal
     ======================================================================== */
  function openReportModal() {
    var u = LWD.utils;
    var defaultRange = u.getWeekRange(0);

    openModal({
      title: '匯出 Markdown 週報／月報',
      large: true,
      autoFocus: false,
      bodyHtml:
        '<div class="form-group">' +
          '<div class="form-label"><span>快速選擇區間</span></div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            '<button type="button" class="btn btn-secondary btn-sm" data-preset="this-week">本週週報</button>' +
            '<button type="button" class="btn btn-secondary btn-sm" data-preset="last-week">上週週報</button>' +
            '<button type="button" class="btn btn-secondary btn-sm" data-preset="this-month">本月月報</button>' +
            '<button type="button" class="btn btn-secondary btn-sm" data-preset="last-month">上月月報</button>' +
          '</div>' +
        '</div>' +
        '<div class="form-row-3" style="margin-bottom:14px;">' +
          '<div class="form-group" style="margin:0;">' +
            '<label class="form-label" for="rep-title">報告標題</label>' +
            '<input type="text" class="input" id="rep-title" value="工作週報">' +
          '</div>' +
          '<div class="form-group" style="margin:0;">' +
            '<label class="form-label" for="rep-start">起始日期</label>' +
            '<input type="date" class="input" id="rep-start" value="' + u.escapeHtml(defaultRange.start) + '">' +
          '</div>' +
          '<div class="form-group" style="margin:0;">' +
            '<label class="form-label" for="rep-end">結束日期</label>' +
            '<input type="date" class="input" id="rep-end" value="' + u.escapeHtml(defaultRange.end) + '">' +
          '</div>' +
        '</div>' +
        '<div class="form-group">' +
          '<div class="form-label"><span>納入章節</span><span class="form-hint" id="rep-stats"></span></div>' +
          '<div style="display:flex;gap:16px;flex-wrap:wrap;">' +
            '<label class="checkbox-row"><input type="checkbox" id="rep-inc-brag" checked> 專案／成果里程碑（Brag Doc）</label>' +
            '<label class="checkbox-row"><input type="checkbox" id="rep-inc-tasks" checked> 已完成工作任務</label>' +
            '<label class="checkbox-row"><input type="checkbox" id="rep-inc-daily" checked> 每日工作日誌（Daily Log）</label>' +
          '</div>' +
        '</div>' +
        '<div class="form-group">' +
          '<label class="form-label" for="rep-preview"><span>Markdown 預覽（可直接微調內容）</span></label>' +
          '<textarea class="textarea markdown-preview" id="rep-preview" spellcheck="false"></textarea>' +
        '</div>',
      footerHtml:
        '<button type="button" class="btn btn-secondary" data-modal-close>關閉</button>' +
        '<button type="button" class="btn btn-secondary" id="rep-copy-btn">' + u.icon('copy', 15) + ' 複製 Markdown</button>' +
        '<button type="button" class="btn btn-primary" id="rep-download-btn">' + u.icon('download', 15) + ' 下載 .md 檔案</button>',
      onMount: function (root) {
        var titleEl = root.querySelector('#rep-title');
        var startEl = root.querySelector('#rep-start');
        var endEl = root.querySelector('#rep-end');
        var bragEl = root.querySelector('#rep-inc-brag');
        var tasksEl = root.querySelector('#rep-inc-tasks');
        var dailyEl = root.querySelector('#rep-inc-daily');
        var previewEl = root.querySelector('#rep-preview');
        var statsEl = root.querySelector('#rep-stats');

        function rebuild() {
          var res = LWD.report.generateMarkdown({
            title: titleEl.value.trim() || '工作報告',
            startDate: startEl.value,
            endDate: endEl.value,
            includeBrag: bragEl.checked,
            includeTasks: tasksEl.checked,
            includeDaily: dailyEl.checked
          });
          previewEl.value = res.markdown;
          statsEl.textContent = '涵蓋 Brag Doc ' + res.counts.brag + ' 項・已完成任務 ' + res.counts.tasks + ' 項・日誌 ' + res.counts.daily + ' 篇';
        }

        root.querySelectorAll('[data-preset]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var p = btn.getAttribute('data-preset');
            var range;
            if (p === 'this-week') {
              range = u.getWeekRange(0);
              titleEl.value = '工作週報';
            } else if (p === 'last-week') {
              range = u.getWeekRange(-1);
              titleEl.value = '上週工作週報';
            } else if (p === 'this-month') {
              range = u.getMonthRange(0);
              titleEl.value = '工作月報';
            } else {
              range = u.getMonthRange(-1);
              titleEl.value = '上月工作月報';
            }
            startEl.value = range.start;
            endEl.value = range.end;
            rebuild();
          });
        });

        [titleEl, startEl, endEl, bragEl, tasksEl, dailyEl].forEach(function (el) {
          el.addEventListener('input', rebuild);
          el.addEventListener('change', rebuild);
        });

        root.querySelector('#rep-copy-btn').addEventListener('click', function () {
          u.copyToClipboard(previewEl.value).then(function () {
            u.toast('Markdown 報告已複製到剪貼簿', 'success');
          }).catch(function () {
            u.toast('複製失敗，請手動選取複製', 'error');
          });
        });

        root.querySelector('#rep-download-btn').addEventListener('click', function () {
          var s = startEl.value || u.todayStr();
          var e = endEl.value || u.todayStr();
          var filename = 'work-report_' + s + '_to_' + e + '.md';
          u.downloadFile(filename, previewEl.value, 'text/markdown;charset=utf-8');
          u.toast('已下載 ' + filename, 'success');
        });

        rebuild();
      }
    });
  }

  function promptPassphraseDialog(options) {
    return new Promise(function (resolve) {
      var u = LWD.utils;
      var settled = false;
      function finish(val) {
        if (settled) return;
        settled = true;
        closeModal();
        resolve(val);
      }

      openModal({
        title: options.title || '輸入端對端加密密碼',
        bodyHtml:
          '<form id="passphrase-prompt-form">' +
            '<p style="margin:0 0 12px;color:var(--text-secondary);font-size:13px;line-height:1.6;">' +
              u.escapeHtml(options.message || '請輸入用於 AES-256-GCM 加解密的個人備份密碼。') +
            '</p>' +
            (options.errorMessage
              ? '<div style="margin-bottom:10px;padding:8px 10px;border-radius:var(--radius-sm);background:var(--accent-rose-soft);color:var(--accent-rose);font-size:12.5px;">' + u.escapeHtml(options.errorMessage) + '</div>'
              : '') +
            '<div class="form-group">' +
              '<label class="form-label" for="pp-input">備份密碼</label>' +
              '<div class="input-with-btn">' +
                '<input type="password" class="input mono" id="pp-input" required autocomplete="off" placeholder="輸入你的端對端備份密碼">' +
                '<button type="button" class="btn btn-secondary" id="pp-toggle" title="顯示／隱藏密碼">' + u.icon('eye', 15) + '</button>' +
              '</div>' +
            '</div>' +
          '</form>',
        footerHtml:
          '<button type="button" class="btn btn-secondary" id="pp-cancel">取消</button>' +
          '<button type="submit" form="passphrase-prompt-form" class="btn btn-primary">' + u.escapeHtml(options.confirmText || '確定') + '</button>',
        onMount: function (root) {
          var inp = root.querySelector('#pp-input');
          var toggleBtn = root.querySelector('#pp-toggle');
          toggleBtn.addEventListener('click', function () {
            var isPass = inp.type === 'password';
            inp.type = isPass ? 'text' : 'password';
            toggleBtn.innerHTML = u.icon(isPass ? 'eye-off' : 'eye', 15);
          });
          root.querySelector('#pp-cancel').addEventListener('click', function () { finish(null); });
          root.querySelector('#passphrase-prompt-form').addEventListener('submit', function (e) {
            e.preventDefault();
            var val = inp.value;
            if (!val.trim()) return;
            finish(val);
          });
        },
        onClose: function () {
          if (!settled) {
            settled = true;
            resolve(null);
          }
        }
      });
    });
  }

  /* ========================================================================
     Data Storage & GitHub Secret Gist Sync Modal (with AES-256-GCM E2EE)
     ======================================================================== */
  function openSyncModal() {
    var u = LWD.utils;
    var cfg = LWD.store.getSyncConfig();
    var state = LWD.store.getState();
    var syncStatus = LWD.sync.getStatus();
    var cryptoSupported = LWD.crypto && LWD.crypto.isSupported();
    var e2eeActive = Boolean(cfg.encryptEnabled && cfg.passphrase && cfg.passphrase.trim());

    var gistLinkHtml = cfg.gistId
      ? '<a href="https://gist.github.com/' + u.escapeHtml(cfg.gistId) + '" target="_blank" rel="noopener noreferrer" class="badge badge-blue" style="text-decoration:none;">' +
          '檢視 Gist ' + u.icon('external-link', 12) +
        '</a>'
      : '';

    openModal({
      title: '資料儲存、GitHub Gist 同步與端對端加密',
      large: true,
      autoFocus: false,
      bodyHtml:
        '<div class="sync-section">' +
          '<div class="sync-section-title">' +
            '<span style="display:inline-flex;align-items:center;gap:6px;">GitHub 私人（Secret）Gist 雲端同步' +
              (e2eeActive ? ' <span class="badge badge-green">' + u.icon('lock', 11) + ' AES-256-GCM</span>' : '') +
            '</span>' +
            '<span class="badge ' + (syncStatus.status === 'error' ? 'badge-rose' : syncStatus.status === 'synced' ? 'badge-green' : 'badge-neutral') + '" id="sync-modal-badge">' +
              u.escapeHtml(syncStatus.message || '僅本機儲存') +
            '</span>' +
          '</div>' +
          '<div class="sync-info-banner">' +
            '所有資料優先儲存於瀏覽器本機 <code>LocalStorage</code>。GitHub Personal Access Token（僅需 <code>gist</code> 權限）與下方端對端加密密碼<strong>皆只保存在本機瀏覽器</strong>，不會寫入匯出檔案，也不會傳送到第三方伺服器。' +
          '</div>' +
          '<div class="form-group">' +
            '<label class="form-label" for="sync-token">' +
              '<span>GitHub Personal Access Token（僅需 gist 權限）</span>' +
              '<a href="https://github.com/settings/tokens/new?scopes=gist&description=Life%20%26%20Work%20Dashboard%20Sync" target="_blank" rel="noopener noreferrer" style="color:var(--accent-blue);font-size:12px;">前往建立 Token ↗</a>' +
            '</label>' +
            '<div class="input-with-btn">' +
              '<input type="password" class="input mono" id="sync-token" autocomplete="off" placeholder="ghp_xxxxxxxxxxxxxxxxxxxx" value="' + u.escapeHtml(cfg.token) + '">' +
              '<button type="button" class="btn btn-secondary" id="sync-toggle-token" title="顯示／隱藏 Token">' + u.icon('eye', 15) + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="form-group">' +
            '<label class="form-label" for="sync-gist-id">' +
              '<span>Secret Gist ID（留空將於首次 Push 自動建立）</span>' +
              '<span id="sync-gist-link">' + gistLinkHtml + '</span>' +
            '</label>' +
            '<div class="input-with-btn">' +
              '<input type="text" class="input mono" id="sync-gist-id" placeholder="自動建立或點擊右側自動尋找既有備份" value="' + u.escapeHtml(cfg.gistId) + '">' +
              '<button type="button" class="btn btn-secondary" id="sync-discover-btn">' + u.icon('search', 14) + ' 自動尋找現有備份 Gist</button>' +
            '</div>' +
          '</div>' +

          // End-to-End Encryption (AES-256-GCM) Sub-block
          '<div class="e2ee-box">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
              '<label class="checkbox-row" style="font-weight:600;color:var(--text-primary);">' +
                '<input type="checkbox" id="sync-e2ee-enabled" ' + (cfg.encryptEnabled ? 'checked' : '') + (cryptoSupported ? '' : ' disabled') + '>' +
                '<span>' + u.icon('shield', 14) + ' 啟用端對端加密（PBKDF2 + AES-256-GCM）</span>' +
              '</label>' +
              '<span class="badge ' + (e2eeActive ? 'badge-green' : 'badge-neutral') + '" id="e2ee-status-pill">' +
                (e2eeActive ? '上傳前自動加密為亂碼' : '目前為明文同步') +
              '</span>' +
            '</div>' +
            '<div id="e2ee-passphrase-wrap" style="' + (cfg.encryptEnabled ? '' : 'display:none;') + '">' +
              '<div class="form-group" style="margin-bottom:6px;">' +
                '<label class="form-label" for="sync-passphrase"><span>個人備份加密密碼（跨裝置 Pull 需輸入同一組密碼）</span></label>' +
                '<div class="input-with-btn">' +
                  '<input type="password" class="input mono" id="sync-passphrase" autocomplete="off" placeholder="請設定一組高強度密碼（例如 12 字元以上）" value="' + u.escapeHtml(cfg.passphrase) + '">' +
                  '<button type="button" class="btn btn-secondary" id="sync-toggle-pass" title="顯示／隱藏加密密碼">' + u.icon('eye', 15) + '</button>' +
                '</div>' +
              '</div>' +
              '<div class="form-hint">' +
                '零知識保護：資料在瀏覽器以 <code>PBKDF2-SHA256 (210,000 次) + AES-256-GCM</code> 加密後才寫入 Secret Gist，就算有人拿到 Gist 連結也只會看到亂碼。<strong>請務必記住此密碼，忘記後無法解密復原。</strong>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="form-group" style="margin-top:12px;">' +
            '<label class="checkbox-row">' +
              '<input type="checkbox" id="sync-auto" ' + (cfg.autoSync ? 'checked' : '') + '>' +
              '<span>啟用背景防抖自動同步（資料更新約 2.4 秒後自動更新至 Secret Gist）</span>' +
            '</label>' +
          '</div>' +
          '<div id="sync-feedback" class="form-hint" style="min-height:18px;margin-top:4px;">' +
            (syncStatus.lastError ? '<span style="color:var(--accent-rose);">' + u.escapeHtml(syncStatus.lastError) + '</span>' :
              (cfg.lastSyncedAt ? '上次成功同步時間：' + u.escapeHtml(u.formatRelativeTime(cfg.lastSyncedAt)) : '')) +
          '</div>' +
          '<div class="sync-actions-grid">' +
            '<button type="button" class="btn btn-primary btn-sm" id="sync-save-btn">' + u.icon('check', 14) + ' 儲存設定</button>' +
            '<button type="button" class="btn btn-secondary btn-sm" id="sync-push-btn">' + u.icon('upload', 14) + ' 手動 Push（上傳）</button>' +
            '<button type="button" class="btn btn-secondary btn-sm" id="sync-pull-btn">' + u.icon('download', 14) + ' 手動 Pull（拉取）</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" id="sync-clear-token-btn" style="margin-left:auto;color:var(--accent-rose);">清除本機憑證</button>' +
          '</div>' +
        '</div>' +

        '<div class="sync-section">' +
          '<div class="sync-section-title">' +
            '<span>本機資料與 JSON 備份還原</span>' +
            '<span class="form-hint tabular">任務 ' + state.tasks.length + '・Record ' + state.records.length + '・OKR ' + (state.objectives || []).length + '・習慣 ' + state.habits.length + '・筆記 ' + state.notes.length + '・提醒 ' + (state.reminders || []).length + '</span>' +
          '</div>' +
          '<div class="sync-actions-grid">' +
            '<button type="button" class="btn btn-secondary btn-sm" id="backup-export-enc-btn">' + u.icon('lock', 13) + ' 匯出加密備份</button>' +
            '<button type="button" class="btn btn-secondary btn-sm" id="backup-export-btn">' + u.icon('download', 14) + ' 匯出明文 JSON</button>' +
            '<button type="button" class="btn btn-secondary btn-sm" id="backup-import-btn">' + u.icon('upload', 14) + ' 匯入備份（自動辨識加密）</button>' +
            '<input type="file" id="backup-import-input" accept="application/json,.json" hidden>' +
            '<button type="button" class="btn btn-ghost btn-sm" id="backup-sample-btn">載入範例資料</button>' +
            '<button type="button" class="btn btn-danger btn-sm" id="backup-clear-btn" style="margin-left:auto;">清空全部資料</button>' +
          '</div>' +
        '</div>',
      footerHtml: '<button type="button" class="btn btn-secondary" data-modal-close>完成</button>',
      onMount: function (root) {
        var tokenEl = root.querySelector('#sync-token');
        var toggleTokenBtn = root.querySelector('#sync-toggle-token');
        var gistIdEl = root.querySelector('#sync-gist-id');
        var e2eeCheckEl = root.querySelector('#sync-e2ee-enabled');
        var e2eeWrapEl = root.querySelector('#e2ee-passphrase-wrap');
        var e2eePillEl = root.querySelector('#e2ee-status-pill');
        var passEl = root.querySelector('#sync-passphrase');
        var togglePassBtn = root.querySelector('#sync-toggle-pass');
        var autoEl = root.querySelector('#sync-auto');
        var feedbackEl = root.querySelector('#sync-feedback');
        var badgeEl = root.querySelector('#sync-modal-badge');
        var linkSlot = root.querySelector('#sync-gist-link');

        function setFeedback(msg, isError) {
          feedbackEl.innerHTML = '<span style="color:' + (isError ? 'var(--accent-rose)' : 'var(--accent-green)') + ';">' + u.escapeHtml(msg) + '</span>';
        }

        function refreshGistLink(id) {
          linkSlot.innerHTML = id
            ? '<a href="https://gist.github.com/' + u.escapeHtml(id) + '" target="_blank" rel="noopener noreferrer" class="badge badge-blue">檢視 Gist ' + u.icon('external-link', 12) + '</a>'
            : '';
        }

        function updateE2EEPill() {
          var on = e2eeCheckEl.checked && passEl.value.trim().length > 0;
          e2eeWrapEl.style.display = e2eeCheckEl.checked ? '' : 'none';
          e2eePillEl.className = 'badge ' + (on ? 'badge-green' : (e2eeCheckEl.checked ? 'badge-amber' : 'badge-neutral'));
          e2eePillEl.textContent = on ? '上傳前自動加密為亂碼' : (e2eeCheckEl.checked ? '請輸入加密密碼' : '目前為明文同步');
        }

        e2eeCheckEl.addEventListener('change', updateE2EEPill);
        passEl.addEventListener('input', updateE2EEPill);

        function saveFormConfig() {
          var saved = LWD.store.saveSyncConfig({
            token: tokenEl.value.trim(),
            gistId: gistIdEl.value.trim(),
            encryptEnabled: e2eeCheckEl.checked,
            passphrase: passEl.value,
            autoSync: autoEl.checked
          });
          LWD.sync.refreshInitialStatus();
          refreshGistLink(saved.gistId);
          updateE2EEPill();
          return saved;
        }

        toggleTokenBtn.addEventListener('click', function () {
          var isPass = tokenEl.type === 'password';
          tokenEl.type = isPass ? 'text' : 'password';
          toggleTokenBtn.innerHTML = u.icon(isPass ? 'eye-off' : 'eye', 15);
        });

        togglePassBtn.addEventListener('click', function () {
          var isPass = passEl.type === 'password';
          passEl.type = isPass ? 'text' : 'password';
          togglePassBtn.innerHTML = u.icon(isPass ? 'eye-off' : 'eye', 15);
        });

        root.querySelector('#sync-save-btn').addEventListener('click', function () {
          if (e2eeCheckEl.checked && !passEl.value.trim()) {
            setFeedback('已勾選端對端加密，請先輸入個人備份加密密碼。', true);
            passEl.focus();
            return;
          }
          saveFormConfig();
          badgeEl.textContent = LWD.sync.getStatus().message;
          setFeedback(e2eeCheckEl.checked ? '設定已儲存（已啟用 AES-256-GCM 端對端加密）。' : '設定已儲存至本機瀏覽器。', false);
          u.toast('同步設定已儲存', 'success');
        });

        root.querySelector('#sync-discover-btn').addEventListener('click', async function () {
          var btn = this;
          var tk = tokenEl.value.trim();
          if (!tk) {
            setFeedback('請先輸入 GitHub Personal Access Token。', true);
            return;
          }
          btn.disabled = true;
          setFeedback('正在搜尋帳號下的現有備份 Gist...', false);
          try {
            var found = await LWD.sync.findExistingGist(tk);
            if (!found) {
              setFeedback('未找到既有的 ' + LWD.sync.GIST_FILENAME + ' 備份 Gist；可直接點擊「手動 Push」自動建立新的 Secret Gist。', false);
            } else {
              gistIdEl.value = found.id;
              saveFormConfig();
              setFeedback('已找到現有' + (found.isSecret ? '私人 Secret ' : '') + '備份 Gist（更新於 ' + u.formatRelativeTime(found.updatedAt) + '），可點擊「手動 Pull」還原資料！', false);
              u.toast('已自動綁定既有備份 Gist', 'success');
            }
          } catch (err) {
            setFeedback(err.message, true);
          } finally {
            btn.disabled = false;
          }
        });

        root.querySelector('#sync-push-btn').addEventListener('click', async function () {
          var btn = this;
          var saved = saveFormConfig();
          if (!saved.token) {
            setFeedback('請先輸入 GitHub Personal Access Token。', true);
            return;
          }
          if (saved.encryptEnabled && !saved.passphrase.trim()) {
            setFeedback('已啟用端對端加密，請先輸入個人備份加密密碼。', true);
            passEl.focus();
            return;
          }
          btn.disabled = true;
          setFeedback(saved.encryptEnabled ? '正在以 AES-256-GCM 加密並上傳至 Secret Gist...' : '正在上傳資料至私人 Secret Gist...', false);
          try {
            var res = await LWD.sync.pushToGist({
              token: saved.token,
              gistId: saved.gistId,
              encryptEnabled: saved.encryptEnabled,
              passphrase: saved.passphrase,
              silent: false
            });
            gistIdEl.value = res.gistId;
            refreshGistLink(res.gistId);
            badgeEl.className = 'badge badge-green';
            badgeEl.textContent = res.encrypted ? '已加密同步・剛剛' : '已同步・剛剛';
            setFeedback(
              res.encrypted
                ? (res.wasCreated ? '已以 AES-256-GCM 加密並自動建立私人 Secret Gist！' : '已以 AES-256-GCM 端對端加密並更新至 Secret Gist！')
                : (res.wasCreated ? '已自動建立新的私人 Secret Gist 並完成首次上傳！' : '已成功 Push 最新資料至私人 Secret Gist！'),
              false
            );
            u.toast(res.encrypted ? '已加密並 Push 至 Secret Gist' : '已手動 Push 至 Secret Gist', 'success');
          } catch (err) {
            badgeEl.className = 'badge badge-rose';
            badgeEl.textContent = '同步失敗';
            setFeedback(err.message, true);
            u.toast('Push 失敗：' + err.message, 'error');
          } finally {
            btn.disabled = false;
          }
        });

        async function confirmAndApplyPull(pulled) {
          var d = pulled.data;
          var ok = await confirmDialog({
            title: pulled.wasEncrypted ? '已解密雲端備份 — 確認覆蓋本機資料' : '確認從 Gist 拉取並覆蓋本機資料',
            messageHtml:
              (pulled.wasEncrypted ? '<span class="badge badge-green" style="margin-bottom:8px;">AES-256-GCM 解密成功</span><br>' : '') +
              '已讀取雲端備份（Gist 更新時間：<strong>' + u.escapeHtml(u.formatRelativeTime(pulled.gistUpdatedAt)) + '</strong>）：<br><br>' +
              '• 待辦任務：<strong>' + d.tasks.length + '</strong> 筆<br>' +
              '• 工作 Record：<strong>' + d.records.length + '</strong> 篇<br>' +
              '• 季度目標 OKR：<strong>' + (d.objectives || []).length + '</strong> 項<br>' +
              '• 習慣追蹤：<strong>' + d.habits.length + '</strong> 項<br>' +
              '• 靈感筆記：<strong>' + d.notes.length + '</strong> 則<br>' +
              '• 訂閱與倒數：<strong>' + (d.reminders || []).length + '</strong> 項<br><br>' +
              '確定要使用此雲端備份覆蓋目前瀏覽器本機資料嗎？',
            confirmText: '確認拉取並覆蓋'
          });
          if (ok) {
            LWD.sync.applyPulledData(pulled);
            u.toast(pulled.wasEncrypted ? '已解密並還原 Secret Gist 資料' : '已從 Secret Gist 還原資料', 'success');
          } else {
            openSyncModal();
          }
        }

        root.querySelector('#sync-pull-btn').addEventListener('click', async function () {
          var btn = this;
          var saved = saveFormConfig();
          if (!saved.token) {
            setFeedback('請先輸入 GitHub Personal Access Token。', true);
            return;
          }
          btn.disabled = true;
          setFeedback('正在從 GitHub Gist 讀取雲端備份...', false);
          try {
            var pulled = await LWD.sync.fetchFromGist({
              token: saved.token,
              gistId: saved.gistId,
              passphrase: saved.passphrase
            });
            gistIdEl.value = pulled.gistId;
            refreshGistLink(pulled.gistId);
            await confirmAndApplyPull(pulled);
          } catch (err) {
            if ((err.code === 'NEEDS_PASSPHRASE' || err.code === 'DECRYPT_FAILED') && err.envelope) {
              var errorHint = err.code === 'DECRYPT_FAILED' ? err.message : '';
              var envelope = err.envelope;
              var meta = err.gistMeta;
              while (true) {
                var entered = await promptPassphraseDialog({
                  title: '輸入 Secret Gist 解密密碼',
                  message: '此雲端 Gist 備份已使用 AES-256-GCM 端對端加密，請輸入你的個人備份密碼以解密還原：',
                  errorMessage: errorHint,
                  confirmText: '解密並檢視'
                });
                if (entered === null) {
                  openSyncModal();
                  return;
                }
                try {
                  var decryptedData = await LWD.sync.decryptEnvelopeToData(envelope, entered);
                  await confirmAndApplyPull({
                    gistId: meta.gistId,
                    htmlUrl: meta.htmlUrl,
                    gistUpdatedAt: meta.gistUpdatedAt,
                    wasEncrypted: true,
                    usedPassphrase: entered,
                    data: decryptedData
                  });
                  return;
                } catch (decErr) {
                  errorHint = decErr.message;
                }
              }
            }
            setFeedback(err.message, true);
            u.toast('Pull 失敗：' + err.message, 'error');
            btn.disabled = false;
          }
        });

        root.querySelector('#sync-clear-token-btn').addEventListener('click', function () {
          LWD.store.clearSyncConfig();
          tokenEl.value = '';
          gistIdEl.value = '';
          passEl.value = '';
          e2eeCheckEl.checked = false;
          refreshGistLink('');
          updateE2EEPill();
          LWD.sync.refreshInitialStatus();
          badgeEl.className = 'badge badge-neutral';
          badgeEl.textContent = '僅本機儲存';
          setFeedback('已從本機瀏覽器移除 Token、加密密碼與 Gist 綁定設定（本機資料保持不變）。', false);
          u.toast('已清除本機同步憑證', 'info');
        });

        // Backup & Restore handlers
        root.querySelector('#backup-export-btn').addEventListener('click', function () {
          LWD.sync.exportJsonBackup();
        });

        root.querySelector('#backup-export-enc-btn').addEventListener('click', async function () {
          var pwd = passEl.value.trim();
          if (!pwd) {
            pwd = await promptPassphraseDialog({
              title: '設定加密備份檔密碼',
              message: '請輸入一組密碼，用來以 AES-256-GCM 加密匯出的 JSON 備份檔案：',
              confirmText: '加密並下載'
            });
            if (!pwd) {
              openSyncModal();
              return;
            }
          }
          try {
            await LWD.sync.exportEncryptedJsonBackup(pwd);
          } catch (err) {
            u.toast('加密匯出失敗：' + err.message, 'error');
          }
        });

        var fileInput = root.querySelector('#backup-import-input');
        root.querySelector('#backup-import-btn').addEventListener('click', function () {
          fileInput.click();
        });

        fileInput.addEventListener('change', function () {
          var file = fileInput.files && fileInput.files[0];
          if (!file) return;
          var reader = new FileReader();
          reader.onload = async function () {
            try {
              var inspected = LWD.sync.inspectImportedJson(reader.result);
              var parsed;
              var wasEncrypted = inspected.isEncrypted;

              if (wasEncrypted) {
                var savedPass = passEl.value || LWD.store.getSyncConfig().passphrase || '';
                var errMsg = '';
                if (savedPass.trim()) {
                  try {
                    parsed = await LWD.sync.decryptEnvelopeToData(inspected.envelope, savedPass);
                  } catch (e) {
                    errMsg = '目前儲存的加密密碼無法解開此檔案，請輸入此備份檔的密碼。';
                  }
                }
                while (!parsed) {
                  var entered = await promptPassphraseDialog({
                    title: '輸入備份檔解密密碼',
                    message: '檔案「' + file.name + '」已使用 AES-256-GCM 加密，請輸入密碼以解密：',
                    errorMessage: errMsg,
                    confirmText: '解密並檢視'
                  });
                  if (entered === null) return;
                  try {
                    parsed = await LWD.sync.decryptEnvelopeToData(inspected.envelope, entered);
                  } catch (e2) {
                    errMsg = e2.message;
                  }
                }
              } else {
                parsed = inspected.data;
              }

              var ok = await confirmDialog({
                title: wasEncrypted ? '加密備份解密成功 — 確認匯入' : '確認匯入 JSON 備份',
                messageHtml:
                  (wasEncrypted ? '<span class="badge badge-green" style="margin-bottom:8px;">AES-256-GCM 解密成功</span><br>' : '') +
                  '檔案 <strong>' + u.escapeHtml(file.name) + '</strong> 驗證成功，包含：<br><br>' +
                  '• 待辦任務：<strong>' + parsed.tasks.length + '</strong> 筆<br>' +
                  '• 工作 Record：<strong>' + parsed.records.length + '</strong> 篇<br>' +
                  '• 季度目標 OKR：<strong>' + (parsed.objectives || []).length + '</strong> 項<br>' +
                  '• 習慣追蹤：<strong>' + parsed.habits.length + '</strong> 項<br>' +
                  '• 靈感筆記：<strong>' + parsed.notes.length + '</strong> 則<br>' +
                  '• 訂閱與倒數：<strong>' + (parsed.reminders || []).length + '</strong> 項<br><br>' +
                  '確定要以匯入資料覆蓋目前本機資料嗎？',
                confirmText: '確認匯入'
              });
              if (ok) {
                LWD.store.replaceData(parsed);
                u.toast(wasEncrypted ? '已解密並匯入加密備份' : 'JSON 備份匯入完成', 'success');
              }
            } catch (err) {
              u.toast('匯入失敗：' + err.message, 'error');
            }
          };
          reader.readAsText(file, 'utf-8');
          fileInput.value = '';
        });

        root.querySelector('#backup-sample-btn').addEventListener('click', async function () {
          var ok = await confirmDialog({
            title: '載入範例資料',
            message: '這會以預設的繁體中文範例資料覆蓋目前本機內容，建議先匯出備份。確定要繼續嗎？',
            confirmText: '載入範例'
          });
          if (ok) {
            LWD.store.loadSampleData();
            u.toast('已重新載入範例資料', 'success');
          }
        });

        root.querySelector('#backup-clear-btn').addEventListener('click', async function () {
          var ok = await confirmDialog({
            title: '清空全部資料',
            message: '此動作會清空目前所有任務、工作 Record、OKR、習慣紀錄、靈感筆記與訂閱倒數，無法復原。確定要清空嗎？',
            confirmText: '確認清空',
            danger: true
          });
          if (ok) {
            LWD.store.clearAllData();
            u.toast('已清空全部本機資料', 'warn');
          }
        });
      }
    });
  }

  async function pullFromCloudInteractive() {
    var u = LWD.utils;
    var cfg = LWD.store.getSyncConfig();
    if (!cfg.token) {
      openSyncModal();
      return;
    }
    try {
      var pulled = await LWD.sync.fetchFromGist({
        token: cfg.token,
        gistId: cfg.gistId,
        passphrase: cfg.passphrase
      });
      await confirmPullOverlay(pulled);
    } catch (err) {
      if ((err.code === 'NEEDS_PASSPHRASE' || err.code === 'DECRYPT_FAILED') && err.envelope) {
        var errorHint = err.code === 'DECRYPT_FAILED' ? err.message : '';
        var envelope = err.envelope;
        var meta = err.gistMeta;
        while (true) {
          var entered = await promptPassphraseDialog({
            title: '輸入 Secret Gist 解密密碼',
            message: '雲端 Secret Gist 備份已使用 AES-256-GCM 加密，請輸入備份密碼以解密同步：',
            errorMessage: errorHint,
            confirmText: '解密並同步'
          });
          if (entered === null) return;
          try {
            var decrypted = await LWD.sync.decryptEnvelopeToData(envelope, entered);
            await confirmPullOverlay({
              gistId: meta.gistId,
              htmlUrl: meta.htmlUrl,
              gistUpdatedAt: meta.gistUpdatedAt,
              wasEncrypted: true,
              usedPassphrase: entered,
              data: decrypted
            });
            return;
          } catch (decErr) {
            errorHint = decErr.message;
          }
        }
      }
      u.toast('同步拉取失敗：' + err.message, 'error');
    }
  }

  async function confirmPullOverlay(pulled) {
    var u = LWD.utils;
    var d = pulled.data;
    var ok = await confirmDialog({
      title: pulled.wasEncrypted ? '已解密雲端最新備份 — 確認同步' : '確認同步雲端最新備份',
      messageHtml:
        (pulled.wasEncrypted ? '<span class="badge badge-green" style="margin-bottom:8px;">AES-256-GCM 解密成功</span><br>' : '') +
        '雲端更新時間：<strong>' + u.escapeHtml(u.formatRelativeTime(pulled.gistUpdatedAt)) + '</strong><br><br>' +
        '• 待辦任務：<strong>' + d.tasks.length + '</strong> 筆<br>' +
        '• 工作 Record：<strong>' + d.records.length + '</strong> 篇<br>' +
        '• 季度目標 OKR：<strong>' + (d.objectives || []).length + '</strong> 項<br>' +
        '• 習慣追蹤：<strong>' + d.habits.length + '</strong> 項<br>' +
        '• 靈感筆記：<strong>' + d.notes.length + '</strong> 則<br>' +
        '• 訂閱與倒數：<strong>' + (d.reminders || []).length + '</strong> 項<br><br>' +
        '確定要以此雲端最新資料更新本機畫面嗎？',
      confirmText: '立即套用最新資料'
    });
    if (ok) {
      LWD.sync.applyPulledData(pulled);
      u.toast('已同步雲端最新資料', 'success');
    }
  }

  LWD.modals = {
    open: openModal,
    close: closeModal,
    confirm: confirmDialog,
    promptPassphrase: promptPassphraseDialog,
    pullFromCloudInteractive: pullFromCloudInteractive,
    openReportModal: openReportModal,
    openSyncModal: openSyncModal
  };
})(window);

