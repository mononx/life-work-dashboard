/* ==========================================================================
   Application Controller: Routing, Theme, Mobile Drawer, Badges & Bootstrap
   ========================================================================== */

(function (global) {
  'use strict';

  const LWD = (global.LWD = global.LWD || {});
  const THEME_KEY = 'lwd_theme_v1';

  var ROUTES = {
    overview: { title: '總覽首頁', view: function () { return LWD.views.overview; } },
    tasks: { title: '待辦任務', view: function () { return LWD.views.tasks; } },
    records: { title: '工作 Record', view: function () { return LWD.views.records; } },
    habits: { title: '習慣追蹤', view: function () { return LWD.views.habits; } },
    notes: { title: '靈感收集箱', view: function () { return LWD.views.notes; } },
    reminders: { title: '訂閱與倒數', view: function () { return LWD.views.reminders; } }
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

    var bTasks = document.getElementById('badge-tasks');
    var bRecords = document.getElementById('badge-records');
    var bHabits = document.getElementById('badge-habits');
    var bNotes = document.getElementById('badge-notes');
    var bReminders = document.getElementById('badge-reminders');

    if (bTasks) bTasks.textContent = String(openTasks);
    if (bRecords) bRecords.textContent = String(state.records.length);
    if (bHabits) bHabits.textContent = doneHabitsToday + '/' + state.habits.length;
    if (bNotes) bNotes.textContent = String(state.notes.length);
    if (bReminders) {
      bReminders.textContent = alertReminders > 0 ? (alertReminders + '!') : String((state.reminders || []).length);
      bReminders.classList.toggle('badge-alert-pill', alertReminders > 0);
    }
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

    // Subscribe to store & sync updates
    LWD.store.subscribe(function () {
      renderCurrentView();
    });

    LWD.sync.subscribeStatus(function (status) {
      updateSyncIndicator(status);
    });
    updateSyncIndicator();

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

    // Initial route render
    navigate(routeFromHash(), { skipHash: true });
  }

  LWD.app = {
    navigate: navigate,
    toggleTheme: toggleTheme,
    renderCurrentView: renderCurrentView
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
