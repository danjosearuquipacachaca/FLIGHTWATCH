export function FullScreenLoader({ label = "Cargando…" }: { label?: string }) {
  return (
    <div
      style={{
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
        background: "var(--fw-bg)",
        color: "var(--fw-text-muted)",
      }}
    >
      <div
        style={{
          width: 34,
          height: 34,
          borderRadius: "50%",
          border: "3px solid var(--fw-border)",
          borderTopColor: "var(--fw-cyan)",
          animation: "fw-spin 0.8s linear infinite",
        }}
      />
      <span className="fw-mono" style={{ fontSize: 13 }}>
        {label}
      </span>
      <style>{`@keyframes fw-spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
