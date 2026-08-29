import type { AircraftOperation, OperationType } from "../../types";
import { xForDate, widthForRange } from "./ganttScale";

interface Props {
  operation: AircraftOperation;
  operationType: OperationType | undefined;
  rangeStart: Date;
}

export function AircraftOperationBlock({ operation, operationType, rangeStart }: Props) {
  const left = xForDate(rangeStart, operation.start_at);
  const width = widthForRange(rangeStart, operation.start_at, operation.end_at);

  return (
    <div
      title={`${operationType?.name ?? "Operación"}${
        operation.location ? " · " + operation.location : ""
      }`}
      style={{
        position: "absolute",
        left,
        width: Math.max(30, width),
        top: 8,
        height: 36,
        borderRadius: 6,
        background: "repeating-linear-gradient(45deg, #1a2740, #1a2740 6px, #223252 6px, #223252 12px)",
        border: "1px dashed var(--fw-violet)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      {width > 50 && (
        <span
          style={{
            fontSize: 10,
            fontWeight: 600,
            color: "var(--fw-violet)",
            textTransform: "uppercase",
            letterSpacing: "0.04em",
            padding: "0 4px",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {operationType?.name ?? "Operación"}
        </span>
      )}
    </div>
  );
}
