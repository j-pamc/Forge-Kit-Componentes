import type { ReactNode } from 'react';

/** A point of a line or area, already mapped to the drawing space. */
export interface ChartPathPoint {
  x: number;
  y: number;
}

/**
 * A bar path with the corners at the far end from the baseline rounded (top for positive values,
 * bottom for negative ones). The radius never exceeds half the bar width or the bar height.
 */
export function barPath(x: number, y: number, width: number, height: number, radius: number, negative = false): string {
  const size = Math.max(0, Math.min(radius, width / 2, height));
  if (size <= 0.01) return `M ${x} ${y} H ${x + width} V ${y + height} H ${x} Z`;
  if (negative) {
    return [
      `M ${x} ${y}`,
      `H ${x + width}`,
      `V ${y + height - size}`,
      `A ${size} ${size} 0 0 1 ${x + width - size} ${y + height}`,
      `H ${x + size}`,
      `A ${size} ${size} 0 0 1 ${x} ${y + height - size}`,
      'Z'
    ].join(' ');
  }
  // The move stays on the far edge (y), so a segment's exact top is readable from the path.
  return [
    `M ${x + size} ${y}`,
    `H ${x + width - size}`,
    `A ${size} ${size} 0 0 1 ${x + width} ${y + size}`,
    `V ${y + height}`,
    `H ${x}`,
    `V ${y + size}`,
    `A ${size} ${size} 0 0 1 ${x + size} ${y}`,
    'Z'
  ].join(' ');
}

/**
 * Monotone cubic interpolation (Fritsch–Carlson): the curve follows every point and never
 * overshoots the data, so a line never dips below a minimum or above a maximum.
 */
const smoothPath = (points: ChartPathPoint[]): string => {
  const count = points.length;
  const widths = points.slice(1).map((point, index) => point.x - points[index]!.x);
  // A repeated or decreasing x has no single-valued curve: draw it with straight segments.
  if (widths.some((width) => width <= 0)) {
    return points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');
  }
  const slopes = points.slice(1).map((point, index) => (point.y - points[index]!.y) / widths[index]!);
  const tangents = new Array<number>(count);
  tangents[0] = slopes[0]!;
  tangents[count - 1] = slopes[count - 2]!;
  for (let index = 1; index < count - 1; index += 1) {
    const before = slopes[index - 1]!;
    const after = slopes[index]!;
    tangents[index] = before * after <= 0 ? 0 : (before + after) / 2;
  }
  for (let index = 0; index < count - 1; index += 1) {
    const delta = slopes[index]!;
    if (delta === 0) {
      tangents[index] = 0;
      tangents[index + 1] = 0;
      continue;
    }
    const a = tangents[index]! / delta;
    const b = tangents[index + 1]! / delta;
    const magnitude = a * a + b * b;
    if (magnitude > 9) {
      const scale = 3 / Math.sqrt(magnitude);
      tangents[index] = scale * a * delta;
      tangents[index + 1] = scale * b * delta;
    }
  }
  let path = `M ${points[0]!.x} ${points[0]!.y}`;
  for (let index = 1; index < count; index += 1) {
    const from = points[index - 1]!;
    const to = points[index]!;
    const width = to.x - from.x;
    path += ` C ${from.x + width / 3} ${from.y + (tangents[index - 1]! * width) / 3} ${to.x - width / 3} ${to.y - (tangents[index]! * width) / 3} ${to.x} ${to.y}`;
  }
  return path;
};

/** Line path in the requested interpolation; a single point is a move only. */
export function linePath(points: ChartPathPoint[], curve: 'linear' | 'smooth'): string {
  if (points.length === 0) return '';
  if (points.length === 1 || curve === 'linear') {
    return points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');
  }
  return smoothPath(points);
}

/** Marker shapes and fill patterns: a series is never told apart by colour alone (WCAG 1.4.1). */
export const SHAPE_NAMES = ['circle', 'square', 'triangle', 'diamond', 'pentagon', 'hexagon', 'star', 'plus'];

const polygonPoints = (cx: number, cy: number, radius: number, sides: number, offset = -90) =>
  Array.from({ length: sides }, (_, index) => {
    const angle = ((offset + (360 / sides) * index) * Math.PI) / 180;
    return `${cx + radius * Math.cos(angle)},${cy + radius * Math.sin(angle)}`;
  }).join(' ');

const starPoints = (cx: number, cy: number, radius: number) =>
  Array.from({ length: 10 }, (_, index) => {
    const angle = ((-90 + index * 36) * Math.PI) / 180;
    const pointRadius = index % 2 === 0 ? radius : radius * 0.45;
    return `${cx + pointRadius * Math.cos(angle)},${cy + pointRadius * Math.sin(angle)}`;
  }).join(' ');

const plusPoints = (cx: number, cy: number, radius: number) => {
  const arm = radius / 3;
  return [
    [cx - radius, cy - arm],
    [cx - arm, cy - arm],
    [cx - arm, cy - radius],
    [cx + arm, cy - radius],
    [cx + arm, cy - arm],
    [cx + radius, cy - arm],
    [cx + radius, cy + arm],
    [cx + arm, cy + arm],
    [cx + arm, cy + radius],
    [cx - arm, cy + radius],
    [cx - arm, cy + arm],
    [cx - radius, cy + arm]
  ]
    .map(([x, y]) => `${x},${y}`)
    .join(' ');
};

/** Renders a distinct marker shape for a series index. */
export function renderShape(shape: number, cx: number, cy: number, size: number): ReactNode {
  const radius = size / 2;
  const name = SHAPE_NAMES[shape % SHAPE_NAMES.length];
  const common = { className: 'fkc-charts__point-mark', 'data-fkc-shape': name };
  switch (name) {
    case 'circle':
      return <circle {...common} cx={cx} cy={cy} r={radius} />;
    case 'square':
      return <rect {...common} x={cx - radius} y={cy - radius} width={size} height={size} />;
    case 'triangle':
      return <polygon {...common} points={polygonPoints(cx, cy, radius * 1.2, 3)} />;
    case 'diamond':
      return <polygon {...common} points={polygonPoints(cx, cy, radius * 1.2, 4, 0)} />;
    case 'pentagon':
      return <polygon {...common} points={polygonPoints(cx, cy, radius * 1.2, 5)} />;
    case 'hexagon':
      return <polygon {...common} points={polygonPoints(cx, cy, radius * 1.15, 6)} />;
    case 'star':
      return <polygon {...common} points={starPoints(cx, cy, radius * 1.25)} />;
    default:
      return <polygon {...common} points={plusPoints(cx, cy, radius * 1.15)} />;
  }
}

/** A fill pattern: the series colour with a detail painted in the surface colour. */
export function renderPattern(id: string, index: number): ReactNode {
  const kind = index % SHAPE_NAMES.length;
  const color = `var(--fkc-chart-${(index % 8) + 1})`;
  const surface = 'var(--fkc-color-surface)';
  let detail: ReactNode = null;
  if (kind === 1) {
    detail = <path d="M-2 2 L2 -2 M0 8 L8 0 M6 10 L10 6" stroke={surface} strokeWidth={1.5} />;
  } else if (kind === 2) {
    detail = (
      <>
        <circle cx={2} cy={2} r={1.2} fill={surface} />
        <circle cx={6} cy={6} r={1.2} fill={surface} />
      </>
    );
  } else if (kind === 3) {
    detail = <path d="M0 2 H8 M0 6 H8" stroke={surface} strokeWidth={1.2} />;
  } else if (kind === 4) {
    detail = <path d="M2 0 V8 M6 0 V8" stroke={surface} strokeWidth={1.2} />;
  } else if (kind === 5) {
    detail = (
      <>
        <path d="M-2 2 L2 -2 M0 8 L8 0 M6 10 L10 6" stroke={surface} strokeWidth={1.5} />
        <path d="M-2 6 L2 10 M0 0 L8 8 M6 -2 L10 2" stroke={surface} strokeWidth={1.5} />
      </>
    );
  } else if (kind === 6) {
    detail = <path d="M-2 6 L2 10 M0 0 L8 8 M6 -2 L10 2" stroke={surface} strokeWidth={1.5} />;
  } else if (kind === 7) {
    detail = (
      <>
        <rect width={4} height={4} fill={surface} opacity={0.45} />
        <rect x={4} y={4} width={4} height={4} fill={surface} opacity={0.45} />
      </>
    );
  }
  return (
    <pattern key={id} id={id} width={8} height={8} patternUnits="userSpaceOnUse">
      <rect width={8} height={8} fill={color} />
      {detail}
    </pattern>
  );
}

const polar = (cx: number, cy: number, radius: number, degrees: number) => {
  const radians = ((degrees - 90) * Math.PI) / 180;
  return { x: cx + radius * Math.cos(radians), y: cy + radius * Math.sin(radians) };
};

/** A pie wedge, or a ring segment when `inner` is above zero. */
export function slicePath(cx: number, cy: number, radius: number, inner: number, start: number, end: number): string {
  if (end - start >= 359.999) {
    const outer = [
      `M ${cx - radius} ${cy}`,
      `A ${radius} ${radius} 0 1 1 ${cx + radius} ${cy}`,
      `A ${radius} ${radius} 0 1 1 ${cx - radius} ${cy}`,
      'Z'
    ];
    if (inner <= 0) return outer.join(' ');
    return [
      ...outer,
      `M ${cx - inner} ${cy}`,
      `A ${inner} ${inner} 0 1 0 ${cx + inner} ${cy}`,
      `A ${inner} ${inner} 0 1 0 ${cx - inner} ${cy}`,
      'Z'
    ].join(' ');
  }
  const from = polar(cx, cy, radius, start);
  const to = polar(cx, cy, radius, end);
  const largeArc = end - start > 180 ? 1 : 0;
  if (inner <= 0) {
    return `M ${cx} ${cy} L ${from.x} ${from.y} A ${radius} ${radius} 0 ${largeArc} 1 ${to.x} ${to.y} Z`;
  }
  const innerFrom = polar(cx, cy, inner, end);
  const innerTo = polar(cx, cy, inner, start);
  return [
    `M ${from.x} ${from.y}`,
    `A ${radius} ${radius} 0 ${largeArc} 1 ${to.x} ${to.y}`,
    `L ${innerFrom.x} ${innerFrom.y}`,
    `A ${inner} ${inner} 0 ${largeArc} 0 ${innerTo.x} ${innerTo.y}`,
    'Z'
  ].join(' ');
}
