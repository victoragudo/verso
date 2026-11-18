import type { CheckResult, CheckStatus } from '@/lib/seo-analysis';
import { cn } from '@/lib/utils';

const STATUS_LABELS: Record<CheckStatus, string> = {
    problem: 'Problem',
    ok: 'Could be better',
    good: 'Good',
};

const STATUS_DOTS: Record<CheckStatus, string> = {
    problem: 'bg-danger-text',
    ok: 'bg-warning-text',
    good: 'bg-success-text',
};

// One list of check results, problems first, with a colored dot and plain words.
export function AnalysisList({
    checks,
    empty,
}: {
    checks: CheckResult[];
    empty: string;
}) {
    if (checks.length === 0) {
        return <p className="text-xs text-muted-foreground">{empty}</p>;
    }

    return (
        <ul className="grid gap-2" role="list">
            {checks.map((check) => (
                <li
                    key={check.id}
                    className="flex min-w-0 items-start gap-2 text-sm"
                    data-check={check.id}
                    data-status={check.status}
                >
                    <span
                        className={cn(
                            'mt-1.5 size-2 shrink-0 rounded-full',
                            STATUS_DOTS[check.status],
                        )}
                        aria-hidden="true"
                    />
                    <span className="min-w-0 break-words">
                        <span className="sr-only">
                            {STATUS_LABELS[check.status]}:{' '}
                        </span>
                        <span className="font-medium text-foreground">
                            {check.label}:
                        </span>{' '}
                        <span className="text-muted-foreground">
                            {check.message}
                        </span>
                    </span>
                </li>
            ))}
        </ul>
    );
}

// "3 problems, 2 to improve" for a closed section header.
export function countSummary(checks: CheckResult[]): string {
    const problems = checks.filter(
        (check) => check.status === 'problem',
    ).length;
    const improve = checks.filter((check) => check.status === 'ok').length;

    if (problems === 0 && improve === 0) {
        return 'All good';
    }

    return [
        problems > 0
            ? `${problems} ${problems === 1 ? 'problem' : 'problems'}`
            : null,
        improve > 0 ? `${improve} to improve` : null,
    ]
        .filter(Boolean)
        .join(', ');
}
