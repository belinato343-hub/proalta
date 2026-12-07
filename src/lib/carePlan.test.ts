import { describe, expect, it } from "vitest";
import {
  addDaysToDate,
  getTemplateItemDates,
  normalizeFixedTime,
} from "./carePlan";

describe("datas do plano de cuidados", () => {
  it("inicia um item três dias após a alta de 10/12/2026", () => {
    expect(addDaysToDate("2026-12-10", 3)).toBe("2026-12-13");
  });

  it("calcula o fim a partir do início deslocado, inclusive na virada do ano", () => {
    expect(getTemplateItemDates({
      dischargeDate: "2026-12-30",
      startOffsetDays: 2,
      durationDays: 5,
      continuousUse: false,
    })).toEqual({ startDate: "2027-01-01", endDate: "2027-01-06" });
  });

  it("não gera data final para uso contínuo", () => {
    expect(getTemplateItemDates({
      dischargeDate: "2026-12-10",
      startOffsetDays: 0,
      durationDays: null,
      continuousUse: true,
    })).toEqual({ startDate: "2026-12-10", endDate: null });
  });

  it("recusa item sem duração e sem uso contínuo", () => {
    expect(() => getTemplateItemDates({
      dischargeDate: "2026-12-10",
      startOffsetDays: 0,
      durationDays: null,
      continuousUse: false,
    })).toThrow("Informe uma duração válida ou marque uso contínuo");
  });
});

describe("horários prescritos", () => {
  it("normaliza horários com segundos para HH:MM", () => {
    expect(normalizeFixedTime("08:30:00")).toBe("08:30");
  });

  it("recusa horário inexistente", () => {
    expect(() => normalizeFixedTime("25:00")).toThrow("Horário inválido");
  });

  it("recusa segundos inexistentes", () => {
    expect(() => normalizeFixedTime("08:30:99")).toThrow("Horário inválido");
  });
});

it("recusa uma data inexistente sem ajustar silenciosamente o mês", () => {
  expect(() => addDaysToDate("2026-02-30", 0)).toThrow("Data inválida");
});
