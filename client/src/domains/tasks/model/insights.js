import { daysFromToday, isOverdue, isPending, isoDate } from "./schedule.js";
import { shiftDate } from "./recurrence.js";
import { buildHabits, isHabit } from "./habits.js";

// Estatísticas dos quadrantes Foco agora, Atividade e Temas do Desempenho.
// Tudo sai do que já existe nas tarefas (prazo, conclusão, prioridade, tipo e
// ocorrências dos hábitos). Não há data de conclusão gravada: uma pontual conta
// no dia do prazo; um hábito, no dia da ocorrência.

const rate = (done, total) => total ? Math.round(done / total * 100) : null;
const typeKey = task => task.type_id ?? `category:${task.category}`;

// Foco agora: pontuais que ainda pedem ação, das atrasadas às próximas.
export function buildFocus(records, now, horizon = 7) {
  const today = isoDate(now);
  const limit = shiftDate(today, horizon);
  const pending = records.filter(task => !isHabit(task) && isPending(task, now));
  const items = pending.filter(task => !task.due || task.due <= limit).map(task => {
    const overdue = isOverdue(task, now);
    const days = task.due ? daysFromToday(task.due, now) : null;
    return {
      id: task.id, title: task.title, type: task.category, color: task.category_color || "#64748b", icon: task.category_icon || null,
      priority: Number(task.priority) || 2, due: task.due || null, due_time: task.due_time || null, days, overdue,
      group: overdue ? "overdue" : days === 0 ? "today" : days === null ? "undated" : "soon",
    };
  });
  const order = { overdue: 0, today: 1, soon: 2, undated: 3 };
  items.sort((a, b) => order[a.group] - order[b.group]
    || (a.group === "overdue" ? a.days - b.days : 0)
    || a.priority - b.priority
    || (a.days ?? 99) - (b.days ?? 99)
    || (a.due_time || "99").localeCompare(b.due_time || "99")
    || a.title.localeCompare(b.title, "pt-BR"));
  const count = group => items.filter(item => item.group === group).length;
  return {
    items,
    overdue: count("overdue"),
    today: count("today"),
    soon: count("soon"),
    undated: count("undated"),
    high: items.filter(item => item.priority === 1).length,
    later: pending.filter(task => task.due && task.due > limit).length,
    next: items[0] || null,
  };
}

// Atividade: concluídas por dia (pontuais pelo prazo, hábitos pela ocorrência)
// numa grade de semanas que começam na segunda e terminam na semana de hoje.
export function buildActivity(records, now, weeks = 12) {
  const today = isoDate(now);
  const mondayOffset = (now.getDay() + 6) % 7;
  const start = shiftDate(today, -(mondayOffset + 7 * (weeks - 1)));
  const days = Array.from({ length: weeks * 7 }, (_, index) => shiftDate(start, index));
  const counts = new Map(days.map(date => [date, 0]));
  const kinds = new Map(days.map(date => [date, { tasks: 0, habits: 0 }]));
  const add = (date, kind) => {
    if (!counts.has(date) || date > today) return;
    counts.set(date, counts.get(date) + 1);
    kinds.get(date)[kind] += 1;
  };
  for (const task of records) {
    if (isHabit(task)) for (const entry of task.occurrences || []) { if (entry.done && !entry.skipped) add(entry.due, "habits"); }
    else if (task.done && task.due) add(task.due, "tasks");
  }
  const past = days.filter(date => date <= today);
  const values = past.map(date => counts.get(date));
  const max = Math.max(0, ...values);
  const level = count => !count ? 0 : max <= 4 ? Math.min(4, count) : Math.min(4, Math.ceil(count / max * 4));
  const cells = days.map(date => ({ date, count: counts.get(date), future: date > today, level: date > today ? -1 : level(counts.get(date)) }));

  // Sequência de dias ativos: hoje ainda vazio não quebra a sequência.
  let streak = 0;
  for (let index = past.length - 1; index >= 0; index -= 1) {
    if (counts.get(past[index])) streak += 1;
    else if (past[index] !== today) break;
  }
  let best = 0;
  let current = 0;
  for (const date of past) { current = counts.get(date) ? current + 1 : 0; best = Math.max(best, current); }

  const weekTotals = Array.from({ length: weeks }, (_, week) => days.slice(week * 7, week * 7 + 7).reduce((sum, date) => sum + counts.get(date), 0));
  // Série semanal por tipo de atividade, para o gráfico e os minigráficos.
  const series = Array.from({ length: weeks }, (_, week) => {
    const span = days.slice(week * 7, week * 7 + 7);
    return {
      start: span[0], end: span[6], current: week === weeks - 1,
      tasks: span.reduce((sum, date) => sum + kinds.get(date).tasks, 0),
      habits: span.reduce((sum, date) => sum + kinds.get(date).habits, 0),
      total: weekTotals[week],
    };
  });
  const bestWeekIndex = weekTotals.reduce((best, total, index) => total > weekTotals[best] ? index : best, 0);
  const weekdays = Array.from({ length: 7 }, (_, index) => ({ index, total: 0, days: 0 }));
  for (const date of past) {
    const day = weekdays[new Date(`${date}T12:00:00Z`).getUTCDay()];
    day.total += counts.get(date);
    day.days += 1;
  }
  const bestWeekday = weekdays.filter(day => day.total).map(day => ({ ...day, average: Math.round(day.total / day.days * 10) / 10 }))
    .sort((a, b) => b.average - a.average)[0] || null;
  const recent = weekTotals.slice(-4).reduce((sum, total) => sum + total, 0);
  const previous = weekTotals.slice(-8, -4).reduce((sum, total) => sum + total, 0);
  const active = values.filter(Boolean).length;

  return {
    weeks, cells, max, series,
    average: Math.round(weekTotals.slice(0, -1).reduce((sum, total) => sum + total, 0) / Math.max(1, weeks - 1) * 10) / 10,
    total: values.reduce((sum, count) => sum + count, 0),
    activeDays: active,
    trackedDays: past.length,
    activeRate: rate(active, past.length),
    streak, best,
    bestWeek: weekTotals[bestWeekIndex] ? { start: days[bestWeekIndex * 7], total: weekTotals[bestWeekIndex] } : null,
    bestWeekday,
    recent, previous,
    change: previous ? Math.round((recent - previous) / previous * 100) : null,
  };
}

// Temas: uma linha por tipo com a grade dos últimos dias, somando pontuais e
// hábitos do tipo. Um dia é feito, parcial, não feito, pendente (hoje) ou vazio.
export function buildThemes(records, now, windowDays = 28) {
  const today = isoDate(now);
  const start = shiftDate(today, -(windowDays - 1));
  const dates = Array.from({ length: windowDays }, (_, index) => shiftDate(start, index));
  const habitData = buildHabits(records, now, windowDays);
  const habitType = new Map(records.filter(isHabit).map(task => [task.id, typeKey(task)]));
  const themes = new Map();
  const theme = task => {
    const key = typeKey(task);
    if (!themes.has(key)) themes.set(key, {
      id: key, name: task.category || "Sem tipo", color: task.category_color || "#64748b", icon: task.category_icon || null,
      days: new Map(dates.map(date => [date, { done: 0, missed: 0, pending: 0 }])), open: 0, overdue: 0, habits: 0, oneOff: 0,
    });
    return themes.get(key);
  };

  for (const task of records) {
    const item = theme(task);
    if (isHabit(task)) { item.habits += 1; continue; }
    item.oneOff += 1;
    if (isPending(task, now)) item.open += 1;
    if (isOverdue(task, now)) item.overdue += 1;
    const day = task.due && item.days.get(task.due);
    if (!day) continue;
    if (task.done) day.done += 1;
    else if (task.due < today) day.missed += 1;
    else if (task.due === today) day.pending += 1;
  }
  for (const habit of habitData.habits) {
    const item = themes.get(habitType.get(habit.id));
    if (!item) continue;
    for (const entry of habit.days) {
      const day = item.days.get(entry.date);
      if (entry.status === "done") day.done += 1;
      else if (entry.status === "missed") day.missed += 1;
      else if (entry.status === "pending") day.pending += 1;
    }
  }

  const list = [...themes.values()].map(item => {
    const days = dates.map(date => {
      const day = item.days.get(date);
      const status = day.done && day.missed ? "partial" : day.done ? "done" : day.missed ? "missed" : day.pending ? "pending" : "off";
      return { date, status, ...day };
    });
    const done = days.reduce((sum, day) => sum + day.done, 0);
    const missed = days.reduce((sum, day) => sum + day.missed, 0);
    let streak = 0;
    for (let index = days.length - 1; index >= 0; index -= 1) {
      if (days[index].done) streak += 1;
      else if (days[index].date !== today || days[index].missed) break;
    }
    return {
      id: item.id, name: item.name, color: item.color, icon: item.icon, habits: item.habits, oneOff: item.oneOff,
      open: item.open, overdue: item.overdue, done, missed, rate: rate(done, done + missed),
      activeDays: days.filter(day => day.done).length, streak, days,
    };
  }).filter(item => item.done || item.missed || item.open)
    .sort((a, b) => b.done - a.done || (b.rate ?? -1) - (a.rate ?? -1) || a.name.localeCompare(b.name, "pt-BR"));

  const totalDone = list.reduce((sum, item) => sum + item.done, 0);
  const totalMissed = list.reduce((sum, item) => sum + item.missed, 0);
  return {
    windowDays,
    themes: list.map(item => ({ ...item, share: rate(item.done, totalDone) })),
    done: totalDone,
    rate: rate(totalDone, totalDone + totalMissed),
    top: list[0]?.done ? list[0] : null,
    attention: [...list].filter(item => item.overdue).sort((a, b) => b.overdue - a.overdue)[0]
      || [...list].filter(item => item.rate !== null && item.missed >= 2).sort((a, b) => a.rate - b.rate)[0] || null,
  };
}

// Hábitos: as duas últimas semanas contra as duas anteriores, check-ins, o
// hábito em risco hoje (sequência em andamento ainda não feita) e o mais fraco.
export function buildHabitInsights(habitsData) {
  const { habits = [], windowDays = 28 } = habitsData || {};
  const window = (start, end) => {
    let expected = 0;
    let done = 0;
    for (const habit of habits) for (const day of habit.days.slice(Math.max(0, start), end)) {
      if (day.status === "done") { expected += 1; done += 1; }
      else if (day.status === "missed") expected += 1;
    }
    return rate(done, expected);
  };
  const recent = window(windowDays - 14, windowDays);
  const previous = window(windowDays - 28, windowDays - 14);
  const rated = habits.filter(habit => habit.rate !== null);
  return {
    delta: recent === null || previous === null ? null : recent - previous,
    checkIns: habits.reduce((sum, habit) => sum + habit.done, 0),
    atRisk: habits.filter(habit => habit.todayStatus === "pending" && habit.streak > 0).sort((a, b) => b.streak - a.streak),
    weakest: rated.length > 1 ? [...rated].sort((a, b) => a.rate - b.rate)[0] : null,
  };
}
