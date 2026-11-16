import { Head, Link } from '@inertiajs/react';
import {
    Card,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { dashboard } from '@/routes/admin';
import type { DashboardStat } from '@/types';

type Props = {
    stats: DashboardStat[];
};

// Admin home: a grid of simple counts from every module.
export default function Dashboard({ stats }: Props) {
    return (
        <>
            <Head title="Dashboard" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <h1 className="text-xl font-semibold">Dashboard</h1>
                {stats.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                        Nothing to show yet.
                    </p>
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {stats.map((stat) => (
                            <StatCard key={stat.key} stat={stat} />
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}

function StatCard({ stat }: { stat: DashboardStat }) {
    const card = (
        <Card className="h-full transition-colors hover:bg-accent/40">
            <CardHeader>
                <CardDescription>{stat.label}</CardDescription>
                <CardTitle className="text-3xl tabular-nums">
                    {stat.value}
                </CardTitle>
            </CardHeader>
        </Card>
    );

    return stat.href ? <Link href={stat.href}>{card}</Link> : card;
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};
