import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import type { Block } from '@/types';

// Simple stand-in for the block editor. The Editor module replaces it with Tiptap.
export type BlockEditorProps = {
    value: Block[];
    onChange: (blocks: Block[]) => void;
};

const TEXT_BLOCKS = ['paragraph', 'heading'];

// Plain text of inline HTML, for the textarea.
function toText(html: string | undefined): string {
    if (!html) {
        return '';
    }

    return html
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<[^>]*>/g, '')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'")
        .replace(/&amp;/g, '&');
}

function escapeHtml(text: string): string {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function toHtml(block: Block, text: string): string {
    const tag =
        block.type === 'heading' ? `h${Number(block.attrs.level ?? 2)}` : 'p';

    return `<${tag}>${escapeHtml(text).replace(/\n/g, '<br>')}</${tag}>`;
}

function newBlockId(): string {
    return `b_${Math.random().toString(36).slice(2, 8)}`;
}

export function BlockEditor({ value, onChange }: BlockEditorProps) {
    const update = (index: number, text: string) => {
        onChange(
            value.map((block, i) =>
                i === index
                    ? { ...block, content: toHtml(block, text) }
                    : block,
            ),
        );
    };

    const remove = (index: number) => {
        onChange(value.filter((_, i) => i !== index));
    };

    const addParagraph = () => {
        onChange([
            ...value,
            {
                id: newBlockId(),
                type: 'paragraph',
                attrs: {},
                content: '<p></p>',
                children: [],
            },
        ]);
    };

    return (
        <div className="space-y-3" data-test="block-editor">
            {value.map((block, index) => (
                <div key={block.id} className="flex items-start gap-2">
                    {TEXT_BLOCKS.includes(block.type) ? (
                        <Textarea
                            aria-label={`${block.type} ${index + 1}`}
                            value={toText(block.content)}
                            onChange={(event) =>
                                update(index, event.target.value)
                            }
                            className={
                                block.type === 'heading'
                                    ? 'text-lg font-semibold'
                                    : undefined
                            }
                        />
                    ) : (
                        <div className="flex-1 rounded-md border border-dashed px-3 py-2 text-sm text-muted-foreground">
                            {block.type} block
                        </div>
                    )}
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => remove(index)}
                        aria-label="Remove block"
                    >
                        <Trash2 />
                    </Button>
                </div>
            ))}
            <Button type="button" variant="outline" onClick={addParagraph}>
                <Plus />
                Add paragraph
            </Button>
        </div>
    );
}

export default BlockEditor;
