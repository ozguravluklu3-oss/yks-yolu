/* Small, local-first study helpers. They only read the existing YKS records. */
(() => {
  'use strict';
  const day = () => globalThis.YKS?.day?.() || new Date().toISOString().slice(0, 10);
  const examOf = (record) => globalThis.YKS?.recordExam?.(record) || record.exam || 'yks';
  const net = (record) => globalThis.YKS?.net ? globalThis.YKS.net(record) : record.correct - record.wrong / 4;
  const scoped = (state, collection) => (state[collection] || []).filter(record => examOf(record) === state.profile.exam);

  function reviewQueue(state) {
    const today = day();
    const notes = scoped(state, 'notes').filter(note => !note.done && note.review <= today)
      .sort((a, b) => a.review.localeCompare(b.review));
    const topics = (state.topics || []).filter(topic => topic.status !== 2 && globalThis.YKS.inField(topic.subject, state.profile.field, state.profile.exam))
      .sort((a, b) => a.status - b.status).slice(0, 12);
    return { notes, topics, total: notes.length + topics.length };
  }

  function analysis(state) {
    const rows = new Map();
    const add = (subject, correct, wrong, blank, type) => {
      if (!subject) return;
      const row = rows.get(subject) || { subject, correct: 0, wrong: 0, blank: 0, type: type || 'TYT' };
      row.correct += Number(correct) || 0; row.wrong += Number(wrong) || 0; row.blank += Number(blank) || 0;
      if (type) row.type = type;
      rows.set(subject, row);
    };
    for (const record of scoped(state, 'questions')) add(record.subject, record.correct, record.wrong, record.blank, record.type || 'TYT');
    for (const record of scoped(state, 'exams')) {
      if (Array.isArray(record.sections)) for (const section of record.sections) add(section.subject, section.correct, section.wrong, section.blank, record.type);
      else add(record.type, record.correct, record.wrong, record.blank, record.type);
    }
    return [...rows.values()].map(row => ({ ...row, total: row.correct + row.wrong + row.blank, net: net({ ...row, type: row.type }) }))
      .sort((a, b) => (b.wrong / Math.max(1, b.total)) - (a.wrong / Math.max(1, a.total)));
  }

  function badges(state) {
    const tasks = state.tasks || [], exams = state.exams || [], questions = state.questions || [], sessions = state.sessions || [];
    const dates = new Set(sessions.map(s => s.date));
    const streak = [...dates].sort().reduce((best, date) => {
      let count = 1, cursor = date;
      while (dates.has(globalThis.YKS.shift(cursor, -1))) { count++; cursor = globalThis.YKS.shift(cursor, -1); }
      return Math.max(best, count);
    }, 0);
    const checks = [
      ['first-step', 'İlk adım', 'İlk görevini tamamladın.', tasks.some(t => t.done)],
      ['steady-week', '7 günlük ritim', 'Arka arkaya 7 gün çalıştın.', streak >= 7],
      ['question-100', '100 soru', 'Toplam 100 soru çözdün.', questions.reduce((n, q) => n + q.correct + q.wrong, 0) >= 100],
      ['exam-5', 'Deneme ustası', '5 deneme kaydettin.', exams.length >= 5],
      ['topic-10', 'Konu avcısı', '10 konuyu tamamladın.', (state.topics || []).filter(t => t.status === 2).length >= 10],
      ['review-5', 'Yanlışlardan güç', '5 yanlışını tekrar ettin.', (state.notes || []).filter(n => n.done).length >= 5]
    ];
    return { checks, earned: checks.filter(x => x[3]).length, streak };
  }

  function countdown(date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return null;
    const target = new Date(date + 'T00:00:00+03:00').getTime();
    const left = Math.ceil((target - Date.now()) / 86400000);
    return { date, days: Math.max(0, left) };
  }

  globalThis.YKSEnhancements = { reviewQueue, analysis, badges, countdown, scoped };
})();
