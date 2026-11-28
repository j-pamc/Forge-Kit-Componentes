/** Curved and rounded edge paths of the public Diagram, kept out of the core the flow editor carries. */
import { pointText, round, type DiagramGeometry, type PlacedBox } from './layout';

/** A cubic from the side of one box to the side of the other, used by the mind layout. */
function curvePath(from: PlacedBox, to: PlacedBox) {
  const right = to.x + to.width / 2 >= from.x + from.width / 2;
  const start = { x: right ? from.x + from.width : from.x, y: from.y + from.height / 2 };
  const end = { x: right ? to.x : to.x + to.width, y: to.y + to.height / 2 };
  const middle = (start.x + end.x) / 2;
  return `M ${pointText(start)} C ${round(middle)} ${round(start.y)} ${round(middle)} ${round(end.y)} ${pointText(end)}`;
}

/** A right-angled route whose corners are rounded, used by the org layout. */
function roundedPath(points: Array<{ x: number; y: number }>, radius: number) {
  if (points.length < 3 || radius <= 0) return points.map((point, i) => `${i === 0 ? 'M' : 'L'} ${pointText(point)}`).join(' ');
  let d = `M ${pointText(points[0]!)}`;
  for (let i = 1; i < points.length - 1; i += 1) {
    const previous = points[i - 1]!;
    const corner = points[i]!;
    const next = points[i + 1]!;
    const inX = Math.sign(corner.x - previous.x);
    const inY = Math.sign(corner.y - previous.y);
    const outX = Math.sign(next.x - corner.x);
    const outY = Math.sign(next.y - corner.y);
    d += ` L ${pointText({ x: corner.x - inX * radius, y: corner.y - inY * radius })} Q ${pointText(corner)} ${pointText({
      x: corner.x + outX * radius,
      y: corner.y + outY * radius
    })}`;
  }
  return `${d} L ${pointText(points[points.length - 1]!)}`;
}

export const edgePath = (
  edge: DiagramGeometry['edges'][number],
  boxOf: (id: string) => PlacedBox
): string | undefined => {
  if (edge.curve) return curvePath(boxOf(edge.from), boxOf(edge.to));
  if (edge.cornerRadius) return roundedPath(edge.points, edge.cornerRadius);
  return undefined;
};
