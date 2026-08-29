import { useEffect, useState, FormEvent } from "react";
import { supabase } from "../../lib/supabase";
import type { CrewMember } from "../../types";

export function CrewAdmin() {
  const [list, setList] = useState<CrewMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase.from("crew_members").select("*").order("full_name");
    if (!error) setList((data ?? []) as CrewMember[]);
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const { error } = await supabase.from("crew_members").insert({
      full_name: fullName.trim(),
      active: true,
    });
    setSaving(false);
    if (error) {
      setError(error.message);
      return;
    }
    setFullName("");
    void load();
  }

  async function toggleActive(c: CrewMember) {
    await supabase.from("crew_members").update({ active: !c.active }).eq("id", c.id);
    void load();
  }

  return (
    <div style={{ padding: 24, maxWidth: 800 }}>
      <h1 style={{ fontSize: 22, marginBottom: 4 }}>Tripulación</h1>
      <p style={{ color: "var(--fw-text-muted)", marginBottom: 20, fontSize: 14 }}>
        La tripulación se asigna por nombre; no requiere ser un usuario del sistema.
      </p>

      <form onSubmit={handleCreate} className="fw-card" style={{ padding: 18, marginBottom: 24 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 12, alignItems: "end" }}>
          <div>
            <label className="fw-label">Nombre completo</label>
            <input
              className="fw-input"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Juan Pérez"
            />
          </div>
          <button className="fw-btn fw-btn-primary" disabled={saving}>
            {saving ? "Creando…" : "Agregar tripulante"}
          </button>
        </div>
        {error && <div style={{ color: "var(--fw-red)", fontSize: 13, marginTop: 10 }}>{error}</div>}
      </form>

      <div className="fw-card" style={{ overflow: "hidden" }}>
        <table className="fw-table">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Estado</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={3}>Cargando…</td>
              </tr>
            ) : (
              list.map((c) => (
                <tr key={c.id}>
                  <td>{c.full_name}</td>
                  <td>
                    <span
                      className="fw-badge"
                      style={{
                        color: c.active ? "var(--fw-green)" : "var(--fw-text-dim)",
                        borderColor: c.active ? "var(--fw-green)" : "var(--fw-border)",
                      }}
                    >
                      {c.active ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td>
                    <button className="fw-btn" onClick={() => toggleActive(c)}>
                      {c.active ? "Desactivar" : "Activar"}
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
