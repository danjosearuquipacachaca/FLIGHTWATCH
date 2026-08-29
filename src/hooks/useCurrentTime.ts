import { useEffect, useState } from "react";

/**
 * Devuelve la hora actual (Date) y se actualiza cada `intervalMs` (por defecto 1000 ms).
 * Usado para mover la línea roja de "ahora" en el Gantt sin recargar la página.
 */
export function useCurrentTime(intervalMs = 1000): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => {
      setNow(new Date());
    }, intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);

  return now;
}
