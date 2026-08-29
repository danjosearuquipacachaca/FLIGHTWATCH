import { useEffect, useState, FormEvent } from "react";
import { useParams, Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useAuth } from "../hooks/useAuth";
import { formatUTCDateTime, isoToLocalInput, localInputToISO } from "../lib/datetime";
import type {
  Aircraft,
  CrewMember,
  Flight,
  FlightCrewAssignment,
  FlightOperation,
} from "../types";

type OpFormState = {
  actual_boarding_at: string;
  off_blocks_at: string;
  takeoff_at: string;
  landing_at: string;
  on_blocks_at: string;
  arrival_fuel_kg: string;
  required_fuel_kg: string;
  total_fuel_kg: string;
  extra_trip: boolean;
  extra_information: string;
  notes: string;
};

const emptyForm: OpFormState = {
  actual_boarding_at: "",
  off_blocks_at: "",
  takeoff_at: "",
  landing_at: "",
  on_blocks_at: "",
  arrival_fuel_kg: "",
  required_fuel_kg: "",
  total_fuel_kg: "",
  extra_trip: false,
  extra_information: "",
  notes: "",
};

export function FlightDetail() {
  const { id } = useParams<{ id: string }>();
  const { profile } = useAuth();

  const [flight, setFlight] = useState<Flight | null>(null);
  const [aircraft, setAircraft] = useState<Aircraft | null>(null);
  const [operation, setOperation] = useState<FlightOperation | null>(null);
  const [crew, setCrew] = useState<(FlightCrewAssignment & { crew_members: CrewMember })[]>([]);
  const [form, setForm] = useState<OpFormState>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    void load(id);
  }, [id]);

  async function load(flightId: string) {
    setLoading(true);
    setError(null);
    const { data: flightData, error: flightErr } = await supabase
      .from("flights")
      .select("*")
      .eq("id", flightId)
      .single();

    if (flightErr || !flightData) {
      setError("No se encontró el vuelo.");
      setLoading(false);
      return;
    }
    setFlight(flightData as Flight);

    const [{ data: acData }, { data: opData }, { data: crewData }] = await Promise.all([
      supabase.from("aircraft").select("*").eq("id", flightData.aircraft_id).single(),
      supabase.from("flight_operations").select("*").eq("flight_id", flightId).maybeSingle(),
      supabase
        .from("flight_crew_assignments")
        .select("*, crew_members(*)")
        .eq("flight_id", flightId),
    ]);

    setAircraft((acData as Aircraft) ?? null);
    setCrew((crewData as any) ?? []);

    if (opData) {
      const op = opData as FlightOperation;
      setOperation(op);
      setForm({
        actual_boarding_at: isoToLocalInput(op.actual_boarding_at),
        off_blocks_at: isoToLocalInput(op.off_blocks_at),
        takeoff_at: isoToLocalInput(op.takeoff_at),
        landing_at: isoToLocalInput(op.landing_at),
        on_blocks_at: isoToLocalInput(op.on_blocks_at),
        arrival_fuel_kg: op.arrival_fuel_kg?.toString() ?? "",
        required_fuel_kg: op.required_fuel_kg?.toString() ?? "",
        total_fuel_kg: op.total_fuel_kg?.toString() ?? "",
        extra_trip: op.extra_trip,
        extra_information: op.extra_information ?? "",
        notes: op.notes ?? "",
      });
    }
    setLoading(false);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!id || !profile) return;
    setSaving(true);
    setMessage(null);
    setError(null);

    const payload = {
      flight_id: id,
      actual_boarding_at: form.actual_boarding_at ? localInputToISO(form.actual_boarding_at) : null,
      off_blocks_at: form.off_blocks_at ? localInputToISO(form.off_blocks_at) : null,
      takeoff_at: form.takeoff_at ? localInputToISO(form.takeoff_at) : null,
      landing_at: form.landing_at ? localInputToISO(form.landing_at) : null,
      on_blocks_at: form.on_blocks_at ? localInputToISO(form.on_blocks_at) : null,
      arrival_fuel_kg: form.arrival_fuel_kg ? Number(form.arrival_fuel_kg) : null,
      required_fuel_kg: form.required_fuel_kg ? Number(form.required_fuel_kg) : null,
      total_fuel_kg: form.total_fuel_kg ? Number(form.total_fuel_kg) : null,
      extra_trip: form.extra_trip,
      extra_information: form.extra_information || null,
      notes: form.notes || null,
      updated_by: profile.id,
    };

    const { data, error } = operation
      ? await supabase
          .from("flight_operations")
          .update(payload)
          .eq("id", operation.id)
          .select()
          .single()
      : await supabase.from("flight_operations").insert(payload).select().single();

    setSaving(false);
    if (error) {
      setError(error.message);
      return;
    }
    setOperation(data as FlightOperation);
    setMessage("Datos operacionales guardados.");
  }

  if (loading) return <div style={{ padding: 24 }}>Cargando…</div>;
  if (error && !flight) return <div style={{ padding: 24, color: "var(--fw-red)" }}>{error}</div>;
  if (!flight) return null;

  return (
    <div style={{ padding: 24, maxWidth: 920 }}>
      <Link to="/flight-watch" style={{ fontSize: 13, color: "var(--fw-text-muted)" }}>
        ← Volver al Flight Watch
      </Link>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginTop: 12 }}>
        <div>
          <h1 style={{ fontSize: 26 }}>{flight.flight_number}</h1>
          <p style={{ color: "var(--fw-text-muted)", marginTop: 4 }}>
            {flight.origin} → {flight.destination} · {aircraft?.registration ?? "—"} ·{" "}
            {flight.flight_type}
          </p>
        </div>
        <span className="fw-badge" style={{ color: "var(--fw-cyan)", borderColor: "var(--fw-cyan-dim)" }}>
          {flight.status}
        </span>
      </div>

      <section className="fw-card" style={{ padding: 20, marginTop: 20 }}>
        <h2 style={{ fontSize: 15, marginBottom: 14 }}>Planificación</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, fontSize: 14 }}>
          <Field label="Embarque programado" value={formatUTCDateTime(flight.boarding_scheduled_at)} />
          <Field label="Salida programada" value={formatUTCDateTime(flight.scheduled_departure_at)} />
          <Field label="Llegada programada" value={formatUTCDateTime(flight.scheduled_arrival_at)} />
          <Field label="Pasajeros estimados" value={flight.estimated_passengers?.toString() ?? "—"} />
        </div>
      </section>

      <section className="fw-card" style={{ padding: 20, marginTop: 20 }}>
        <h2 style={{ fontSize: 15, marginBottom: 14 }}>Tripulación asignada</h2>
        {crew.length === 0 ? (
          <p style={{ color: "var(--fw-text-muted)", fontSize: 13 }}>
            Sin tripulación asignada todavía.
          </p>
        ) : (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {crew.map((c) => (
              <span key={c.id} className="fw-badge" style={{ color: "var(--fw-text)" }}>
                {c.crew_role} · {c.crew_members?.full_name}
              </span>
            ))}
          </div>
        )}
      </section>

      <section className="fw-card" style={{ padding: 20, marginTop: 20 }}>
        <h2 style={{ fontSize: 15, marginBottom: 4 }}>Datos operacionales reales</h2>
        <p style={{ fontSize: 12, color: "var(--fw-text-muted)", marginBottom: 16 }}>
          Todas las horas se registran en UTC.
        </p>

        <form onSubmit={handleSave}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
            <DateTimeInput
              label="Embarque real"
              value={form.actual_boarding_at}
              onChange={(v) => setForm((f) => ({ ...f, actual_boarding_at: v }))}
            />
            <DateTimeInput
              label="Fuera calzos"
              value={form.off_blocks_at}
              onChange={(v) => setForm((f) => ({ ...f, off_blocks_at: v }))}
            />
            <DateTimeInput
              label="Despegue"
              value={form.takeoff_at}
              onChange={(v) => setForm((f) => ({ ...f, takeoff_at: v }))}
            />
            <DateTimeInput
              label="Aterrizaje"
              value={form.landing_at}
              onChange={(v) => setForm((f) => ({ ...f, landing_at: v }))}
            />
            <DateTimeInput
              label="Puesta de calzos"
              value={form.on_blocks_at}
              onChange={(v) => setForm((f) => ({ ...f, on_blocks_at: v }))}
            />
          </div>

          <h3 style={{ fontSize: 13, color: "var(--fw-text-muted)", marginTop: 22, marginBottom: 10 }}>
            Combustible (kg)
          </h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
            <NumberInput
              label="Combustible de llegada"
              value={form.arrival_fuel_kg}
              onChange={(v) => setForm((f) => ({ ...f, arrival_fuel_kg: v }))}
            />
            <NumberInput
              label="Combustible requerido"
              value={form.required_fuel_kg}
              onChange={(v) => setForm((f) => ({ ...f, required_fuel_kg: v }))}
            />
            <NumberInput
              label="Combustible total"
              value={form.total_fuel_kg}
              onChange={(v) => setForm((f) => ({ ...f, total_fuel_kg: v }))}
            />
          </div>

          <h3 style={{ fontSize: 13, color: "var(--fw-text-muted)", marginTop: 22, marginBottom: 10 }}>
            Información adicional
          </h3>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
            <input
              id="extra_trip"
              type="checkbox"
              checked={form.extra_trip}
              onChange={(e) => setForm((f) => ({ ...f, extra_trip: e.target.checked }))}
            />
            <label htmlFor="extra_trip" style={{ fontSize: 14 }}>
              Tripulación extra (EXTRATRIP)
            </label>
          </div>
          <div style={{ marginBottom: 14 }}>
            <label className="fw-label">Información extra</label>
            <textarea
              className="fw-textarea"
              rows={2}
              value={form.extra_information}
              onChange={(e) => setForm((f) => ({ ...f, extra_information: e.target.value }))}
            />
          </div>
          <div style={{ marginBottom: 18 }}>
            <label className="fw-label">Notas</label>
            <textarea
              className="fw-textarea"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            />
          </div>

          {message && (
            <div style={{ color: "var(--fw-green)", fontSize: 13, marginBottom: 12 }}>{message}</div>
          )}
          {error && <div style={{ color: "var(--fw-red)", fontSize: 13, marginBottom: 12 }}>{error}</div>}

          <button type="submit" className="fw-btn fw-btn-primary" disabled={saving}>
            {saving ? "Guardando…" : "Guardar datos operacionales"}
          </button>
        </form>
      </section>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="fw-label">{label}</div>
      <div className="fw-mono">{value}</div>
    </div>
  );
}

function DateTimeInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="fw-label">{label} (UTC)</label>
      <input
        type="datetime-local"
        className="fw-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function NumberInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="fw-label">{label}</label>
      <input
        type="number"
        min="0"
        step="1"
        className="fw-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
