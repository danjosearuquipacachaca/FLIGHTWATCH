import { useNavigate } from "react-router-dom";
import type { Flight, FlightOperation } from "../../types";
import { xForDate, widthForRange } from "./ganttScale";
import { formatUTCTime } from "../../lib/datetime";

interface Props {
  flight: Flight;
  operation: FlightOperation | undefined;
  rangeStart: Date;
  rotationColor?: string;
}

const STATUS_LABEL: Record<Flight["status"], string> = {
  planned: "Planificado",
  boarding: "Embarque",
  in_progress: "En vuelo",
  completed: "Completado",
  cancelled: "Cancelado",
};

export function FlightBlock({ flight, operation, rangeStart, rotationColor }: Props) {
  const navigate = useNavigate();

  // Fase de embarque: desde boarding_scheduled_at hasta el mejor dato disponible
  // (fuera de calzos real, o despegue programado si aún no hay dato real).
  const boardingStart = flight.boarding_scheduled_at;
  const boardingEnd =
    operation?.off_blocks_at ?? operation?.takeoff_at ?? flight.scheduled_departure_at;

  // Fase principal de vuelo: despegue → aterrizaje (real si existe, si no planificado).
  const flightStart =
    operation?.takeoff_at ?? operation?.off_blocks_at ?? flight.scheduled_departure_at;
  const flightEnd =
    operation?.landing_at ?? flight.scheduled_arrival_at;

  // Fase de llegada: aterrizaje real → puesta de calzos real (o pequeño margen si no hay dato).
  const hasArrivalData = Boolean(operation?.landing_at || operation?.on_blocks_at);
  const arrivalStart = operation?.landing_at ?? flight.scheduled_arrival_at;
  const arrivalEnd =
    operation?.on_blocks_at ??
    new Date(new Date(arrivalStart).getTime() + 10 * 60_000).toISOString();

  const blockLeft = xForDate(rangeStart, boardingStart);
  const blockWidth = Math.max(
    40,
    widthForRange(rangeStart, boardingStart, arrivalEnd)
  );

  const boardingW = widthForRange(rangeStart, boardingStart, boardingEnd);
  const flightW = widthForRange(rangeStart, flightStart, flightEnd);
  const arrivalW = widthForRange(rangeStart, arrivalStart, arrivalEnd);

  const statusColor =
    flight.status === "cancelled"
      ? "var(--fw-red)"
      : flight.status === "completed"
      ? "var(--fw-green)"
      : flight.status === "in_progress"
      ? "var(--fw-cyan)"
      : "var(--fw-amber)";

  return (
    <div
      title={`${flight.flight_number} · ${flight.origin} → ${flight.destination}`}
      onClick={() => navigate(`/flights/${flight.id}`)}
      style={{
        position: "absolute",
        left: blockLeft,
        width: blockWidth,
        top: 8,
        height: 36,
        display: "flex",
        borderRadius: 6,
        overflow: "hidden",
        cursor: "pointer",
        border: rotationColor
          ? `1.5px solid ${rotationColor}`
          : "1px solid var(--fw-border)",
        boxShadow: "0 1px 3px rgba(0,0,0,0.4)",
      }}
    >
      {/* Embarque */}
      <div
        style={{
          width: Math.max(6, boardingW),
          background: "linear-gradient(90deg, #7a5a12, #a67716)",
          flexShrink: 0,
        }}
      />
      {/* Vuelo principal */}
      <div
        style={{
          width: Math.max(6, flightW),
          background: statusColor,
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
        }}
      >
        {flightW > 46 && (
          <span
            className="fw-mono"
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: "#08131a",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              padding: "0 4px",
            }}
          >
            {flight.flight_number}
          </span>
        )}
      </div>
      {/* Llegada */}
      <div
        style={{
          width: Math.max(6, arrivalW),
          background: hasArrivalData
            ? "linear-gradient(90deg, #1c7a5c, #279c74)"
            : "linear-gradient(90deg, #2a3b57, #34496b)",
          flexShrink: 0,
        }}
      />
      {blockWidth <= 46 && (
        <span
          className="fw-mono"
          style={{
            position: "absolute",
            left: "100%",
            marginLeft: 6,
            top: 8,
            fontSize: 11,
            color: "var(--fw-text)",
            whiteSpace: "nowrap",
          }}
        >
          {flight.flight_number}
        </span>
      )}
    </div>
  );
}

export { STATUS_LABEL };
