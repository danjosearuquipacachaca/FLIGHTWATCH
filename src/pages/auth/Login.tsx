import { useState, FormEvent } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../hooks/useAuth";

export function Login() {
  const { session, loading } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!loading && session) {
    const from = (location.state as any)?.from?.pathname ?? "/flight-watch";
    return <Navigate to={from} replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setSubmitting(false);
    if (error) {
      setError(
        error.message === "Invalid login credentials"
          ? "Correo o contraseña incorrectos."
          : error.message
      );
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
    >
      <div className="fw-card" style={{ width: 380, padding: 32 }}>
        <div style={{ marginBottom: 28 }}>
          <div
            className="fw-mono"
            style={{
              color: "var(--fw-cyan)",
              fontSize: 12,
              letterSpacing: "0.12em",
              marginBottom: 6,
            }}
          >
            UTC · OPERATIONS
          </div>
          <h1 style={{ fontSize: 26 }}>Flight Watch</h1>
          <p style={{ color: "var(--fw-text-muted)", fontSize: 14, marginTop: 6 }}>
            Inicia sesión para acceder al monitor de operaciones.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 16 }}>
            <label className="fw-label" htmlFor="email">
              Correo electrónico
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="username"
              className="fw-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="usuario@aerolinea.com"
            />
          </div>

          <div style={{ marginBottom: 20 }}>
            <label className="fw-label" htmlFor="password">
              Contraseña
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              className="fw-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          {error && (
            <div
              style={{
                background: "rgba(255,77,94,0.1)",
                border: "1px solid var(--fw-red)",
                color: "var(--fw-red)",
                fontSize: 13,
                padding: "8px 12px",
                borderRadius: 6,
                marginBottom: 16,
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            className="fw-btn fw-btn-primary"
            style={{ width: "100%", justifyContent: "center" }}
            disabled={submitting}
          >
            {submitting ? "Ingresando…" : "Ingresar"}
          </button>
        </form>
      </div>
    </div>
  );
}
