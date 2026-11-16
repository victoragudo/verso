import { ImageIcon, Search, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { MediaPicker } from '@/components/verso/media/media-picker';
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
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Search className="size-4" />
                    SEO
                </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
                <div
                    className="rounded-md border bg-muted/30 p-3 text-sm"
                    aria-label="Search result preview"
                >
                    <p className="truncate text-xs text-muted-foreground">
                        {value.canonical ?? url ?? 'https://…'}
                    </p>
                    <p className="truncate font-medium text-blue-700 dark:text-blue-400">
                        {previewTitle || 'Untitled'}
                    </p>
                    <p className="line-clamp-2 text-xs text-muted-foreground">
                        {previewDescription || 'No description yet.'}
                    </p>
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="seo-title">SEO title</Label>
                    <Input
                        id="seo-title"
                        value={value.title ?? ''}
                        placeholder={fallbackTitle}
                        onChange={(event) =>
                            set('title', text(event.target.value))
                        }
                    />
                    <Counter
                        length={value.title?.length ?? 0}
                        hint={TITLE_HINT}
                    />
                </div>

                <div className="grid gap-2">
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

                <div className="grid gap-2">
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

                <div className="grid gap-2">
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
                    <div className="flex gap-2">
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
                            onClick={() => setPickerOpen(true)}
                            aria-label="Pick from the media library"
                        >
                            <ImageIcon />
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
                    <span>
                        Hide from search engines
                        <span className="block text-xs text-muted-foreground">
                            Adds noindex and leaves it out of the sitemap.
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
            </CardContent>
        </Card>
    );
}

// Shows "42 / 60" and turns amber when the text is longer than the hint.
function Counter({ length, hint }: { length: number; hint: number }) {
    return (
        <p
            className={`text-right text-xs tabular-nums ${length > hint ? 'text-amber-700' : 'text-muted-foreground'}`}
        >
            {length} / {hint}
        </p>
    );
}

export default SeoPanel;
