/**
 * How much there is to paint, counting each reference as another copy of what it points to.
 * Iterative and memoized, so linear; a cycle adds nothing.
 */
import { MAX_SHAPES } from "./limits"

/** `once`: one copy. `shape`: inherited paint, one per shape inside. `vertex`: a marker, one per vertex inside. */
export type RefKind = "once" | "shape" | "vertex"

export interface ShapeNode {
  children: ShapeNode[]
  /** What a `use` draws. */
  uses?: string
  refs: Map<string, RefKind>
  isShape: boolean
  vertices: number
}

type Part = [times: number, node: ShapeNode]

const CAP = MAX_SHAPES + 1

/** `own(n) + Σ times × total(part)` over the graph, saturating at the cap. */
function totals(own: (node: ShapeNode) => number, parts: (node: ShapeNode) => Part[]) {
  const done = new Map<ShapeNode, number>()
  const open = new Set<ShapeNode>()
  return (start: ShapeNode): number => {
    const stack: ShapeNode[] = [start]
    while (stack.length) {
      const node = stack.at(-1)!
      if (done.has(node)) {
        stack.pop()
        continue
      }
      if (!open.has(node)) {
        open.add(node)
        for (const [, part] of parts(node)) if (!open.has(part) && !done.has(part)) stack.push(part)
        continue
      }
      let total = own(node)
      for (const [times, part] of parts(node)) total = Math.min(CAP, total + times * (done.get(part) ?? 0))
      done.set(node, total)
      open.delete(node)
      stack.pop()
    }
    return done.get(start)!
  }
}

export function countShapes(root: ShapeNode, ids: ReadonlyMap<string, ShapeNode>): number {
  const drawn = (node: ShapeNode): Part[] => {
    const parts: Part[] = node.children.map((child) => [1, child])
    const used = node.uses === undefined ? undefined : ids.get(node.uses)
    if (used) parts.push([1, used])
    return parts
  }
  const shapes = totals((node) => (node.isShape ? 1 : 0), drawn)
  const vertices = totals((node) => node.vertices, drawn)
  const weight = { once: () => 1, shape: shapes, vertex: vertices }

  const cost = totals(
    () => 1,
    (node) => {
      const parts = drawn(node)
      for (const [id, kind] of node.refs) {
        const target = ids.get(id)
        if (target) parts.push([weight[kind](node), target])
      }
      return parts
    }
  )
  return cost(root)
}
