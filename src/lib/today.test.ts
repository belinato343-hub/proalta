import { describe, it, expect } from "vitest";
import { buildDaySlots, zonedToUtcIso, endsSoon, nextSlot, localDateOf, type TodayItem, type TodaySchedule } from "./today";

const item = (o: Partial<TodayItem> = {}): TodayItem => ({ id: "i1", item_type: "medicamento", title: "X", dose: null, route: null,
  location: null, instructions: null, warning_signs: null, start_date: "2026-12-01", end_date: "2026-12-10", status: "ativo", ...o });
const sched = (o: Partial<TodaySchedule> = {}): TodaySchedule => ({ id: "s1", care_item_id: "i1", fixed_time: "08:00:00",
  interval_hours: null, weekdays: [0, 1, 2, 3, 4, 5, 6], timezone: "America/Sao_Paulo", is_active: true, ...o });

describe("tela Hoje", () => {
  it("converte horário de Brasília para UTC", () => {
    expect(zonedToUtcIso("2026-12-08", "08:00")).toBe("2026-12-08T11:00:00.000Z");
    expect(localDateOf(new Date("2026-12-08T02:00:00Z"))).toBe("2026-12-07");
  });
  it("marca atrasado após 30 minutos sem confirmação", () => {
    const now = new Date("2026-12-08T11:31:00Z");
    expect(buildDaySlots([item()], [sched()], [], "2026-12-08", now)[0].status).toBe("atrasado");
    expect(buildDaySlots([item()], [sched()], [], "2026-12-08", new Date("2026-12-08T11:29:00Z"))[0].status).toBe("pendente");
  });
  it("confirmação registrada vence o atraso", () => {
    const logs = [{ care_item_id: "i1", scheduled_for: "2026-12-08T11:00:00+00:00", status: "feito", actual_at: "x" }];
    expect(buildDaySlots([item()], [sched()], logs, "2026-12-08", new Date("2026-12-08T15:00:00Z"))[0].status).toBe("feito");
  });
  it("itens expirados, encerrados ou horários desativados não aparecem", () => {
    const now = new Date("2026-12-11T10:00:00Z");
    expect(buildDaySlots([item()], [sched()], [], "2026-12-11", now)).toHaveLength(0);
    expect(buildDaySlots([item({ status: "encerrado" })], [sched()], [], "2026-12-08", now)).toHaveLength(0);
    expect(buildDaySlots([item()], [sched({ is_active: false })], [], "2026-12-08", now)).toHaveLength(0);
  });
  it("respeita dias da semana", () => {
    // 2026-12-08 é terça (2)
    expect(buildDaySlots([item()], [sched({ weekdays: [1] })], [], "2026-12-08", new Date())).toHaveLength(0);
  });
  it("avisa quando faltam 2 dias ou menos para o término", () => {
    expect(endsSoon(item(), "2026-12-08")).toBe(true);
    expect(endsSoon(item(), "2026-12-07")).toBe(false);
    expect(endsSoon(item({ end_date: null }), "2026-12-08")).toBe(false);
  });
  it("retorno aparece no dia marcado", () => {
    const ret = item({ item_type: "retorno_consulta", start_date: "2026-12-08", end_date: null });
    expect(buildDaySlots([ret], [], [], "2026-12-08", new Date())[0].kind).toBe("consulta");
    expect(buildDaySlots([ret], [], [], "2026-12-09", new Date())).toHaveLength(0);
  });
  it("próximo cuidado prioriza atrasados", () => {
    const slots = buildDaySlots([item(), item({ id: "i2" })], [sched(), sched({ id: "s2", care_item_id: "i2", fixed_time: "06:00" })], [], "2026-12-08", new Date("2026-12-08T10:00:00Z"));
    expect(nextSlot(slots)?.item.id).toBe("i2");
  });
});
