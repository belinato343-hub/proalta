/** Regras puras de datas e horários dos planos de cuidados. */

export const WEEKDAYS = [
  { value: 0, short: "Dom", label: "Domingo" },
  { value: 1, short: "Seg", label: "Segunda-feira" },
  { value: 2, short: "Ter", label: "Terça-feira" },
  { value: 3, short: "Qua", label: "Quarta-feira" },
  { value: 4, short: "Qui", label: "Quinta-feira" },
  { value: 5, short: "Sex", label: "Sexta-feira" },
  { value: 6, short: "Sáb", label: "Sábado" },
] as const;

export const ITEM_TYPE_LABELS: Record<string, string> = {
  medicamento: "Medicamento",
  curativo: "Curativo",
  retorno_consulta: "Retorno / consulta",
  exame: "Exame",
  outro: "Outro cuidado",
};

/** Soma dias sem depender do fuso do aparelho. Datas usam o formato AAAA-MM-DD. */
export const addDaysToDate = (date: string, days: number): string => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match || !Number.isInteger(days)) throw new Error("Data ou quantidade de dias inválida");
  const [, year, month, day] = match;
  const original = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  if (original.toISOString().slice(0, 10) !== date) throw new Error("Data inválida");
  const value = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day) + days));
  if (Number.isNaN(value.getTime())) throw new Error("Data inválida");
  return value.toISOString().slice(0, 10);
};

export const getTemplateItemDates = (params: {
  dischargeDate: string;
  startOffsetDays: number;
  durationDays: number | null;
  continuousUse: boolean;
}) => {
  const startDate = addDaysToDate(params.dischargeDate, params.startOffsetDays);
  if (params.continuousUse) return { startDate, endDate: null };
  if (!params.durationDays || params.durationDays < 1 || !Number.isInteger(params.durationDays)) {
    throw new Error("Informe uma duração válida ou marque uso contínuo");
  }
  return {
    startDate,
    endDate: addDaysToDate(startDate, params.durationDays),
  };
};

export const formatDateBR = (date: string | null): string => {
  if (!date) return "Uso contínuo";
  const [year, month, day] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(Date.UTC(year, month - 1, day, 12)));
};

export const isValidFixedTime = (value: string): boolean => {
  const match = /^(\d{2}):(\d{2})(?::\d{2})?$/.exec(value);
  if (!match) return false;
  return Number(match[1]) <= 23 && Number(match[2]) <= 59 && (value.length === 5 || Number(value.slice(6)) <= 59);
};

export const normalizeFixedTime = (value: string): string => {
  if (!isValidFixedTime(value)) throw new Error("Horário inválido");
  return value.slice(0, 5);
};

export const formatScheduleWeekdays = (weekdays: number[]): string => {
  if (weekdays.length === 7) return "Todos os dias";
  return WEEKDAYS.filter((day) => weekdays.includes(day.value)).map((day) => day.short).join(", ");
};
