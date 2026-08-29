// Utilidades de fecha/hora. Todo el sistema trabaja internamente en UTC.

const BOARDING_OFFSET_MINUTES = 30;

/** Calcula la hora de embarque programada = salida programada - 30 minutos. */
export function computeBoardingScheduledAt(scheduledDepartureAt: string | Date): string {
  const dep =
    typeof scheduledDepartureAt === "string"
      ? new Date(scheduledDepartureAt)
      : scheduledDepartureAt;
  const boarding = new Date(dep.getTime() - BOARDING_OFFSET_MINUTES * 60_000);
  return boarding.toISOString();
}

export function formatUTCDate(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return d.toLocaleDateString("es-BO", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
  });
}

export function formatUTCTime(iso: string | Date | null): string {
  if (!iso) return "—";
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return (
    d.toLocaleTimeString("es-BO", {
      timeZone: "UTC",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }) + "z"
  );
}

export function formatUTCDateTime(iso: string | Date | null): string {
  if (!iso) return "—";
  return `${formatUTCDate(iso)} ${formatUTCTime(iso)}`;
}

/** Convierte un valor `datetime-local` (hora local del navegador) a ISO UTC. */
export function localInputToISO(localValue: string): string {
  // datetime-local no incluye zona horaria; se interpreta como si el usuario
  // hubiera introducido la hora directamente en UTC para evitar ambigüedad
  // operacional (el formulario debe indicar claramente "UTC").
  return new Date(`${localValue}:00.000Z`).toISOString();
}

/** Convierte un ISO UTC a formato apto para un input `datetime-local`. */
export function isoToLocalInput(iso: string | null): string {
  if (!iso) return "";
  return iso.slice(0, 16);
}

export function startOfUTCDay(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

export function addHours(d: Date, hours: number): Date {
  return new Date(d.getTime() + hours * 3_600_000);
}

export function addDays(d: Date, days: number): Date {
  return new Date(d.getTime() + days * 86_400_000);
}
