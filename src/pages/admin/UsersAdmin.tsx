import { useEffect, useState, FormEvent } from "react";
import { supabase } from "../../lib/supabase";
import { supabaseAdminCreation } from "../../lib/supabaseAdminCreation";
import type { Profile, UserRole } from "../../types";
import { useAuth } from "../../hooks/useAuth";

export function UsersAdmin() {
  const { profile: currentProfile } = useAuth();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error) setProfiles((data ?? []) as Profile[]);
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleCreateUser(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setCreating(true);

    // IMPORTANTE: se usa el segundo cliente (persistSession: false) para que
    // signUp() NO reemplace la sesión activa del administrador en el navegador.
    const { data, error: signUpError } = await supabaseAdminCreation.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: fullName.trim() },
      },
    });

    if (signUpError) {
      setCreating(false);
      setError(signUpError.message);
      return;
    }

    // El trigger de la base de datos crea automáticamente el `profile` con
    // rol `staff` por defecto. Aquí solo actualizamos el nombre completo,
    // usando el cliente principal (autenticado como admin, permitido por RLS).
    if (data.user) {
      await supabase
        .from("profiles")
        .update({ full_name: fullName.trim() })
        .eq("id", data.user.id);
    }

    setCreating(false);
    setFullName("");
    setEmail("");
    setPassword("");
    setMessage("Usuario creado correctamente con rol 'staff'.");
    void load();
  }

  async function handleRoleChange(userId: string, role: UserRole) {
    if (userId === currentProfile?.id) {
      setError("No puedes cambiar tu propio rol.");
      return;
    }
    const { error } = await supabase.from("profiles").update({ role }).eq("id", userId);
    if (error) {
      setError(error.message);
      return;
    }
    void load();
  }

  return (
    <div style={{ padding: 24, maxWidth: 900 }}>
      <h1 style={{ fontSize: 22, marginBottom: 4 }}>Usuarios</h1>
      <p style={{ color: "var(--fw-text-muted)", marginBottom: 20, fontSize: 14 }}>
        Los usuarios nuevos se crean con rol <strong>staff</strong> por defecto. Cambia el rol
        desde la tabla si corresponde.
      </p>

      <form onSubmit={handleCreateUser} className="fw-card" style={{ padding: 18, marginBottom: 24 }}>
        <h2 style={{ fontSize: 15, marginBottom: 14 }}>Crear nuevo usuario</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14 }}>
          <div>
            <label className="fw-label">Nombre completo</label>
            <input
              className="fw-input"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
          <div>
            <label className="fw-label">Correo electrónico</label>
            <input
              type="email"
              className="fw-input"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="fw-label">Contraseña</label>
            <input
              type="password"
              className="fw-input"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </div>
        <button className="fw-btn fw-btn-primary" style={{ marginTop: 14 }} disabled={creating}>
          {creating ? "Creando…" : "Crear usuario"}
        </button>
        {message && <div style={{ color: "var(--fw-green)", fontSize: 13, marginTop: 10 }}>{message}</div>}
        {error && <div style={{ color: "var(--fw-red)", fontSize: 13, marginTop: 10 }}>{error}</div>}
      </form>

      <div className="fw-card" style={{ overflow: "hidden" }}>
        <table className="fw-table">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Rol</th>
              <th>Cambiar rol</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={3}>Cargando…</td>
              </tr>
            ) : (
              profiles.map((p) => (
                <tr key={p.id}>
                  <td>{p.full_name ?? "—"}</td>
                  <td>
                    <span
                      className="fw-badge"
                      style={{
                        color: p.role === "admin" ? "var(--fw-amber)" : "var(--fw-cyan)",
                        borderColor: p.role === "admin" ? "var(--fw-amber)" : "var(--fw-cyan-dim)",
                      }}
                    >
                      {p.role}
                    </span>
                  </td>
                  <td>
                    <select
                      className="fw-select"
                      style={{ width: 140 }}
                      value={p.role}
                      disabled={p.id === currentProfile?.id}
                      onChange={(e) => handleRoleChange(p.id, e.target.value as UserRole)}
                    >
                      <option value="admin">admin</option>
                      <option value="staff">staff</option>
                    </select>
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
