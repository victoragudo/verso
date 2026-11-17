import { Head, useForm } from '@inertiajs/react';
import { ExternalLink } from 'lucide-react';
import type { FormEvent, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { FormField } from '@/components/verso/shop/form-field';
import type { ShopOrder } from '@/components/verso/shop/types';
import {
    PageHeader,
    SectionCard,
    SiteDate,
    StatusBadge,
} from '@/components/verso/ui';

type Props = {
    order: ShopOrder;
    nextStatuses: { value: string; label: string }[];
    statusUrl: string;
    showUrl: string;
    indexUrl: string;
};

// One order: lines, totals, customer, payment, status history and status changes.
export default function ShopOrderShow({
    order,
    nextStatuses,
    statusUrl,
}: Props) {
    const form = useForm({ status: nextStatuses[0]?.value ?? '', note: '' });
    const { data, setData, errors, processing } = form;

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(statusUrl, {
            preserveScroll: true,
            onSuccess: () => form.reset('note'),
        });
    };

    return (
        <>
            <Head title={`Order ${order.number}`} />
            <PageHeader
                icon="orders"
                title={
                    <span className="flex flex-wrap items-center gap-2">
                        Order {order.number}
                        <StatusBadge tone={order.tone}>
                            {order.statusLabel}
                        </StatusBadge>
                    </span>
                }
                description={
                    order.createdAt ? (
                        <>
                            Placed <SiteDate iso={order.createdAt} />
                        </>
                    ) : undefined
                }
                actions={
                    <Button
                        variant="outline"
                        asChild
                        className="min-h-10 md:min-h-9"
                    >
                        <a
                            href={order.customerUrl}
                            target="_blank"
                            rel="noreferrer"
                        >
                            <ExternalLink className="size-4" />
                            Customer view
                        </a>
                    </Button>
                }
            />

            <div className="grid items-start gap-4 form-width @3xl/page:grid-cols-[minmax(0,1fr)_clamp(20rem,24cqi,30rem)]">
                <div className="flex min-w-0 flex-col gap-4">
                    <SectionCard
                        title="Items"
                        icon="product"
                        contentClassName="p-0 sm:p-0"
                    >
                        <ul className="divide-y">
                            {order.items.map((item) => (
                                <li
                                    key={item.id}
                                    className="flex items-start justify-between gap-4 px-4 py-3 text-sm sm:px-5"
                                >
                                    <div className="min-w-0">
                                        <p className="font-medium text-foreground">
                                            {item.name}
                                        </p>
                                        <p className="text-muted-foreground">
                                            {[
                                                item.variant,
                                                item.sku && `SKU ${item.sku}`,
                                            ]
                                                .filter(Boolean)
                                                .join(' · ')}
                                        </p>
                                    </div>
                                    <div className="shrink-0 text-right tabular-nums">
                                        <p className="font-medium text-foreground">
                                            {item.total}
                                        </p>
                                        <p className="text-muted-foreground">
                                            {item.quantity} × {item.unitPrice}
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                        <dl className="grid gap-1.5 border-t px-4 py-3 text-sm tabular-nums sm:px-5">
                            <TotalRow
                                label="Subtotal"
                                value={order.totals.subtotal}
                            />
                            <TotalRow
                                label="Shipping"
                                value={order.totals.shipping}
                            />
                            <TotalRow
                                label={`Tax (${order.totals.taxRate})`}
                                value={order.totals.tax}
                            />
                            <TotalRow
                                label="Total"
                                value={order.totals.total}
                                strong
                            />
                        </dl>
                    </SectionCard>

                    <SectionCard title="History" icon="calendar">
                        <ol className="grid gap-3 text-sm">
                            {order.history.map((change) => (
                                <li key={change.id} className="flex gap-3">
                                    <span
                                        aria-hidden="true"
                                        className="mt-1.5 size-2 shrink-0 rounded-full bg-border"
                                    />
                                    <div className="min-w-0">
                                        <p className="text-foreground">
                                            {change.from
                                                ? `${change.from} → ${change.to}`
                                                : `Placed as ${change.to}`}
                                        </p>
                                        <p className="text-muted-foreground">
                                            {change.createdAt && (
                                                <SiteDate
                                                    iso={change.createdAt}
                                                />
                                            )}
                                            {change.user && ` · ${change.user}`}
                                        </p>
                                        {change.note && (
                                            <p className="mt-1 text-muted-foreground">
                                                {change.note}
                                            </p>
                                        )}
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </SectionCard>
                </div>

                <div className="flex min-w-0 flex-col gap-4">
                    <SectionCard title="Change status" icon="settings">
                        {nextStatuses.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                This order is {order.statusLabel.toLowerCase()}.
                                Its status cannot change any more.
                            </p>
                        ) : (
                            <form onSubmit={submit} className="grid gap-4">
                                <FormField
                                    label="New status"
                                    id="status"
                                    error={errors.status}
                                    hint="The customer gets an email about the change."
                                >
                                    <Select
                                        value={data.status}
                                        onValueChange={(value) =>
                                            setData('status', value)
                                        }
                                    >
                                        <SelectTrigger
                                            id="status"
                                            className="w-full"
                                        >
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {nextStatuses.map((status) => (
                                                <SelectItem
                                                    key={status.value}
                                                    value={status.value}
                                                >
                                                    {status.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </FormField>
                                <FormField
                                    label="Note (optional)"
                                    id="note"
                                    error={errors.note}
                                >
                                    <Input
                                        id="note"
                                        value={data.note}
                                        onChange={(event) =>
                                            setData('note', event.target.value)
                                        }
                                        placeholder="Sent with the morning post"
                                    />
                                </FormField>
                                <Button
                                    type="submit"
                                    disabled={processing}
                                    className="min-h-10 md:min-h-9"
                                >
                                    Update status
                                </Button>
                            </form>
                        )}
                    </SectionCard>

                    <SectionCard title="Customer" icon="users">
                        <dl className="grid gap-3 text-sm">
                            <Detail label="Name" value={order.customer.name} />
                            <Detail
                                label="Email"
                                value={
                                    <a
                                        href={`mailto:${order.customer.email}`}
                                        className="text-brand hover:underline"
                                    >
                                        {order.customer.email}
                                    </a>
                                }
                            />
                            {order.customer.phone && (
                                <Detail
                                    label="Phone"
                                    value={order.customer.phone}
                                />
                            )}
                            <Detail
                                label="Ship to"
                                value={
                                    <address className="not-italic">
                                        {order.address.map((line, index) => (
                                            <span key={index} className="block">
                                                {line}
                                            </span>
                                        ))}
                                    </address>
                                }
                            />
                            {order.notes && (
                                <Detail label="Notes" value={order.notes} />
                            )}
                        </dl>
                    </SectionCard>

                    <SectionCard title="Payment" icon="api">
                        <dl className="grid gap-3 text-sm">
                            <Detail
                                label="Method"
                                value={order.payment.gateway}
                            />
                            {order.payment.reference && (
                                <Detail
                                    label="Reference"
                                    value={
                                        <span className="font-mono text-xs break-all">
                                            {order.payment.reference}
                                        </span>
                                    }
                                />
                            )}
                            <Detail
                                label="Paid"
                                value={
                                    order.paidAt ? (
                                        <SiteDate iso={order.paidAt} />
                                    ) : (
                                        'Not yet'
                                    )
                                }
                            />
                            <Detail label="Currency" value={order.currency} />
                        </dl>
                    </SectionCard>
                </div>
            </div>
        </>
    );
}

function TotalRow({
    label,
    value,
    strong = false,
}: {
    label: string;
    value: string;
    strong?: boolean;
}) {
    return (
        <div
            className={
                strong
                    ? 'mt-1 flex justify-between border-t pt-2 font-semibold text-foreground'
                    : 'flex justify-between text-muted-foreground'
            }
        >
            <dt>{label}</dt>
            <dd>{value}</dd>
        </div>
    );
}

function Detail({ label, value }: { label: string; value: ReactNode }) {
    return (
        <div className="grid gap-0.5">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="min-w-0 text-foreground">{value}</dd>
        </div>
    );
}

ShopOrderShow.layout = (props: Props) => ({
    breadcrumbs: [
        { title: 'Orders', href: props.indexUrl },
        { title: props.order.number, href: props.showUrl },
    ],
});
