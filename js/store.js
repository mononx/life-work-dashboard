/* ==========================================================================
   Data Store, LocalStorage Persistence, Sample Data & Domain Logic
   ========================================================================== */

(function (global) {
  'use strict';

  const LWD = (global.LWD = global.LWD || {});
  const DATA_KEY = 'lwd_app_data_v1';
  const SYNC_CONFIG_KEY = 'lwd_sync_config_v1';
  const SCHEMA_VERSION = 4;

  function createEmptyData() {
    return {
      schemaVersion: SCHEMA_VERSION,
      updatedAt: new Date().toISOString(),
      tasks: [],
      records: [],
      habits: [],
      notes: [],
      reminders: [],
      objectives: [],
      k8s: { progress: {}, mnemonics: {}, subjects: [], customCards: [] }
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
    var inFiveDays = u.addDays(today, 5);
    var inElevenDays = u.addDays(today, 11);
    var inTwentySixDays = u.addDays(today, 26);
    var nowIso = new Date().toISOString();

    // Generate realistic recent habit history so the Activity Heatmap shines on first load
    var histDays = [-18, -16, -15, -13, -12, -11, -9, -8, -7, -6, -5].map(function (d) { return u.addDays(today, d); });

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
          subtasks: [
            { id: u.uid('sub'), title: '拉取 Q4 留存率與轉化漏斗數據', done: true },
            { id: u.uid('sub'), title: '整理 3 個關鍵 A/B 實驗結論圖表', done: true },
            { id: u.uid('sub'), title: '完成結尾 Q1 行動方案投影片並排練', done: false }
          ],
          createdAt: nowIso,
          updatedAt: nowIso,
          completedAt: null
        },
        {
          id: u.uid('task'),
          title: '每週五整理工作週報與清理靈感收集箱',
          description: '匯出 Markdown 週報並盤點本週 Brag Doc 亮點。',
          category: 'work',
          priority: 'medium',
          status: 'todo',
          dueDate: tomorrow,
          recurrence: 'weekly',
          tags: ['週報', '例行'],
          subtasks: [
            { id: u.uid('sub'), title: '檢視本週 Daily Log 並匯出週報', done: false },
            { id: u.uid('sub'), title: '整理收集箱並將可行靈感轉待辦', done: false }
          ],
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
          subtasks: [],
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
          subtasks: [
            { id: u.uid('sub'), title: '實作 IntersectionObserver 封裝', done: true },
            { id: u.uid('sub'), title: '補齊 Safari 舊版相容性測試', done: true }
          ],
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
          subtasks: [],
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
          completions: histDays.filter(function (_, i) { return i % 2 === 0 || i > 6; }).concat([fourDaysAgo, threeDaysAgo, twoDaysAgo, yesterday, today]),
          createdAt: nowIso
        },
        {
          id: u.uid('hab'),
          name: '核心訓練或慢跑 25 分鐘',
          category: '健康',
          color: '#059669',
          completions: histDays.filter(function (_, i) { return i % 3 !== 0; }).concat([threeDaysAgo, twoDaysAgo, yesterday]),
          createdAt: nowIso
        },
        {
          id: u.uid('hab'),
          name: '下班前撰寫 Daily Log',
          category: '工作',
          color: '#d97706',
          completions: histDays.slice(3).concat([twoDaysAgo, yesterday, today]),
          createdAt: nowIso
        },
        {
          id: u.uid('hab'),
          name: '睡前 1 小時遠離螢幕',
          category: '生活',
          color: '#475569',
          completions: histDays.filter(function (_, i) { return i % 2 === 1; }).concat([fourDaysAgo, twoDaysAgo, yesterday]),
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
      ],
      reminders: [
        {
          id: u.uid('rem'),
          type: 'subscription',
          title: 'ChatGPT Plus / AI 工具訂閱',
          category: 'AI 工具',
          date: inFiveDays,
          cycle: 'monthly',
          amount: 20,
          currency: 'USD',
          remindDays: 7,
          notes: '到期前評估本月使用頻率，確認是否續訂或切換方案。',
          url: '',
          createdAt: nowIso,
          updatedAt: nowIso
        },
        {
          id: u.uid('rem'),
          type: 'subscription',
          title: 'iCloud+ 200GB 雲端空間',
          category: '雲端服務',
          date: inElevenDays,
          cycle: 'monthly',
          amount: 90,
          currency: 'TWD',
          remindDays: 7,
          notes: '家庭共享方案自動扣款。',
          url: '',
          createdAt: nowIso,
          updatedAt: nowIso
        },
        {
          id: u.uid('rem'),
          type: 'milestone',
          title: '個人年度績效自評截止',
          category: '工作里程碑',
          date: inTwentySixDays,
          cycle: 'yearly',
          amount: 0,
          currency: 'TWD',
          remindDays: 14,
          notes: '記得從「工作 Record」匯出本年度 Brag Doc 量化成果清單！',
          url: '',
          createdAt: nowIso,
          updatedAt: nowIso
        }
      ],
      objectives: [
        {
          id: u.uid('okr'),
          quarter: (new Date().getFullYear()) + ' Q' + (Math.floor(new Date().getMonth() / 3) + 1),
          category: 'work',
          title: '打造高穩定與高效能的前端交付體驗',
          description: '本季聚焦首頁核心指標優化、自動化測試與跨團隊設計規範對齊。',
          status: 'on_track',
          keyResults: [
            { id: u.uid('kr'), title: '行動端 LCP 優化達標進度（目標降至 2.0s 以內）', current: 85, target: 100, unit: '%' },
            { id: u.uid('kr'), title: '完成核心模組單元測試覆蓋與文件補齊', current: 4, target: 6, unit: '個模組' },
            { id: u.uid('kr'), title: '累積可展示於年度考核的 Brag Doc 成果案例', current: 2, target: 3, unit: '篇' }
          ],
          createdAt: nowIso,
          updatedAt: nowIso
        },
        {
          id: u.uid('okr'),
          quarter: (new Date().getFullYear()) + ' Q' + (Math.floor(new Date().getMonth() / 3) + 1),
          category: 'life',
          title: '建立穩定體能與深度閱讀生活節奏',
          description: '減少碎片滑手機時間，把晚上時段留給運動與深度學習。',
          status: 'on_track',
          keyResults: [
            { id: u.uid('kr'), title: '本季完成深度閱讀書籍並整理重點筆記', current: 3, target: 5, unit: '本' },
            { id: u.uid('kr'), title: '每週至少運動 3 次，累計達標週數', current: 7, target: 12, unit: '週' }
          ],
          createdAt: nowIso,
          updatedAt: nowIso
        }
      ],
      k8s: {
        progress: {},
        mnemonics: {
          k8s_ts_oomkilled: '記憶口訣：137 = 128 + 9 (SIGKILL) → OOMKilled；CPU 超限只會限流，Memory 超限直接被殺。'
        },
        subjects: [
          {
            id: 'subj_linux',
            name: 'Linux 與網路排查',
            description: '日常伺服器除錯、TCP 狀態、磁碟與效能分析必備筆記'
          }
        ],
        customCards: [
          {
            id: 'k8s_custom_linux_disk',
            subjectId: 'subj_linux',
            category: 'troubleshooting',
            difficulty: '實戰',
            title: 'df 顯示磁碟滿 100%，但 du 統計空間卻很少',
            question: '伺服器告警根磁碟使用率 100%，但執行 du -sh /* 合計卻只佔一半，最常見原因與排查指令是什麼？',
            definition: '檔案雖然被 rm 刪除，但仍有執行中的進程持有該檔案的 File Descriptor（FD），導致 inode 與磁碟區塊尚未釋放（lsof 顯示為 deleted）。',
            steps: [
              '執行 lsof +L1 或 lsof | grep deleted 找出仍占用已刪除大檔的 PID 與進程名稱。',
              '確認為舊日誌檔後，通知該服務 graceful reload / restart 釋放 FD（切勿直接 kill -9 關鍵資料庫）。',
              '若服務暫不能重啟，可透過清空 /proc/<pid>/fd/<fd_num>（例如 : > /proc/<pid>/fd/<num>）立即釋放空間。'
            ],
            commands: [
              'lsof +L1',
              'lsof | grep deleted | sort -k7 -nr | head -20',
              'df -h && df -i'
            ],
            options: [
              '有進程仍持有已刪除檔案的 FD 未釋放，可用 lsof +L1 或 lsof | grep deleted 查出對應 PID',
              'Linux 檔案系統快取損毀，必須立即強制重開機',
              '一定是網路連線數過多造成',
              '只需再執行一次 rm -rf /tmp/* 即可自動釋放'
            ],
            answerIndex: 0
          },
          {
            id: 'k8s_custom_linux_tcp',
            subjectId: 'subj_linux',
            category: 'networking',
            difficulty: '實戰',
            title: '快速排查伺服器 Port 監聽與 TCP 連線狀態',
            question: '線上服務連線數暴增或無法監聽指定 Port，現代 Linux 推薦使用哪個指令取代舊版 netstat 進行高效排查？',
            definition: 'ss（Socket Statistics）直接透過 netlink 讀取 Kernel 資訊，比遍歷 /proc 的 netstat 快數倍，能瞬間統計 LISTEN、ESTABLISHED、TIME_WAIT 與 CLOSE_WAIT。',
            steps: [
              '檢查所有監聽埠與對應進程：ss -tulpn。',
              '統計各 TCP 狀態分布（特別注意大量 CLOSE_WAIT 通常代表程式忘記關閉連線，大量 TIME_WAIT 代表短連線頻繁）：ss -s。',
              '針對特定埠查看來源連線：ss -antp "( sport = :80 or sport = :443 )"。'
            ],
            commands: [
              'ss -tulpn',
              'ss -s',
              'ss -tan | awk \'{print $1}\' | sort | uniq -c | sort -nr'
            ],
            options: [
              '使用 ss（例如 ss -tulpn 查監聽埠、ss -s 統計 TCP 狀態）',
              '使用 free -h 查連線埠',
              '使用 chmod 777 /etc/hosts',
              '使用 crontab -l 查看目前 TCP 連線'
            ],
            answerIndex: 0
          }
        ]
      }
    };
  }

  function normalizeSubtasks(raw) {
    if (!Array.isArray(raw)) return [];
    return raw
      .filter(function (s) { return s && String(s.title || '').trim(); })
      .map(function (s) {
        return {
          id: s.id || LWD.utils.uid('sub'),
          title: String(s.title).trim(),
          done: Boolean(s.done)
        };
      });
  }

  function normalizeTask(t) {
    var nowIso = new Date().toISOString();
    var validRec = ['none', 'daily', 'weekly', 'monthly'];
    return {
      id: t.id || LWD.utils.uid('task'),
      title: String(t.title || '未命名任務'),
      description: String(t.description || ''),
      category: t.category === 'life' ? 'life' : 'work',
      priority: ['high', 'medium', 'low'].indexOf(t.priority) >= 0 ? t.priority : 'medium',
      status: ['todo', 'in_progress', 'done'].indexOf(t.status) >= 0 ? t.status : 'todo',
      dueDate: typeof t.dueDate === 'string' ? t.dueDate : '',
      recurrence: validRec.indexOf(t.recurrence) >= 0 ? t.recurrence : 'none',
      recurrenceSpawned: Boolean(t.recurrenceSpawned),
      tags: LWD.utils.parseTags(t.tags),
      subtasks: normalizeSubtasks(t.subtasks),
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

  function normalizeReminder(r) {
    var nowIso = new Date().toISOString();
    var type = r.type === 'milestone' ? 'milestone' : 'subscription';
    var validCycles = type === 'subscription' ? ['weekly', 'monthly', 'quarterly', 'yearly'] : ['once', 'yearly'];
    var defaultCycle = type === 'subscription' ? 'monthly' : 'yearly';
    var cycle = validCycles.indexOf(r.cycle) >= 0 ? r.cycle : defaultCycle;
    var amt = parseFloat(r.amount);
    var remindDays = parseInt(r.remindDays, 10);

    return {
      id: r.id || LWD.utils.uid('rem'),
      type: type,
      title: String(r.title || (type === 'subscription' ? '未命名訂閱' : '未命名重要日期')),
      category: String(r.category || (type === 'subscription' ? '軟體服務' : '生活紀念')),
      date: typeof r.date === 'string' && r.date ? r.date : LWD.utils.todayStr(),
      cycle: cycle,
      amount: isNaN(amt) || amt < 0 ? 0 : amt,
      currency: String(r.currency || 'TWD'),
      remindDays: isNaN(remindDays) || remindDays < 0 ? (type === 'subscription' ? 7 : 14) : remindDays,
      notes: String(r.notes || ''),
      url: String(r.url || ''),
      createdAt: r.createdAt || nowIso,
      updatedAt: r.updatedAt || nowIso
    };
  }

  function normalizeObjective(o) {
    var nowIso = new Date().toISOString();
    var now = new Date();
    var defaultQ = now.getFullYear() + ' Q' + (Math.floor(now.getMonth() / 3) + 1);
    var krs = Array.isArray(o.keyResults)
      ? o.keyResults
          .filter(function (k) { return k && String(k.title || '').trim(); })
          .map(function (k) {
            var tgt = parseFloat(k.target);
            var cur = parseFloat(k.current);
            return {
              id: k.id || LWD.utils.uid('kr'),
              title: String(k.title).trim(),
              current: isNaN(cur) || cur < 0 ? 0 : cur,
              target: !isNaN(tgt) && tgt > 0 ? tgt : 100,
              unit: String(k.unit || '%').trim()
            };
          })
      : [];
    return {
      id: o.id || LWD.utils.uid('okr'),
      quarter: String(o.quarter || defaultQ),
      category: o.category === 'life' ? 'life' : 'work',
      title: String(o.title || '未命名季度目標'),
      description: String(o.description || ''),
      status: ['on_track', 'at_risk', 'completed'].indexOf(o.status) >= 0 ? o.status : 'on_track',
      keyResults: krs,
      createdAt: o.createdAt || nowIso,
      updatedAt: o.updatedAt || nowIso
    };
  }

  function normalizeK8s(raw) {
    var progress = {};
    if (raw && raw.progress && typeof raw.progress === 'object') {
      Object.keys(raw.progress).forEach(function (k) {
        var entry = raw.progress[k];
        if (!entry || typeof entry !== 'object') return;
        progress[k] = {
          mastery: ['unseen', 'learning', 'mastered'].indexOf(entry.mastery) >= 0 ? entry.mastery : 'unseen',
          rightCount: Math.max(0, parseInt(entry.rightCount, 10) || 0),
          wrongCount: Math.max(0, parseInt(entry.wrongCount, 10) || 0),
          intervalDays: Math.max(0, parseInt(entry.intervalDays, 10) || 0),
          nextReviewDate: typeof entry.nextReviewDate === 'string' ? entry.nextReviewDate : '',
          lastReviewedAt: entry.lastReviewedAt || null
        };
      });
    }
    var mnemonics = {};
    if (raw && raw.mnemonics && typeof raw.mnemonics === 'object') {
      Object.keys(raw.mnemonics).forEach(function (k) {
        var txt = String(raw.mnemonics[k] || '').trim();
        if (txt) mnemonics[k] = txt;
      });
    }
    var subjects = Array.isArray(raw && raw.subjects)
      ? raw.subjects
          .filter(function (s) { return s && String(s.name || '').trim(); })
          .map(function (s) {
            return {
              id: s.id || LWD.utils.uid('subj'),
              name: String(s.name).trim(),
              description: String(s.description || '').trim()
            };
          })
      : [];
    var customCards = Array.isArray(raw && raw.customCards)
      ? raw.customCards
          .filter(function (c) { return c && String(c.title || '').trim(); })
          .map(function (c) {
            return {
              id: c.id || ('k8s_custom_' + LWD.utils.uid('c')),
              subjectId: String(c.subjectId || 'k8s'),
              category: String(c.category || 'troubleshooting'),
              difficulty: String(c.difficulty || '自訂'),
              title: String(c.title).trim(),
              question: String(c.question || c.title).trim(),
              definition: String(c.definition || '').trim(),
              steps: Array.isArray(c.steps) ? c.steps.map(String).filter(Boolean) : [],
              commands: Array.isArray(c.commands) ? c.commands.map(String).filter(Boolean) : [],
              options: Array.isArray(c.options) ? c.options.map(String).filter(Boolean) : [],
              answerIndex: parseInt(c.answerIndex, 10) || 0
            };
          })
      : [];
    return { progress: progress, mnemonics: mnemonics, subjects: subjects, customCards: customCards };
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
      notes: Array.isArray(raw.notes) ? raw.notes.map(normalizeNote) : [],
      reminders: Array.isArray(raw.reminders) ? raw.reminders.map(normalizeReminder) : [],
      objectives: Array.isArray(raw.objectives) ? raw.objectives.map(normalizeObjective) : [],
      k8s: normalizeK8s(raw.k8s)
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
      encryptEnabled: false,
      passphrase: '',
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
        encryptEnabled: Boolean(parsed.encryptEnabled),
        passphrase: typeof parsed.passphrase === 'string' ? parsed.passphrase : '',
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

  function calcNextRecurrenceDate(dueDate, recurrence) {
    var today = LWD.utils.todayStr();
    var base = (dueDate && dueDate >= today) ? dueDate : today;
    if (recurrence === 'daily') return LWD.utils.addDays(base, 1);
    if (recurrence === 'weekly') return LWD.utils.addDays(base, 7);
    if (recurrence === 'monthly') return addMonthsSafe(base, 1);
    return '';
  }

  // ---- Task & Subtask Operations ----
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
      recurrence: input.recurrence || 'none',
      recurrenceSpawned: false,
      tags: input.tags || [],
      subtasks: input.subtasks || [],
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
    var transitionedToDone = nextStatus === 'done' && cur.status !== 'done';

    if (transitionedToDone) {
      completedAt = nowIso;
    } else if (nextStatus !== 'done') {
      completedAt = null;
    }

    var updated = normalizeTask(
      Object.assign({}, cur, patch, {
        status: nextStatus,
        completedAt: completedAt,
        updatedAt: nowIso
      })
    );

    var spawned = null;
    if (transitionedToDone && updated.recurrence !== 'none' && !updated.recurrenceSpawned) {
      updated.recurrenceSpawned = true;
      var nextDue = calcNextRecurrenceDate(updated.dueDate, updated.recurrence);
      spawned = normalizeTask({
        id: LWD.utils.uid('task'),
        title: updated.title,
        description: updated.description,
        category: updated.category,
        priority: updated.priority,
        status: 'todo',
        dueDate: nextDue,
        recurrence: updated.recurrence,
        recurrenceSpawned: false,
        tags: updated.tags.slice(),
        subtasks: (updated.subtasks || []).map(function (s) {
          return { id: LWD.utils.uid('sub'), title: s.title, done: false };
        }),
        createdAt: nowIso,
        updatedAt: nowIso,
        completedAt: null
      });
    }

    state.tasks[idx] = updated;
    if (spawned) {
      state.tasks.unshift(spawned);
    }
    commit();

    if (spawned) {
      LWD.utils.toast('已完成重複任務，已自動建立下期（' + spawned.dueDate + '）', 'success');
    }
    return updated;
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

  function addSubtask(taskId, title) {
    var task = state.tasks.find(function (t) { return t.id === taskId; });
    var clean = String(title || '').trim();
    if (!task || !clean) return null;
    var nextSubs = (task.subtasks || []).concat([{
      id: LWD.utils.uid('sub'),
      title: clean,
      done: false
    }]);
    return updateTask(taskId, { subtasks: nextSubs });
  }

  function toggleSubtask(taskId, subtaskId) {
    var task = state.tasks.find(function (t) { return t.id === taskId; });
    if (!task) return null;
    var nextSubs = (task.subtasks || []).map(function (s) {
      return s.id === subtaskId ? Object.assign({}, s, { done: !s.done }) : s;
    });
    return updateTask(taskId, { subtasks: nextSubs });
  }

  function deleteSubtask(taskId, subtaskId) {
    var task = state.tasks.find(function (t) { return t.id === taskId; });
    if (!task) return null;
    var nextSubs = (task.subtasks || []).filter(function (s) { return s.id !== subtaskId; });
    return updateTask(taskId, { subtasks: nextSubs });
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

    var currentStreak = 0;
    var cursor = set.has(today) ? today : (set.has(yesterday) ? yesterday : null);
    while (cursor && set.has(cursor)) {
      currentStreak++;
      cursor = u.addDays(cursor, -1);
    }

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

  // ---- Reminder (Subscriptions & Milestone Countdowns) Operations ----
  function addMonthsSafe(dateStr, monthsToAdd) {
    var d = LWD.utils.parseDateStr(dateStr);
    if (!d) return LWD.utils.todayStr();
    var origDay = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() + monthsToAdd);
    var maxDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(origDay, maxDay));
    return LWD.utils.formatDateStr(d);
  }

  function getReminderMeta(r) {
    var u = LWD.utils;
    var today = u.todayStr();
    var effectiveDate = r.date;

    // For yearly recurring milestones whose original date is in the past, project next annual occurrence
    if (r.type === 'milestone' && r.cycle === 'yearly' && effectiveDate && effectiveDate < today) {
      var orig = u.parseDateStr(effectiveDate);
      var now = u.parseDateStr(today);
      if (orig && now) {
        var nextYear = now.getFullYear();
        var candidate = new Date(nextYear, orig.getMonth(), Math.min(orig.getDate(), new Date(nextYear, orig.getMonth() + 1, 0).getDate()));
        if (u.formatDateStr(candidate) < today) {
          nextYear += 1;
          candidate = new Date(nextYear, orig.getMonth(), Math.min(orig.getDate(), new Date(nextYear, orig.getMonth() + 1, 0).getDate()));
        }
        effectiveDate = u.formatDateStr(candidate);
      }
    }

    var daysUntil = u.diffDays(today, effectiveDate);
    var isPast = daysUntil < 0;
    var isToday = daysUntil === 0;
    var isWithinAlert = !isPast && daysUntil <= (r.remindDays || 7);

    var countdownLabel;
    var badgeCls;
    if (isPast) {
      countdownLabel = r.type === 'subscription' ? ('已過期 ' + Math.abs(daysUntil) + ' 天') : ('已過 ' + Math.abs(daysUntil) + ' 天');
      badgeCls = 'badge-rose';
    } else if (isToday) {
      countdownLabel = r.type === 'subscription' ? '今天扣款' : '就是今天！';
      badgeCls = 'badge-rose';
    } else if (daysUntil === 1) {
      countdownLabel = r.type === 'subscription' ? '明天扣款' : '就是明天';
      badgeCls = 'badge-amber';
    } else if (daysUntil <= (r.remindDays || 7)) {
      countdownLabel = '還有 ' + daysUntil + ' 天';
      badgeCls = 'badge-amber';
    } else {
      countdownLabel = '還有 ' + daysUntil + ' 天';
      badgeCls = 'badge-neutral';
    }

    var monthlyAmount = 0;
    if (r.type === 'subscription' && r.amount > 0) {
      if (r.cycle === 'weekly') monthlyAmount = (r.amount * 52) / 12;
      else if (r.cycle === 'monthly') monthlyAmount = r.amount;
      else if (r.cycle === 'quarterly') monthlyAmount = r.amount / 3;
      else if (r.cycle === 'yearly') monthlyAmount = r.amount / 12;
    }

    return {
      effectiveDate: effectiveDate,
      daysUntil: daysUntil,
      isPast: isPast,
      isToday: isToday,
      isWithinAlert: isWithinAlert || isPast,
      countdownLabel: countdownLabel,
      badgeCls: badgeCls,
      monthlyAmount: monthlyAmount
    };
  }

  function addReminder(input) {
    var nowIso = new Date().toISOString();
    var rem = normalizeReminder(Object.assign({}, input, {
      id: LWD.utils.uid('rem'),
      createdAt: nowIso,
      updatedAt: nowIso
    }));
    state.reminders.unshift(rem);
    commit();
    return rem;
  }

  function updateReminder(id, patch) {
    var idx = state.reminders.findIndex(function (r) { return r.id === id; });
    if (idx === -1) return null;
    state.reminders[idx] = normalizeReminder(Object.assign({}, state.reminders[idx], patch, {
      updatedAt: new Date().toISOString()
    }));
    commit();
    return state.reminders[idx];
  }

  function deleteReminder(id) {
    state.reminders = state.reminders.filter(function (r) { return r.id !== id; });
    commit();
  }

  function advanceSubscriptionDate(id) {
    var rem = state.reminders.find(function (r) { return r.id === id; });
    if (!rem || rem.type !== 'subscription') return null;
    var nextDate;
    if (rem.cycle === 'weekly') nextDate = LWD.utils.addDays(rem.date, 7);
    else if (rem.cycle === 'monthly') nextDate = addMonthsSafe(rem.date, 1);
    else if (rem.cycle === 'quarterly') nextDate = addMonthsSafe(rem.date, 3);
    else nextDate = addMonthsSafe(rem.date, 12);
    return updateReminder(id, { date: nextDate });
  }

  // ---- OKR Objectives Operations ----
  function getObjectiveProgress(obj) {
    var krs = (obj && Array.isArray(obj.keyResults)) ? obj.keyResults : [];
    if (krs.length === 0) return obj && obj.status === 'completed' ? 100 : 0;
    var totalPct = krs.reduce(function (sum, kr) {
      var tgt = Number(kr.target) > 0 ? Number(kr.target) : 100;
      var cur = Math.max(0, Number(kr.current) || 0);
      return sum + Math.min(100, Math.round((cur / tgt) * 100));
    }, 0);
    return Math.round(totalPct / krs.length);
  }

  function addObjective(input) {
    var nowIso = new Date().toISOString();
    var obj = normalizeObjective(Object.assign({}, input, {
      id: LWD.utils.uid('okr'),
      createdAt: nowIso,
      updatedAt: nowIso
    }));
    state.objectives.unshift(obj);
    commit();
    return obj;
  }

  function updateObjective(id, patch) {
    var idx = state.objectives.findIndex(function (o) { return o.id === id; });
    if (idx === -1) return null;
    state.objectives[idx] = normalizeObjective(Object.assign({}, state.objectives[idx], patch, {
      updatedAt: new Date().toISOString()
    }));
    commit();
    return state.objectives[idx];
  }

  function deleteObjective(id) {
    state.objectives = state.objectives.filter(function (o) { return o.id !== id; });
    commit();
  }

  function updateKeyResultValue(objId, krId, nextValue) {
    var obj = state.objectives.find(function (o) { return o.id === objId; });
    if (!obj) return null;
    var nextKrs = (obj.keyResults || []).map(function (kr) {
      return kr.id === krId ? Object.assign({}, kr, { current: Math.max(0, Number(nextValue) || 0) }) : kr;
    });
    var draft = Object.assign({}, obj, { keyResults: nextKrs });
    var pct = getObjectiveProgress(draft);
    var nextStatus = obj.status;
    if (pct >= 100) nextStatus = 'completed';
    else if (obj.status === 'completed' && pct < 100) nextStatus = 'on_track';
    return updateObjective(objId, { keyResults: nextKrs, status: nextStatus });
  }

  // ---- Study Hub (K8s + Multi-Subject) Mastery, Mnemonics & Spaced Repetition ----
  function ensureK8sState() {
    if (!state.k8s || typeof state.k8s !== 'object') {
      state.k8s = { progress: {}, mnemonics: {}, subjects: [], customCards: [] };
    }
    if (!state.k8s.progress) state.k8s.progress = {};
    if (!state.k8s.mnemonics) state.k8s.mnemonics = {};
    if (!Array.isArray(state.k8s.subjects)) state.k8s.subjects = [];
    if (!Array.isArray(state.k8s.customCards)) state.k8s.customCards = [];
  }

  function nextIntervalForMastered(prevDays) {
    if (!prevDays || prevDays < 3) return 3;
    if (prevDays < 7) return 7;
    if (prevDays < 14) return 14;
    return 30;
  }

  function recordK8sQuizResult(cardId, isCorrect) {
    ensureK8sState();
    var today = LWD.utils.todayStr();
    var prev = state.k8s.progress[cardId] || { mastery: 'unseen', rightCount: 0, wrongCount: 0, intervalDays: 0, nextReviewDate: '', lastReviewedAt: null };
    var nextRight = prev.rightCount + (isCorrect ? 1 : 0);
    var nextWrong = prev.wrongCount + (isCorrect ? 0 : 1);
    var nextMastery = isCorrect ? 'mastered' : 'learning';
    var nextDays = isCorrect ? nextIntervalForMastered(prev.intervalDays) : 1;
    state.k8s.progress[cardId] = {
      mastery: nextMastery,
      rightCount: nextRight,
      wrongCount: nextWrong,
      intervalDays: nextDays,
      nextReviewDate: LWD.utils.addDays(today, nextDays),
      lastReviewedAt: new Date().toISOString()
    };
    commit();
    return state.k8s.progress[cardId];
  }

  function setK8sCardMastery(cardId, mastery, customDays) {
    ensureK8sState();
    var today = LWD.utils.todayStr();
    var prev = state.k8s.progress[cardId] || { mastery: 'unseen', rightCount: 0, wrongCount: 0, intervalDays: 0, nextReviewDate: '', lastReviewedAt: null };
    var m = ['unseen', 'learning', 'mastered'].indexOf(mastery) >= 0 ? mastery : 'learning';
    var nextDays = typeof customDays === 'number' && customDays > 0
      ? customDays
      : (m === 'mastered' ? nextIntervalForMastered(prev.intervalDays) : 1);
    state.k8s.progress[cardId] = Object.assign({}, prev, {
      mastery: m,
      intervalDays: nextDays,
      nextReviewDate: LWD.utils.addDays(today, nextDays),
      lastReviewedAt: new Date().toISOString()
    });
    commit();
    return state.k8s.progress[cardId];
  }

  function setK8sMnemonic(cardId, text) {
    ensureK8sState();
    var clean = String(text || '').trim();
    if (clean) {
      state.k8s.mnemonics[cardId] = clean;
    } else {
      delete state.k8s.mnemonics[cardId];
    }
    commit();
  }

  function addStudySubject(input) {
    ensureK8sState();
    var subj = {
      id: LWD.utils.uid('subj'),
      name: String(input.name || '未命名科目').trim(),
      description: String(input.description || '').trim()
    };
    state.k8s.subjects.push(subj);
    commit();
    return subj;
  }

  function updateStudySubject(id, patch) {
    ensureK8sState();
    var idx = state.k8s.subjects.findIndex(function (s) { return s.id === id; });
    if (idx === -1) return null;
    state.k8s.subjects[idx] = Object.assign({}, state.k8s.subjects[idx], {
      name: String(patch.name || state.k8s.subjects[idx].name).trim(),
      description: String(patch.description !== undefined ? patch.description : state.k8s.subjects[idx].description).trim()
    });
    commit();
    return state.k8s.subjects[idx];
  }

  function deleteStudySubject(id) {
    ensureK8sState();
    state.k8s.subjects = state.k8s.subjects.filter(function (s) { return s.id !== id; });
    state.k8s.customCards = state.k8s.customCards.filter(function (c) { return (c.subjectId || 'k8s') !== id; });
    commit();
  }

  function addCustomK8sCard(input) {
    ensureK8sState();
    var card = {
      id: 'k8s_custom_' + LWD.utils.uid('c'),
      subjectId: String(input.subjectId || 'k8s'),
      category: String(input.category || 'troubleshooting'),
      difficulty: String(input.difficulty || '自訂'),
      title: String(input.title || '').trim(),
      question: String(input.question || '').trim(),
      definition: String(input.definition || '').trim(),
      steps: Array.isArray(input.steps) ? input.steps : [],
      commands: Array.isArray(input.commands) ? input.commands : [],
      options: Array.isArray(input.options) ? input.options : [],
      answerIndex: 0
    };
    state.k8s.customCards.unshift(card);
    commit();
    return card;
  }

  function updateCustomK8sCard(id, patch) {
    ensureK8sState();
    var idx = state.k8s.customCards.findIndex(function (c) { return c.id === id; });
    if (idx === -1) return null;
    state.k8s.customCards[idx] = Object.assign({}, state.k8s.customCards[idx], patch, { id: id });
    commit();
    return state.k8s.customCards[idx];
  }

  function deleteCustomK8sCard(id) {
    ensureK8sState();
    state.k8s.customCards = state.k8s.customCards.filter(function (c) { return c.id !== id; });
    delete state.k8s.progress[id];
    delete state.k8s.mnemonics[id];
    commit();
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
      notes: s.notes,
      reminders: s.reminders,
      objectives: s.objectives,
      k8s: s.k8s || { progress: {}, mnemonics: {}, subjects: [], customCards: [] }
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
    addSubtask: addSubtask,
    toggleSubtask: toggleSubtask,
    deleteSubtask: deleteSubtask,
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
    addReminder: addReminder,
    updateReminder: updateReminder,
    deleteReminder: deleteReminder,
    advanceSubscriptionDate: advanceSubscriptionDate,
    getReminderMeta: getReminderMeta,
    getObjectiveProgress: getObjectiveProgress,
    addObjective: addObjective,
    updateObjective: updateObjective,
    deleteObjective: deleteObjective,
    updateKeyResultValue: updateKeyResultValue,
    recordK8sQuizResult: recordK8sQuizResult,
    setK8sCardMastery: setK8sCardMastery,
    setK8sMnemonic: setK8sMnemonic,
    addStudySubject: addStudySubject,
    updateStudySubject: updateStudySubject,
    deleteStudySubject: deleteStudySubject,
    addCustomK8sCard: addCustomK8sCard,
    updateCustomK8sCard: updateCustomK8sCard,
    deleteCustomK8sCard: deleteCustomK8sCard,
    exportPayload: exportPayload,
    replaceData: replaceData,
    clearAllData: clearAllData,
    loadSampleData: loadSampleData,
    normalizeData: normalizeData
  };
})(window);
