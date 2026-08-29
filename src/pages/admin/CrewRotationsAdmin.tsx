import { useEffect, useState, FormEvent } from "react";
import { supabase } from "../../lib/supabase";
import type { CrewRotation, CrewRotationFlight, Flight } from "../../types";

const PALETTE = [
  "#33d9d9",
  "#f5a623",
  "#45d68a",
  "#ff4d5e",
  "#8c7cf0",
  "#e0587a",
  "#4fa8f0",
  "#e0c14b",
];

function randomColor(): string {
  return PALETTE[Math.floor(Math.random() * PALETTE.length)];
}

export function CrewRotationsAdmin() {
  const [rotations, setRotations] = useState<CrewRotation[]>([]);
  const [flights, setFlights] = useState<Flight[]>([]);
  const [links, setLinks] = useState<CrewRotationFlight[]>([]);
  const [name, setName] = useState("");
  const [selectedRotationId, setSelectedRotationId] = useState<string | null>(null);
  const [flightToAdd, setFlightToAdd] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const [{ data: rotData }, { data: flightData }, { data: linkData }] = await Promise.all([
      supabase.from("crew_rotations").select("*").order("created_at", { ascending: false }),
      supabase
        .from("flights")
        .select("*")
        .order("scheduled_departure_at", { ascending: true })
        .limit(300),
      supabase.from("crew_rotation_flights").select("*"),
    ]);
    setRotations((rotData ?? []) as CrewRotation[]);
    setFlights((flightData ?? []) as Flight[]);
    setLinks((linkData ?? []) as CrewRotationFlight[]);
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleCreateRotation(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const { error } = await supabase.from("crew_rotations").insert({
      name: name.trim(),
      color: randomColor(),
    });
    if (error) {
      setError(error.message);
      return;
    }
    setName("");
    void load();
  }

  const rotationLinks = links
    .filter((l) => l.crew_rotation_id === selectedRotationId)
    .sort((a, b) => a.sequence_order - b.sequence_order);

  async function handleAddFlight() {
    if (!selectedRotationId || !flightToAdd) return;
    const nextSeq =
      rotationLinks.length > 0
        ? Math.max(...rotationLinks.map((l) => l.sequence_order)) + 1
        : 1;
    const { error } = await supabase.from("crew_rotation_flights").insert({
      crew_rotation_id: selectedRotationId,
      flight_id: flightToAdd,
      sequence_order: nextSeq,
    });
    if (error) {
      setError(error.message);
      return;
    }
    setFlightToAdd("");
    void load();
  }

  async function handleRemoveLink(linkId: string) {
    await supabase.from("crew_rotation_flights").delete().eq("id", linkId);
    void load();
  }

  const flightById = new Map(flights.map((f) => [f.id, f]));

  return (
    <div style={{ padding: 24, maxWidth: 1000 }}>
      <h1 style={{ fontSize: 22, marginBottom: 4 }}>Rotaciones de tripulación</h1>
      <p style={{ color: "var(--fw-text-muted)", marginBottom: 20, fontSize: 14 }}>
        Agrupa vuelos operados por la misma tripulación. Cada rotación se dibuja como una
        línea de color que conecta sus vuelos en el Flight Watch, incluso al cambiar de aeronave.
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "320px 1fr", gap: 20 }}>
        <div>
          <form onSubmit={handleCreateRotation} className="fw-card" style={{ padding: 16, marginBottom: 16 }}>
            <label className="fw-label">Nueva rotación</label>
            <input
              className="fw-input"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Rotación A"
              style={{ marginBottom: 10 }}
            />
            <button className="fw-btn fw-btn-primary" style={{ width: "100%" }}>
              Crear rotación
            </button>
            {error && <div style={{ color: "var(--fw-red)", fontSize: 13, marginTop: 8 }}>{error}</div>}
          </form>

          <div className="fw-card" style={{ padding: 8 }}>
            {loading && <div style={{ padding: 10, fontSize: 13 }}>Cargando…</div>}
            {rotations.map((r) => (
              <button
                key={r.id}
                onClick={() => setSelectedRotationId(r.id)}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "9px 10px",
                  borderRadius: 6,
                  border: "none",
                  background: selectedRotationId === r.id ? "var(--fw-panel-2)" : "transparent",
                  color: "var(--fw-text)",
                  textAlign: "left",
                  fontSize: 14,
                }}
              >
                <span
                  style={{ width: 10, height: 10, borderRadius: "50%", background: r.color, flexShrink: 0 }}
                />
                {r.name}
              </button>
            ))}
          </div>
        </div>

        <div className="fw-card" style={{ padding: 18 }}>
          {!selectedRotationId ? (
            <p style={{ color: "var(--fw-text-muted)", fontSize: 14 }}>
              Selecciona una rotación para gestionar sus vuelos.
            </p>
          ) : (
            <>
              <h2 style={{ fontSize: 15, marginBottom: 14 }}>
                Vuelos de la rotación ({rotationLinks.length})
              </h2>

              <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
                <select
                  className="fw-select"
                  value={flightToAdd}
                  onChange={(e) => setFlightToAdd(e.target.value)}
                >
                  <option value="">Seleccionar vuelo…</option>
                  {flights.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.flight_number} · {f.origin}→{f.destination} ·{" "}
                      {new Date(f.scheduled_departure_at).toISOString().slice(0, 16)}z
                    </option>
                  ))}
                </select>
                <button className="fw-btn fw-btn-primary" onClick={handleAddFlight}>
                  Añadir a la rotación
                </button>
              </div>

              <ol style={{ display: "flex", flexDirection: "column", gap: 8, paddingLeft: 18 }}>
                {rotationLinks.map((l) => {
                  const f = flightById.get(l.flight_id);
                  return (
                    <li key={l.id} style={{ fontSize: 14 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span>
                          <strong>{f?.flight_number ?? "—"}</strong>{" "}
                          <span style={{ color: "var(--fw-text-muted)" }}>
                            {f ? `${f.origin} → ${f.destination}` : ""}
                          </span>
                        </span>
                        <button className="fw-btn fw-btn-danger" onClick={() => handleRemoveLink(l.id)}>
                          Quitar
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
