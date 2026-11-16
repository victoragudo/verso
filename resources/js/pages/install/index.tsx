import { Form, Head } from '@inertiajs/react';
import { Check, X } from 'lucide-react';
import type { ReactNode } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { store } from '@/routes/install';
import type { InstallRequirement } from '@/types';

type Props = {
    requirements: InstallRequirement[];
    ready: boolean;
    versoVersion: string;
    defaults: { site_name: string };
};

// The web installer: server checks first, then the site and admin form.
export default function Install({
    requirements,
    ready,
    versoVersion,
    defaults,
}: Props) {
    return (
        <>
            <Head title="Install Verso" />
            <div className="flex min-h-svh flex-col items-center bg-zinc-50 px-4 py-10 dark:bg-background">
                <div className="flex w-full max-w-xl flex-col gap-6">
                    <div className="flex flex-col items-center gap-3 text-center">
                        <AppLogoIcon className="size-9 fill-current text-zinc-900 dark:text-white" />
                        <h1 className="text-xl font-semibold text-zinc-900 dark:text-white">
                            Install Verso {versoVersion}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Check your server, name your site and create the
                            first admin account.
                        </p>
                    </div>

                    <Card className="shadow-xs">
                        <CardHeader>
                            <CardTitle>Server checks</CardTitle>
                            <CardDescription>
                                {ready
                                    ? 'Everything looks good.'
                                    : 'Fix the failed checks, then reload this page.'}
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ul className="grid gap-2 text-sm">
                                {requirements.map((requirement) => (
                                    <li
                                        key={requirement.label}
                                        className="flex items-start gap-2"
                                    >
                                        {requirement.passed ? (
                                            <Check className="mt-0.5 size-4 shrink-0 text-green-700" />
                                        ) : (
                                            <X className="mt-0.5 size-4 shrink-0 text-red-700" />
                                        )}
                                        <span className="min-w-0">
                                            <span className="font-medium">
                                                {requirement.label}
                                            </span>{' '}
                                            <span className="text-muted-foreground">
                                                {requirement.detail}
                                            </span>
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </CardContent>
                    </Card>

                    <Card className="shadow-xs">
                        <CardHeader>
                            <CardTitle>Your site</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Form
                                {...store.form()}
                                resetOnError={[
                                    'password',
                                    'password_confirmation',
                                ]}
                                disableWhileProcessing
                                className="grid gap-4"
                            >
                                {({ processing, errors }) => (
                                    <>
                                        <InputError
                                            message={
                                                (errors as Record<string, string>)
                                                    .requirements
                                            }
                                        />
                                        <Field
                                            id="site_name"
                                            label="Site name"
                                            error={errors.site_name}
                                        >
                                            <Input
                                                id="site_name"
                                                name="site_name"
                                                defaultValue={
                                                    defaults.site_name
                                                }
                                                required
                                            />
                                        </Field>
                                        <Field
                                            id="name"
                                            label="Your name"
                                            error={errors.name}
                                        >
                                            <Input
                                                id="name"
                                                name="name"
                                                autoComplete="name"
                                                required
                                            />
                                        </Field>
                                        <Field
                                            id="email"
                                            label="Email address"
                                            error={errors.email}
                                        >
                                            <Input
                                                id="email"
                                                name="email"
                                                type="email"
                                                autoComplete="email"
                                                required
                                            />
                                        </Field>
                                        <Field
                                            id="password"
                                            label="Password"
                                            error={errors.password}
                                        >
                                            <PasswordInput
                                                id="password"
                                                name="password"
                                                autoComplete="new-password"
                                                required
                                            />
                                        </Field>
                                        <Field
                                            id="password_confirmation"
                                            label="Confirm password"
                                            error={
                                                errors.password_confirmation
                                            }
                                        >
                                            <PasswordInput
                                                id="password_confirmation"
                                                name="password_confirmation"
                                                autoComplete="new-password"
                                                required
                                            />
                                        </Field>
                                        <Button
                                            type="submit"
                                            className="min-h-10"
                                            disabled={processing || !ready}
                                        >
                                            {processing && <Spinner />}
                                            Install Verso
                                        </Button>
                                    </>
                                )}
                            </Form>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </>
    );
}

function Field({
    id,
    label,
    error,
    children,
}: {
    id: string;
    label: string;
    error?: string;
    children: ReactNode;
}) {
    return (
        <div className="grid gap-2">
            <Label htmlFor={id}>{label}</Label>
            {children}
            <InputError message={error} />
        </div>
    );
}

// The installer has no admin sidebar, so it renders without a layout.
Install.layout = (page: ReactNode) => <>{page}</>;
