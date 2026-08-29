import { useEffect, useState, FormEvent } from "react";
import { supabase } from "../../lib/supabase";
import type { Aircraft } from "../../types";

export function AircraftAdmin() {
  const [list, setList] = useState<Aircraft[]>([]);
  const [loading, setLoading] = useState(true);
  const [registration, setRegistration] = useState("");
  const [designator, setDesignator] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase
      .from("aircraft")
      .select("*")
      .order("registration", { ascending: true });
    if (!error) setList((data ?? []) as Aircraft[]);
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const { error } = await supabase.from("aircraft").insert({
      registration: registration.trim().toUpperCase(),
      designator: designator.trim() || null,
      active: true,
    });
    setSaving(false);
    if (error) {
      setError(error.message);
      return;
    }
    setRegistration("");
    setDesignator("");
    void load();
  }

  async function toggleActive(a: Aircraft) {
    await supabase.from("aircraft").update({ active: !a.active }).eq("id", a.id);
    void load();
  }

  return (
    <div style={{ padding: 24, maxWidth: 900 }}>
      <h1 style={{ fontSize: 22, marginBottom: 4 }}>Aeronaves</h1>
      <p style={{ color: "var(--fw-text-muted)", marginBottom: 20, fontSize: 14 }}>
        Se muestran en el Flight Watch ordenadas por matrícula (ASC).
      </p>

      <form onSubmit={handleCreate} className="fw-card" style={{ padding: 18, marginBottom: 24 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 12, alignItems: "end" }}>
          <div>
            <label className="fw-label">Matrícula</label>
            <input
              className="fw-input"
              required
              value={registration}
              onChange={(e) => setRegistration(e.target.value)}
              placeholder="CP-ABC"
            />
          </div>
          <div>
            <label className="fw-label">Designativo</label>
            <input
              className="fw-input"
              value={designator}
              onChange={(e) => setDesignator(e.target.value)}
              placeholder="B738"
            />
          </div>
          <button className="fw-btn fw-btn-primary" disabled={saving}>
            {saving ? "Creando…" : "Agregar aeronave"}
          </button>
        </div>
        {error && <div style={{ color: "var(--fw-red)", fontSize: 13, marginTop: 10 }}>{error}</div>}
      </form>

      <div className="fw-card" style={{ overflow: "hidden" }}>
        <table className="fw-table">
          <thead>
            <tr>
              <th>Matrícula</th>
              <th>Designativo</th>
              <th>Estado</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4}>Cargando…</td>
              </tr>
            ) : (
              list.map((a) => (
                <tr key={a.id}>
                  <td className="fw-mono">{a.registration}</td>
                  <td>{a.designator ?? "—"}</td>
                  <td>
                    <span
                      className="fw-badge"
                      style={{
                        color: a.active ? "var(--fw-green)" : "var(--fw-text-dim)",
                        borderColor: a.active ? "var(--fw-green)" : "var(--fw-border)",
                      }}
                    >
                      {a.active ? "Activa" : "Inactiva"}
                    </span>
                  </td>
                  <td>
                    <button className="fw-btn" onClick={() => toggleActive(a)}>
                      {a.active ? "Desactivar" : "Activar"}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
