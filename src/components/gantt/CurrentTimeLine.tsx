import { useCurrentTime } from "../../hooks/useCurrentTime";
import { xForDate } from "./ganttScale";

interface Props {
  rangeStart: Date;
  height: number;
}

/**
 * Línea vertical roja que representa el instante actual (UTC).
 * Se recalcula cada segundo mediante useCurrentTime (setInterval interno,
 * limpiado correctamente al desmontar).
 */
export function CurrentTimeLine({ rangeStart, height }: Props) {
  const now = useCurrentTime(1000);
  const x = xForDate(rangeStart, now);

  if (x < 0) return null;

  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: x,
        width: 0,
        height,
        zIndex: 4,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          width: 2,
          height: "100%",
          background: "var(--fw-red)",
          boxShadow: "0 0 8px var(--fw-red-glow)",
        }}
      />
      <div
        className="fw-mono"
        style={{
          position: "sticky",
          top: 2,
          transform: "translateX(-50%)",
          background: "var(--fw-red)",
          color: "#1a0507",
          fontSize: 10,
          fontWeight: 700,
          padding: "1px 5px",
          borderRadius: 3,
          whiteSpace: "nowrap",
        }}
      >
        {now.toISOString().slice(11, 19)}z
      </div>
    </div>
  );
}
