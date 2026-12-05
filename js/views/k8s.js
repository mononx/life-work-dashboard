/* ==========================================================================
   View: K8s Practice & Troubleshooting Trainer (K8s 實戰複習與排查測驗)
   Modes: Quiz (測驗) | Flashcard (閃卡) | Playbook & Custom Cards (排查手冊)
   ========================================================================== */

(function (global) {
  'use strict';

  const LWD = (global.LWD = global.LWD || {});

  var ui = {
    mode: 'quiz', // quiz | flashcard | playbook
    category: 'all',
    query: '',
    // Quiz session state
    quizQueue: [],
    quizIndex: 0,
    quizSelectedIdx: null, // index into shuffledOptions
    quizShuffledOptions: [], // [{ text, isCorrect }]
    quizCorrectCount: 0,
    quizWrongIds: [],
    quizFinished: false,
    quizScope: 'random10', // random10 | weak | all
    // Flashcard session state
    flashQueue: [],
    flashIndex: 0,
    flashFlipped: false,
    // Playbook expanded card IDs
    expandedIds: {}
  };

  function getAllCards() {
    var builtIn = Array.isArray(LWD.K8S_BANK) ? LWD.K8S_BANK : [];
    var custom = (LWD.store.getState().k8s && Array.isArray(LWD.store.getState().k8s.customCards))
      ? LWD.store.getState().k8s.customCards
      : [];
    return custom.concat(builtIn);
  }

  function getProgressMap() {
    var k8s = LWD.store.getState().k8s;
    return (k8s && k8s.progress) ? k8s.progress : {};
  }

  function getCardProgress(cardId) {
    var p = getProgressMap()[cardId];
    return p || { mastery: 'unseen', rightCount: 0, wrongCount: 0, lastReviewedAt: null };
  }

  function shuffle(arr) {
    var copy = arr.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function categoryLabel(catId) {
    var cats = LWD.K8S_CATEGORIES || [];
    var found = cats.find(function (c) { return c.id === catId; });
    return found ? found.label : catId;
  }

  function masteryBadge(mastery) {
    if (mastery === 'mastered') return '<span class="badge badge-green">已熟練</span>';
    if (mastery === 'learning') return '<span class="badge badge-amber">加強複習</span>';
    return '<span class="badge badge-neutral">未測驗</span>';
  }

  function prepareQuizOptions(card) {
    var opts = (card.options || []).map(function (text, idx) {
      return { text: text, isCorrect: idx === (card.answerIndex || 0) };
    });
    return shuffle(opts);
  }

  function startQuizSession(scopeOverride, specificIds) {
    var all = getAllCards().filter(function (c) {
      return Array.isArray(c.options) && c.options.length >= 2;
    });
    var pool = all.filter(function (c) {
      return ui.category === 'all' || c.category === ui.category;
    });
    var scope = scopeOverride || ui.quizScope;
    ui.quizScope = scope;

    var selected;
    if (Array.isArray(specificIds) && specificIds.length > 0) {
      selected = all.filter(function (c) { return specificIds.indexOf(c.id) >= 0; });
    } else if (scope === 'weak') {
      selected = pool.filter(function (c) {
        var pr = getCardProgress(c.id);
        return pr.mastery !== 'mastered' || pr.wrongCount > pr.rightCount;
      });
      if (selected.length === 0) selected = pool;
      selected = shuffle(selected);
    } else if (scope === 'all') {
      selected = shuffle(pool);
    } else {
      selected = shuffle(pool).slice(0, 10);
    }

    ui.quizQueue = selected.map(function (c) { return c.id; });
    ui.quizIndex = 0;
    ui.quizSelectedIdx = null;
    ui.quizCorrectCount = 0;
    ui.quizWrongIds = [];
    ui.quizFinished = false;
    ui.quizShuffledOptions = selected.length > 0 ? prepareQuizOptions(selected[0]) : [];
  }

  function startFlashSession() {
    var pool = getAllCards().filter(function (c) {
      return ui.category === 'all' || c.category === ui.category;
    });
    // Prioritize learning & unseen cards first, then mastered
    var weak = shuffle(pool.filter(function (c) { return getCardProgress(c.id).mastery === 'learning'; }));
    var unseen = shuffle(pool.filter(function (c) { return getCardProgress(c.id).mastery === 'unseen'; }));
    var mastered = shuffle(pool.filter(function (c) { return getCardProgress(c.id).mastery === 'mastered'; }));
    ui.flashQueue = weak.concat(unseen).concat(mastered).map(function (c) { return c.id; });
    ui.flashIndex = 0;
    ui.flashFlipped = false;
  }

  function renderRunbookDetailsHtml(card) {
    var u = LWD.utils;
    var steps = Array.isArray(card.steps) ? card.steps : [];
    var cmds = Array.isArray(card.commands) ? card.commands : [];

    return (
      '<div class="k8s-runbook">' +
        (card.definition
          ? '<div class="k8s-section-box">' +
              '<div class="k8s-section-label">核心定義與原理</div>' +
              '<p class="k8s-def-text">' + u.escapeHtml(card.definition) + '</p>' +
            '</div>'
          : '') +
        (steps.length > 0
          ? '<div class="k8s-section-box">' +
              '<div class="k8s-section-label">實際排查與處理步驟</div>' +
              '<ol class="k8s-steps-list">' +
                steps.map(function (st) {
                  return '<li>' + u.escapeHtml(st) + '</li>';
                }).join('') +
              '</ol>' +
            '</div>'
          : '') +
        (cmds.length > 0
          ? '<div class="k8s-section-box">' +
              '<div class="k8s-section-label">常用 kubectl 指令（點擊複製）</div>' +
              '<div class="k8s-cmd-list">' +
                cmds.map(function (cmd) {
                  return (
                    '<div class="k8s-cmd-row">' +
                      '<code class="k8s-cmd-code">' + u.escapeHtml(cmd) + '</code>' +
                      '<button type="button" class="icon-btn" data-copy-cmd="' + u.escapeHtml(cmd) + '" title="複製指令" aria-label="複製 kubectl 指令">' + u.icon('copy', 13) + '</button>' +
                    '</div>'
                  );
                }).join('') +
              '</div>' +
            '</div>'
          : '') +
      '</div>'
    );
  }

  function openCustomCardEditor(existing) {
    var u = LWD.utils;
    var isEdit = Boolean(existing);
    var c = existing || {
      category: 'troubleshooting',
      difficulty: '實戰',
      title: '',
      question: '',
      options: ['', '', '', ''],
      answerIndex: 0,
      definition: '',
      steps: [],
      commands: []
    };
    var opts = (c.options || []).slice(0, 4);
    while (opts.length < 4) opts.push('');

    LWD.modals.open({
      title: isEdit ? '編輯自訂 K8s 知識卡' : '新增自訂 K8s 知識／排查題目',
      large: true,
      bodyHtml:
        '<form id="k8s-card-form">' +
          '<div class="form-row-3" style="margin-bottom:14px;">' +
            '<div class="form-group" style="margin:0;grid-column:span 2;">' +
              '<label class="form-label" for="kf-title">主題／事故名稱 *</label>' +
              '<input type="text" class="input" id="kf-title" required placeholder="例如：Istio Sidecar 注入失敗排查" value="' + u.escapeHtml(c.title) + '">' +
            '</div>' +
            '<div class="form-group" style="margin:0;">' +
              '<label class="form-label" for="kf-cat">分類</label>' +
              '<select class="select" id="kf-cat">' +
                '<option value="troubleshooting" ' + (c.category === 'troubleshooting' ? 'selected' : '') + '>故障排查實戰</option>' +
                '<option value="core" ' + (c.category === 'core' ? 'selected' : '') + '>核心架構與定義</option>' +
                '<option value="networking" ' + (c.category === 'networking' ? 'selected' : '') + '>網路與流量</option>' +
                '<option value="storage_rbac" ' + (c.category === 'storage_rbac' ? 'selected' : '') + '>儲存與安全 RBAC</option>' +
              '</select>' +
            '</div>' +
          '</div>' +
          '<div class="form-group">' +
            '<label class="form-label" for="kf-question">考題題目（測驗與閃卡正面）*</label>' +
            '<textarea class="textarea" id="kf-question" required style="min-height:60px;" placeholder="輸入你想考自己的情境問題或觀念題...">' + u.escapeHtml(c.question) + '</textarea>' +
          '</div>' +
          '<div class="form-group">' +
            '<label class="form-label" for="kf-def">核心定義與解析 *</label>' +
            '<textarea class="textarea" id="kf-def" required style="min-height:70px;" placeholder="簡明扼要的核心原理或根因說明...">' + u.escapeHtml(c.definition) + '</textarea>' +
          '</div>' +
          '<div class="form-group">' +
            '<label class="form-label" for="kf-steps">實際排查步驟（每行一步）</label>' +
            '<textarea class="textarea" id="kf-steps" style="min-height:85px;" placeholder="第一步：kubectl describe ...&#10;第二步：檢查日誌 ...">' + u.escapeHtml((c.steps || []).join('\n')) + '</textarea>' +
          '</div>' +
          '<div class="form-group">' +
            '<label class="form-label" for="kf-cmds">常用 kubectl 指令（每行一條）</label>' +
            '<textarea class="textarea mono" id="kf-cmds" style="min-height:60px;font-size:12.5px;" placeholder="kubectl describe pod <pod> -n <ns>">' + u.escapeHtml((c.commands || []).join('\n')) + '</textarea>' +
          '</div>' +
          '<div class="sync-section" style="margin-top:10px;margin-bottom:0;">' +
            '<div class="sync-section-title" style="margin-bottom:6px;"><span>選擇題選項（選填：填寫至少 2 項即可加入隨堂測驗）</span></div>' +
            '<div class="form-group" style="margin-bottom:8px;">' +
              '<input type="text" class="input" id="kf-opt-0" placeholder="選項 1（請填入「正確答案」）" value="' + u.escapeHtml(opts[0]) + '">' +
            '</div>' +
            '<div class="form-group" style="margin-bottom:8px;">' +
              '<input type="text" class="input" id="kf-opt-1" placeholder="選項 2（干擾選項）" value="' + u.escapeHtml(opts[1]) + '">' +
            '</div>' +
            '<div class="form-row">' +
              '<input type="text" class="input" id="kf-opt-2" placeholder="選項 3（干擾選項，選填）" value="' + u.escapeHtml(opts[2]) + '">' +
              '<input type="text" class="input" id="kf-opt-3" placeholder="選項 4（干擾選項，選填）" value="' + u.escapeHtml(opts[3]) + '">' +
            '</div>' +
          '</div>' +
        '</form>',
      footerHtml:
        '<button type="button" class="btn btn-secondary" data-modal-close>取消</button>' +
        '<button type="submit" form="k8s-card-form" class="btn btn-primary">' + (isEdit ? '儲存變更' : '建立知識卡') + '</button>',
      onMount: function (root) {
        root.querySelector('#k8s-card-form').addEventListener('submit', function (e) {
          e.preventDefault();
          var title = root.querySelector('#kf-title').value.trim();
          var question = root.querySelector('#kf-question').value.trim();
          var definition = root.querySelector('#kf-def').value.trim();
          if (!title || !question || !definition) return;

          var rawOpts = [0, 1, 2, 3].map(function (i) {
            return root.querySelector('#kf-opt-' + i).value.trim();
          }).filter(Boolean);

          var steps = root.querySelector('#kf-steps').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
          var commands = root.querySelector('#kf-cmds').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);

          var payload = {
            category: root.querySelector('#kf-cat').value,
            difficulty: '自訂',
            title: title,
            question: question,
            definition: definition,
            steps: steps,
            commands: commands,
            options: rawOpts.length >= 2 ? rawOpts : [],
            answerIndex: 0
          };

          if (isEdit) {
            LWD.store.updateCustomK8sCard(existing.id, payload);
            u.toast('已更新自訂 K8s 知識卡', 'success');
          } else {
            LWD.store.addCustomK8sCard(payload);
            u.toast('已新增自訂 K8s 知識卡', 'success');
          }
          LWD.modals.close();
        });
      }
    });
  }

  function renderQuizModeHtml(allCards) {
    var u = LWD.utils;
    if (ui.quizQueue.length === 0) {
      return (
        '<div class="surface-panel"><div class="empty-state">' +
          '<div class="empty-state-icon">' + u.icon('terminal', 18) + '</div>' +
          '<p class="empty-state-title">此篩選條件下尚無可測驗題目</p>' +
          '<button type="button" class="btn btn-primary btn-sm" id="k8s-restart-quiz">重新開始測驗</button>' +
        '</div></div>'
      );
    }

    if (ui.quizFinished) {
      var total = ui.quizQueue.length;
      var acc = total > 0 ? Math.round((ui.quizCorrectCount / total) * 100) : 0;
      return (
        '<section class="surface-panel k8s-finish-card">' +
          '<div class="k8s-finish-score tabular">' + ui.quizCorrectCount + ' / ' + total + '</div>' +
          '<h2 class="k8s-finish-title">本輪測驗完成・正確率 ' + acc + '%</h2>' +
          '<p class="page-subtitle" style="margin-bottom:18px;">' +
            (acc >= 85 ? '非常紮實！這批 K8s 觀念與排查步驟已經掌握得很好。' :
              acc >= 60 ? '表現不錯！建議把答錯的題目點進去重練一次加深肌肉記憶。' :
              '剛好抓出知識盲區！點擊下方「專攻本輪錯題」複習排查步驟最有效。') +
          '</p>' +
          '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">' +
            (ui.quizWrongIds.length > 0
              ? '<button type="button" class="btn btn-primary" id="k8s-retry-wrong">' + u.icon('repeat', 14) + ' 只重練本輪錯題（' + ui.quizWrongIds.length + ' 題）</button>'
              : '') +
            '<button type="button" class="btn ' + (ui.quizWrongIds.length > 0 ? 'btn-secondary' : 'btn-primary') + '" id="k8s-restart-quiz">再來一輪測驗</button>' +
            '<button type="button" class="btn btn-ghost" data-k8s-mode="playbook">檢視完整排查手冊</button>' +
          '</div>' +
        '</section>'
      );
    }

    var cardId = ui.quizQueue[ui.quizIndex];
    var card = allCards.find(function (c) { return c.id === cardId; });
    if (!card) {
      startQuizSession();
      return renderQuizModeHtml(allCards);
    }

    var pr = getCardProgress(card.id);
    var answered = ui.quizSelectedIdx !== null;
    var letters = ['A', 'B', 'C', 'D'];
    var pct = Math.round(((ui.quizIndex + (answered ? 1 : 0)) / ui.quizQueue.length) * 100);

    return (
      '<section class="surface-panel k8s-quiz-card">' +
        '<div class="k8s-quiz-topbar">' +
          '<div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">' +
            '<span class="badge badge-blue">' + u.escapeHtml(categoryLabel(card.category)) + '</span>' +
            '<span class="badge badge-neutral">' + u.escapeHtml(card.difficulty || '實戰') + '</span>' +
            masteryBadge(pr.mastery) +
          '</div>' +
          '<span class="mono" style="font-size:12px;color:var(--text-tertiary);">第 ' + (ui.quizIndex + 1) + ' / ' + ui.quizQueue.length + ' 題・答對 ' + ui.quizCorrectCount + '</span>' +
        '</div>' +
        '<div class="okr-progress-track" style="margin:0;border-radius:0;border-left:none;border-right:none;height:4px;">' +
          '<div class="okr-progress-fill" style="width:' + pct + '%;"></div>' +
        '</div>' +
        '<div class="k8s-quiz-body">' +
          '<div class="k8s-topic-kicker">' + u.escapeHtml(card.title) + '</div>' +
          '<h2 class="k8s-question-text">' + u.escapeHtml(card.question) + '</h2>' +

          '<div class="k8s-options">' +
            ui.quizShuffledOptions.map(function (opt, idx) {
              var cls = 'k8s-option-btn';
              if (answered) {
                if (opt.isCorrect) cls += ' is-correct';
                else if (idx === ui.quizSelectedIdx && !opt.isCorrect) cls += ' is-wrong';
                else cls += ' is-dim';
              }
              return (
                '<button type="button" class="' + cls + '" data-quiz-pick="' + idx + '" ' + (answered ? 'disabled' : '') + '>' +
                  '<span class="k8s-option-letter">' + letters[idx] + '</span>' +
                  '<span class="k8s-option-text">' + u.escapeHtml(opt.text) + '</span>' +
                '</button>'
              );
            }).join('') +
          '</div>' +

          (answered
            ? '<div class="k8s-answer-reveal">' +
                '<div class="k8s-verdict ' + (ui.quizShuffledOptions[ui.quizSelectedIdx].isCorrect ? 'verdict-ok' : 'verdict-no') + '">' +
                  (ui.quizShuffledOptions[ui.quizSelectedIdx].isCorrect
                    ? u.icon('check-circle', 16) + ' 回答正確！以下是標準定義與實戰排查步驟：'
                    : u.icon('x', 16) + ' 答錯了，已自動加入「加強複習」清單！請檢視正解與排查步驟：') +
                '</div>' +
                renderRunbookDetailsHtml(card) +
                '<div class="k8s-quiz-next-bar">' +
                  '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                    '<button type="button" class="btn btn-secondary btn-sm" data-set-mastery="' + u.escapeHtml(card.id) + '" data-mastery-val="learning">標記加強複習</button>' +
                    '<button type="button" class="btn btn-secondary btn-sm" data-set-mastery="' + u.escapeHtml(card.id) + '" data-mastery-val="mastered">標記已熟練</button>' +
                  '</div>' +
                  '<button type="button" class="btn btn-primary" id="k8s-quiz-next">' +
                    (ui.quizIndex + 1 < ui.quizQueue.length ? '下一題 ' + u.icon('arrow-right', 14) : '檢視測驗成績') +
                  '</button>' +
                '</div>' +
              '</div>'
            : '') +
        '</div>' +
      '</section>'
    );
  }

  function renderFlashcardModeHtml(allCards) {
    var u = LWD.utils;
    if (ui.flashQueue.length === 0) {
      return (
        '<div class="surface-panel"><div class="empty-state">' +
          '<p class="empty-state-title">此分類下暫無閃卡</p>' +
        '</div></div>'
      );
    }

    var cardId = ui.flashQueue[ui.flashIndex % ui.flashQueue.length];
    var card = allCards.find(function (c) { return c.id === cardId; });
    if (!card) {
      startFlashSession();
      return renderFlashcardModeHtml(allCards);
    }
    var pr = getCardProgress(card.id);

    return (
      '<section class="surface-panel k8s-flash-card">' +
        '<div class="k8s-quiz-topbar">' +
          '<div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">' +
            '<span class="badge badge-blue">' + u.escapeHtml(categoryLabel(card.category)) + '</span>' +
            '<span class="badge badge-neutral">' + u.escapeHtml(card.difficulty || '實戰') + '</span>' +
            masteryBadge(pr.mastery) +
          '</div>' +
          '<span class="mono" style="font-size:12px;color:var(--text-tertiary);">閃卡 ' + (ui.flashIndex + 1) + ' / ' + ui.flashQueue.length + '</span>' +
        '</div>' +

        '<div class="k8s-flash-body">' +
          '<div class="k8s-topic-kicker">' + u.escapeHtml(card.title) + '</div>' +
          '<h2 class="k8s-question-text" style="margin-bottom:16px;">' + u.escapeHtml(card.question) + '</h2>' +

          (!ui.flashFlipped
            ? '<div class="k8s-flash-prompt">' +
                '<p style="margin:0 0 12px;color:var(--text-tertiary);font-size:13px;">先在腦中回想：它的核心定義是什麼？線上遇到時第 1～3 步該下什麼 kubectl 指令？</p>' +
                '<button type="button" class="btn btn-primary" id="k8s-flip-btn">翻面查看定義與排查步驟</button>' +
              '</div>'
            : '<div class="k8s-answer-reveal">' +
                renderRunbookDetailsHtml(card) +
                '<div class="k8s-rate-bar">' +
                  '<span class="form-hint">自我評估掌握程度（自動記錄並同步）：</span>' +
                  '<div class="k8s-rate-btns">' +
                    '<button type="button" class="btn btn-danger btn-sm" data-flash-rate="learning" data-card-id="' + u.escapeHtml(card.id) + '">不熟（再練）</button>' +
                    '<button type="button" class="btn btn-secondary btn-sm" data-flash-rate="learning" data-card-id="' + u.escapeHtml(card.id) + '">有點印象</button>' +
                    '<button type="button" class="btn btn-primary btn-sm" data-flash-rate="mastered" data-card-id="' + u.escapeHtml(card.id) + '">' + u.icon('check', 14) + ' 已熟練</button>' +
                  '</div>' +
                '</div>' +
              '</div>') +
        '</div>' +

        '<div class="k8s-flash-nav">' +
          '<button type="button" class="btn btn-ghost btn-sm" id="k8s-flash-prev">' + u.icon('chevron-left', 14) + ' 上一張</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="k8s-flash-shuffle">' + u.icon('repeat', 13) + ' 重新洗牌</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="k8s-flash-next">下一張 ' + u.icon('chevron-right', 14) + '</button>' +
        '</div>' +
      '</section>'
    );
  }

  function renderPlaybookModeHtml(allCards) {
    var u = LWD.utils;
    var q = ui.query.trim().toLowerCase();
    var list = allCards.filter(function (c) {
      if (ui.category !== 'all' && c.category !== ui.category) return false;
      if (q) {
        var hay = [c.title, c.question, c.definition, (c.steps || []).join(' '), (c.commands || []).join(' ')].join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    if (list.length === 0) {
      return (
        '<div class="surface-panel"><div class="empty-state">' +
          '<p class="empty-state-title">找不到符合關鍵字的 K8s 知識或排查手冊</p>' +
        '</div></div>'
      );
    }

    return (
      '<div class="k8s-playbook-list">' +
      list.map(function (c) {
        var pr = getCardProgress(c.id);
        var isOpen = Boolean(ui.expandedIds[c.id]);
        var isCustom = c.id.indexOf('k8s_custom_') === 0;
        return (
          '<article class="k8s-playbook-item">' +
            '<div class="k8s-playbook-head" data-pb-toggle="' + u.escapeHtml(c.id) + '" role="button" tabindex="0" aria-expanded="' + (isOpen ? 'true' : 'false') + '">' +
              '<div style="min-width:0;flex:1;">' +
                '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">' +
                  '<span class="badge badge-blue">' + u.escapeHtml(categoryLabel(c.category)) + '</span>' +
                  '<span class="badge badge-neutral">' + u.escapeHtml(c.difficulty || '實戰') + '</span>' +
                  masteryBadge(pr.mastery) +
                '</div>' +
                '<h3 class="k8s-playbook-title">' + u.escapeHtml(c.title) + '</h3>' +
                '<p class="k8s-playbook-sub">' + u.escapeHtml(c.question) + '</p>' +
              '</div>' +
              '<span class="subtask-chevron ' + (isOpen ? 'open' : '') + '">' + u.icon('chevron-down', 16) + '</span>' +
            '</div>' +
            (isOpen
              ? '<div class="k8s-playbook-body">' +
                  renderRunbookDetailsHtml(c) +
                  '<div class="k8s-playbook-actions">' +
                    '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                      '<button type="button" class="btn btn-secondary btn-sm" data-set-mastery="' + u.escapeHtml(c.id) + '" data-mastery-val="learning">標記加強複習</button>' +
                      '<button type="button" class="btn btn-secondary btn-sm" data-set-mastery="' + u.escapeHtml(c.id) + '" data-mastery-val="mastered">標記已熟練</button>' +
                    '</div>' +
                    (isCustom
                      ? '<div style="display:flex;gap:4px;">' +
                          '<button type="button" class="icon-btn" data-edit-k8s="' + u.escapeHtml(c.id) + '" title="編輯自訂卡片" aria-label="編輯卡片">' + u.icon('edit', 14) + '</button>' +
                          '<button type="button" class="icon-btn danger" data-del-k8s="' + u.escapeHtml(c.id) + '" title="刪除自訂卡片" aria-label="刪除卡片">' + u.icon('trash', 14) + '</button>' +
                        '</div>'
                      : '') +
                  '</div>' +
                '</div>'
              : '') +
          '</article>'
        );
      }).join('') +
      '</div>'
    );
  }

  function render(container) {
    var u = LWD.utils;
    var allCards = getAllCards();
    var prog = getProgressMap();

    var masteredCount = allCards.filter(function (c) { return prog[c.id] && prog[c.id].mastery === 'mastered'; }).length;
    var learningCount = allCards.filter(function (c) { return prog[c.id] && prog[c.id].mastery === 'learning'; }).length;
    var troubleshootingCount = allCards.filter(function (c) { return c.category === 'troubleshooting'; }).length;
    var masteryPct = allCards.length > 0 ? Math.round((masteredCount / allCards.length) * 100) : 0;

    if (ui.mode === 'quiz' && ui.quizQueue.length === 0) startQuizSession();
    if (ui.mode === 'flashcard' && ui.flashQueue.length === 0) startFlashSession();

    container.innerHTML =
      '<div class="page-header">' +
        '<div class="page-title-group">' +
          '<h1 class="page-title">K8s 實戰複習與排查</h1>' +
          '<p class="page-subtitle">隨時考自己 Kubernetes 核心定義、架構差異與線上故障排查 SOP，搭車離線也能刷題。</p>' +
        '</div>' +
        '<div class="page-actions">' +
          '<button type="button" class="btn btn-primary" id="k8s-add-custom-btn">' + u.icon('plus', 15) + ' 新增自訂題目</button>' +
        '</div>' +
      '</div>' +

      '<section class="habit-summary-row" aria-label="K8s 複習進度摘要">' +
        '<div class="habit-stat-box">' +
          '<div class="metric-label"><span>總掌握進度</span>' + u.icon('terminal', 14) + '</div>' +
          '<div class="metric-value" style="margin-top:6px;">' + masteredCount + '<span style="font-size:15px;font-weight:500;color:var(--text-tertiary);"> / ' + allCards.length + ' (' + masteryPct + '%)</span></div>' +
        '</div>' +
        '<div class="habit-stat-box">' +
          '<div class="metric-label"><span>待加強／錯題</span></div>' +
          '<div class="metric-value" style="margin-top:6px;' + (learningCount > 0 ? 'color:var(--accent-amber);' : '') + '">' + learningCount + ' <span style="font-size:13px;font-weight:500;color:var(--text-tertiary);">題</span></div>' +
        '</div>' +
        '<div class="habit-stat-box">' +
          '<div class="metric-label"><span>實戰排查 SOP</span></div>' +
          '<div class="metric-value" style="margin-top:6px;">' + troubleshootingCount + ' <span style="font-size:13px;font-weight:500;color:var(--text-tertiary);">個場景</span></div>' +
        '</div>' +
        '<div class="habit-stat-box">' +
          '<div class="metric-label"><span>核心觀念題庫</span></div>' +
          '<div class="metric-value" style="margin-top:6px;">' + (allCards.length - troubleshootingCount) + ' <span style="font-size:13px;font-weight:500;color:var(--text-tertiary);">個定義</span></div>' +
        '</div>' +
      '</section>' +

      '<div class="toolbar" style="justify-content:space-between;">' +
        '<div class="segmented" role="group" aria-label="練習模式">' +
          '<button type="button" class="segmented-btn ' + (ui.mode === 'quiz' ? 'active' : '') + '" data-k8s-mode="quiz">隨堂測驗</button>' +
          '<button type="button" class="segmented-btn ' + (ui.mode === 'flashcard' ? 'active' : '') + '" data-k8s-mode="flashcard">閃卡記憶</button>' +
          '<button type="button" class="segmented-btn ' + (ui.mode === 'playbook' ? 'active' : '') + '" data-k8s-mode="playbook">排查手冊 (' + allCards.length + ')</button>' +
        '</div>' +

        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;flex:1;justify-content:flex-end;">' +
          '<select class="select" id="k8s-cat-filter" style="width:auto;" aria-label="分類篩選">' +
            (LWD.K8S_CATEGORIES || []).map(function (cat) {
              return '<option value="' + cat.id + '" ' + (ui.category === cat.id ? 'selected' : '') + '>' + u.escapeHtml(cat.label) + '</option>';
            }).join('') +
          '</select>' +
          (ui.mode === 'quiz'
            ? '<select class="select" id="k8s-quiz-scope" style="width:auto;" aria-label="出題範圍">' +
                '<option value="random10" ' + (ui.quizScope === 'random10' ? 'selected' : '') + '>隨機 10 題</option>' +
                '<option value="weak" ' + (ui.quizScope === 'weak' ? 'selected' : '') + '>專攻不熟與錯題</option>' +
                '<option value="all" ' + (ui.quizScope === 'all' ? 'selected' : '') + '>全部題目</option>' +
              '</select>' +
              '<button type="button" class="btn btn-secondary btn-sm" id="k8s-new-round">' + u.icon('repeat', 13) + ' 重新抽題</button>'
            : '') +
          (ui.mode === 'playbook'
            ? '<div class="search-box" style="max-width:300px;">' +
                '<span class="search-box-icon">' + u.icon('search', 15) + '</span>' +
                '<input type="search" class="input" id="k8s-search" placeholder="搜尋錯誤如 OOMKilled / DNS / RBAC..." value="' + u.escapeHtml(ui.query) + '">' +
              '</div>'
            : '') +
        '</div>' +
      '</div>' +

      '<div id="k8s-stage">' +
        (ui.mode === 'quiz' ? renderQuizModeHtml(allCards) :
          ui.mode === 'flashcard' ? renderFlashcardModeHtml(allCards) :
          renderPlaybookModeHtml(allCards)) +
      '</div>';

    // Bind global toolbar events
    container.querySelector('#k8s-add-custom-btn').addEventListener('click', function () {
      openCustomCardEditor(null);
    });

    container.querySelectorAll('[data-k8s-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = btn.getAttribute('data-k8s-mode');
        if (next === ui.mode) return;
        ui.mode = next;
        if (ui.mode === 'quiz' && ui.quizQueue.length === 0) startQuizSession();
        if (ui.mode === 'flashcard' && ui.flashQueue.length === 0) startFlashSession();
        render(container);
      });
    });

    container.querySelector('#k8s-cat-filter').addEventListener('change', function (e) {
      ui.category = e.target.value;
      if (ui.mode === 'quiz') startQuizSession();
      if (ui.mode === 'flashcard') startFlashSession();
      render(container);
    });

    var scopeSel = container.querySelector('#k8s-quiz-scope');
    if (scopeSel) {
      scopeSel.addEventListener('change', function (e) {
        startQuizSession(e.target.value);
        render(container);
      });
    }

    var newRoundBtn = container.querySelector('#k8s-new-round');
    if (newRoundBtn) {
      newRoundBtn.addEventListener('click', function () {
        startQuizSession();
        render(container);
      });
    }

    var searchInput = container.querySelector('#k8s-search');
    if (searchInput) {
      searchInput.addEventListener('input', function (e) {
        ui.query = e.target.value;
        var stage = container.querySelector('#k8s-stage');
        stage.innerHTML = renderPlaybookModeHtml(getAllCards());
        bindStageEvents(stage, container);
      });
    }

    bindStageEvents(container.querySelector('#k8s-stage'), container);
  }

  function bindStageEvents(stage, container) {
    var u = LWD.utils;
    var store = LWD.store;

    // Copy kubectl commands
    stage.querySelectorAll('[data-copy-cmd]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var cmd = btn.getAttribute('data-copy-cmd');
        u.copyToClipboard(cmd).then(function () {
          u.toast('已複製 kubectl 指令', 'success');
        });
      });
    });

    // Quiz option selection
    stage.querySelectorAll('[data-quiz-pick]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (ui.quizSelectedIdx !== null) return;
        var idx = parseInt(btn.getAttribute('data-quiz-pick'), 10);
        ui.quizSelectedIdx = idx;
        var cardId = ui.quizQueue[ui.quizIndex];
        var isCorrect = ui.quizShuffledOptions[idx] && ui.quizShuffledOptions[idx].isCorrect;
        if (isCorrect) {
          ui.quizCorrectCount += 1;
        } else {
          ui.quizWrongIds.push(cardId);
        }
        store.recordK8sQuizResult(cardId, isCorrect);
      });
    });

    var nextQuizBtn = stage.querySelector('#k8s-quiz-next');
    if (nextQuizBtn) {
      nextQuizBtn.addEventListener('click', function () {
        if (ui.quizIndex + 1 < ui.quizQueue.length) {
          ui.quizIndex += 1;
          ui.quizSelectedIdx = null;
          var nextCard = getAllCards().find(function (c) { return c.id === ui.quizQueue[ui.quizIndex]; });
          ui.quizShuffledOptions = nextCard ? prepareQuizOptions(nextCard) : [];
        } else {
          ui.quizFinished = true;
        }
        render(container);
      });
    }

    var restartBtn = stage.querySelector('#k8s-restart-quiz');
    if (restartBtn) {
      restartBtn.addEventListener('click', function () {
        startQuizSession();
        render(container);
      });
    }

    var retryWrongBtn = stage.querySelector('#k8s-retry-wrong');
    if (retryWrongBtn) {
      retryWrongBtn.addEventListener('click', function () {
        var wrongs = ui.quizWrongIds.slice();
        startQuizSession(ui.quizScope, wrongs);
        render(container);
      });
    }

    // Flashcard controls
    var flipBtn = stage.querySelector('#k8s-flip-btn');
    if (flipBtn) {
      flipBtn.addEventListener('click', function () {
        ui.flashFlipped = true;
        render(container);
      });
    }

    stage.querySelectorAll('[data-flash-rate]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cardId = btn.getAttribute('data-card-id');
        var val = btn.getAttribute('data-flash-rate');
        ui.flashFlipped = false;
        ui.flashIndex = (ui.flashIndex + 1) % Math.max(ui.flashQueue.length, 1);
        store.setK8sCardMastery(cardId, val);
      });
    });

    var fPrev = stage.querySelector('#k8s-flash-prev');
    if (fPrev) {
      fPrev.addEventListener('click', function () {
        ui.flashFlipped = false;
        ui.flashIndex = (ui.flashIndex - 1 + ui.flashQueue.length) % ui.flashQueue.length;
        render(container);
      });
    }
    var fNext = stage.querySelector('#k8s-flash-next');
    if (fNext) {
      fNext.addEventListener('click', function () {
        ui.flashFlipped = false;
        ui.flashIndex = (ui.flashIndex + 1) % ui.flashQueue.length;
        render(container);
      });
    }
    var fShuffle = stage.querySelector('#k8s-flash-shuffle');
    if (fShuffle) {
      fShuffle.addEventListener('click', function () {
        startFlashSession();
        u.toast('已重新洗牌閃卡', 'info');
        render(container);
      });
    }

    // Playbook accordion toggle
    stage.querySelectorAll('[data-pb-toggle]').forEach(function (head) {
      var toggle = function () {
        var id = head.getAttribute('data-pb-toggle');
        ui.expandedIds[id] = !ui.expandedIds[id];
        stage.innerHTML = renderPlaybookModeHtml(getAllCards());
        bindStageEvents(stage, container);
      };
      head.addEventListener('click', toggle);
      head.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggle();
        }
      });
    });

    // Manual mastery tagging
    stage.querySelectorAll('[data-set-mastery]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-set-mastery');
        var val = btn.getAttribute('data-mastery-val');
        store.setK8sCardMastery(id, val);
        u.toast(val === 'mastered' ? '已標記為「已熟練」' : '已加入「加強複習」', 'success');
      });
    });

    // Edit / delete custom K8s cards
    stage.querySelectorAll('[data-edit-k8s]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-edit-k8s');
        var target = getAllCards().find(function (c) { return c.id === id; });
        if (target) openCustomCardEditor(target);
      });
    });

    stage.querySelectorAll('[data-del-k8s]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var id = btn.getAttribute('data-del-k8s');
        var ok = await LWD.modals.confirm({
          title: '刪除自訂 K8s 知識卡',
          message: '確定要刪除這張自訂卡片嗎？',
          confirmText: '刪除',
          danger: true
        });
        if (ok) {
          store.deleteCustomK8sCard(id);
          u.toast('已刪除自訂 K8s 知識卡', 'info');
        }
      });
    });
  }

  function focusCardInPlaybook(cardId) {
    ui.mode = 'playbook';
    ui.category = 'all';
    ui.query = '';
    ui.expandedIds[cardId] = true;
    LWD.app.navigate('k8s');
  }

  LWD.views = LWD.views || {};
  LWD.views.k8s = {
    render: render,
    openEditor: openCustomCardEditor,
    focusCardInPlaybook: focusCardInPlaybook,
    getAllCards: getAllCards
  };
})(window);
