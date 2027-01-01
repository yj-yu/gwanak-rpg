// Scheduled walkers share a shortest-path tree for each departure point.
// Directed walking costs include uphill grades and crossings installed by Roads.
function createNpcRouter(adjacency) {
  const trees = new Map();
  const pending = new Set();
  const limit = 24;

  // Next arc per directed edge. -1 junction, -2 dead end.
  let offsets, destinations, weights, onward;
  let counted = 0, packed = 0, spare;
  function pack(deadline) {
    if (!offsets) offsets = new Uint32Array(adjacency.length + 1);
    while (counted < adjacency.length) {
      offsets[counted + 1] = offsets[counted] + adjacency[counted].length;
      counted++;
      if (deadline !== Infinity && counted % 128 === 0 && performance.now() >= deadline) return false;
    }
    if (!destinations) {
      const count = offsets[counted];
      // Node and arc IDs have different limits. Only destinations are unsigned.
      destinations = new (adjacency.length <= 65536 ? Uint16Array : Uint32Array)(count);
      weights = new Float64Array(count);
      onward = new (count <= 32768 ? Int16Array : Int32Array)(count);
    }
    while (packed < adjacency.length) {
      const row = adjacency[packed];
      for (let i = 0; i < row.length; i++) {
        const edge = row[i], to = edge[0], exits = adjacency[to], slot = offsets[packed] + i;
        destinations[slot] = to;
        weights[slot] = edge[3] ?? edge[1];
        let next = -1;
        if (exits.length === 1 && exits[0][0] === packed) next = -2;
        if (exits.length === 2) {
          if (exits[0][0] === packed) next = offsets[to] + 1;
          else if (exits[1][0] === packed) next = offsets[to];
        }
        onward[slot] = next;
      }
      packed++;
      if (deadline !== Infinity && packed % 32 === 0 && performance.now() >= deadline) return false;
    }
    return true;
  }

  function treeFor(source) {
    let tree = trees.get(source);
    if (tree) {
      trees.delete(source);
    } else {
      // Routes own their waypoint lists. Only the evicted buffers are free.
      if (trees.size >= limit) {
        const id = trees.keys().next().value;
        tree = trees.get(id);
        trees.delete(id);
      }
      const n = adjacency.length;
      const parent = (tree?.parent || new (n <= 32768 ? Int16Array : Int32Array)(n)).fill(-1);
      parent[source] = source;
      const distance = (tree?.search?.distance || spare || new Float64Array(n)).fill(Infinity);
      spare = null;
      distance[source] = 0;
      tree = {parent, search: {
        distance,
        heap: [source], scores: [0], size: 1,
      }};
    }
    trees.set(source, tree);
    return tree;
  }

  function push(search, node, score) {
    const {heap, scores} = search;
    let slot = search.size++;
    while (slot > 0) {
      const parent = (slot - 1) >> 1;
      if (scores[parent] <= score) break;
      heap[slot] = heap[parent];
      scores[slot] = scores[parent];
      slot = parent;
    }
    heap[slot] = node;
    scores[slot] = score;
  }

  // Expand each settled node before pausing for the next destination.
  function advance(tree, target, deadline) {
    const search = tree.search;
    if (!search) return;
    const {heap, scores, distance} = search;
    let pops = 0;
    while (search.size) {
      if (target >= 0 && distance[target] <= scores[0]) return;
      const node = heap[0], base = scores[0];
      const size = --search.size;
      const last = heap[size], priority = scores[size];
      let slot = 0, child = 1;
      while (child < size) {
        if (child + 1 < size && scores[child + 1] < scores[child]) child++;
        if (scores[child] >= priority) break;
        heap[slot] = heap[child];
        scores[slot] = scores[child];
        slot = child;
        child = slot * 2 + 1;
      }
      heap[slot] = last;
      scores[slot] = priority;
      if (base === distance[node]) {
        for (let i = offsets[node]; i < offsets[node + 1]; i++) {
          let arc = i, previous = node, cost = base;
          // Keep predecessors at bends and bound each run for idle work.
          for (let hops = 0; ; hops++) {
            const next = destinations[arc];
            cost += weights[arc];
            if (cost >= distance[next]) break;
            distance[next] = cost;
            tree.parent[next] = previous;
            arc = onward[arc];
            if (arc === -2) break;
            if (arc === -1 || hops >= 31) {
              push(search, next, cost);
              break;
            }
            previous = next;
          }
        }
      }
      if (deadline !== Infinity && ++pops % 32 === 0 && performance.now() >= deadline) break;
    }
    if (!search.size) {
      tree.search = null;
      if (target < 0 && pending.size > 1) spare = distance;
    }
  }

  function route(from, to) {
    if (!adjacency[from] || !adjacency[to]) return null;
    if (from === to) return [from];
    pack(Infinity);
    const tree = treeFor(from);
    advance(tree, to, Infinity);
    if (tree.parent[to] === -1) return null;
    const result = [to];
    for (let node = to; node !== from;) {
      node = tree.parent[node];
      result.push(node);
    }
    return result.reverse();
  }

  function prepare(from) {
    if (!adjacency[from] || trees.get(from)?.search === null || pending.has(from)) return false;
    pending.add(from);
    return true;
  }

  function warm(deadline) {
    if (pending.size && !pack(deadline)) return false;
    for (const from of pending) {
      if (performance.now() >= deadline) break;
      const tree = treeFor(from);
      advance(tree, -1, deadline);
      if (tree.search) break;
      pending.delete(from);
    }
    if (!pending.size) spare = null;
    return pending.size === 0;
  }

  function invalidate() {
    offsets = destinations = weights = onward = spare = null;
    counted = packed = 0;
    trees.clear();
    pending.clear();
  }
  return {route, prepare, warm, invalidate};
}
if (typeof module === "object" && module.exports) module.exports = createNpcRouter;
