import { X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { VersoIcon } from '@/components/verso/icons';
import { MediaPicker } from '@/components/verso/media/media-picker';
import { SectionCard } from '@/components/verso/ui';
import { cn } from '@/lib/utils';
import type { EntrySeoFields } from '@/types';

// Search engines cut longer titles and descriptions in results.
const TITLE_HINT = 60;
const DESCRIPTION_HINT = 160;

// Reads entry.meta.seo safely, with empty values for missing fields.
export function seoFromMeta(meta: Record<string, unknown> | undefined) {
    const raw = (meta?.seo ?? {}) as Partial<EntrySeoFields>;

    return {
        title: typeof raw.title === 'string' ? raw.title : null,
        description:
            typeof raw.description === 'string' ? raw.description : null,
        canonical: typeof raw.canonical === 'string' ? raw.canonical : null,
        noindex: raw.noindex === true,
        og_image: typeof raw.og_image === 'string' ? raw.og_image : null,
        sitemap_exclude: raw.sitemap_exclude === true,
    } satisfies EntrySeoFields;
}

export type SeoPanelProps = {
    value: EntrySeoFields;
    onChange: (value: EntrySeoFields) => void;
    fallbackTitle: string;
    fallbackDescription?: string | null;
    url?: string | null;
};

// Sidebar card to edit the SEO title, description, canonical URL, noindex and share image.
export function SeoPanel({
    value,
    onChange,
    fallbackTitle,
    fallbackDescription,
    url,
}: SeoPanelProps) {
    const [pickerOpen, setPickerOpen] = useState(false);
    const set = <K extends keyof EntrySeoFields>(
        key: K,
        next: EntrySeoFields[K],
    ) => onChange({ ...value, [key]: next });
    const text = (next: string) => (next.trim() === '' ? null : next);

    const previewTitle = value.title ?? fallbackTitle;
    const previewDescription = value.description ?? fallbackDescription ?? '';

    return (
        <SectionCard
            icon="seo"
            title="SEO"
            contentClassName="grid grid-cols-[minmax(0,1fr)] gap-4"
        >
            <div
                className="min-w-0 rounded-md border bg-muted/40 p-3 text-sm"
                aria-label="Search result preview"
            >
                <p className="truncate text-xs text-muted-foreground">
                    {value.canonical ?? url ?? 'https://…'}
                </p>
                <p className="truncate font-medium text-brand">
                    {previewTitle || 'Untitled'}
                </p>
                <p className="line-clamp-2 text-xs break-words text-muted-foreground">
                    {previewDescription || 'No description yet.'}
                </p>
            </div>

            <div className="grid min-w-0 gap-2">
                <Label htmlFor="seo-title">SEO title</Label>
                <Input
                    id="seo-title"
                    value={value.title ?? ''}
                    placeholder={fallbackTitle}
                    onChange={(event) => set('title', text(event.target.value))}
                />
                <Counter length={value.title?.length ?? 0} hint={TITLE_HINT} />
            </div>

            <div className="grid min-w-0 gap-2">
                <Label htmlFor="seo-description">Meta description</Label>
                <Textarea
                    id="seo-description"
                    value={value.description ?? ''}
                    placeholder={fallbackDescription ?? ''}
                    rows={3}
                    onChange={(event) =>
                        set('description', text(event.target.value))
                    }
                />
                <Counter
                    length={value.description?.length ?? 0}
                    hint={DESCRIPTION_HINT}
                />
            </div>

            <div className="grid min-w-0 gap-2">
                <Label htmlFor="seo-canonical">Canonical URL</Label>
                <Input
                    id="seo-canonical"
                    type="url"
                    value={value.canonical ?? ''}
                    placeholder={url ?? 'https://'}
                    onChange={(event) =>
                        set('canonical', text(event.target.value))
                    }
                />
            </div>

            <div className="grid min-w-0 gap-2">
                <Label htmlFor="seo-og-image">Share image</Label>
                {value.og_image && (
                    <div className="relative overflow-hidden rounded-md border">
                        <img
                            src={value.og_image}
                            alt=""
                            className="aspect-[1.91/1] w-full object-cover"
                        />
                        <Button
                            type="button"
                            variant="secondary"
                            size="icon"
                            className="absolute top-2 right-2 size-8"
                            onClick={() => set('og_image', null)}
                            aria-label="Remove share image"
                        >
                            <X />
                        </Button>
                    </div>
                )}
                <div className="flex min-w-0 gap-2">
                    <Input
                        id="seo-og-image"
                        value={value.og_image ?? ''}
                        placeholder="Image URL"
                        onChange={(event) =>
                            set('og_image', text(event.target.value))
                        }
                    />
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="size-10 shrink-0 md:size-9"
                        onClick={() => setPickerOpen(true)}
                        aria-label="Pick from the media library"
                    >
                        <VersoIcon name="media" size={16} />
                    </Button>
                </div>
            </div>

            <label className="flex items-start gap-3 text-sm">
                <Checkbox
                    checked={value.noindex}
                    onCheckedChange={(checked) =>
                        set('noindex', checked === true)
                    }
                    className="mt-0.5"
                />
                <span className="min-w-0">
                    Hide from search engines
                    <span className="block text-xs text-muted-foreground">
                        Adds noindex and leaves it out of the sitemap.
                    </span>
                </span>
            </label>

            <label className="flex items-start gap-3 text-sm">
                <Checkbox
                    checked={value.sitemap_exclude || value.noindex}
                    disabled={value.noindex}
                    onCheckedChange={(checked) =>
                        set('sitemap_exclude', checked === true)
                    }
                    className="mt-0.5"
                />
                <span className="min-w-0">
                    Leave out of the sitemap
                    <span className="block text-xs text-muted-foreground">
                        Search engines can still find it through links.
                    </span>
                </span>
            </label>

            <MediaPicker
                open={pickerOpen}
                onOpenChange={setPickerOpen}
                accept="image"
                onSelect={(media) => {
                    set('og_image', media.url);
                    setPickerOpen(false);
                }}
            />
        </SectionCard>
    );
}

// Shows "42 / 60" and turns amber when the text is longer than the hint.
function Counter({ length, hint }: { length: number; hint: number }) {
    return (
        <p
            className={cn(
                'text-right text-xs tabular-nums',
                length > hint ? 'text-warning-text' : 'text-muted-foreground',
            )}
        >
            {length} / {hint}
        </p>
    );
}

export default SeoPanel;
