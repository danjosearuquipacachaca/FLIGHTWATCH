import type { CSSProperties } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useCurrentTime } from "../../hooks/useCurrentTime";

const navItemStyle = ({ isActive }: { isActive: boolean }): CSSProperties => ({
  display: "block",
  padding: "9px 14px",
  borderRadius: 6,
  fontSize: 14,
  fontWeight: 500,
  color: isActive ? "var(--fw-text)" : "var(--fw-text-muted)",
  background: isActive ? "var(--fw-panel-2)" : "transparent",
  borderLeft: isActive ? "2px solid var(--fw-cyan)" : "2px solid transparent",
  textDecoration: "none",
});

export function Layout() {
  const { profile, signOut, isAdmin } = useAuth();
  const now = useCurrentTime(1000);
  const utc = now.toISOString().slice(11, 19);

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <aside
        style={{
          width: 220,
          flexShrink: 0,
          borderRight: "1px solid var(--fw-border-soft)",
          background: "var(--fw-bg-elevated)",
          padding: "20px 14px",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div style={{ padding: "0 6px", marginBottom: 24 }}>
          <div style={{ fontSize: 17, fontWeight: 700, fontFamily: "var(--fw-font-display)" }}>
            ✈ Flight Watch
          </div>
          <div className="fw-mono" style={{ fontSize: 12, color: "var(--fw-cyan)", marginTop: 4 }}>
            {utc} UTC
          </div>
        </div>

        <nav style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <NavLink to="/flight-watch" style={navItemStyle}>
            Flight Watch
          </NavLink>

          {isAdmin && (
            <>
              <div
                className="fw-label"
                style={{ marginTop: 20, marginBottom: 4, padding: "0 14px" }}
              >
                Administración
              </div>
              <NavLink to="/admin" style={navItemStyle} end>
                Panel admin
              </NavLink>
              <NavLink to="/admin/aircraft" style={navItemStyle}>
                Aeronaves
              </NavLink>
              <NavLink to="/admin/flights" style={navItemStyle}>
                Vuelos
              </NavLink>
              <NavLink to="/admin/operation-types" style={navItemStyle}>
                Tipos de operación
              </NavLink>
              <NavLink to="/admin/crew" style={navItemStyle}>
                Tripulación
              </NavLink>
              <NavLink to="/admin/crew-rotations" style={navItemStyle}>
                Rotaciones
              </NavLink>
              <NavLink to="/admin/users" style={navItemStyle}>
                Usuarios
              </NavLink>
            </>
          )}
        </nav>

        <div style={{ marginTop: "auto", paddingTop: 20 }}>
          <div style={{ padding: "0 6px", marginBottom: 10 }}>
            <div style={{ fontSize: 13, fontWeight: 600 }}>
              {profile?.full_name ?? "Usuario"}
            </div>
            <div
              className="fw-badge"
              style={{
                marginTop: 6,
                color: isAdmin ? "var(--fw-amber)" : "var(--fw-cyan)",
                borderColor: isAdmin ? "var(--fw-amber)" : "var(--fw-cyan-dim)",
              }}
            >
              {profile?.role ?? "—"}
            </div>
          </div>
          <button className="fw-btn" style={{ width: "100%" }} onClick={() => signOut()}>
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main style={{ flex: 1, minWidth: 0, background: "var(--fw-bg)" }}>
        <Outlet />
      </main>
    </div>
  );
}
