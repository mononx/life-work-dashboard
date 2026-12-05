/* ==========================================================================
   GitHub Secret Gist Sync (with AES-256-GCM E2EE) & JSON Backup / Restore
   ========================================================================== */

(function (global) {
  'use strict';

  const LWD = (global.LWD = global.LWD || {});
  const GIST_FILENAME = 'life-work-dashboard-data.json';
  const GIST_DESCRIPTION = 'Life & Work Dashboard - 個人生活與工作備份資料';
  const GITHUB_API = 'https://api.github.com';

  var syncState = {
    status: 'local', // 'local' | 'pending' | 'syncing' | 'synced' | 'error'
    message: '點擊設定 Gist 同步',
    lastError: '',
    encrypted: false
  };

  var statusListeners = [];
  var isPushing = false;
  var queuedPush = false;

  function subscribeStatus(fn) {
    statusListeners.push(fn);
    return function () {
      statusListeners = statusListeners.filter(function (f) { return f !== fn; });
    };
  }

  function isE2EEActive(cfg) {
    var c = cfg || LWD.store.getSyncConfig();
    return Boolean(c.encryptEnabled && c.passphrase && c.passphrase.trim());
  }

  function setStatus(status, message, lastError) {
    syncState.status = status;
    syncState.message = message || '';
    syncState.lastError = lastError || '';
    syncState.encrypted = isE2EEActive();
    statusListeners.forEach(function (fn) {
      try {
        fn(Object.assign({}, syncState));
      } catch (e) {}
    });
  }

  function getStatus() {
    return Object.assign({}, syncState, { encrypted: isE2EEActive() });
  }

  function buildHeaders(token) {
    return {
      Accept: 'application/vnd.github+json',
      Authorization: 'Bearer ' + token.trim(),
      'Content-Type': 'application/json'
    };
  }

  function parseGitHubError(status, body) {
    var msg = (body && body.message) ? body.message : ('HTTP ' + status);
    if (status === 401) return 'Token 無效或已過期（401），請重新確認 Personal Access Token。';
    if (status === 403) return '權限不足或 API 頻率受限（403），請確認 Token 已勾選 gist 權限。';
    if (status === 404) return '找不到指定的 Gist（404），可能已被刪除或 Gist ID 有誤。';
    return 'GitHub API 錯誤：' + msg;
  }

  async function githubFetch(path, options, token) {
    var url = path.indexOf('http') === 0 ? path : (GITHUB_API + path);
    var res = await fetch(url, Object.assign({
      headers: buildHeaders(token)
    }, options || {}));

    var text = await res.text();
    var data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch (e) {
      data = { raw: text };
    }

    if (!res.ok) {
      throw new Error(parseGitHubError(res.status, data));
    }
    return data;
  }

  async function findExistingGist(token) {
    var tk = (token || LWD.store.getSyncConfig().token || '').trim();
    if (!tk) throw new Error('請先輸入 GitHub Personal Access Token');

    var gists = await githubFetch('/gists?per_page=100', { method: 'GET' }, tk);
    if (!Array.isArray(gists)) return null;

    var match = gists.find(function (g) {
      return !g.public && g.files && g.files[GIST_FILENAME];
    });
    if (!match) {
      match = gists.find(function (g) {
        return g.files && g.files[GIST_FILENAME];
      });
    }
    if (!match) return null;

    return {
      id: match.id,
      htmlUrl: match.html_url,
      updatedAt: match.updated_at,
      description: match.description || '',
      isSecret: !match.public
    };
  }

  async function createSecretGist(token, contentObj) {
    var files = {};
    files[GIST_FILENAME] = {
      content: JSON.stringify(contentObj, null, 2)
    };
    return githubFetch('/gists', {
      method: 'POST',
      body: JSON.stringify({
        description: GIST_DESCRIPTION,
        public: false,
        files: files
      })
    }, token);
  }

  async function updateSecretGist(token, gistId, contentObj) {
    var files = {};
    files[GIST_FILENAME] = {
      content: JSON.stringify(contentObj, null, 2)
    };
    return githubFetch('/gists/' + encodeURIComponent(gistId), {
      method: 'PATCH',
      body: JSON.stringify({
        description: GIST_DESCRIPTION,
        files: files
      })
    }, token);
  }

  async function pushToGist(opts) {
    var cfg = LWD.store.getSyncConfig();
    var token = ((opts && opts.token) || cfg.token || '').trim();
    var gistId = ((opts && opts.gistId !== undefined) ? opts.gistId : cfg.gistId || '').trim();
    var encryptEnabled = (opts && opts.encryptEnabled !== undefined) ? Boolean(opts.encryptEnabled) : Boolean(cfg.encryptEnabled);
    var passphrase = (opts && opts.passphrase !== undefined) ? String(opts.passphrase) : String(cfg.passphrase || '');
    var silent = Boolean(opts && opts.silent);

    if (!token) {
      setStatus('local', '點擊設定 Gist 同步');
      if (!silent) throw new Error('請先設定 GitHub Personal Access Token');
      return null;
    }

    if (encryptEnabled && !passphrase.trim()) {
      var passErr = new Error('已啟用端對端加密，請先設定備份密碼（未填密碼時不會以明文上傳）。');
      setStatus('error', '缺少加密密碼', passErr.message);
      if (!silent) throw passErr;
      return null;
    }

    if (isPushing) {
      queuedPush = true;
      return null;
    }

    isPushing = true;
    setStatus('syncing', encryptEnabled ? '正在加密並同步至 Secret Gist...' : '正在同步至 Secret Gist...');

    try {
      var payload = LWD.store.exportPayload();
      var uploadBody = encryptEnabled
        ? await LWD.crypto.encryptJson(payload, passphrase)
        : payload;

      var result;
      var wasCreated = false;

      if (!gistId) {
        result = await createSecretGist(token, uploadBody);
        gistId = result.id;
        wasCreated = true;
      } else {
        result = await updateSecretGist(token, gistId, uploadBody);
      }

      var syncedAt = result.updated_at || new Date().toISOString();
      LWD.store.saveSyncConfig({
        token: token,
        gistId: gistId,
        encryptEnabled: encryptEnabled,
        passphrase: passphrase,
        lastSyncedAt: syncedAt
      });

      clearRemoteUpdate();
      setStatus('synced', (encryptEnabled ? '已加密同步・' : '已同步・') + LWD.utils.formatRelativeTime(syncedAt));
      return {
        gistId: gistId,
        htmlUrl: result.html_url,
        wasCreated: wasCreated,
        encrypted: encryptEnabled,
        syncedAt: syncedAt
      };
    } catch (err) {
      setStatus('error', '同步失敗', err.message);
      if (!silent) throw err;
      return null;
    } finally {
      isPushing = false;
      if (queuedPush) {
        queuedPush = false;
        scheduleAutoSync();
      }
    }
  }

  async function fetchFromGist(opts) {
    var cfg = LWD.store.getSyncConfig();
    var token = ((opts && opts.token) || cfg.token || '').trim();
    var gistId = ((opts && opts.gistId) || cfg.gistId || '').trim();
    var passphrase = (opts && opts.passphrase !== undefined) ? String(opts.passphrase) : String(cfg.passphrase || '');

    if (!token) throw new Error('請先輸入 GitHub Personal Access Token');

    if (!gistId) {
      var found = await findExistingGist(token);
      if (!found) {
        throw new Error('找不到既有的備份 Gist，請先手動 Push 建立或填入 Gist ID。');
      }
      gistId = found.id;
      LWD.store.saveSyncConfig({ token: token, gistId: gistId });
    }

    setStatus('syncing', '正在從 Secret Gist 拉取資料...');
    try {
      var gist = await githubFetch('/gists/' + encodeURIComponent(gistId), { method: 'GET' }, token);
      var file = gist.files && gist.files[GIST_FILENAME];
      if (!file) {
        var keys = gist.files ? Object.keys(gist.files) : [];
        var jsonKey = keys.find(function (k) { return k.endsWith('.json'); });
        if (jsonKey) file = gist.files[jsonKey];
      }
      if (!file) {
        throw new Error('此 Gist 中找不到備份檔案（' + GIST_FILENAME + '）。');
      }

      var contentStr = file.content || '';
      if (file.truncated && file.raw_url) {
        var rawRes = await fetch(file.raw_url);
        if (!rawRes.ok) throw new Error('無法讀取完整 Gist 備份內容');
        contentStr = await rawRes.text();
      }

      var parsed;
      try {
        parsed = JSON.parse(contentStr);
      } catch (e) {
        throw new Error('Gist 內的 JSON 格式無效，無法解析。');
      }

      var wasEncrypted = LWD.crypto.isEncryptedEnvelope(parsed);
      var plainObj = parsed;

      if (wasEncrypted) {
        try {
          plainObj = await LWD.crypto.decryptJson(parsed, passphrase);
        } catch (decErr) {
          decErr.envelope = parsed;
          decErr.gistMeta = {
            gistId: gist.id,
            htmlUrl: gist.html_url,
            gistUpdatedAt: gist.updated_at
          };
          setStatus('synced', '等待輸入解密密碼');
          throw decErr;
        }
      }

      var normalized = LWD.store.normalizeData(plainObj);
      setStatus('synced', (wasEncrypted ? '已解密連線・' : '已連線・') + 'Gist ' + gistId.slice(0, 7));

      return {
        gistId: gist.id,
        htmlUrl: gist.html_url,
        gistUpdatedAt: gist.updated_at,
        wasEncrypted: wasEncrypted,
        usedPassphrase: wasEncrypted ? passphrase : '',
        data: normalized
      };
    } catch (err) {
      if (err.code !== 'NEEDS_PASSPHRASE' && err.code !== 'DECRYPT_FAILED') {
        setStatus('error', '拉取失敗', err.message);
      }
      throw err;
    }
  }

  var remoteUpdateInfo = null; // { gistId, remoteUpdatedAt, isEncrypted }
  var remoteUpdateListeners = [];
  var pendingOfflinePush = false;
  var lastRemoteCheckMs = 0;

  function subscribeRemoteUpdate(fn) {
    remoteUpdateListeners.push(fn);
    return function () {
      remoteUpdateListeners = remoteUpdateListeners.filter(function (f) { return f !== fn; });
    };
  }

  function notifyRemoteUpdate() {
    remoteUpdateListeners.forEach(function (fn) {
      try { fn(remoteUpdateInfo); } catch (e) {}
    });
  }

  function clearRemoteUpdate() {
    if (remoteUpdateInfo) {
      remoteUpdateInfo = null;
      notifyRemoteUpdate();
    }
  }

  function getRemoteUpdate() {
    return remoteUpdateInfo;
  }

  async function checkRemoteUpdate(opts) {
    var force = Boolean(opts && opts.force);
    if (!force && Date.now() - lastRemoteCheckMs < 25000) return null;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;

    var cfg = LWD.store.getSyncConfig();
    if (!cfg.token || !cfg.gistId) return null;

    lastRemoteCheckMs = Date.now();
    try {
      var gist = await githubFetch('/gists/' + encodeURIComponent(cfg.gistId), { method: 'GET' }, cfg.token);
      if (!gist || !gist.updated_at) return null;

      var remoteMs = Date.parse(gist.updated_at);
      var lastSyncMs = cfg.lastSyncedAt ? Date.parse(cfg.lastSyncedAt) : 0;
      var localMs = Date.parse(LWD.store.getState().updatedAt || '') || 0;
      var baselineMs = lastSyncMs > 0 ? lastSyncMs : localMs;

      // 4-second tolerance for server/client timestamp rounding
      if (remoteMs > baselineMs + 4000) {
        var file = gist.files && gist.files[GIST_FILENAME];
        var isEnc = false;
        if (file && file.content) {
          try {
            isEnc = LWD.crypto.isEncryptedEnvelope(JSON.parse(file.content));
          } catch (e) {}
        }
        remoteUpdateInfo = {
          gistId: gist.id,
          remoteUpdatedAt: gist.updated_at,
          isEncrypted: isEnc
        };
        notifyRemoteUpdate();
        return remoteUpdateInfo;
      } else {
        clearRemoteUpdate();
        return null;
      }
    } catch (err) {
      // Silently ignore background check errors so offline/transient blips don't disrupt UX
      return null;
    }
  }

  function applyPulledData(pullResult) {
    var syncedAt = pullResult.gistUpdatedAt || new Date().toISOString();
    LWD.store.replaceData(pullResult.data, { skipAutoSync: true, keepTimestamp: true });
    var patch = {
      gistId: pullResult.gistId,
      lastSyncedAt: syncedAt
    };
    if (pullResult.wasEncrypted && pullResult.usedPassphrase) {
      patch.encryptEnabled = true;
      patch.passphrase = pullResult.usedPassphrase;
    }
    LWD.store.saveSyncConfig(patch);
    clearRemoteUpdate();
    setStatus('synced', (pullResult.wasEncrypted ? '已解密拉取・' : '已拉取・') + LWD.utils.formatRelativeTime(syncedAt));
  }

  var debouncedPush = LWD.utils.debounce(function () {
    var cfg = LWD.store.getSyncConfig();
    if (!cfg.token || !cfg.autoSync) return;
    if (remoteUpdateInfo) {
      // Protect newer remote data from accidental silent overwrite
      setStatus('pending', '雲端有較新備份，已暫停自動覆蓋');
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      pendingOfflinePush = true;
      setStatus('pending', '離線中，恢復連線後自動同步');
      return;
    }
    pushToGist({ silent: true });
  }, 2400);

  function scheduleAutoSync() {
    var cfg = LWD.store.getSyncConfig();
    if (!cfg.token) {
      setStatus('local', '點擊設定 Gist 同步');
      return;
    }
    if (!cfg.autoSync) {
      setStatus('synced', isE2EEActive(cfg) ? '已設定加密（手動同步）' : '已設定（手動同步）');
      return;
    }
    if (remoteUpdateInfo) {
      setStatus('pending', '雲端有較新備份，已暫停自動覆蓋');
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      pendingOfflinePush = true;
      setStatus('pending', '離線中，資料已存本機');
      return;
    }
    setStatus('pending', isE2EEActive(cfg) ? '等待背景加密同步...' : '等待背景同步...');
    debouncedPush();
  }

  function refreshInitialStatus() {
    var cfg = LWD.store.getSyncConfig();
    var enc = isE2EEActive(cfg);
    if (!cfg.token) {
      setStatus('local', '點擊設定 Gist 同步');
    } else if (cfg.lastSyncedAt) {
      setStatus('synced', (enc ? '已加密同步・' : '已同步・') + LWD.utils.formatRelativeTime(cfg.lastSyncedAt));
    } else if (cfg.gistId) {
      setStatus('synced', (enc ? '已綁定加密 Gist ' : '已綁定 Gist ') + cfg.gistId.slice(0, 7));
    } else {
      setStatus('synced', enc ? '已設定加密 Token（待同步）' : '已設定 Token（待首次同步）');
    }
  }

  // ---- JSON Export & Import (Plaintext & AES-256-GCM Encrypted) ----
  function exportJsonBackup() {
    var payload = LWD.store.exportPayload();
    var filename = 'life-work-dashboard-backup-' + LWD.utils.todayStr() + '.json';
    LWD.utils.downloadFile(filename, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
    LWD.utils.toast('已匯出明文 JSON 備份（不含 Token 與密碼）', 'success');
  }

  async function exportEncryptedJsonBackup(passphrase) {
    var payload = LWD.store.exportPayload();
    var envelope = await LWD.crypto.encryptJson(payload, passphrase);
    var filename = 'life-work-dashboard-encrypted-' + LWD.utils.todayStr() + '.json';
    LWD.utils.downloadFile(filename, JSON.stringify(envelope, null, 2), 'application/json;charset=utf-8');
    LWD.utils.toast('已匯出 AES-256-GCM 加密備份檔', 'success');
  }

  function validatePlainData(raw) {
    if (!raw || typeof raw !== 'object') {
      throw new Error('JSON 根結構無效');
    }
    if (!Array.isArray(raw.tasks) && !Array.isArray(raw.records) && !Array.isArray(raw.habits) && !Array.isArray(raw.notes) && !Array.isArray(raw.reminders) && !Array.isArray(raw.objectives)) {
      throw new Error('找不到 Life & Work Dashboard 的資料欄位');
    }
    return LWD.store.normalizeData(raw);
  }

  function inspectImportedJson(text) {
    var raw;
    try {
      raw = JSON.parse(text);
    } catch (e) {
      throw new Error('檔案不是有效的 JSON 格式');
    }
    if (LWD.crypto.isEncryptedEnvelope(raw)) {
      return { isEncrypted: true, envelope: raw };
    }
    return { isEncrypted: false, data: validatePlainData(raw) };
  }

  async function decryptEnvelopeToData(envelope, passphrase) {
    var plain = await LWD.crypto.decryptJson(envelope, passphrase);
    return validatePlainData(plain);
  }

  function init() {
    refreshInitialStatus();
    LWD.store.subscribe(function (_state, opts) {
      if (opts && opts.skipAutoSync) return;
      scheduleAutoSync();
    });

    // Cross-device startup check (runs shortly after boot)
    setTimeout(function () {
      checkRemoteUpdate({ force: true });
    }, 1100);

    // Re-check when returning to this tab from another device
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') {
        checkRemoteUpdate({ force: false });
      }
    });

    // Resume queued offline changes automatically when connection returns
    window.addEventListener('online', function () {
      if (pendingOfflinePush && !remoteUpdateInfo) {
        pendingOfflinePush = false;
        scheduleAutoSync();
      } else {
        checkRemoteUpdate({ force: true });
      }
    });
  }

  LWD.sync = {
    GIST_FILENAME: GIST_FILENAME,
    init: init,
    getStatus: getStatus,
    subscribeStatus: subscribeStatus,
    refreshInitialStatus: refreshInitialStatus,
    subscribeRemoteUpdate: subscribeRemoteUpdate,
    getRemoteUpdate: getRemoteUpdate,
    clearRemoteUpdate: clearRemoteUpdate,
    checkRemoteUpdate: checkRemoteUpdate,
    findExistingGist: findExistingGist,
    pushToGist: pushToGist,
    fetchFromGist: fetchFromGist,
    applyPulledData: applyPulledData,
    exportJsonBackup: exportJsonBackup,
    exportEncryptedJsonBackup: exportEncryptedJsonBackup,
    inspectImportedJson: inspectImportedJson,
    decryptEnvelopeToData: decryptEnvelopeToData
  };
})(window);
