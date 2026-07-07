// Remark plugin: stamp each task-list item with its source offset so the
// preview can flip the underlying `[ ]` / `[x]` when its checkbox is clicked.

interface TaskNode {
  type: string;
  checked?: boolean | null;
  position?: { start?: { offset?: number } };
  data?: { hProperties?: Record<string, unknown> };
  children?: TaskNode[];
}

export const TASKPOS_ATTR = 'data-taskpos';

function walk(node: TaskNode) {
  if (node.type === 'listItem' && typeof node.checked === 'boolean') {
    const offset = node.position?.start?.offset;
    if (offset !== undefined) {
      node.data = {
        ...node.data,
        hProperties: { ...node.data?.hProperties, [TASKPOS_ATTR]: String(offset) },
      };
    }
  }
  for (const child of node.children ?? []) walk(child);
}

export function remarkTaskPositions() {
  return (tree: TaskNode) => walk(tree);
}
