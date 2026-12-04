/* ==========================================================================
   Data Store, LocalStorage Persistence, Sample Data & Domain Logic
   ========================================================================== */

(function (global) {
  'use strict';

  const LWD = (global.LWD = global.LWD || {});
  const DATA_KEY = 'lwd_app_data_v1';
  const SYNC_CONFIG_KEY = 'lwd_sync_config_v1';
  const SCHEMA_VERSION = 1;

  function createEmptyData() {
    return {
      schemaVersion: SCHEMA_VERSION,
      updatedAt: new Date().toISOString(),
      tasks: [],
      records: [],
      habits: [],
      notes: []
    };
  }

  function createSampleData() {
    var u = LWD.utils;
    var today = u.todayStr();
    var yesterday = u.addDays(today, -1);
    var twoDaysAgo = u.addDays(today, -2);
    var threeDaysAgo = u.addDays(today, -3);
    var fourDaysAgo = u.addDays(today, -4);
    var tomorrow = u.addDays(today, 1);
    var inThreeDays = u.addDays(today, 3);
    var nowIso = new Date().toISOString();

    return {
      schemaVersion: SCHEMA_VERSION,
      updatedAt: nowIso,
      tasks: [
        {
          id: u.uid('task'),
          title: '完成 Q4 產品核心指標覆盤簡報',
          description: '整理留存率、轉化漏斗與關鍵實驗數據，週五同步給跨部門團隊。',
          category: 'work',
          priority: 'high',
          status: 'in_progress',
          dueDate: today,
          tags: ['Q4', '數據'],
          createdAt: nowIso,
          updatedAt: nowIso,
          completedAt: null
        },
        {
          id: u.uid('task'),
          title: 'Code Review：新版權限中間件 PR #142',
          description: '重點檢查快取失效策略與邊界錯誤處理。',
          category: 'work',
          priority: 'medium',
          status: 'todo',
          dueDate: tomorrow,
          tags: ['後端', 'Review'],
          createdAt: nowIso,
          updatedAt: nowIso,
          completedAt: null
        },
        {
          id: u.uid('task'),
          title: '預約年度健康檢查與牙科洗牙',
          description: '確認下週三上午空檔並線上掛號。',
          category: 'life',
          priority: 'medium',
          status: 'todo',
          dueDate: inThreeDays,
          tags: ['健康'],
          createdAt: nowIso,
          updatedAt: nowIso,
          completedAt: null
        },
        {
          id: u.uid('task'),
          title: '重構前端圖片延遲載入模組',
          description: '改用原生 IntersectionObserver 並補齊單元測試。',
          category: 'work',
          priority: 'high',
          status: 'done',
          dueDate: yesterday,
          tags: ['前端', '效能'],
          createdAt: nowIso,
          updatedAt: nowIso,
          completedAt: today + 'T09:30:00.000Z'
        },
        {
          id: u.uid('task'),
          title: '整理書桌線材與補購咖啡豆',
          description: '選中淺焙水洗耶加雪菲 250g。',
          category: 'life',
          priority: 'low',
          status: 'todo',
          dueDate: '',
          tags: ['日常'],
          createdAt: nowIso,
          updatedAt: nowIso,
          completedAt: null
        }
      ],
      records: [
        {
          id: u.uid('rec'),
          mode: 'brag',
          date: yesterday,
          title: '首頁載入效能優化專案（LCP 改善里程碑）',
          tags: ['前端架構', '效能優化', 'Q4'],
          fields: {
            context: '行動端首頁 LCP 長期偏高（3.8s），影響新訪客首屏體驗與跳出率，本季目標降至 2.0s 以內。',
            deliverables: '1. 拆解關鍵 CSS 並消除阻塞字體載入\n2. 圖片改用 WebP + IntersectionObserver 延遲載入\n3. 建立 Lighthouse CI 自動化門檻檢查',
            impact: '• 行動端 LCP 從 3.8s 降至 1.7s（改善 55%）\n• 首頁跳出率下降 11.4%\n• 團隊後續 PR 皆自動受效能預算保護'
          },
          createdAt: nowIso,
          updatedAt: nowIso
        },
        {
          id: u.uid('rec'),
          mode: 'daily',
          date: today,
          title: today + ' 工作日誌',
          tags: ['前端', '日常開發'],
          fields: {
            done: '• 完成圖片延遲載入模組重構並合併至主幹\n• 與設計團隊對齊 Q4 指標儀表板視覺規範',
            blockers: '• Safari 舊版在快速捲動時偶發圖片閃爍，已透過預先保留 aspect-ratio 解決',
            tomorrow: '• 完成 Q4 覆盤簡報終版並進行內部演練\n• Review 權限中間件 PR #142'
          },
          createdAt: nowIso,
          updatedAt: nowIso
        }
      ],
      habits: [
        {
          id: u.uid('hab'),
          name: '深度閱讀 30 分鐘',
          category: '學習',
          color: '#2563eb',
          completions: [fourDaysAgo, threeDaysAgo, twoDaysAgo, yesterday, today],
          createdAt: nowIso
        },
        {
          id: u.uid('hab'),
          name: '核心訓練或慢跑 25 分鐘',
          category: '健康',
          color: '#059669',
          completions: [threeDaysAgo, twoDaysAgo, yesterday],
          createdAt: nowIso
        },
        {
          id: u.uid('hab'),
          name: '下班前撰寫 Daily Log',
          category: '工作',
          color: '#d97706',
          completions: [twoDaysAgo, yesterday, today],
          createdAt: nowIso
        },
        {
          id: u.uid('hab'),
          name: '睡前 1 小時遠離螢幕',
          category: '生活',
          color: '#475569',
          completions: [fourDaysAgo, twoDaysAgo, yesterday],
          createdAt: nowIso
        }
      ],
      notes: [
        {
          id: u.uid('note'),
          title: '每週五 16:30 固定檢視清單',
          content: '1. 匯出本週 Markdown 週報\n2. 盤點有哪些成果值得寫進 Brag Doc\n3. 清理收集箱，將可行想法轉成下週任務',
          tags: ['工作法', '覆盤'],
          pinned: true,
          convertedTaskId: null,
          createdAt: nowIso,
          updatedAt: nowIso
        },
        {
          id: u.uid('note'),
          title: '書摘靈感：《極簡工作法》',
          content: '把「捕捉靈感」與「執行任務」分開，能大幅減少大腦切換成本。靈感先丟進收集箱，等排程時段再決定是否轉為行動。',
          tags: ['閱讀', '效率'],
          pinned: false,
          convertedTaskId: null,
          createdAt: nowIso,
          updatedAt: nowIso
        },
        {
          id: u.uid('note'),
          title: '下週技術分享主題構想',
          content: '分享如何在無框架純前端架構中做到乾淨的狀態管理與 GitHub Gist 個人雲端同步。',
          tags: ['工作', '分享'],
          pinned: false,
          convertedTaskId: null,
          createdAt: nowIso,
          updatedAt: nowIso
        }
      ]
    };
  }

  function normalizeData(raw) {
    var base = createEmptyData();
    if (!raw || typeof raw !== 'object') return base;
    return {
      schemaVersion: SCHEMA_VERSION,
      updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
      tasks: Array.isArray(raw.tasks) ? raw.tasks.map(normalizeTask) : [],
      records: Array.isArray(raw.records) ? raw.records.map(normalizeRecord) : [],
      habits: Array.isArray(raw.habits) ? raw.habits.map(normalizeHabit) : [],
      notes: Array.isArray(raw.notes) ? raw.notes.map(normalizeNote) : []
    };
  }

  function normalizeTask(t) {
    var nowIso = new Date().toISOString();
    return {
      id: t.id || LWD.utils.uid('task'),
      title: String(t.title || '未命名任務'),
      description: String(t.description || ''),
      category: t.category === 'life' ? 'life' : 'work',
      priority: ['high', 'medium', 'low'].indexOf(t.priority) >= 0 ? t.priority : 'medium',
      status: ['todo', 'in_progress', 'done'].indexOf(t.status) >= 0 ? t.status : 'todo',
      dueDate: typeof t.dueDate === 'string' ? t.dueDate : '',
      tags: LWD.utils.parseTags(t.tags),
      createdAt: t.createdAt || nowIso,
      updatedAt: t.updatedAt || nowIso,
      completedAt: t.completedAt || null
    };
  }

  function normalizeRecord(r) {
    var nowIso = new Date().toISOString();
    var mode = r.mode === 'brag' ? 'brag' : 'daily';
    var f = r.fields && typeof r.fields === 'object' ? r.fields : {};
    return {
      id: r.id || LWD.utils.uid('rec'),
      mode: mode,
      date: typeof r.date === 'string' && r.date ? r.date : LWD.utils.todayStr(),
      title: String(r.title || (mode === 'brag' ? '未命名成果里程碑' : '工作日誌')),
      tags: LWD.utils.parseTags(r.tags),
      fields: mode === 'brag'
        ? {
            context: String(f.context || ''),
            deliverables: String(f.deliverables || ''),
            impact: String(f.impact || '')
          }
        : {
            done: String(f.done || ''),
            blockers: String(f.blockers || ''),
            tomorrow: String(f.tomorrow || '')
          },
      createdAt: r.createdAt || nowIso,
      updatedAt: r.updatedAt || nowIso
    };
  }

  function normalizeHabit(h) {
    var completions = Array.isArray(h.completions)
      ? Array.from(new Set(h.completions.filter(function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(d); }))).sort()
      : [];
    return {
      id: h.id || LWD.utils.uid('hab'),
      name: String(h.name || '未命名習慣'),
      category: String(h.category || '生活'),
      color: String(h.color || '#059669'),
      completions: completions,
      createdAt: h.createdAt || new Date().toISOString()
    };
  }

  function normalizeNote(n) {
    var nowIso = new Date().toISOString();
    return {
      id: n.id || LWD.utils.uid('note'),
      title: String(n.title || ''),
      content: String(n.content || ''),
      tags: LWD.utils.parseTags(n.tags),
      pinned: Boolean(n.pinned),
      convertedTaskId: n.convertedTaskId || null,
      createdAt: n.createdAt || nowIso,
      updatedAt: n.updatedAt || nowIso
    };
  }

  // State & Listeners
  var state = null;
  var listeners = [];

  function loadInitialState() {
    try {
      var raw = localStorage.getItem(DATA_KEY);
      if (raw === null) {
        state = createSampleData();
        persistLocal();
      } else {
        state = normalizeData(JSON.parse(raw));
      }
    } catch (err) {
      console.error('Failed to load local data:', err);
      state = createSampleData();
    }
  }

  function persistLocal() {
    try {
      localStorage.setItem(DATA_KEY, JSON.stringify(state));
    } catch (err) {
      console.error('Failed to persist local data:', err);
      LWD.utils.toast('本機儲存空間寫入失敗，請檢查瀏覽器設定', 'error');
    }
  }

  function commit(options) {
    var opts = options || {};
    if (!opts.keepTimestamp) {
      state.updatedAt = new Date().toISOString();
    }
    persistLocal();
    listeners.forEach(function (fn) {
      try {
        fn(state, opts);
      } catch (e) {
        console.error('Store listener error:', e);
      }
    });
  }

  function subscribe(fn) {
    listeners.push(fn);
    return function () {
      listeners = listeners.filter(function (f) { return f !== fn; });
    };
  }

  function getState() {
    if (!state) loadInitialState();
    return state;
  }

  // Sync Config (Stored Separately — NEVER included in export or Gist content)
  function getSyncConfig() {
    var defaults = {
      token: '',
      gistId: '',
      autoSync: true,
      lastSyncedAt: null
    };
    try {
      var raw = localStorage.getItem(SYNC_CONFIG_KEY);
      if (!raw) return defaults;
      var parsed = JSON.parse(raw);
      return {
        token: typeof parsed.token === 'string' ? parsed.token : '',
        gistId: typeof parsed.gistId === 'string' ? parsed.gistId : '',
        autoSync: parsed.autoSync !== false,
        lastSyncedAt: parsed.lastSyncedAt || null
      };
    } catch (e) {
      return defaults;
    }
  }

  function saveSyncConfig(partial) {
    var next = Object.assign(getSyncConfig(), partial);
    try {
      localStorage.setItem(SYNC_CONFIG_KEY, JSON.stringify(next));
    } catch (e) {
      console.error('Failed to save sync config:', e);
    }
    return next;
  }

  function clearSyncConfig() {
    try {
      localStorage.removeItem(SYNC_CONFIG_KEY);
    } catch (e) {}
  }

  // ---- Task Operations ----
  function addTask(input) {
    var nowIso = new Date().toISOString();
    var status = input.status || 'todo';
    var task = normalizeTask({
      id: LWD.utils.uid('task'),
      title: (input.title || '').trim(),
      description: (input.description || '').trim(),
      category: input.category || 'work',
      priority: input.priority || 'medium',
      status: status,
      dueDate: input.dueDate || '',
      tags: input.tags || [],
      createdAt: nowIso,
      updatedAt: nowIso,
      completedAt: status === 'done' ? nowIso : null
    });
    state.tasks.unshift(task);
    commit();
    return task;
  }

  function updateTask(id, patch) {
    var idx = state.tasks.findIndex(function (t) { return t.id === id; });
    if (idx === -1) return null;
    var cur = state.tasks[idx];
    var nowIso = new Date().toISOString();
    var nextStatus = patch.status !== undefined ? patch.status : cur.status;
    var completedAt = cur.completedAt;
    if (nextStatus === 'done' && cur.status !== 'done') {
      completedAt = nowIso;
    } else if (nextStatus !== 'done') {
      completedAt = null;
    }
    state.tasks[idx] = normalizeTask(
      Object.assign({}, cur, patch, {
        status: nextStatus,
        completedAt: completedAt,
        updatedAt: nowIso
      })
    );
    commit();
    return state.tasks[idx];
  }

  function toggleTaskDone(id) {
    var task = state.tasks.find(function (t) { return t.id === id; });
    if (!task) return null;
    return updateTask(id, { status: task.status === 'done' ? 'todo' : 'done' });
  }

  function deleteTask(id) {
    state.tasks = state.tasks.filter(function (t) { return t.id !== id; });
    commit();
  }

  // ---- Work Record Operations ----
  function addRecord(input) {
    var nowIso = new Date().toISOString();
    var rec = normalizeRecord(
      Object.assign({}, input, {
        id: LWD.utils.uid('rec'),
        createdAt: nowIso,
        updatedAt: nowIso
      })
    );
    state.records.unshift(rec);
    commit();
    return rec;
  }

  function updateRecord(id, patch) {
    var idx = state.records.findIndex(function (r) { return r.id === id; });
    if (idx === -1) return null;
    var cur = state.records[idx];
    state.records[idx] = normalizeRecord(
      Object.assign({}, cur, patch, {
        updatedAt: new Date().toISOString()
      })
    );
    commit();
    return state.records[idx];
  }

  function deleteRecord(id) {
    state.records = state.records.filter(function (r) { return r.id !== id; });
    commit();
  }

  // ---- Habit Operations & Streak Calculations ----
  function addHabit(input) {
    var habit = normalizeHabit({
      id: LWD.utils.uid('hab'),
      name: (input.name || '').trim(),
      category: (input.category || '生活').trim(),
      color: input.color || '#059669',
      completions: [],
      createdAt: new Date().toISOString()
    });
    state.habits.push(habit);
    commit();
    return habit;
  }

  function updateHabit(id, patch) {
    var idx = state.habits.findIndex(function (h) { return h.id === id; });
    if (idx === -1) return null;
    state.habits[idx] = normalizeHabit(Object.assign({}, state.habits[idx], patch));
    commit();
    return state.habits[idx];
  }

  function deleteHabit(id) {
    state.habits = state.habits.filter(function (h) { return h.id !== id; });
    commit();
  }

  function toggleHabitDate(id, dateStr) {
    var habit = state.habits.find(function (h) { return h.id === id; });
    if (!habit) return false;
    var idx = habit.completions.indexOf(dateStr);
    var checked;
    if (idx >= 0) {
      habit.completions.splice(idx, 1);
      checked = false;
    } else {
      habit.completions.push(dateStr);
      habit.completions.sort();
      checked = true;
    }
    commit();
    return checked;
  }

  function getHabitStats(habit) {
    var u = LWD.utils;
    var set = new Set(habit.completions || []);
    var today = u.todayStr();
    var yesterday = u.addDays(today, -1);

    // Current Streak: count back from today if done today, else from yesterday
    var currentStreak = 0;
    var cursor = set.has(today) ? today : (set.has(yesterday) ? yesterday : null);
    while (cursor && set.has(cursor)) {
      currentStreak++;
      cursor = u.addDays(cursor, -1);
    }

    // Best Streak: longest consecutive calendar-day run across all recorded dates
    var sorted = Array.from(set).sort();
    var bestStreak = 0;
    var run = 0;
    var prevIdx = null;
    for (var i = 0; i < sorted.length; i++) {
      var dayIdx = u.dateStrToDayIndex(sorted[i]);
      if (prevIdx !== null && dayIdx === prevIdx + 1) {
        run++;
      } else {
        run = 1;
      }
      if (run > bestStreak) bestStreak = run;
      prevIdx = dayIdx;
    }

    // Rolling 7 days completion count
    var last7Count = 0;
    for (var d = 0; d < 7; d++) {
      if (set.has(u.addDays(today, -d))) last7Count++;
    }

    return {
      doneToday: set.has(today),
      currentStreak: currentStreak,
      bestStreak: bestStreak,
      last7Count: last7Count,
      totalCount: sorted.length
    };
  }

  // ---- Note Operations ----
  function addNote(input) {
    var nowIso = new Date().toISOString();
    var note = normalizeNote({
      id: LWD.utils.uid('note'),
      title: (input.title || '').trim(),
      content: (input.content || '').trim(),
      tags: input.tags || [],
      pinned: Boolean(input.pinned),
      convertedTaskId: null,
      createdAt: nowIso,
      updatedAt: nowIso
    });
    state.notes.unshift(note);
    commit();
    return note;
  }

  function updateNote(id, patch) {
    var idx = state.notes.findIndex(function (n) { return n.id === id; });
    if (idx === -1) return null;
    state.notes[idx] = normalizeNote(
      Object.assign({}, state.notes[idx], patch, {
        updatedAt: new Date().toISOString()
      })
    );
    commit();
    return state.notes[idx];
  }

  function toggleNotePin(id) {
    var note = state.notes.find(function (n) { return n.id === id; });
    if (!note) return null;
    return updateNote(id, { pinned: !note.pinned });
  }

  function deleteNote(id) {
    state.notes = state.notes.filter(function (n) { return n.id !== id; });
    commit();
  }

  function convertNoteToTask(noteId, overrides) {
    var note = state.notes.find(function (n) { return n.id === noteId; });
    if (!note) return null;
    var firstLine = (note.content || '').split('\n')[0].trim();
    var title = (overrides && overrides.title) || note.title || firstLine.slice(0, 60) || '來自靈感收集箱的任務';
    var isWorkTag = note.tags.some(function (t) {
      var low = t.toLowerCase();
      return low === '工作' || low === 'work' || low === '工作法' || low === '專案' || low === '分享';
    });
    var task = addTask({
      title: title,
      description: note.title ? note.content : (note.content.split('\n').slice(1).join('\n').trim() || note.content),
      category: (overrides && overrides.category) || (isWorkTag ? 'work' : 'life'),
      priority: (overrides && overrides.priority) || 'medium',
      status: 'todo',
      dueDate: (overrides && overrides.dueDate) || '',
      tags: note.tags.slice()
    });
    updateNote(noteId, { convertedTaskId: task.id });
    return task;
  }

  // ---- Bulk / Backup Operations ----
  function exportPayload() {
    var s = getState();
    return {
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      updatedAt: s.updatedAt,
      tasks: s.tasks,
      records: s.records,
      habits: s.habits,
      notes: s.notes
    };
  }

  function replaceData(rawData, options) {
    state = normalizeData(rawData);
    commit(options || {});
    return state;
  }

  function clearAllData() {
    state = createEmptyData();
    commit();
    return state;
  }

  function loadSampleData() {
    state = createSampleData();
    commit();
    return state;
  }

  LWD.store = {
    init: loadInitialState,
    getState: getState,
    subscribe: subscribe,
    getSyncConfig: getSyncConfig,
    saveSyncConfig: saveSyncConfig,
    clearSyncConfig: clearSyncConfig,
    addTask: addTask,
    updateTask: updateTask,
    toggleTaskDone: toggleTaskDone,
    deleteTask: deleteTask,
    addRecord: addRecord,
    updateRecord: updateRecord,
    deleteRecord: deleteRecord,
    addHabit: addHabit,
    updateHabit: updateHabit,
    deleteHabit: deleteHabit,
    toggleHabitDate: toggleHabitDate,
    getHabitStats: getHabitStats,
    addNote: addNote,
    updateNote: updateNote,
    toggleNotePin: toggleNotePin,
    deleteNote: deleteNote,
    convertNoteToTask: convertNoteToTask,
    exportPayload: exportPayload,
    replaceData: replaceData,
    clearAllData: clearAllData,
    loadSampleData: loadSampleData,
    normalizeData: normalizeData
  };
})(window);
