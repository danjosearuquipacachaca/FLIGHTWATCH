import { useMemo } from "react";
import type {
  Aircraft,
  AircraftOperation,
  CrewRotation,
  CrewRotationFlight,
  Flight,
  FlightOperation,
  OperationType,
} from "../../types";
import { GanttTimeline } from "./GanttTimeline";
import { CurrentTimeLine } from "./CurrentTimeLine";
import { FlightBlock } from "./FlightBlock";
import { AircraftOperationBlock } from "./AircraftOperationBlock";
import { CrewRotationLines } from "./CrewRotationLines";
import { AIRCRAFT_COL_WIDTH, PX_PER_HOUR, ROW_HEIGHT, xForDate } from "./ganttScale";

interface Props {
  aircraftList: Aircraft[];
  flights: Flight[];
  flightOperations: FlightOperation[];
  aircraftOperations: AircraftOperation[];
  operationTypes: OperationType[];
  crewRotations: CrewRotation[];
  crewRotationFlights: CrewRotationFlight[];
  rangeStart: Date;
  totalHours: number;
}

export function GanttChart({
  aircraftList,
  flights,
  flightOperations,
  aircraftOperations,
  operationTypes,
  crewRotations,
  crewRotationFlights,
  rangeStart,
  totalHours,
}: Props) {
  // Orden obligatorio: matrícula ASC (alfanumérico).
  const sortedAircraft = useMemo(
    () => [...aircraftList].sort((a, b) => a.registration.localeCompare(b.registration)),
    [aircraftList]
  );

  const rowIndexByAircraft = useMemo(() => {
    const map = new Map<string, number>();
    sortedAircraft.forEach((a, i) => map.set(a.id, i));
    return map;
  }, [sortedAircraft]);

  const flightsByAircraft = useMemo(() => {
    const map = new Map<string, Flight[]>();
    flights.forEach((f) => {
      const arr = map.get(f.aircraft_id) ?? [];
      arr.push(f);
      map.set(f.aircraft_id, arr);
    });
    return map;
  }, [flights]);

  const opsByAircraft = useMemo(() => {
    const map = new Map<string, AircraftOperation[]>();
    aircraftOperations.forEach((o) => {
      const arr = map.get(o.aircraft_id) ?? [];
      arr.push(o);
      map.set(o.aircraft_id, arr);
    });
    return map;
  }, [aircraftOperations]);

  const operationByFlightId = useMemo(() => {
    const map = new Map<string, FlightOperation>();
    flightOperations.forEach((op) => map.set(op.flight_id, op));
    return map;
  }, [flightOperations]);

  const operationTypeById = useMemo(() => {
    const map = new Map<string, OperationType>();
    operationTypes.forEach((t) => map.set(t.id, t));
    return map;
  }, [operationTypes]);

  const rotationById = useMemo(() => {
    const map = new Map<string, CrewRotation>();
    crewRotations.forEach((r) => map.set(r.id, r));
    return map;
  }, [crewRotations]);

  const flightById = useMemo(() => {
    const map = new Map<string, Flight>();
    flights.forEach((f) => map.set(f.id, f));
    return map;
  }, [flights]);

  const rotationColorByFlightId = useMemo(() => {
    const map = new Map<string, string>();
    crewRotationFlights.forEach((crf) => {
      const rot = rotationById.get(crf.crew_rotation_id);
      if (rot) map.set(crf.flight_id, rot.color);
    });
    return map;
  }, [crewRotationFlights, rotationById]);

  const rotationPoints = useMemo(() => {
    return crewRotationFlights
      .map((crf) => {
        const flight = flightById.get(crf.flight_id);
        const rotation = rotationById.get(crf.crew_rotation_id);
        if (!flight || !rotation) return null;
        const rowIndex = rowIndexByAircraft.get(flight.aircraft_id);
        if (rowIndex === undefined) return null;
        const x = xForDate(rangeStart, flight.scheduled_departure_at);
        const y = rowIndex * ROW_HEIGHT + ROW_HEIGHT / 2;
        return {
          x,
          y,
          color: rotation.color,
          rotationId: rotation.id,
          sequence: crf.sequence_order,
        };
      })
      .filter((p): p is NonNullable<typeof p> => p !== null);
  }, [crewRotationFlights, flightById, rotationById, rowIndexByAircraft, rangeStart]);

  const chartWidth = totalHours * PX_PER_HOUR;
  const chartHeight = sortedAircraft.length * ROW_HEIGHT;

  if (sortedAircraft.length === 0) {
    return (
      <div style={{ padding: 40, color: "var(--fw-text-muted)" }}>
        No hay aeronaves activas registradas. Un administrador puede crear una desde{" "}
        <strong>Administración → Aeronaves</strong>.
      </div>
    );
  }

  return (
    <div style={{ display: "flex", overflow: "auto", height: "100%" }}>
      {/* Columna sticky de aeronaves */}
      <div
        style={{
          position: "sticky",
          left: 0,
          zIndex: 6,
          background: "var(--fw-bg-elevated)",
          borderRight: "1px solid var(--fw-border)",
          flexShrink: 0,
          width: AIRCRAFT_COL_WIDTH,
        }}
      >
        <div
          style={{
            height: 66,
            borderBottom: "1px solid var(--fw-border)",
            display: "flex",
            alignItems: "flex-end",
            padding: "0 12px 6px",
          }}
        >
          <span className="fw-label" style={{ margin: 0 }}>
            Aeronave
          </span>
        </div>
        {sortedAircraft.map((a) => (
          <div
            key={a.id}
            style={{
              height: ROW_HEIGHT,
              borderBottom: "1px solid var(--fw-border-soft)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              padding: "0 12px",
            }}
          >
            <div className="fw-mono" style={{ fontWeight: 700, fontSize: 14 }}>
              {a.registration}
            </div>
            <div style={{ fontSize: 11, color: "var(--fw-text-muted)" }}>
              {a.designator ?? "—"}
            </div>
          </div>
        ))}
      </div>

      {/* Área temporal */}
      <div style={{ position: "relative", width: chartWidth }}>
        <GanttTimeline rangeStart={rangeStart} totalHours={totalHours} />

        <div style={{ position: "relative", height: chartHeight }}>
          {/* Filas de fondo */}
          {sortedAircraft.map((a, i) => (
            <div
              key={a.id}
              style={{
                position: "absolute",
                top: i * ROW_HEIGHT,
                left: 0,
                width: chartWidth,
                height: ROW_HEIGHT,
                borderBottom: "1px solid var(--fw-border-soft)",
                background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.012)",
              }}
            >
              {(flightsByAircraft.get(a.id) ?? []).map((f) => (
                <FlightBlock
                  key={f.id}
                  flight={f}
                  operation={operationByFlightId.get(f.id)}
                  rangeStart={rangeStart}
                  rotationColor={rotationColorByFlightId.get(f.id)}
                />
              ))}
              {(opsByAircraft.get(a.id) ?? []).map((op) => (
                <AircraftOperationBlock
                  key={op.id}
                  operation={op}
                  operationType={operationTypeById.get(op.operation_type_id)}
                  rangeStart={rangeStart}
                />
              ))}
            </div>
          ))}

          <CrewRotationLines points={rotationPoints} width={chartWidth} height={chartHeight} />
          <CurrentTimeLine rangeStart={rangeStart} height={chartHeight} />
        </div>
      </div>
    </div>
  );
}
