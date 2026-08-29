import { useEffect, useState, FormEvent, Fragment } from "react";
import { supabase } from "../../lib/supabase";
import { computeBoardingScheduledAt, isoToLocalInput, localInputToISO, formatUTCDateTime } from "../../lib/datetime";
import type {
  Aircraft,
  CrewMember,
  CrewRole,
  Flight,
  FlightCrewAssignment,
  FlightType,
  OperationType,
} from "../../types";
import { useAuth } from "../../hooks/useAuth";

const FLIGHT_TYPES: FlightType[] = ["REGULAR", "ESPECIAL", "UBICACION", "CHARTER"];
const CREW_ROLES: CrewRole[] = ["PIC", "SIC", "TCP", "SP", "DH", "EXTRATRIP"];

interface FormState {
  aircraft_id: string;
  flight_number: string;
  origin: string;
  destination: string;
  scheduled_departure_at: string;
  scheduled_arrival_at: string;
  flight_type: FlightType;
  operation_type_id: string;
  estimated_passengers: string;
}

const emptyForm: FormState = {
  aircraft_id: "",
  flight_number: "",
  origin: "",
  destination: "",
  scheduled_departure_at: "",
  scheduled_arrival_at: "",
  flight_type: "REGULAR",
  operation_type_id: "",
  estimated_passengers: "",
};

export function FlightsAdmin() {
  const { profile } = useAuth();
  const [aircraftList, setAircraftList] = useState<Aircraft[]>([]);
  const [operationTypes, setOperationTypes] = useState<OperationType[]>([]);
  const [flights, setFlights] = useState<Flight[]>([]);
  const [crewMembers, setCrewMembers] = useState<CrewMember[]>([]);
  const [assignments, setAssignments] = useState<FlightCrewAssignment[]>([]);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [expandedFlightId, setExpandedFlightId] = useState<string | null>(null);
  const [crewToAdd, setCrewToAdd] = useState("");
  const [roleToAdd, setRoleToAdd] = useState<CrewRole>("PIC");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const [{ data: ac }, { data: ot }, { data: fl }, { data: cm }, { data: fca }] = await Promise.all([
      supabase.from("aircraft").select("*").order("registration"),
      supabase.from("operation_types").select("*").eq("active", true).order("name"),
      supabase.from("flights").select("*").order("scheduled_departure_at", { ascending: false }).limit(100),
      supabase.from("crew_members").select("*").eq("active", true).order("full_name"),
      supabase.from("flight_crew_assignments").select("*"),
    ]);
    setAircraftList((ac ?? []) as Aircraft[]);
    setOperationTypes((ot ?? []) as OperationType[]);
    setFlights((fl ?? []) as Flight[]);
    setCrewMembers((cm ?? []) as CrewMember[]);
    setAssignments((fca ?? []) as FlightCrewAssignment[]);
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, []);

  const boardingPreview = form.scheduled_departure_at
    ? computeBoardingScheduledAt(localInputToISO(form.scheduled_departure_at))
    : null;

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    const departureISO = localInputToISO(form.scheduled_departure_at);
    const arrivalISO = localInputToISO(form.scheduled_arrival_at);
    const boardingISO = computeBoardingScheduledAt(departureISO);

    const payload = {
      aircraft_id: form.aircraft_id,
      flight_number: form.flight_number.trim().toUpperCase(),
      origin: form.origin.trim().toUpperCase(),
      destination: form.destination.trim().toUpperCase(),
      scheduled_departure_at: departureISO,
      scheduled_arrival_at: arrivalISO,
      boarding_scheduled_at: boardingISO,
      flight_type: form.flight_type,
      operation_type_id: form.operation_type_id || null,
      estimated_passengers: form.estimated_passengers ? Number(form.estimated_passengers) : null,
      created_by: profile?.id,
    };

    const { error } = editingId
      ? await supabase.from("flights").update(payload).eq("id", editingId)
      : await supabase.from("flights").insert(payload);

    setSaving(false);
    if (error) {
      setError(error.message);
      return;
    }
    resetForm();
    void load();
  }

  function startEdit(f: Flight) {
    setEditingId(f.id);
    setForm({
      aircraft_id: f.aircraft_id,
      flight_number: f.flight_number,
      origin: f.origin,
      destination: f.destination,
      scheduled_departure_at: isoToLocalInput(f.scheduled_departure_at),
      scheduled_arrival_at: isoToLocalInput(f.scheduled_arrival_at),
      flight_type: f.flight_type,
      operation_type_id: f.operation_type_id ?? "",
      estimated_passengers: f.estimated_passengers?.toString() ?? "",
    });
  }

  async function handleDelete(id: string) {
    if (!confirm("¿Eliminar este vuelo? Esta acción no se puede deshacer.")) return;
    await supabase.from("flights").delete().eq("id", id);
    void load();
  }

  async function handleAddCrew(flightId: string) {
    if (!crewToAdd) return;
    const { error } = await supabase.from("flight_crew_assignments").insert({
      flight_id: flightId,
      crew_member_id: crewToAdd,
      crew_role: roleToAdd,
    });
    if (!error) {
      setCrewToAdd("");
      void load();
    }
  }

  async function handleRemoveCrew(assignmentId: string) {
    await supabase.from("flight_crew_assignments").delete().eq("id", assignmentId);
    void load();
  }

  const aircraftById = new Map(aircraftList.map((a) => [a.id, a]));

  return (
    <div style={{ padding: 24, maxWidth: 1100 }}>
      <h1 style={{ fontSize: 22, marginBottom: 4 }}>Planificación de vuelos</h1>
      <p style={{ color: "var(--fw-text-muted)", marginBottom: 20, fontSize: 14 }}>
        Todas las horas se ingresan y almacenan en UTC. El embarque se calcula automáticamente.
      </p>

      <form onSubmit={handleSubmit} className="fw-card" style={{ padding: 18, marginBottom: 24 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14 }}>
          <div>
            <label className="fw-label">Nº de vuelo</label>
            <input
              className="fw-input"
              required
              value={form.flight_number}
              onChange={(e) => setForm((f) => ({ ...f, flight_number: e.target.value }))}
              placeholder="FL101"
            />
          </div>
          <div>
            <label className="fw-label">Aeronave</label>
            <select
              className="fw-select"
              required
              value={form.aircraft_id}
              onChange={(e) => setForm((f) => ({ ...f, aircraft_id: e.target.value }))}
            >
              <option value="">Seleccionar…</option>
              {aircraftList.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.registration}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="fw-label">Origen</label>
            <input
              className="fw-input"
              required
              value={form.origin}
              onChange={(e) => setForm((f) => ({ ...f, origin: e.target.value }))}
              placeholder="LPB"
            />
          </div>
          <div>
            <label className="fw-label">Destino</label>
            <input
              className="fw-input"
              required
              value={form.destination}
              onChange={(e) => setForm((f) => ({ ...f, destination: e.target.value }))}
              placeholder="VVI"
            />
          </div>

          <div>
            <label className="fw-label">Salida programada (UTC)</label>
            <input
              type="datetime-local"
              className="fw-input"
              required
              value={form.scheduled_departure_at}
              onChange={(e) => setForm((f) => ({ ...f, scheduled_departure_at: e.target.value }))}
            />
          </div>
          <div>
            <label className="fw-label">Llegada programada (UTC)</label>
            <input
              type="datetime-local"
              className="fw-input"
              required
              value={form.scheduled_arrival_at}
              onChange={(e) => setForm((f) => ({ ...f, scheduled_arrival_at: e.target.value }))}
            />
          </div>
          <div>
            <label className="fw-label">Tipo de vuelo</label>
            <select
              className="fw-select"
              value={form.flight_type}
              onChange={(e) => setForm((f) => ({ ...f, flight_type: e.target.value as FlightType }))}
            >
              {FLIGHT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="fw-label">Tipo de operación</label>
            <select
              className="fw-select"
              value={form.operation_type_id}
              onChange={(e) => setForm((f) => ({ ...f, operation_type_id: e.target.value }))}
            >
              <option value="">—</option>
              {operationTypes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="fw-label">Pasajeros estimados</label>
            <input
              type="number"
              min="0"
              className="fw-input"
              value={form.estimated_passengers}
              onChange={(e) => setForm((f) => ({ ...f, estimated_passengers: e.target.value }))}
            />
          </div>
          <div>
            <label className="fw-label">Embarque calculado</label>
            <div className="fw-mono" style={{ padding: "9px 0", color: "var(--fw-cyan)" }}>
              {boardingPreview ? formatUTCDateTime(boardingPreview) : "—"}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
          <button className="fw-btn fw-btn-primary" disabled={saving}>
            {saving ? "Guardando…" : editingId ? "Actualizar vuelo" : "Crear vuelo"}
          </button>
          {editingId && (
            <button type="button" className="fw-btn" onClick={resetForm}>
              Cancelar edición
            </button>
          )}
        </div>
        {error && <div style={{ color: "var(--fw-red)", fontSize: 13, marginTop: 10 }}>{error}</div>}
      </form>

      <div className="fw-card" style={{ overflow: "hidden" }}>
        <table className="fw-table">
          <thead>
            <tr>
              <th>Vuelo</th>
              <th>Aeronave</th>
              <th>Ruta</th>
              <th>Salida (UTC)</th>
              <th>Tipo</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6}>Cargando…</td>
              </tr>
            ) : (
              flights.map((f) => (
                <Fragment key={f.id}>
                  <tr>
                    <td className="fw-mono">{f.flight_number}</td>
                    <td>{aircraftById.get(f.aircraft_id)?.registration ?? "—"}</td>
                    <td>
                      {f.origin} → {f.destination}
                    </td>
                    <td className="fw-mono">{formatUTCDateTime(f.scheduled_departure_at)}</td>
                    <td>{f.flight_type}</td>
                    <td style={{ display: "flex", gap: 6 }}>
                      <button className="fw-btn" onClick={() => startEdit(f)}>
                        Editar
                      </button>
                      <button
                        className="fw-btn"
                        onClick={() => setExpandedFlightId(expandedFlightId === f.id ? null : f.id)}
                      >
                        Tripulación
                      </button>
                      <button className="fw-btn fw-btn-danger" onClick={() => handleDelete(f.id)}>
                        Eliminar
                      </button>
                    </td>
                  </tr>
                  {expandedFlightId === f.id && (
                    <tr>
                      <td colSpan={6} style={{ background: "var(--fw-bg-elevated)" }}>
                        <div style={{ padding: "12px 6px" }}>
                          <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                            <select
                              className="fw-select"
                              value={crewToAdd}
                              onChange={(e) => setCrewToAdd(e.target.value)}
                            >
                              <option value="">Tripulante…</option>
                              {crewMembers.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.full_name}
                                </option>
                              ))}
                            </select>
                            <select
                              className="fw-select"
                              value={roleToAdd}
                              onChange={(e) => setRoleToAdd(e.target.value as CrewRole)}
                              style={{ width: 120 }}
                            >
                              {CREW_ROLES.map((r) => (
                                <option key={r} value={r}>
                                  {r}
                                </option>
                              ))}
                            </select>
                            <button className="fw-btn fw-btn-primary" onClick={() => handleAddCrew(f.id)}>
                              Asignar
                            </button>
                          </div>
                          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                            {assignments
                              .filter((a) => a.flight_id === f.id)
                              .map((a) => (
                                <span key={a.id} className="fw-badge" style={{ gap: 8 }}>
                                  {a.crew_role} ·{" "}
                                  {crewMembers.find((c) => c.id === a.crew_member_id)?.full_name ?? "—"}
                                  <button
                                    onClick={() => handleRemoveCrew(a.id)}
                                    style={{
                                      border: "none",
                                      background: "none",
                                      color: "var(--fw-red)",
                                      cursor: "pointer",
                                      padding: 0,
                                    }}
                                  >
                                    ✕
                                  </button>
                                </span>
                              ))}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
