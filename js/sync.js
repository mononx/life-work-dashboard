/* ==========================================================================
   GitHub Secret Gist Sync & JSON Backup / Restore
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
    lastError: ''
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

  function setStatus(status, message, lastError) {
    syncState.status = status;
    syncState.message = message || '';
    syncState.lastError = lastError || '';
    statusListeners.forEach(function (fn) {
      try {
        fn(Object.assign({}, syncState));
      } catch (e) {}
    });
  }

  function getStatus() {
    return Object.assign({}, syncState);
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

    // Prefer private (secret) gist containing our canonical backup file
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

  async function createSecretGist(token, payload) {
    var files = {};
    files[GIST_FILENAME] = {
      content: JSON.stringify(payload, null, 2)
    };
    var created = await githubFetch('/gists', {
      method: 'POST',
      body: JSON.stringify({
        description: GIST_DESCRIPTION,
        public: false,
        files: files
      })
    }, token);
    return created;
  }

  async function updateSecretGist(token, gistId, payload) {
    var files = {};
    files[GIST_FILENAME] = {
      content: JSON.stringify(payload, null, 2)
    };
    var updated = await githubFetch('/gists/' + encodeURIComponent(gistId), {
      method: 'PATCH',
      body: JSON.stringify({
        description: GIST_DESCRIPTION,
        files: files
      })
    }, token);
    return updated;
  }

  async function pushToGist(opts) {
    var cfg = LWD.store.getSyncConfig();
    var token = ((opts && opts.token) || cfg.token || '').trim();
    var gistId = ((opts && opts.gistId !== undefined) ? opts.gistId : cfg.gistId || '').trim();
    var silent = Boolean(opts && opts.silent);

    if (!token) {
      setStatus('local', '點擊設定 Gist 同步');
      if (!silent) throw new Error('請先設定 GitHub Personal Access Token');
      return null;
    }

    if (isPushing) {
      queuedPush = true;
      return null;
    }

    isPushing = true;
    setStatus('syncing', '正在同步至 Secret Gist...');

    try {
      var payload = LWD.store.exportPayload();
      var result;
      var wasCreated = false;

      if (!gistId) {
        result = await createSecretGist(token, payload);
        gistId = result.id;
        wasCreated = true;
      } else {
        result = await updateSecretGist(token, gistId, payload);
      }

      var syncedAt = new Date().toISOString();
      LWD.store.saveSyncConfig({
        token: token,
        gistId: gistId,
        lastSyncedAt: syncedAt
      });

      setStatus('synced', '已同步・' + LWD.utils.formatRelativeTime(syncedAt));
      return {
        gistId: gistId,
        htmlUrl: result.html_url,
        wasCreated: wasCreated,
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
        // Fallback to first .json file in gist if renamed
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

      var normalized = LWD.store.normalizeData(parsed);
      setStatus('synced', '已連線・Gist ' + gistId.slice(0, 7));

      return {
        gistId: gist.id,
        htmlUrl: gist.html_url,
        gistUpdatedAt: gist.updated_at,
        data: normalized
      };
    } catch (err) {
      setStatus('error', '拉取失敗', err.message);
      throw err;
    }
  }

  function applyPulledData(pullResult) {
    var syncedAt = new Date().toISOString();
    LWD.store.replaceData(pullResult.data, { skipAutoSync: true, keepTimestamp: true });
    LWD.store.saveSyncConfig({
      gistId: pullResult.gistId,
      lastSyncedAt: syncedAt
    });
    setStatus('synced', '已拉取・' + LWD.utils.formatRelativeTime(syncedAt));
  }

  var debouncedPush = LWD.utils.debounce(function () {
    var cfg = LWD.store.getSyncConfig();
    if (!cfg.token || !cfg.autoSync) return;
    pushToGist({ silent: true });
  }, 2400);

  function scheduleAutoSync() {
    var cfg = LWD.store.getSyncConfig();
    if (!cfg.token) {
      setStatus('local', '點擊設定 Gist 同步');
      return;
    }
    if (!cfg.autoSync) {
      setStatus('synced', '已設定（手動同步）');
      return;
    }
    setStatus('pending', '等待背景同步...');
    debouncedPush();
  }

  function refreshInitialStatus() {
    var cfg = LWD.store.getSyncConfig();
    if (!cfg.token) {
      setStatus('local', '點擊設定 Gist 同步');
    } else if (cfg.lastSyncedAt) {
      setStatus('synced', '已同步・' + LWD.utils.formatRelativeTime(cfg.lastSyncedAt));
    } else if (cfg.gistId) {
      setStatus('synced', '已綁定 Gist ' + cfg.gistId.slice(0, 7));
    } else {
      setStatus('synced', '已設定 Token（待首次同步）');
    }
  }

  // ---- JSON Export & Import ----
  function exportJsonBackup() {
    var payload = LWD.store.exportPayload();
    var filename = 'life-work-dashboard-backup-' + LWD.utils.todayStr() + '.json';
    LWD.utils.downloadFile(filename, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
    LWD.utils.toast('已匯出 JSON 備份（不含個人 Token）', 'success');
  }

  function parseImportedJson(text) {
    var raw;
    try {
      raw = JSON.parse(text);
    } catch (e) {
      throw new Error('檔案不是有效的 JSON 格式');
    }
    if (!raw || typeof raw !== 'object') {
      throw new Error('JSON 根結構無效');
    }
    if (!Array.isArray(raw.tasks) && !Array.isArray(raw.records) && !Array.isArray(raw.habits) && !Array.isArray(raw.notes) && !Array.isArray(raw.reminders)) {
      throw new Error('找不到 Life & Work Dashboard 的資料欄位（tasks / records / habits / notes / reminders）');
    }
    return LWD.store.normalizeData(raw);
  }

  function init() {
    refreshInitialStatus();
    LWD.store.subscribe(function (_state, opts) {
      if (opts && opts.skipAutoSync) return;
      scheduleAutoSync();
    });
  }

  LWD.sync = {
    GIST_FILENAME: GIST_FILENAME,
    init: init,
    getStatus: getStatus,
    subscribeStatus: subscribeStatus,
    refreshInitialStatus: refreshInitialStatus,
    findExistingGist: findExistingGist,
    pushToGist: pushToGist,
    fetchFromGist: fetchFromGist,
    applyPulledData: applyPulledData,
    exportJsonBackup: exportJsonBackup,
    parseImportedJson: parseImportedJson
  };
})(window);
