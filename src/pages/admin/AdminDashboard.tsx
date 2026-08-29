import { Link } from "react-router-dom";

const CARDS = [
  { to: "/admin/aircraft", title: "Aeronaves", desc: "Matrículas, designativos y estado activo." },
  { to: "/admin/flights", title: "Vuelos", desc: "Planificación de vuelos y horarios." },
  { to: "/admin/operation-types", title: "Tipos de operación", desc: "Pernocte, mantenimiento, parqueo, etc." },
  { to: "/admin/crew", title: "Tripulación", desc: "Alta de tripulantes por nombre." },
  { to: "/admin/crew-rotations", title: "Rotaciones", desc: "Agrupar vuelos de una misma tripulación." },
  { to: "/admin/users", title: "Usuarios", desc: "Crear usuarios y gestionar roles." },
];

export function AdminDashboard() {
  return (
    <div style={{ padding: 24 }}>
      <h1 style={{ fontSize: 22, marginBottom: 4 }}>Panel de administración</h1>
      <p style={{ color: "var(--fw-text-muted)", marginBottom: 24, fontSize: 14 }}>
        Configuración operativa de Flight Watch.
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 16 }}>
        {CARDS.map((c) => (
          <Link
            key={c.to}
            to={c.to}
            className="fw-card"
            style={{ padding: 18, textDecoration: "none", display: "block" }}
          >
            <div style={{ fontWeight: 600, marginBottom: 6 }}>{c.title}</div>
            <div style={{ fontSize: 13, color: "var(--fw-text-muted)" }}>{c.desc}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
