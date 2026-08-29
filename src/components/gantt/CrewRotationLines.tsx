interface RotationPoint {
  x: number;
  y: number;
  color: string;
  rotationId: string;
  sequence: number;
}

interface Props {
  points: RotationPoint[];
  width: number;
  height: number;
}

/**
 * Dibuja, mediante SVG superpuesto, una línea de color que conecta los vuelos
 * de una misma rotación de tripulación, en el orden de `sequence_order`.
 * Cuando la rotación cambia de aeronave, la línea cambia de fila (y) automáticamente
 * porque cada punto ya trae la posición y de la fila real de su aeronave.
 */
export function CrewRotationLines({ points, width, height }: Props) {
  const byRotation = new Map<string, RotationPoint[]>();
  points.forEach((p) => {
    const arr = byRotation.get(p.rotationId) ?? [];
    arr.push(p);
    byRotation.set(p.rotationId, arr);
  });

  return (
    <svg
      width={width}
      height={height}
      style={{ position: "absolute", top: 0, left: 0, pointerEvents: "none", zIndex: 3 }}
    >
      {Array.from(byRotation.entries()).map(([rotationId, pts]) => {
        const sorted = [...pts].sort((a, b) => a.sequence - b.sequence);
        const path = sorted
          .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
          .join(" ");
        const color = sorted[0]?.color ?? "var(--fw-violet)";
        return (
          <g key={rotationId}>
            <path
              d={path}
              fill="none"
              stroke={color}
              strokeWidth={2}
              strokeDasharray="5 4"
              opacity={0.85}
            />
            {sorted.map((p, i) => (
              <circle key={i} cx={p.x} cy={p.y} r={3.5} fill={color} />
            ))}
          </g>
        );
      })}
    </svg>
  );
}
