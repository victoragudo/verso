import { Head, router } from '@inertiajs/react';
import { ImageIcon, Search, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import type { DragEvent, FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { Pagination } from '@/components/verso/content/pagination';
import { formatBytes } from '@/components/verso/media/media-api';
import { MediaDetailsDialog } from '@/components/verso/media/media-details-dialog';
import { MediaThumb } from '@/components/verso/media/media-thumb';
import { useMediaUpload } from '@/components/verso/media/use-media-upload';
import { cn } from '@/lib/utils';
import { index } from '@/routes/admin/media';
import type { MediaKind, MediaLibraryItem, Paginated } from '@/types';

type Props = {
    media: Paginated<MediaLibraryItem>;
    filters: { search: string; type: MediaKind | null };
    types: { value: MediaKind; label: string }[];
    upload: { max_kb: number; accept: string[] };
};

const ALL_TYPES = 'all';

// The media library: a grid of files with search, type filter and uploads.
export default function MediaIndex({ media, filters, types, upload }: Props) {
    const [search, setSearch] = useState(filters.search);
    const [selected, setSelected] = useState<MediaLibraryItem | null>(null);
    const [dragging, setDragging] = useState(false);
    const input = useRef<HTMLInputElement>(null);
    const uploader = useMediaUpload();

    const visit = (query: { search?: string; type?: string | null }) => {
        const next = { search: filters.search, type: filters.type, ...query };

        router.get(
            index.url({
                query: {
                    search: next.search || undefined,
                    type: next.type || undefined,
                },
            }),
            {},
            { preserveState: true, preserveScroll: true },
        );
    };

    const submitSearch = (event: FormEvent) => {
        event.preventDefault();
        visit({ search });
    };

    const reload = () => router.reload({ only: ['media'] });

    const uploadFiles = async (files: FileList | null) => {
        if (!files || files.length === 0) {
            return;
        }

        const uploaded = await uploader.upload(files);

        if (uploaded.length > 0) {
            reload();
        }
    };

    const onDrop = (event: DragEvent) => {
        event.preventDefault();
        setDragging(false);
        void uploadFiles(event.dataTransfer.files);
    };

    return (
        <>
            <Head title="Media" />
            <div
                className="flex flex-1 flex-col gap-4 p-4"
                onDragOver={(event) => {
                    event.preventDefault();
                    setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
            >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <h1 className="text-xl font-semibold">Media</h1>
                        <p className="text-sm text-muted-foreground">
                            Images, videos and files for your site. Up to{' '}
                            {formatBytes(upload.max_kb * 1024)} each.
                        </p>
                    </div>
                    <Button
                        onClick={() => input.current?.click()}
                        disabled={uploader.isUploading}
                    >
                        {uploader.isUploading ? <Spinner /> : <Upload />}
                        {uploader.isUploading
                            ? `Uploading ${uploader.uploading}...`
                            : 'Upload files'}
                    </Button>
                    <input
                        ref={input}
                        type="file"
                        multiple
                        accept={upload.accept.join(',')}
                        className="hidden"
                        onChange={(event) => {
                            void uploadFiles(event.target.files);
                            event.target.value = '';
                        }}
                    />
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                    <form onSubmit={submitSearch} className="flex flex-1 gap-2">
                        <Input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search by name, alt text or caption"
                            aria-label="Search media"
                            className="sm:max-w-xs"
                        />
                        <Button type="submit" variant="outline" size="icon">
                            <Search />
                            <span className="sr-only">Search</span>
                        </Button>
                    </form>
                    <Select
                        value={filters.type ?? ALL_TYPES}
                        onValueChange={(value) =>
                            visit({ type: value === ALL_TYPES ? null : value })
                        }
                    >
                        <SelectTrigger
                            className="sm:w-44"
                            aria-label="Filter by type"
                        >
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={ALL_TYPES}>All types</SelectItem>
                            {types.map((type) => (
                                <SelectItem key={type.value} value={type.value}>
                                    {type.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div
                    className={cn(
                        'rounded-lg border border-transparent transition-colors',
                        dragging &&
                            'border-dashed border-blue-600 bg-blue-50/50 dark:bg-blue-950/20',
                    )}
                >
                    {media.data.length === 0 ? (
                        <div className="flex flex-col items-center gap-3 rounded-lg border bg-card px-4 py-16 text-center">
                            <ImageIcon className="size-8 text-muted-foreground" />
                            <p className="text-sm text-muted-foreground">
                                {filters.search || filters.type
                                    ? 'No files match your search.'
                                    : 'No files yet. Drop files here or upload them.'}
                            </p>
                            <Button
                                variant="outline"
                                onClick={() => input.current?.click()}
                            >
                                Upload files
                            </Button>
                        </div>
                    ) : (
                        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                            {media.data.map((item) => (
                                <li key={item.id}>
                                    <button
                                        type="button"
                                        onClick={() => setSelected(item)}
                                        className="group flex w-full flex-col overflow-hidden rounded-lg border bg-card text-left shadow-xs transition-colors hover:border-zinc-300 focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:outline-none dark:hover:border-zinc-600"
                                    >
                                        <span className="aspect-square w-full overflow-hidden bg-muted">
                                            <MediaThumb media={item} />
                                        </span>
                                        <span className="flex flex-col gap-0.5 px-2.5 py-2">
                                            <span className="truncate text-sm font-medium">
                                                {item.filename}
                                            </span>
                                            <span className="text-xs text-muted-foreground tabular-nums">
                                                {formatBytes(item.size)}
                                                {item.width && item.height
                                                    ? ` - ${item.width} x ${item.height}`
                                                    : ''}
                                            </span>
                                        </span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <Pagination page={media} />
            </div>

            <MediaDetailsDialog
                media={selected}
                onOpenChange={(open) => !open && setSelected(null)}
                onChanged={reload}
            />
        </>
    );
}

MediaIndex.layout = {
    breadcrumbs: [
        {
            title: 'Media',
            href: index(),
        },
    ],
};
