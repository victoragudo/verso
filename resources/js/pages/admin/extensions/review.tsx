import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { PageHeader, SectionCard, StatusBadge } from '@/components/verso/ui';
import { discard, index, install } from '@/routes/admin/extensions';
import type { StagedExtension } from '@/types';

type Props = {
    staged: StagedExtension;
    capabilities: Record<string, string>;
};

// Consent screen: shows what the package is and what it may do before it is installed.
export default function ExtensionReview({ staged, capabilities }: Props) {
    const { package: pkg } = staged;
    const [activate, setActivate] = useState(staged.isUpdate);
    const [processing, setProcessing] = useState(false);
    const isPlugin = pkg.kind === 'plugin';

    const accept = () =>
        router.post(
            install.url(staged.token),
            { activate },
            {
                onStart: () => setProcessing(true),
                onFinish: () => setProcessing(false),
            },
        );

    const cancel = () => router.delete(discard.url(staged.token));

    return (
        <>
            <Head title={`Review ${pkg.name}`} />
            <PageHeader
                icon={isPlugin ? 'plugins' : 'themes'}
                title={`Review ${pkg.name}`}
                description="Check the details and permissions. Nothing is installed until you accept."
            />

            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
                <div className="flex min-w-0 flex-col gap-4">
                    <SectionCard
                        title="Permissions"
                        description={
                            isPlugin
                                ? 'This plugin asks to act with these capabilities.'
                                : 'Themes only change how the public site looks.'
                        }
                    >
                        {pkg.permissions.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                No permissions requested.
                            </p>
                        ) : (
                            <ul className="grid gap-2 sm:grid-cols-2">
                                {pkg.permissions.map((permission) => (
                                    <li
                                        key={permission}
                                        className="rounded-md border bg-muted/50 px-3 py-2 text-sm text-body"
                                    >
                                        {capabilities[permission] ?? permission}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </SectionCard>

                    {isPlugin && (
                        <SectionCard>
                            <p className="text-sm text-body">
                                Plugins run PHP code on your server with full
                                access to your site. Only install plugins from
                                people you trust.
                            </p>
                        </SectionCard>
                    )}
                </div>

                <SectionCard
                    title={pkg.name}
                    description={pkg.description || 'No description.'}
                    actions={
                        <StatusBadge
                            tone={staged.isUpdate ? 'info' : 'neutral'}
                        >
                            {staged.isUpdate ? 'Update' : 'New'}
                        </StatusBadge>
                    }
                    footer={
                        <>
                            <Button
                                variant="outline"
                                onClick={cancel}
                                disabled={processing}
                                className="min-h-10 md:min-h-9"
                            >
                                Cancel
                            </Button>
                            <Button
                                onClick={accept}
                                disabled={processing || staged.isDowngrade}
                                className="min-h-10 md:min-h-9"
                            >
                                {staged.isUpdate
                                    ? 'Accept and update'
                                    : 'Accept and install'}
                            </Button>
                        </>
                    }
                >
                    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
                        <dt className="text-muted-foreground">Version</dt>
                        <dd className="tabular-nums">
                            {staged.installedVersion !== null &&
                                `${staged.installedVersion} → `}
                            {pkg.version}
                        </dd>
                        {pkg.author !== '' && (
                            <>
                                <dt className="text-muted-foreground">
                                    Author
                                </dt>
                                <dd>{pkg.author}</dd>
                            </>
                        )}
                        {isPlugin && (
                            <>
                                <dt className="text-muted-foreground">Needs</dt>
                                <dd>Verso {pkg.requires}</dd>
                            </>
                        )}
                        <dt className="text-muted-foreground">Files</dt>
                        <dd className="tabular-nums">
                            {pkg.fileCount} (
                            {Math.ceil(pkg.unpackedBytes / 1024)} KB)
                        </dd>
                        <dt className="text-muted-foreground">Source</dt>
                        <dd className="capitalize">{staged.source}</dd>
                        <dt className="text-muted-foreground">sha256</dt>
                        <dd className="font-mono text-xs break-all">
                            {staged.sha256}
                        </dd>
                    </dl>

                    {staged.isDowngrade ? (
                        <p className="mt-4 rounded-md bg-danger-soft px-3 py-2 text-sm text-danger-text">
                            This version is older than the installed one.
                        </p>
                    ) : (
                        !staged.isUpdate && (
                            <div className="mt-4 flex items-center gap-2">
                                <Checkbox
                                    id="activate"
                                    checked={activate}
                                    onCheckedChange={(value) =>
                                        setActivate(value === true)
                                    }
                                />
                                <Label htmlFor="activate">
                                    {isPlugin
                                        ? 'Enable after install'
                                        : 'Activate after install'}
                                </Label>
                            </div>
                        )
                    )}
                </SectionCard>
            </div>
        </>
    );
}

ExtensionReview.layout = {
    breadcrumbs: [
        { title: 'Extensions', href: index() },
        { title: 'Review', href: index() },
    ],
};
