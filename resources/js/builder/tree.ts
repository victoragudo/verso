import type { Block } from '@/types';

// Finds a block anywhere in the tree by its id.
export function findBlock(blocks: Block[], id: string | null): Block | null {
    if (id === null) {
        return null;
    }

    for (const block of blocks) {
        if (block.id === id) {
            return block;
        }

        const child = findBlock(block.children ?? [], id);

        if (child) {
            return child;
        }
    }

    return null;
}

// A copy of the tree with one block replaced. Untouched branches keep their objects.
export function replaceBlock(
    blocks: Block[],
    id: string,
    next: Block,
): Block[] {
    let changed = false;
    const result = blocks.map((block) => {
        if (block.id === id) {
            changed = true;

            return next;
        }

        if (!block.children?.length) {
            return block;
        }

        const children = replaceBlock(block.children, id, next);

        if (children === block.children) {
            return block;
        }

        changed = true;

        return { ...block, children };
    });

    return changed ? result : blocks;
}
