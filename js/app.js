/* ==========================================================================
   Application Controller: Routing, Theme, Mobile Drawer, Banners, PWA & Boot
   ========================================================================== */

(function (global) {
  'use strict';

  const LWD = (global.LWD = global.LWD || {});
  const THEME_KEY = 'lwd_theme_v1';

  var ROUTES = {
    overview: { title: '總覽首頁', view: function () { return LWD.views.overview; } },
    tasks: { title: '待辦任務', view: function () { return LWD.views.tasks; } },
    records: { title: '工作 Record', view: function () { return LWD.views.records; } },
    okr: { title: '季度目標 OKR', view: function () { return LWD.views.okr; } },
    habits: { title: '習慣追蹤', view: function () { return LWD.views.habits; } },
    notes: { title: '靈感收集箱', view: function () { return LWD.views.notes; } },
    reminders: { title: '訂閱與倒數', view: function () { return LWD.views.reminders; } },
    k8s: { title: '溫習區與 K8s', view: function () { return LWD.views.k8s; } }
  };

  var currentRoute = 'overview';

  function hydrateStaticIcons() {
    document.querySelectorAll('[data-icon]').forEach(function (el) {
      el.innerHTML = LWD.utils.icon(el.getAttribute('data-icon'), 16);
    });
  }

  // ---- Theme Management ----
  function getCurrentTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function applyTheme(theme) {
    var next = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (e) {}

    var isDark = next === 'dark';
    var sidebarIcon = document.getElementById('sidebar-theme-icon');
    var sidebarLabel = document.getElementById('sidebar-theme-label');
    var mobileBtn = document.getElementById('mobile-theme-btn');

    if (sidebarIcon) sidebarIcon.innerHTML = LWD.utils.icon(isDark ? 'sun' : 'moon', 15);
    if (sidebarLabel) sidebarLabel.textContent = isDark ? '淺色模式' : '深色模式';
    if (mobileBtn) mobileBtn.innerHTML = LWD.utils.icon(isDark ? 'sun' : 'moon', 18);
  }

  function toggleTheme() {
    applyTheme(getCurrentTheme() === 'dark' ? 'light' : 'dark');
  }

  // ---- Mobile Drawer ----
  function setDrawerOpen(open) {
    var sidebar = document.getElementById('sidebar');
    var backdrop = document.getElementById('sidebar-backdrop');
    var menuBtn = document.getElementById('mobile-menu-btn');
    if (sidebar) sidebar.classList.toggle('open', open);
    if (backdrop) {
      backdrop.classList.toggle('open', open);
      backdrop.setAttribute('aria-hidden', open ? 'false' : 'true');
    }
    if (menuBtn) menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  // ---- Sidebar Badges & Sync Status ----
  function updateBadges() {
    var state = LWD.store.getState();
    var openTasks = state.tasks.filter(function (t) { return t.status !== 'done'; }).length;
    var doneHabitsToday = state.habits.filter(function (h) {
      return LWD.store.getHabitStats(h).doneToday;
    }).length;
    var alertReminders = (state.reminders || []).filter(function (r) {
      return LWD.store.getReminderMeta(r).isWithinAlert;
    }).length;
    var objectives = state.objectives || [];
    var avgOkr = objectives.length > 0
      ? Math.round(objectives.reduce(function (sum, o) { return sum + LWD.store.getObjectiveProgress(o); }, 0) / objectives.length)
      : 0;
    var allK8s = (LWD.views && LWD.views.k8s && LWD.views.k8s.getAllCards) ? LWD.views.k8s.getAllCards() : (LWD.K8S_BANK || []);
    var k8sProg = (state.k8s && state.k8s.progress) ? state.k8s.progress : {};
    var masteredK8s = allK8s.filter(function (c) { return k8sProg[c.id] && k8sProg[c.id].mastery === 'mastered'; }).length;

    var bTasks = document.getElementById('badge-tasks');
    var bRecords = document.getElementById('badge-records');
    var bOkr = document.getElementById('badge-okr');
    var bHabits = document.getElementById('badge-habits');
    var bNotes = document.getElementById('badge-notes');
    var bReminders = document.getElementById('badge-reminders');
    var bK8s = document.getElementById('badge-k8s');

    if (bTasks) bTasks.textContent = String(openTasks);
    if (bRecords) bRecords.textContent = String(state.records.length);
    if (bOkr) bOkr.textContent = objectives.length > 0 ? (avgOkr + '%') : '0';
    if (bHabits) bHabits.textContent = doneHabitsToday + '/' + state.habits.length;
    if (bNotes) bNotes.textContent = String(state.notes.length);
    if (bReminders) {
      bReminders.textContent = alertReminders > 0 ? (alertReminders + '!') : String((state.reminders || []).length);
      bReminders.classList.toggle('badge-alert-pill', alertReminders > 0);
    }
    if (bK8s) bK8s.textContent = masteredK8s + '/' + allK8s.length;
  }

  function updateSyncIndicator(syncInfo) {
    var info = syncInfo || LWD.sync.getStatus();
    var labelMap = {
      local: '僅本機儲存',
      pending: info.encrypted ? '等待加密同步' : '等待背景同步',
      syncing: info.encrypted ? '正在加密同步...' : '正在同步...',
      synced: info.encrypted ? 'Gist 加密同步' : 'Gist 雲端同步',
      error: '同步發生錯誤'
    };

    document.querySelectorAll('[data-sync-dot]').forEach(function (dot) {
      dot.setAttribute('data-state', info.status);
    });

    var labelEl = document.getElementById('sync-status-label');
    var subEl = document.getElementById('sync-status-sub');
    var pillIcon = document.querySelector('#sidebar-sync-btn .sync-pill-icon');
    if (labelEl) labelEl.textContent = labelMap[info.status] || '本機儲存';
    if (subEl) subEl.textContent = info.message || '點擊設定 Gist 同步';
    if (pillIcon) pillIcon.innerHTML = LWD.utils.icon(info.encrypted ? 'lock' : 'cloud', 16);
  }

  // ---- Top Banners (Offline Mode & Cross-Device Gist Update Alert) ----
  function renderTopBanners() {
    var mount = document.getElementById('top-banners');
    if (!mount) return;
    var u = LWD.utils;
    var isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
    var remote = LWD.sync.getRemoteUpdate();

    var html = '';

    if (isOffline) {
      html +=
        '<div class="app-banner app-banner-offline" role="status">' +
          '<div class="app-banner-left">' +
            u.icon('wifi-off', 15) +
            '<span>目前處於離線模式 — 所有操作都會即時保存於本機，恢復連線後將自動同步。</span>' +
          '</div>' +
        '</div>';
    }

    if (remote) {
      html +=
        '<div class="app-banner app-banner-update" role="alert">' +
          '<div class="app-banner-left">' +
            u.icon(remote.isEncrypted ? 'lock' : 'cloud', 15) +
            '<span>偵測到雲端 Secret Gist 有較新資料（更新於 <strong>' + u.escapeHtml(u.formatRelativeTime(remote.remoteUpdatedAt)) + '</strong>），已暫停自動覆蓋以防遺失變更。</span>' +
          '</div>' +
          '<div class="app-banner-actions">' +
            '<button type="button" class="btn btn-primary btn-sm" id="banner-pull-now">' + u.icon('download', 13) + ' 一鍵拉取同步</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" id="banner-ignore-update">忽略（保留本機）</button>' +
          '</div>' +
        '</div>';
    }

    mount.innerHTML = html;

    var pullBtn = mount.querySelector('#banner-pull-now');
    if (pullBtn) {
      pullBtn.addEventListener('click', function () {
        LWD.modals.pullFromCloudInteractive();
      });
    }
    var ignoreBtn = mount.querySelector('#banner-ignore-update');
    if (ignoreBtn) {
      ignoreBtn.addEventListener('click', function () {
        LWD.sync.clearRemoteUpdate();
        LWD.sync.refreshInitialStatus();
        u.toast('已忽略此次雲端提示，保留本機資料', 'info');
      });
    }
  }

  // ---- Offline PWA Service Worker Registration ----
  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
      return;
    }
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function (err) {
        console.warn('ServiceWorker registration skipped:', err);
      });
    });
  }

  // ---- Routing & Rendering ----
  function renderCurrentView() {
    var container = document.getElementById('view-container');
    if (!container) return;
    var routeMeta = ROUTES[currentRoute] || ROUTES.overview;
    var viewObj = routeMeta.view();
    if (viewObj && typeof viewObj.render === 'function') {
      viewObj.render(container);
    }
    updateBadges();
  }

  function navigate(route, opts) {
    var target = ROUTES[route] ? route : 'overview';
    currentRoute = target;

    if (!opts || !opts.skipHash) {
      if (window.location.hash !== '#' + target) {
        window.location.hash = target;
      }
    }

    document.querySelectorAll('.nav-item[data-route]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-route') === target);
    });

    var mobileTitle = document.getElementById('mobile-page-title');
    if (mobileTitle) mobileTitle.textContent = ROUTES[target].title;
    document.title = ROUTES[target].title + ' — Life & Work Dashboard';

    setDrawerOpen(false);
    renderCurrentView();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function routeFromHash() {
    var h = (window.location.hash || '').replace(/^#/, '');
    return ROUTES[h] ? h : 'overview';
  }

  // ---- Bootstrap ----
  function init() {
    hydrateStaticIcons();
    applyTheme(getCurrentTheme());

    LWD.store.init();
    LWD.sync.init();
    if (LWD.command) LWD.command.init();

    // Subscribe to store, sync status & cross-device update alerts
    LWD.store.subscribe(function () {
      renderCurrentView();
    });

    LWD.sync.subscribeStatus(function (status) {
      updateSyncIndicator(status);
    });
    updateSyncIndicator();

    LWD.sync.subscribeRemoteUpdate(function () {
      renderTopBanners();
    });

    window.addEventListener('online', function () {
      renderTopBanners();
      LWD.utils.toast('網路已恢復連線', 'success');
    });
    window.addEventListener('offline', function () {
      renderTopBanners();
      LWD.utils.toast('已切換為離線模式，資料會保存在本機', 'warn');
    });
    renderTopBanners();

    // Global Search / Command Palette buttons
    var sideSearch = document.getElementById('sidebar-search-btn');
    if (sideSearch) {
      sideSearch.addEventListener('click', function () {
        setDrawerOpen(false);
        if (LWD.command) LWD.command.open();
      });
    }
    var mobSearch = document.getElementById('mobile-search-btn');
    if (mobSearch) {
      mobSearch.addEventListener('click', function () {
        if (LWD.command) LWD.command.open();
      });
    }

    // Navigation bindings
    document.querySelectorAll('.nav-item[data-route]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        navigate(btn.getAttribute('data-route'));
      });
    });

    var brandHome = document.getElementById('brand-home');
    if (brandHome) {
      brandHome.addEventListener('click', function (e) {
        e.preventDefault();
        navigate('overview');
      });
    }

    document.getElementById('nav-export-report').addEventListener('click', function () {
      setDrawerOpen(false);
      LWD.modals.openReportModal();
    });

    // Sync & Theme bindings
    document.getElementById('sidebar-sync-btn').addEventListener('click', function () {
      setDrawerOpen(false);
      LWD.modals.openSyncModal();
    });
    document.getElementById('mobile-sync-btn').addEventListener('click', function () {
      LWD.modals.openSyncModal();
    });

    document.getElementById('sidebar-theme-btn').addEventListener('click', toggleTheme);
    document.getElementById('mobile-theme-btn').addEventListener('click', toggleTheme);

    // Mobile drawer bindings
    document.getElementById('mobile-menu-btn').addEventListener('click', function () {
      var sidebar = document.getElementById('sidebar');
      setDrawerOpen(!sidebar.classList.contains('open'));
    });
    document.getElementById('mobile-close-btn').addEventListener('click', function () {
      setDrawerOpen(false);
    });
    document.getElementById('sidebar-backdrop').addEventListener('click', function () {
      setDrawerOpen(false);
    });

    window.addEventListener('hashchange', function () {
      var target = routeFromHash();
      if (target !== currentRoute) {
        navigate(target, { skipHash: true });
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
      }
    });

    registerServiceWorker();
    navigate(routeFromHash(), { skipHash: true });
  }

  LWD.app = {
    navigate: navigate,
    toggleTheme: toggleTheme,
    renderCurrentView: renderCurrentView,
    renderTopBanners: renderTopBanners
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
