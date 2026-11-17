import { Head, Link, router } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Pagination } from '@/components/verso/content/pagination';
import type { ShopOrderRow } from '@/components/verso/shop/types';
import {
    DataTable,
    EmptyState,
    FilterTabs,
    PageHeader,
    SiteDate,
    StatusBadge,
} from '@/components/verso/ui';
import type { DataTableColumn, FilterTab } from '@/components/verso/ui';
import type { Paginated } from '@/types';

type Props = {
    orders: Paginated<ShopOrderRow>;
    filters: { status: string; search: string };
    tabs: FilterTab[];
    indexUrl: string;
};

// Every order with its status, customer and total, filtered by status.
export default function ShopOrdersIndex({
    orders,
    filters,
    tabs,
    indexUrl,
}: Props) {
    const [search, setSearch] = useState(filters.search);

    const columns: DataTableColumn<ShopOrderRow>[] = [
        {
            key: 'number',
            header: 'Order',
            primary: true,
            cell: (order) => (
                <Link
                    href={order.url}
                    className="font-medium text-foreground hover:text-brand hover:underline"
                >
                    {order.number}
                </Link>
            ),
        },
        {
            key: 'customer',
            header: 'Customer',
            className: 'max-w-0 w-1/3',
            cell: (order) => (
                <span className="block min-w-0 truncate">
                    {order.customer}
                    <span className="block truncate text-xs text-muted-foreground">
                        {order.email}
                    </span>
                </span>
            ),
        },
        {
            key: 'date',
            header: 'Date',
            className: 'whitespace-nowrap text-muted-foreground',
            cell: (order) =>
                order.createdAt ? <SiteDate iso={order.createdAt} /> : null,
        },
        {
            key: 'status',
            header: 'Status',
            cell: (order) => (
                <StatusBadge tone={order.tone}>{order.statusLabel}</StatusBadge>
            ),
        },
        {
            key: 'payment',
            header: 'Payment',
            hideOnMobile: true,
            className: 'whitespace-nowrap text-muted-foreground',
            cell: (order) => order.payment,
        },
        {
            key: 'total',
            header: 'Total',
            className: 'whitespace-nowrap md:text-right',
            cell: (order) => (
                <span className="font-medium text-foreground">
                    {order.total}
                    <span className="block text-xs font-normal text-muted-foreground">
                        {order.items} {order.items === 1 ? 'item' : 'items'}
                    </span>
                </span>
            ),
        },
    ];

    return (
        <>
            <Head title="Orders" />
            <PageHeader
                icon="orders"
                title="Orders"
                description="Everything customers bought, newest first."
            />

            <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <FilterTabs
                        tabs={tabs}
                        active={filters.status}
                        label="Order status"
                    />
                    <form
                        role="search"
                        onSubmit={(event) => {
                            event.preventDefault();
                            router.get(
                                indexUrl,
                                {
                                    ...(filters.status !== 'all' && {
                                        status: filters.status,
                                    }),
                                    ...(search !== '' && { search }),
                                },
                                { preserveState: true },
                            );
                        }}
                        className="relative w-full lg:w-72"
                    >
                        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Order number, name or email"
                            aria-label="Search orders"
                            className="pl-9"
                        />
                    </form>
                </div>

                <DataTable
                    rows={orders.data}
                    columns={columns}
                    rowKey={(order) => order.id}
                    caption="Orders"
                    rowLabel={(order) => `order ${order.number}`}
                    rowActions={(order) => [
                        { label: 'Open order', href: order.url },
                    ]}
                    empty={
                        <EmptyState
                            icon="orders"
                            title={
                                filters.search !== '' ||
                                filters.status !== 'all'
                                    ? 'No orders match this filter'
                                    : 'No orders yet'
                            }
                            description="Orders show up here as soon as customers check out."
                        />
                    }
                />

                <Pagination page={orders} />
            </div>
        </>
    );
}

ShopOrdersIndex.layout = (props: Props) => ({
    breadcrumbs: [{ title: 'Orders', href: props.indexUrl }],
});
