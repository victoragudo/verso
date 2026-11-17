import { Head, Link, router } from '@inertiajs/react';
import { Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Pagination } from '@/components/verso/content/pagination';
import type { ShopProductRow } from '@/components/verso/shop/types';
import {
    DataTable,
    EmptyState,
    PageHeader,
    StatusBadge,
    statusTone,
} from '@/components/verso/ui';
import type { DataTableColumn } from '@/components/verso/ui';
import type { Paginated } from '@/types';

type Props = {
    products: Paginated<ShopProductRow>;
    filters: { search: string };
    createUrl: string;
    indexUrl: string;
    currency: string;
};

// Prices, SKUs and stock of every product, with links to edit them.
export default function ShopProductsIndex({
    products,
    filters,
    createUrl,
    indexUrl,
    currency,
}: Props) {
    const [search, setSearch] = useState(filters.search);

    const columns: DataTableColumn<ShopProductRow>[] = [
        {
            key: 'title',
            header: 'Product',
            primary: true,
            className: 'max-w-0 w-1/2',
            cell: (product) => (
                <span className="flex min-w-0 items-center gap-2">
                    <Link
                        href={product.editUrl}
                        className="truncate font-medium text-foreground hover:text-brand hover:underline"
                    >
                        {product.title}
                    </Link>
                    {product.status !== 'published' && (
                        <StatusBadge tone={statusTone(product.status)}>
                            {product.status}
                        </StatusBadge>
                    )}
                </span>
            ),
        },
        {
            key: 'price',
            header: `Price (${currency})`,
            className: 'whitespace-nowrap',
            cell: (product) =>
                product.price ?? (
                    <span className="text-muted-foreground">Not set</span>
                ),
        },
        {
            key: 'sku',
            header: 'SKU',
            className:
                'whitespace-nowrap font-mono text-xs text-muted-foreground',
            cell: (product) => product.sku ?? '·',
        },
        {
            key: 'stock',
            header: 'Stock',
            className: 'whitespace-nowrap md:text-right',
            cell: (product) => <StockCell product={product} />,
        },
        {
            key: 'variants',
            header: 'Options',
            hideOnMobile: true,
            className: 'whitespace-nowrap text-muted-foreground md:text-right',
            cell: (product) => product.variants || '·',
        },
    ];

    return (
        <>
            <Head title="Inventory" />
            <PageHeader
                icon="shop"
                title="Inventory"
                description="Prices, SKUs and stock of your products."
                actions={
                    <Button asChild className="min-h-10 md:min-h-9">
                        <Link href={createUrl}>
                            <Plus className="size-4" />
                            New product
                        </Link>
                    </Button>
                }
            />

            <div className="flex flex-col gap-4">
                <form
                    role="search"
                    onSubmit={(event) => {
                        event.preventDefault();
                        router.get(indexUrl, search !== '' ? { search } : {}, {
                            preserveState: true,
                        });
                    }}
                    className="relative w-full sm:ml-auto sm:w-72"
                >
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Name or SKU"
                        aria-label="Search products"
                        className="pl-9"
                    />
                </form>

                <DataTable
                    rows={products.data}
                    columns={columns}
                    rowKey={(product) => product.id}
                    caption="Products"
                    rowLabel={(product) => product.title}
                    rowActions={(product) => [
                        {
                            label: 'Edit price and stock',
                            href: product.editUrl,
                        },
                        { label: 'Edit description', href: product.contentUrl },
                        {
                            label: 'View in shop',
                            href: product.viewUrl ?? undefined,
                            external: true,
                            hidden: product.viewUrl === null,
                        },
                    ]}
                    empty={
                        <EmptyState
                            icon="product"
                            title={
                                filters.search !== ''
                                    ? 'No products match your search'
                                    : 'No products yet'
                            }
                            description="Write the product first, then set its price and stock here."
                            action={
                                <Button asChild variant="outline" size="sm">
                                    <Link href={createUrl}>New product</Link>
                                </Button>
                            }
                        />
                    }
                />

                <Pagination page={products} />
            </div>
        </>
    );
}

function StockCell({ product }: { product: ShopProductRow }) {
    if (!product.tracksStock || product.stock === null) {
        return <span className="text-muted-foreground">Not tracked</span>;
    }

    if (product.stock === 0) {
        return <StatusBadge tone="danger">Sold out</StatusBadge>;
    }

    return <span className="text-foreground">{product.stock}</span>;
}

ShopProductsIndex.layout = (props: Props) => ({
    breadcrumbs: [{ title: 'Inventory', href: props.indexUrl }],
});
