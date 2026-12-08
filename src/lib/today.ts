/** Regras puras da tela "Hoje": horários do dia, atrasos e término de tratamentos. */

export const CLINICAL_TZ = "America/Sao_Paulo";
/** Tolerância (min) após o horário antes de marcar como atrasado. */
export const LATE_TOLERANCE_MIN = 30;
const APPOINTMENT_TYPES = ["retorno_consulta", "exame"];

export interface TodayItem {
  id: string;
  item_type: string;
  title: string;
  dose: string | null;
  route: string | null;
  location: string | null;
  instructions: string | null;
  warning_signs: string | null;
  start_date: string;
  end_date: string | null;
  status: string;
}
export interface TodaySchedule {
  id: string;
  care_item_id: string;
  fixed_time: string | null;
  interval_hours: number | null;
  weekdays: number[];
  timezone: string;
  is_active: boolean;
}
export interface TodayLog {
  care_item_id: string;
  scheduled_for: string;
  status: string;
  actual_at: string | null;
}

export type SlotStatus = "pendente" | "atrasado" | "feito" | "pulado";
export interface Slot {
  key: string;
  item: TodayItem;
  scheduleId: string | null;
  kind: "fixo" | "intervalo" | "consulta";
  scheduledFor: string | null; // ISO UTC
  intervalHours?: number;
  status: SlotStatus;
}

/** Data local (AAAA-MM-DD) de um instante no fuso indicado. */
export const localDateOf = (instant: Date, tz = CLINICAL_TZ): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(instant);

const tzOffsetMs = (instant: Date, tz: string): number => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    }).formatToParts(instant).map((p) => [p.type, p.value]),
  );
  const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return asUtc - Math.floor(instant.getTime() / 1000) * 1000;
};

/** Converte data + hora locais de um fuso para instante UTC (ISO). */
export const zonedToUtcIso = (date: string, time: string, tz = CLINICAL_TZ): string => {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  const offset = tzOffsetMs(new Date(guess), tz);
  let result = guess - offset;
  const offset2 = tzOffsetMs(new Date(result), tz);
  if (offset2 !== offset) result = guess - offset2;
  return new Date(result).toISOString();
};

const weekdayOf = (date: string): number => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
};

export const isItemActiveOn = (item: TodayItem, date: string): boolean =>
  item.status === "ativo" && item.start_date <= date && (!item.end_date || date <= item.end_date);

/** Dias restantes até o término (0 = termina hoje); null se uso contínuo. */
export const daysUntilEnd = (item: TodayItem, date: string): number | null => {
  if (!item.end_date) return null;
  const toUtc = (s: string) => { const [y, m, d] = s.split("-").map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((toUtc(item.end_date) - toUtc(date)) / 86_400_000);
};

export const endsSoon = (item: TodayItem, date: string): boolean => {
  const days = daysUntilEnd(item, date);
  return days !== null && days >= 0 && days <= 2;
};

/** Monta os cuidados do dia, ordenados por horário. */
export const buildDaySlots = (
  items: TodayItem[], schedules: TodaySchedule[], logs: TodayLog[], date: string, now: Date,
): Slot[] => {
  const logByKey = new Map(logs.map((l) => [`${l.care_item_id}|${new Date(l.scheduled_for).toISOString()}`, l]));
  const slots: Slot[] = [];
  for (const item of items) {
    if (APPOINTMENT_TYPES.includes(item.item_type)) {
      if (item.status === "ativo" && item.start_date === date) {
        const log = logs.find((l) => l.care_item_id === item.id);
        slots.push({ key: `${item.id}|consulta`, item, scheduleId: null, kind: "consulta", scheduledFor: null,
          status: log ? (log.status as SlotStatus) : "pendente" });
      }
      continue;
    }
    if (!isItemActiveOn(item, date)) continue;
    for (const s of schedules) {
      if (s.care_item_id !== item.id || !s.is_active || !s.weekdays.includes(weekdayOf(date))) continue;
      if (s.fixed_time) {
        const iso = zonedToUtcIso(date, s.fixed_time.slice(0, 5), s.timezone || CLINICAL_TZ);
        const log = logByKey.get(`${item.id}|${iso}`);
        const late = now.getTime() > new Date(iso).getTime() + LATE_TOLERANCE_MIN * 60_000;
        slots.push({ key: `${item.id}|${iso}`, item, scheduleId: s.id, kind: "fixo", scheduledFor: iso,
          status: log ? (log.status === "atrasado" ? "feito" : (log.status as SlotStatus)) : late ? "atrasado" : "pendente" });
      } else if (s.interval_hours) {
        slots.push({ key: `${item.id}|int|${s.id}`, item, scheduleId: s.id, kind: "intervalo", scheduledFor: null,
          intervalHours: s.interval_hours, status: "pendente" });
      }
    }
  }
  return slots.sort((a, b) => (a.scheduledFor ?? "9").localeCompare(b.scheduledFor ?? "9"));
};

/** Próximo cuidado: o primeiro atrasado ou pendente com horário. */
export const nextSlot = (slots: Slot[]): Slot | null =>
  slots.find((s) => s.status === "atrasado") ?? slots.find((s) => s.status === "pendente" && s.scheduledFor) ?? null;

export const formatTimeBR = (iso: string): string =>
  new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: CLINICAL_TZ }).format(new Date(iso));
