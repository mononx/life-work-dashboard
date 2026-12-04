/* ==========================================================================
   Markdown Weekly / Monthly Work Report Generator
   ========================================================================== */

(function (global) {
  'use strict';

  const LWD = (global.LWD = global.LWD || {});

  function inRange(dateStr, start, end) {
    if (!dateStr) return false;
    if (start && dateStr < start) return false;
    if (end && dateStr > end) return false;
    return true;
  }

  function extractDateFromIso(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 10);
    return LWD.utils.formatDateStr(d);
  }

  function indentLines(text, prefix) {
    return String(text || '')
      .split('\n')
      .map(function (line) {
        var trimmed = line.trim();
        if (!trimmed) return '';
        if (/^[-*•]\s+/.test(trimmed) || /^\d+\.\s+/.test(trimmed)) {
          return (prefix || '') + trimmed.replace(/^•\s+/, '- ');
        }
        return (prefix || '') + '- ' + trimmed;
      })
      .filter(Boolean)
      .join('\n');
  }

  function generateMarkdown(options) {
    var state = LWD.store.getState();
    var start = options.startDate || '';
    var end = options.endDate || '';
    var includeBrag = options.includeBrag !== false;
    var includeDaily = options.includeDaily !== false;
    var includeTasks = options.includeTasks !== false;
    var titlePrefix = options.title || '工作報告';

    var bragRecords = state.records
      .filter(function (r) { return r.mode === 'brag' && inRange(r.date, start, end); })
      .sort(function (a, b) { return a.date.localeCompare(b.date); });

    var dailyRecords = state.records
      .filter(function (r) { return r.mode === 'daily' && inRange(r.date, start, end); })
      .sort(function (a, b) { return a.date.localeCompare(b.date); });

    var completedWorkTasks = state.tasks
      .filter(function (t) {
        if (t.category !== 'work' || t.status !== 'done') return false;
        var doneDate = extractDateFromIso(t.completedAt || t.updatedAt);
        return inRange(doneDate, start, end);
      })
      .sort(function (a, b) {
        var da = extractDateFromIso(a.completedAt || a.updatedAt);
        var db = extractDateFromIso(b.completedAt || b.updatedAt);
        return da.localeCompare(db);
      });

    var lines = [];
    lines.push('# ' + titlePrefix + '（' + (start || '起') + ' ～ ' + (end || '迄') + '）');
    lines.push('');
    lines.push('> 產出時間：' + LWD.utils.todayStr() + '｜統計摘要：成果里程碑 ' + bragRecords.length + ' 項・每日日誌 ' + dailyRecords.length + ' 篇・已完成工作任務 ' + completedWorkTasks.length + ' 項');
    lines.push('');

    if (includeBrag) {
      lines.push('## 一、專案與成果里程碑（Brag Doc）');
      lines.push('');
      if (bragRecords.length === 0) {
        lines.push('_此區間尚無專案成果紀錄。_');
        lines.push('');
      } else {
        bragRecords.forEach(function (r, idx) {
          var tagStr = r.tags && r.tags.length ? ' `' + r.tags.join('` `') + '`' : '';
          lines.push('### ' + (idx + 1) + '. ' + r.title + '（' + r.date + '）' + tagStr);
          if (r.fields.context) {
            lines.push('- **背景與目標**：' + r.fields.context.replace(/\n+/g, ' '));
          }
          if (r.fields.deliverables) {
            lines.push('- **關鍵產出**：');
            lines.push(indentLines(r.fields.deliverables, '  '));
          }
          if (r.fields.impact) {
            lines.push('- **量化成果**：');
            lines.push(indentLines(r.fields.impact, '  '));
          }
          lines.push('');
        });
      }
    }

    if (includeTasks) {
      lines.push('## 二、已完成工作任務');
      lines.push('');
      if (completedWorkTasks.length === 0) {
        lines.push('_此區間尚無已完成的工作任務。_');
        lines.push('');
      } else {
        var prioLabel = { high: '高', medium: '中', low: '低' };
        completedWorkTasks.forEach(function (t) {
          var doneDate = extractDateFromIso(t.completedAt || t.updatedAt);
          var desc = t.description ? ' — ' + t.description.replace(/\n+/g, ' ') : '';
          lines.push('- [x] **' + t.title + '**（完成於 ' + doneDate + '｜優先級：' + (prioLabel[t.priority] || '中') + '）' + desc);
        });
        lines.push('');
      }
    }

    if (includeDaily) {
      lines.push('## 三、每日工作日誌彙整（Daily Log）');
      lines.push('');
      if (dailyRecords.length === 0) {
        lines.push('_此區間尚無每日工作日誌。_');
        lines.push('');
      } else {
        dailyRecords.forEach(function (r) {
          var wd = LWD.utils.getWeekdayZh(r.date);
          var tagStr = r.tags && r.tags.length ? ' `' + r.tags.join('` `') + '`' : '';
          lines.push('### ' + r.date + (wd ? '（週' + wd + '）' : '') + ' ' + r.title + tagStr);
          if (r.fields.done) {
            lines.push('**今日完成**');
            lines.push(indentLines(r.fields.done, ''));
          }
          if (r.fields.blockers) {
            lines.push('**問題與踩坑**');
            lines.push(indentLines(r.fields.blockers, ''));
          }
          if (r.fields.tomorrow) {
            lines.push('**後續待辦**');
            lines.push(indentLines(r.fields.tomorrow, ''));
          }
          lines.push('');
        });
      }
    }

    return {
      markdown: lines.join('\n').trim() + '\n',
      counts: {
        brag: bragRecords.length,
        daily: dailyRecords.length,
        tasks: completedWorkTasks.length
      }
    };
  }

  LWD.report = {
    generateMarkdown: generateMarkdown
  };
})(window);
