import test from "node:test";
import assert from "node:assert/strict";
import { buildActivity, buildFocus, buildThemes } from "./insights.js";

const now = new Date(2026, 10, 24, 10); // terça, 24/11/2026
let nextId = 1;
const task = (overrides = {}) => ({ id: nextId++, title: "Tarefa", recurrence: "none", priority: 2, type_id: 1, category: "Trabalho", category_color: "#38f", done: false, ...overrides });
const habit = (overrides = {}) => task({ recurrence: "daily", due: "2026-11-01", occurrences: [], ...overrides });

test("foco ordena atrasadas (mais antigas primeiro), hoje, próximas e sem data", () => {
  const data = buildFocus([
    task({ title: "Amanhã", due: "2026-11-25" }),
    task({ title: "Sem data" }),
    task({ title: "Atrasada recente", due: "2026-11-22" }),
    task({ title: "Atrasada antiga", due: "2026-11-15" }),
    task({ title: "Hoje alta", due: "2026-11-24", priority: 1 }),
    task({ title: "Longe", due: "2026-12-20" }),
    task({ title: "Feita", due: "2026-11-20", done: true }),
    task({ title: "Não feita", due: "2026-11-20", tracks_overdue: false }),
    habit({ title: "Hábito" }),
  ], now);
  assert.deepEqual(data.items.map(item => item.title), ["Atrasada antiga", "Atrasada recente", "Hoje alta", "Amanhã", "Sem data"]);
  assert.equal(data.overdue, 2);
  assert.equal(data.today, 1);
  assert.equal(data.high, 1);
  assert.equal(data.later, 1);
  assert.equal(data.next.title, "Atrasada antiga");
});

test("atividade soma pontuais e hábitos por dia e mede sequências", () => {
  const data = buildActivity([
    task({ due: "2026-11-23", done: true }), task({ due: "2026-11-23", done: true }),
    habit({ occurrences: [{ due: "2026-11-22", done: true }, { due: "2026-11-21", done: true }, { due: "2026-11-19", done: true }] }),
  ], now, 4);
  assert.equal(data.cells.length, 28);
  assert.equal(data.cells[0].date, "2026-11-02"); // segunda, 3 semanas antes
  assert.equal(data.cells.find(cell => cell.date === "2026-11-23").count, 2);
  assert.equal(data.cells.find(cell => cell.date === "2026-11-25").future, true);
  assert.equal(data.total, 5);
  assert.equal(data.streak, 3); // 21, 22, 23; hoje vazio não quebra
  assert.equal(data.best, 3);
  assert.equal(data.activeDays, 4);
  assert.equal(data.series.length, 4);
  assert.deepEqual([data.series[3].tasks, data.series[3].habits], [2, 0]); // semana de 23/11
  assert.deepEqual([data.series[2].tasks, data.series[2].habits], [0, 3]);
});

test("temas juntam pontuais e hábitos do tipo numa grade de dias", () => {
  const data = buildThemes([
    task({ type_id: 1, category: "Trabalho", due: "2026-11-23", done: true }),
    task({ type_id: 1, category: "Trabalho", due: "2026-11-22" }),
    task({ type_id: 1, category: "Trabalho", due: "2026-11-23" }),
    habit({ type_id: 2, category: "Físico", due: "2026-11-20", occurrences: [{ due: "2026-11-21", done: true }, { due: "2026-11-22", done: true }, { due: "2026-11-23", done: true }] }),
  ], now, 7);
  const trabalho = data.themes.find(item => item.name === "Trabalho");
  const fisico = data.themes.find(item => item.name === "Físico");
  assert.equal(trabalho.done, 1);
  assert.equal(trabalho.missed, 2);
  assert.equal(trabalho.overdue, 2);
  assert.equal(trabalho.days.find(day => day.date === "2026-11-23").status, "partial");
  assert.equal(fisico.done, 3);
  assert.equal(fisico.missed, 1); // 20 não feito
  assert.equal(fisico.streak, 3); // 21 a 23; hoje pendente não quebra
  assert.equal(data.attention.name, "Trabalho");
  assert.equal(data.done, 4);
});

test("hábitos: em risco, mais fraco e check-ins", async () => {
  const { buildHabits } = await import("./habits.js");
  const { buildHabitInsights } = await import("./insights.js");
  const data = buildHabitInsights(buildHabits([
    habit({ title: "Meditar", due: "2026-10-28", occurrences: [{ due: "2026-11-22", done: true }, { due: "2026-11-23", done: true }] }),
    habit({ title: "Correr", due: "2026-10-28" }),
  ], now));
  assert.deepEqual(data.atRisk.map(item => item.title), ["Meditar"]);
  assert.equal(data.weakest.title, "Correr");
  assert.equal(data.checkIns, 2);
});
