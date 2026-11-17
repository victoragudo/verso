import type { ReactNode } from 'react';
import {
    DataTable,
    EmptyState,
    SectionCard,
    SiteDate,
    StatusBadge,
} from '@/components/verso/ui';
import type { DataTableColumn, StatusTone } from '@/components/verso/ui';
import { PreviewPages, ThemeChecksCard } from './theme-report';
import type {
    FindingSeverity,
    RiskLevel,
    SandboxRun,
    VerificationFinding,
    VerificationReport,
} from '@/types';

// Badge tone for each risk level.
export const RISK_TONES: Record<RiskLevel, StatusTone> = {
    low: 'success',
    medium: 'warning',
    high: 'danger',
};

// Badge tone for each finding severity.
export const SEVERITY_TONES: Record<FindingSeverity, StatusTone> = {
    high: 'danger',
    medium: 'warning',
    low: 'info',
    info: 'neutral',
};

const SEVERITY_ORDER: FindingSeverity[] = ['high', 'medium', 'low', 'info'];

// Plain words for each sandbox result.
const SANDBOX_LABELS: Record<SandboxRun['status'], string> = {
    passed: 'No errors',
    failed: 'Failed',
    timeout: 'Stopped: took too long',
    crashed: 'Stopped without a result',
    skipped: 'Not run',
};

const SANDBOX_TONES: Record<SandboxRun['status'], StatusTone> = {
    passed: 'success',
    failed: 'danger',
    timeout: 'danger',
    crashed: 'danger',
    skipped: 'neutral',
};

const SOURCE_LABELS: Record<VerificationReport['source'], string> = {
    upload: 'uploaded zip',
    registry: 'registry package',
    installed: 'installed files',
};

// "Low risk", "Medium risk" or "High risk".
export function riskLabel(risk: RiskLevel): string {
    return `${risk.charAt(0).toUpperCase()}${risk.slice(1)} risk`;
}

// Where a finding is, like "src/Backup.php:12".
export function findingLocation(finding: VerificationFinding): string {
    if (finding.file === null) {
        return '';
    }

    return finding.line === null
        ? finding.file
        : `${finding.file}:${finding.line}`;
}

export function RiskBadge({ risk }: { risk: RiskLevel }) {
    return <StatusBadge tone={RISK_TONES[risk]}>{riskLabel(risk)}</StatusBadge>;
}

const COLUMNS: DataTableColumn<VerificationFinding>[] = [
    {
        key: 'finding',
        header: 'Finding',
        primary: true,
        wrap: true,
        cell: (finding) => (
            <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-body">{finding.message}</span>
                <span className="font-mono text-xs text-muted-foreground">
                    {finding.rule}
                </span>
            </span>
        ),
    },
    {
        key: 'severity',
        header: 'Severity',
        className: 'w-28',
        cell: (finding) => (
            <StatusBadge tone={SEVERITY_TONES[finding.severity]}>
                {finding.severity}
            </StatusBadge>
        ),
    },
    {
        key: 'location',
        header: 'File',
        wrap: true,
        cell: (finding) => (
            <span className="font-mono text-xs break-all text-muted-foreground">
                {findingLocation(finding) || '-'}
            </span>
        ),
    },
];

type Props = {
    report: VerificationReport;
    capabilities?: Record<string, string>;
    actions?: ReactNode;
};

// The verification report of a plugin or theme: risk, findings, what blocks the install, permissions or theme checks, and the sandbox run.
export function VerificationReportCard({
    report,
    capabilities = {},
    actions,
}: Props) {
    const permissions = report.details.permissions;
    const sandbox = report.details.sandbox;
    const theme = report.details.theme;
    const noun = report.kind === 'theme' ? 'theme' : 'plugin';
    const blocking = report.blocking ?? [];

    return (
        <div className="flex min-w-0 flex-col gap-4">
            <SectionCard
                icon="shield"
                title="Verification"
                description={
                    <>
                        Checked{' '}
                        {report.checkedAt && (
                            <SiteDate iso={report.checkedAt} />
                        )}{' '}
                        from the {SOURCE_LABELS[report.source]}
                        {report.details.files !== undefined &&
                            `, ${report.details.files} files scanned`}
                        .
                    </>
                }
                actions={
                    <div className="flex items-center gap-2">
                        <RiskBadge risk={report.risk} />
                        {actions}
                    </div>
                }
            >
                <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                    <div className="rounded-md border px-3 py-2">
                        <dt className="text-xs text-muted-foreground">Score</dt>
                        <dd className="text-lg font-semibold text-foreground tabular-nums">
                            {report.score}
                        </dd>
                    </div>
                    {SEVERITY_ORDER.map((severity) => (
                        <div
                            key={severity}
                            className="rounded-md border px-3 py-2"
                        >
                            <dt className="text-xs text-muted-foreground capitalize">
                                {severity}
                            </dt>
                            <dd className="text-lg font-semibold text-foreground tabular-nums">
                                {report.counts[severity]}
                            </dd>
                        </div>
                    ))}
                </dl>

                {blocking.length > 0 && (
                    <div
                        role="alert"
                        className="mt-4 rounded-md bg-danger-soft px-3 py-2 text-sm text-danger-text"
                    >
                        <p className="font-medium">
                            This {noun} cannot be installed until these findings
                            are fixed:
                        </p>
                        <ul className="mt-1 flex flex-wrap gap-1.5">
                            {blocking.map((rule) => (
                                <li key={rule} className="font-mono text-xs">
                                    {rule}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </SectionCard>

            <DataTable
                caption="Findings"
                rows={report.findings}
                columns={COLUMNS}
                rowKey={(finding) =>
                    `${finding.rule}:${findingLocation(finding)}:${finding.message}`
                }
                empty={
                    <EmptyState
                        icon="shield"
                        title="No findings."
                        description={`The checks found nothing risky in this ${noun}.`}
                    />
                }
            />

            <div className="section-grid [--grid-min:24rem]">
                {permissions && (
                    <PermissionsCard
                        permissions={permissions}
                        capabilities={capabilities}
                    />
                )}
                {theme && <ThemeChecksCard theme={theme} />}
                {sandbox && <SandboxCard sandbox={sandbox} kind={noun} />}
            </div>

            {sandbox?.pages && <PreviewPages pages={sandbox.pages} />}
        </div>
    );
}

// Declared permissions and hosts next to what the code really uses.
function PermissionsCard({
    permissions,
    capabilities,
}: {
    permissions: NonNullable<VerificationReport['details']['permissions']>;
    capabilities: Record<string, string>;
}) {
    const undeclared = permissions.used.filter(
        (capability) => !permissions.declared.includes(capability),
    );

    return (
        <SectionCard
            title="Permissions and network"
            description="What verso.json asks for, compared with what the code uses."
        >
            <dl className="grid gap-3 text-sm">
                <ListRow
                    label="Declared"
                    values={permissions.declared.map(
                        (value) => capabilities[value] ?? value,
                    )}
                />
                <ListRow
                    label="Used"
                    values={permissions.used.map(
                        (value) => capabilities[value] ?? value,
                    )}
                />
                {undeclared.length > 0 && (
                    <ListRow
                        label="Not declared"
                        tone="danger"
                        values={undeclared.map(
                            (value) => capabilities[value] ?? value,
                        )}
                    />
                )}
                <ListRow label="Allowed hosts" values={permissions.network} />
                <ListRow label="Hosts in code" values={permissions.hosts} />
            </dl>
        </SectionCard>
    );
}

function ListRow({
    label,
    values,
    tone,
}: {
    label: string;
    values: string[];
    tone?: StatusTone;
}) {
    return (
        <div className="grid gap-1 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-3">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="flex min-w-0 flex-wrap gap-1.5">
                {values.length === 0 ? (
                    <span className="text-muted-foreground">None</span>
                ) : (
                    values.map((value) => (
                        <StatusBadge key={value} tone={tone ?? 'neutral'}>
                            <span className="break-all whitespace-normal">
                                {value}
                            </span>
                        </StatusBadge>
                    ))
                )}
            </dd>
        </div>
    );
}

// Result of booting the plugin, or rendering the theme, in a separate process with a temporary database.
function SandboxCard({
    sandbox,
    kind,
}: {
    sandbox: SandboxRun;
    kind: 'plugin' | 'theme';
}) {
    const isTheme = kind === 'theme';

    return (
        <SectionCard
            title={isTheme ? 'Sandbox render' : 'Sandbox boot'}
            description={
                isTheme
                    ? 'The theme rendered a home page, a post and the archive with demo posts and a temporary database.'
                    : 'The plugin booted alone with a temporary database.'
            }
            actions={
                <StatusBadge tone={SANDBOX_TONES[sandbox.status]}>
                    {SANDBOX_LABELS[sandbox.status]}
                </StatusBadge>
            }
        >
            {sandbox.status === 'skipped' ? (
                <p className="text-sm text-muted-foreground">
                    {isTheme
                        ? 'The theme was not rendered: the sandbox is off, or required files are missing.'
                        : 'The sandbox is turned off, so the plugin was not booted.'}
                </p>
            ) : isTheme ? (
                <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
                    <dt className="text-muted-foreground">Pages</dt>
                    <dd className="tabular-nums">
                        {
                            (sandbox.pages ?? []).filter(
                                (page) => page.status === 200,
                            ).length
                        }{' '}
                        of {(sandbox.pages ?? []).length} rendered
                    </dd>
                    <dt className="text-muted-foreground">Time</dt>
                    <dd className="tabular-nums">{sandbox.seconds} s</dd>
                </dl>
            ) : (
                <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
                    <dt className="text-muted-foreground">Migrations</dt>
                    <dd className="tabular-nums">
                        {sandbox.migrated.length} up,{' '}
                        {sandbox.rolledBack.length} down
                    </dd>
                    <dt className="text-muted-foreground">Routes added</dt>
                    <dd className="tabular-nums">{sandbox.routes.length}</dd>
                    <dt className="text-muted-foreground">Time</dt>
                    <dd className="tabular-nums">{sandbox.seconds} s</dd>
                </dl>
            )}
            {sandbox.errors.length > 0 && (
                <ul className="mt-3 flex flex-col gap-2">
                    {sandbox.errors.map((error) => (
                        <li
                            key={`${error.stage}:${error.message}`}
                            className="rounded-md bg-danger-soft px-3 py-2 text-sm break-words text-danger-text"
                        >
                            <span className="font-medium capitalize">
                                {error.stage}:
                            </span>{' '}
                            {error.message}
                        </li>
                    ))}
                </ul>
            )}
        </SectionCard>
    );
}
