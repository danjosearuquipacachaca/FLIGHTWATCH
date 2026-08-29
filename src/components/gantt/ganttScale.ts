// Escala temporal del Gantt: convierte fechas UTC en posiciones horizontales (px).

export const PX_PER_HOUR = 90;
export const ROW_HEIGHT = 64;
export const AIRCRAFT_COL_WIDTH = 140;

export function hoursBetween(start: Date, date: Date): number {
  return (date.getTime() - start.getTime()) / 3_600_000;
}

export function xForDate(start: Date, date: Date | string): number {
  const d = typeof date === "string" ? new Date(date) : date;
  return hoursBetween(start, d) * PX_PER_HOUR;
}

export function widthForRange(
  start: Date,
  from: Date | string,
  to: Date | string
): number {
  return Math.max(2, xForDate(start, to) - xForDate(start, from));
}
