import { useEffect, useState, FormEvent } from "react";
import { supabase } from "../../lib/supabase";
import type { OperationType } from "../../types";

export function OperationTypesAdmin() {
  const [list, setList] = useState<OperationType[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase.from("operation_types").select("*").order("name");
    if (!error) setList((data ?? []) as OperationType[]);
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const { error } = await supabase.from("operation_types").insert({
      name: name.trim(),
      description: description.trim() || null,
      active: true,
    });
    setSaving(false);
    if (error) {
      setError(error.message);
      return;
    }
    setName("");
    setDescription("");
    void load();
  }

  async function toggleActive(t: OperationType) {
    await supabase.from("operation_types").update({ active: !t.active }).eq("id", t.id);
    void load();
  }

  return (
    <div style={{ padding: 24, maxWidth: 900 }}>
      <h1 style={{ fontSize: 22, marginBottom: 4 }}>Tipos de operación</h1>
      <p style={{ color: "var(--fw-text-muted)", marginBottom: 20, fontSize: 14 }}>
        Ej: Pernocte, Parqueo, Mantenimiento, Reserva. Usados en las operaciones entre vuelos.
      </p>

      <form onSubmit={handleCreate} className="fw-card" style={{ padding: 18, marginBottom: 24 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr auto", gap: 12, alignItems: "end" }}>
          <div>
            <label className="fw-label">Nombre</label>
            <input
              className="fw-input"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Pernocte"
            />
          </div>
          <div>
            <label className="fw-label">Descripción</label>
            <input
              className="fw-input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Aeronave permanece en tierra durante la noche"
            />
          </div>
          <button className="fw-btn fw-btn-primary" disabled={saving}>
            {saving ? "Creando…" : "Agregar"}
          </button>
        </div>
        {error && <div style={{ color: "var(--fw-red)", fontSize: 13, marginTop: 10 }}>{error}</div>}
      </form>

      <div className="fw-card" style={{ overflow: "hidden" }}>
        <table className="fw-table">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Descripción</th>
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
              list.map((t) => (
                <tr key={t.id}>
                  <td>{t.name}</td>
                  <td>{t.description ?? "—"}</td>
                  <td>
                    <span
                      className="fw-badge"
                      style={{
                        color: t.active ? "var(--fw-green)" : "var(--fw-text-dim)",
                        borderColor: t.active ? "var(--fw-green)" : "var(--fw-border)",
                      }}
                    >
                      {t.active ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td>
                    <button className="fw-btn" onClick={() => toggleActive(t)}>
                      {t.active ? "Desactivar" : "Activar"}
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
