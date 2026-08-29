import { useEffect, useState, useCallback, useMemo } from "react";
import { supabase } from "../lib/supabase";
import { GanttChart } from "../components/gantt/GanttChart";
import { startOfUTCDay, addDays } from "../lib/datetime";
import type {
  Aircraft,
  AircraftOperation,
  CrewRotation,
  CrewRotationFlight,
  Flight,
  FlightOperation,
  OperationType,
} from "../types";

const DAYS_VISIBLE = 3;

export function FlightWatch() {
  const [dayOffset, setDayOffset] = useState(-1); // empieza 1 día antes de hoy
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [aircraftList, setAircraftList] = useState<Aircraft[]>([]);
  const [flights, setFlights] = useState<Flight[]>([]);
  const [flightOperations, setFlightOperations] = useState<FlightOperation[]>([]);
  const [aircraftOperations, setAircraftOperations] = useState<AircraftOperation[]>([]);
  const [operationTypes, setOperationTypes] = useState<OperationType[]>([]);
  const [crewRotations, setCrewRotations] = useState<CrewRotation[]>([]);
  const [crewRotationFlights, setCrewRotationFlights] = useState<CrewRotationFlight[]>([]);

  const rangeStart = useMemo(
    () => addDays(startOfUTCDay(new Date()), dayOffset),
    [dayOffset]
  );
  const rangeEnd = useMemo(() => addDays(rangeStart, DAYS_VISIBLE), [rangeStart]);
  const totalHours = DAYS_VISIBLE * 24;

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [
        aircraftRes,
        flightsRes,
        opTypesRes,
        rotationsRes,
        rotationFlightsRes,
      ] = await Promise.all([
        supabase.from("aircraft").select("*").eq("active", true),
        supabase
          .from("flights")
          .select("*")
          .gte("scheduled_departure_at", rangeStart.toISOString())
          .lt("scheduled_departure_at", rangeEnd.toISOString()),
        supabase.from("operation_types").select("*").eq("active", true),
        supabase.from("crew_rotations").select("*"),
        supabase.from("crew_rotation_flights").select("*"),
      ]);

      if (aircraftRes.error) throw aircraftRes.error;
      if (flightsRes.error) throw flightsRes.error;
      if (opTypesRes.error) throw opTypesRes.error;
      if (rotationsRes.error) throw rotationsRes.error;
      if (rotationFlightsRes.error) throw rotationFlightsRes.error;

      const flightList = (flightsRes.data ?? []) as Flight[];
      const flightIds = flightList.map((f) => f.id);

      const [flightOpsRes, aircraftOpsRes] = await Promise.all([
        flightIds.length
          ? supabase.from("flight_operations").select("*").in("flight_id", flightIds)
          : Promise.resolve({ data: [], error: null }),
        supabase
          .from("aircraft_operations")
          .select("*")
          .gte("start_at", rangeStart.toISOString())
          .lt("start_at", rangeEnd.toISOString()),
      ]);

      if (flightOpsRes.error) throw flightOpsRes.error;
      if (aircraftOpsRes.error) throw aircraftOpsRes.error;

      setAircraftList((aircraftRes.data ?? []) as Aircraft[]);
      setFlights(flightList);
      setFlightOperations((flightOpsRes.data ?? []) as FlightOperation[]);
      setAircraftOperations((aircraftOpsRes.data ?? []) as AircraftOperation[]);
      setOperationTypes((opTypesRes.data ?? []) as OperationType[]);
      setCrewRotations((rotationsRes.data ?? []) as CrewRotation[]);
      setCrewRotationFlights((rotationFlightsRes.data ?? []) as CrewRotationFlight[]);
    } catch (e: any) {
      setError(e.message ?? "Error cargando el Flight Watch.");
    } finally {
      setLoading(false);
    }
  }, [rangeStart, rangeEnd]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "16px 24px",
          borderBottom: "1px solid var(--fw-border-soft)",
        }}
      >
        <div>
          <h1 style={{ fontSize: 20 }}>Flight Watch</h1>
          <p style={{ fontSize: 13, color: "var(--fw-text-muted)", marginTop: 2 }}>
            Monitor visual de aeronaves — todas las horas en{" "}
            <span className="fw-mono" style={{ color: "var(--fw-cyan)" }}>
              UTC
            </span>
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button className="fw-btn" onClick={() => setDayOffset((d) => d - 1)}>
            ← Anterior
          </button>
          <button className="fw-btn" onClick={() => setDayOffset(-1)}>
            Hoy
          </button>
          <button className="fw-btn" onClick={() => setDayOffset((d) => d + 1)}>
            Siguiente →
          </button>
          <button className="fw-btn fw-btn-primary" onClick={loadData}>
            Actualizar
          </button>
        </div>
      </header>

      <Legend />

      <div style={{ flex: 1, minHeight: 0, position: "relative" }}>
        {loading && (
          <div style={{ padding: 24, color: "var(--fw-text-muted)" }}>Cargando…</div>
        )}
        {error && (
          <div style={{ padding: 24, color: "var(--fw-red)" }}>{error}</div>
        )}
        {!loading && !error && (
          <GanttChart
            aircraftList={aircraftList}
            flights={flights}
            flightOperations={flightOperations}
            aircraftOperations={aircraftOperations}
            operationTypes={operationTypes}
            crewRotations={crewRotations}
            crewRotationFlights={crewRotationFlights}
            rangeStart={rangeStart}
            totalHours={totalHours}
          />
        )}
      </div>
    </div>
  );
}

function Legend() {
  const items: { label: string; color: string; dashed?: boolean }[] = [
    { label: "Embarque", color: "#a67716" },
    { label: "Planificado", color: "var(--fw-amber)" },
    { label: "En vuelo", color: "var(--fw-cyan)" },
    { label: "Completado", color: "var(--fw-green)" },
    { label: "Cancelado", color: "var(--fw-red)" },
    { label: "Operación entre vuelos", color: "var(--fw-violet)", dashed: true },
  ];
  return (
    <div
      style={{
        display: "flex",
        gap: 18,
        padding: "8px 24px",
        borderBottom: "1px solid var(--fw-border-soft)",
        fontSize: 12,
        color: "var(--fw-text-muted)",
        flexWrap: "wrap",
      }}
    >
      {items.map((it) => (
        <div key={it.label} style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span
            style={{
              width: 12,
              height: 8,
              borderRadius: 2,
              background: it.dashed ? "transparent" : it.color,
              border: it.dashed ? `1.5px dashed ${it.color}` : "none",
            }}
          />
          {it.label}
        </div>
      ))}
    </div>
  );
}
