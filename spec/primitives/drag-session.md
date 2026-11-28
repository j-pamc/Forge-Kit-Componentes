# Spec: DragSession (P11)

- Layer: L2 `@forgekc/behaviors` · Tier: primitive (no DOM in the core: hit testing and scrolling are injected)
- Spec source: WCAG 2.5.7 (Dragging Movements: every drag has a single-pointer alternative) and 2.1.1 (keyboard); WAI-ARIA live announcements for pickup, movement, drop and cancel; Pointer Events
- Status: approved for implementation (2026-11-16)
- Consumers: Kanban (cards between columns), Gantt (bars), DataTable (column reordering, later), Tree reordering

## 1. Purpose

One state machine for "pick something up, move it over targets, drop or cancel it", driven by pointer or keyboard, with the announcements a screen reader needs. It decides; the component draws.

## 2. API

```ts
interface Point { x: number; y: number }
interface DragEvents<Item, Target> {
  targets: () => Target[];                                   // drop targets in keyboard order
  targetAt: (point: Point) => Target | null;                 // pointer hit test
  canDrop?: (item: Item, target: Target) => boolean;         // default: always true
  onDrop: (item: Item, target: Target) => void;
  onCancel?: (item: Item) => void;
  announce?: (event: DragAnnouncement<Item, Target>) => void;
  threshold?: number;                                        // px before a press becomes a drag, default 4
}
type DragAnnouncement<Item, Target> =
  | { type: 'pickup'; item: Item }
  | { type: 'over'; item: Item; target: Target; position: number; total: number }   // position is 1-based
  | { type: 'drop'; item: Item; target: Target }
  | { type: 'cancel'; item: Item }
  | { type: 'refused'; item: Item; target: Target | null };

interface DragSession<Item, Target> {
  readonly state: 'idle' | 'pending' | 'dragging';
  readonly item: Item | null;
  readonly target: Target | null;
  pointerDown(item: Item, point: Point): void;
  pointerMove(point: Point): void;
  pointerUp(point: Point): void;
  pointerCancel(): void;
  keyboard(item: Item, key: string): void;                   // 'Enter', ' ', 'ArrowUp'/'ArrowDown'/'ArrowLeft'/'ArrowRight', 'Escape'
  destroy(): void;
}
createDragSession<Item, Target>(events: DragEvents<Item, Target>): DragSession<Item, Target>

autoScrollDelta(rect: { left: number; top: number; right: number; bottom: number }, point: Point, options?: { edge?: number; maxSpeed?: number }): { dx: number; dy: number }
```

## 3. Behaviour (testable rules)

1. **Pointer press.** `pointerDown` moves `idle` to `pending` and remembers the start point. `pointerUp` while `pending` returns to `idle` with no drop (it was a click).
2. **Threshold.** A `pointerMove` less than `threshold` px (straight-line distance) from the start keeps `pending`. At or beyond it the state becomes `dragging` and `announce({ type: 'pickup' })` fires once.
3. **Target tracking.** While `dragging`, every `pointerMove` sets `target` to `targetAt(point)`. When the target changes to a non-null value that accepts the item, `announce({ type: 'over', position, total })` fires with its 1-based index in `targets()`. A target that fails `canDrop` is never the announced `over` target and is stored as `null`.
4. **Pointer drop.** `pointerUp` while `dragging` with a non-null target calls `onDrop(item, target)` and announces `drop`. With a null target it cancels: `onCancel(item)` and `announce({ type: 'cancel' })`. Either way the state returns to `idle`.
5. **`pointerCancel`** while `dragging` cancels like rule 4; while `pending` it returns to `idle` silently.
6. **Keyboard pickup.** `keyboard(item, 'Enter' | ' ')` while `idle` enters `dragging` with a null target and announces `pickup`.
7. **Keyboard move.** While `dragging`, `ArrowDown` and `ArrowRight` select the next target that accepts the item, `ArrowUp` and `ArrowLeft` the previous one. From a null target, next selects the first and previous selects the last. At either end the selection stays. Each change announces `over`.
8. **Keyboard drop.** `Enter` or `' '` while `dragging` with a target calls `onDrop` and announces `drop`; with no target it announces `refused` (target `null`) and stays `dragging`. `Escape` cancels like rule 4.
9. **One session.** Calls that do not apply to the current state (a move while `idle`, a second `pointerDown` while `dragging`) are ignored. `destroy()` cancels an active drag and makes every later call a no-op.
10. **`autoScrollDelta`** returns `0` for an axis whose pointer is farther than `edge` (default 40) from both sides of `rect`; closer than that it returns a speed that grows linearly from `0` at `edge` to `maxSpeed` (default 20) at the border and stays at `maxSpeed` beyond it. Negative towards the start (left, top), positive towards the end. A zero is `0`, never `-0`.

## 4. Required tests

`packages/behaviors/test/drag-session.test.ts`: the vectors in rules 1 to 10, with three targets and a hit test on x.

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-16",
  "declaration": "No third-party source code consulted or copied; implemented from WCAG 2.5.7, Pointer Events and the project's own inventory.",
  "assistedBy": null
}
```
