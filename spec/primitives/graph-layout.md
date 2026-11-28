# Spec: GraphLayout (P19)

- Layer: L2 `@forgekc/behaviors` · Tier: primitive (pure functions, no DOM)
- Spec source: the tidy-tree idea (parent centred over its children, subtrees never overlap) and layered drawing of directed graphs (longest-path layering, barycentre ordering); written from those published descriptions, no third-party code
- Status: approved for implementation (2026-11-16)
- Consumers: OrgChart and MindMap (`layoutTree`), Flowchart, BPMN and Pipeline (`layoutLayered`, `routeOrthogonal`)

## 1. Purpose

Positions for boxes and the lines between them, computed from the structure alone, so a diagram renders the same on the server and the client and can be tested with plain numbers.

## 2. API

```ts
interface LayoutOptions {
  nodeWidth: number; nodeHeight: number;      // every node has the same size
  gapX: number;                               // space between siblings (nodes of one level)
  gapY: number;                               // space between levels
  direction?: 'down' | 'right';               // default 'down'
}
interface LayoutResult {
  positions: Record<string, { x: number; y: number }>;   // top-left corner of each node
  bounds: { width: number; height: number };
}
interface TreeNodeInput { id: string; children?: TreeNodeInput[] }
layoutTree(root: TreeNodeInput, options: LayoutOptions): LayoutResult

interface LayeredResult extends LayoutResult { layers: Record<string, number> }
layoutLayered(nodes: { id: string }[], edges: { from: string; to: string }[], options: LayoutOptions): LayeredResult

interface Box { x: number; y: number; width: number; height: number }
routeOrthogonal(from: Box, to: Box, direction?: 'down' | 'right'): { x: number; y: number }[]
```

## 3. Behaviour (testable rules)

1. **Direction.** With `down`, levels go along y (a level is `nodeHeight + gapY` tall) and siblings along x (step `nodeWidth + gapX`). With `right`, the roles of the axes swap: levels go along x (step `nodeWidth + gapY`) and siblings along y (step `nodeHeight + gapX`).
2. **`layoutTree`** puts the root at the first level; every other node one level below its parent; leaves left to right in input order; a parent centred over the span of its first and last child; each subtree takes the width of its leaves, so no two nodes of the same level overlap and the gap between neighbouring subtrees is at least `gapX`.
3. Positions are non-negative and the tree touches `x = 0` and `y = 0`. `bounds` is the extent of all nodes. A single node is at `(0, 0)` with the size of one node.
4. **`layoutLayered`** assigns each node the length of the longest path reaching it from a node with no incoming edge (isolated nodes: layer 0).
5. Edges that would close a cycle (found by walking the nodes in input order) are ignored for layering; the call never throws and every input node gets a position.
6. Edges with an unknown endpoint, self loops and duplicate edges are ignored.
7. Within a layer, nodes are ordered by the average position of their predecessors in the previous layer (barycentre), ties broken by input order; they are placed with the sibling step of rule 1. Each layer is centred on the widest layer.
8. The call is deterministic and never mutates its input.
9. **`routeOrthogonal`** joins two boxes with right angles only. For `down` it leaves the bottom-centre of `from`, runs to the half-way line between the two boxes, crosses to the centre of `to`, and enters its top-centre: four points, or two when the centres are aligned. For `right` it does the same from the right-middle to the left-middle, crossing on a vertical half-way line.

## 4. Required tests

`packages/behaviors/test/graph-layout.test.ts`: the vectors in rules 1 to 9, including a single node, a parent with two leaves in both directions, an unbalanced tree, the no-overlap property, a diamond graph, longest-path layering, a cycle, isolated nodes, unknown endpoints and the two routing cases.

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-16",
  "declaration": "No third-party source code consulted or copied; implemented from the published description of tidy trees and layered graph drawing and the project's own inventory.",
  "assistedBy": null
}
```
