import { LinePath } from "@visx/shape";
import { scaleLinear } from "@visx/scale";

interface SparkPoint {
  i: number;
  v: number | null;
}

// A tiny inline trend line. Renders a real series only; if there are fewer than
// two defined points it returns null so callers can show an explicit "no data"
// dash instead of an empty or fabricated chart.
export function Sparkline({
  data,
  width,
  height,
  color = "#60a5fa",
  strokeWidth = 1.5,
}: {
  data: (number | null)[];
  width: number;
  height: number;
  color?: string;
  strokeWidth?: number;
}) {
  if (width <= 0 || height <= 0) return null;

  const points: SparkPoint[] = data.map((v, i) => ({ i, v }));
  const defined = points.filter((p): p is { i: number; v: number } => p.v !== null);
  if (defined.length < 2) return null;

  const values = defined.map((p) => p.v);
  const min = Math.min(...values);
  const max = Math.max(...values);

  const x = scaleLinear<number>({
    domain: [0, Math.max(1, data.length - 1)],
    range: [strokeWidth, width - strokeWidth],
  });
  const y = scaleLinear<number>({
    // Flat series get a centered line rather than dividing by a zero range.
    domain: max === min ? [min - 1, max + 1] : [min, max],
    range: [height - strokeWidth, strokeWidth],
  });

  return (
    <svg width={width} height={height} role="img" aria-label="trend" className="overflow-visible">
      <LinePath<SparkPoint>
        data={points}
        defined={(p) => p.v !== null}
        x={(p) => x(p.i)}
        y={(p) => y(p.v ?? min)}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}
