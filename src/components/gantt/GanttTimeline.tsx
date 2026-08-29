import { PX_PER_HOUR } from "./ganttScale";

interface Props {
  rangeStart: Date;
  totalHours: number;
}

/**
 * Cabecera de tres niveles: MES → DÍA → HORA UTC.
 */
export function GanttTimeline({ rangeStart, totalHours }: Props) {
  const hours: Date[] = [];
  for (let h = 0; h <= totalHours; h++) {
    hours.push(new Date(rangeStart.getTime() + h * 3_600_000));
  }

  // Agrupar por día para la fila de "día", y por mes para la fila de "mes".
  const days: { date: Date; hourCount: number }[] = [];
  const months: { label: string; hourCount: number }[] = [];

  hours.forEach((h) => {
    const dayKey = h.toISOString().slice(0, 10);
    const lastDay = days[days.length - 1];
    if (lastDay && lastDay.date.toISOString().slice(0, 10) === dayKey) {
      lastDay.hourCount++;
    } else {
      days.push({ date: h, hourCount: 1 });
    }

    const monthLabel = h.toLocaleDateString("es-BO", {
      timeZone: "UTC",
      month: "long",
      year: "numeric",
    });
    const lastMonth = months[months.length - 1];
    if (lastMonth && lastMonth.label === monthLabel) {
      lastMonth.hourCount++;
    } else {
      months.push({ label: monthLabel, hourCount: 1 });
    }
  });

  return (
    <div
      style={{
        position: "sticky",
        top: 0,
        zIndex: 5,
        background: "var(--fw-bg-elevated)",
        borderBottom: "1px solid var(--fw-border)",
      }}
    >
      {/* MES */}
      <div style={{ display: "flex" }}>
        {months.map((m, i) => (
          <div
            key={i}
            style={{
              width: m.hourCount * PX_PER_HOUR,
              padding: "6px 10px",
              fontSize: 12,
              fontWeight: 600,
              textTransform: "capitalize",
              color: "var(--fw-text-muted)",
              borderRight: "1px solid var(--fw-border-soft)",
            }}
          >
            {m.label}
          </div>
        ))}
      </div>
      {/* DÍA */}
      <div style={{ display: "flex" }}>
        {days.map((d, i) => (
          <div
            key={i}
            className="fw-mono"
            style={{
              width: d.hourCount * PX_PER_HOUR,
              padding: "5px 10px",
              fontSize: 12,
              fontWeight: 600,
              borderRight: "1px solid var(--fw-border-soft)",
              borderTop: "1px solid var(--fw-border-soft)",
            }}
          >
            {d.date.toLocaleDateString("es-BO", {
              timeZone: "UTC",
              weekday: "short",
              day: "2-digit",
            })}
          </div>
        ))}
      </div>
      {/* HORA UTC */}
      <div style={{ display: "flex" }}>
        {hours.map((h, i) => (
          <div
            key={i}
            className="fw-mono"
            style={{
              width: PX_PER_HOUR,
              flexShrink: 0,
              padding: "4px 6px",
              fontSize: 10,
              color: "var(--fw-text-dim)",
              borderRight: "1px solid var(--fw-border-soft)",
              borderTop: "1px solid var(--fw-border-soft)",
            }}
          >
            {h.getUTCHours().toString().padStart(2, "0")}z
          </div>
        ))}
      </div>
    </div>
  );
}
