import { Head, useForm } from '@inertiajs/react';
import type { FormEvent, ReactNode } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { PageHeader, SectionCard, StatusBadge } from '@/components/verso/ui';
import { cn } from '@/lib/utils';
import { edit, update } from '@/routes/admin/site/settings';
import type { SiteSettings, SiteSettingsOptions } from '@/types';

type Props = {
    settings: SiteSettings;
    options: SiteSettingsOptions;
    robotsUrl: string;
};

type SettingsForm = Omit<SiteSettings, 'front_page'> & { front_page: string };

const LATEST_POSTS = 'latest';

// General settings: site identity, reading options and search engines.
export default function SiteSettingsPage({
    settings,
    options,
    robotsUrl,
}: Props) {
    const form = useForm<SettingsForm>({
        ...settings,
        front_page: settings.front_page
            ? String(settings.front_page)
            : LATEST_POSTS,
    });
    const { data, setData, errors, processing } = form;

    form.transform((values) => ({
        ...values,
        front_page:
            values.front_page === LATEST_POSTS
                ? null
                : Number(values.front_page),
    }));

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.put(update.url(), { preserveScroll: true });
    };

    return (
        <>
            <Head title="Settings" />
            <PageHeader
                icon="settings"
                title="Settings"
                description="How your site is named, read and found."
            />

            <form onSubmit={submit} className="flex flex-col gap-4">
                <SectionCard
                    icon="site"
                    title="General"
                    description="The name and address of your site."
                    contentClassName="grid gap-4 md:grid-cols-2"
                >
                    <Field label="Site name" id="name" error={errors.name}>
                        <Input
                            id="name"
                            value={data.name}
                            onChange={(event) =>
                                setData('name', event.target.value)
                            }
                            required
                        />
                    </Field>
                    <Field label="Tagline" id="tagline" error={errors.tagline}>
                        <Input
                            id="tagline"
                            value={data.tagline}
                            onChange={(event) =>
                                setData('tagline', event.target.value)
                            }
                        />
                    </Field>
                    <Field
                        label="Site address (URL)"
                        id="url"
                        error={errors.url}
                        className="md:col-span-2"
                    >
                        <Input
                            id="url"
                            type="url"
                            value={data.url}
                            onChange={(event) =>
                                setData('url', event.target.value)
                            }
                            required
                        />
                    </Field>
                    <Field label="Language" id="locale" error={errors.locale}>
                        <Select
                            value={data.locale}
                            onValueChange={(value) => setData('locale', value)}
                        >
                            <SelectTrigger id="locale" className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {options.locales.map((locale) => (
                                    <SelectItem key={locale} value={locale}>
                                        {locale}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </Field>
                    <Field
                        label="Timezone"
                        id="timezone"
                        error={errors.timezone}
                    >
                        <Select
                            value={data.timezone}
                            onValueChange={(value) =>
                                setData('timezone', value)
                            }
                        >
                            <SelectTrigger id="timezone" className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="max-h-72">
                                {options.timezones.map((timezone) => (
                                    <SelectItem key={timezone} value={timezone}>
                                        {timezone}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </Field>
                </SectionCard>

                <SectionCard
                    icon="entries"
                    title="Reading"
                    description="What visitors see first and how lists are split."
                    contentClassName="grid gap-4 md:grid-cols-2"
                >
                    <Field
                        label="Home page shows"
                        id="front_page"
                        error={errors.front_page}
                        className="md:col-span-2"
                    >
                        <Select
                            value={data.front_page}
                            onValueChange={(value) =>
                                setData('front_page', value)
                            }
                        >
                            <SelectTrigger id="front_page" className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value={LATEST_POSTS}>
                                    Latest posts
                                </SelectItem>
                                {options.pages.map((page) => (
                                    <SelectItem
                                        key={page.id}
                                        value={String(page.id)}
                                    >
                                        {page.title}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </Field>
                    <Field
                        label="Posts per page"
                        id="posts_per_page"
                        error={errors.posts_per_page}
                    >
                        <Input
                            id="posts_per_page"
                            type="number"
                            min={1}
                            value={data.posts_per_page}
                            onChange={(event) =>
                                setData(
                                    'posts_per_page',
                                    Number(event.target.value),
                                )
                            }
                        />
                    </Field>
                    <Field
                        label="Revisions to keep per entry"
                        id="revisions_limit"
                        error={errors.revisions_limit}
                    >
                        <Input
                            id="revisions_limit"
                            type="number"
                            min={0}
                            value={data.revisions_limit}
                            onChange={(event) =>
                                setData(
                                    'revisions_limit',
                                    Number(event.target.value),
                                )
                            }
                        />
                    </Field>
                </SectionCard>

                <SectionCard
                    icon="comments"
                    title="Discussion"
                    description="Let visitors leave comments on posts."
                >
                    <ToggleRow
                        checked={data.comments_enabled}
                        onChange={(checked) =>
                            setData('comments_enabled', checked)
                        }
                        label="Allow comments"
                        hint="When off, no comment list or form is shown on the site."
                    />
                </SectionCard>

                <SectionCard
                    icon="seo"
                    title="Search engines"
                    description="Control how search engines crawl your site."
                    contentClassName="grid gap-4"
                >
                    <ToggleRow
                        checked={data.discourage_search}
                        onChange={(checked) =>
                            setData('discourage_search', checked)
                        }
                        label="Ask search engines not to index this site"
                        hint="Adds a noindex tag to every page and blocks all robots."
                    />
                    <Field
                        label="robots.txt"
                        id="robots_txt"
                        error={errors.robots_txt}
                    >
                        <Textarea
                            id="robots_txt"
                            value={data.robots_txt}
                            onChange={(event) =>
                                setData('robots_txt', event.target.value)
                            }
                            rows={6}
                            className="font-mono text-xs"
                        />
                        <p className="text-xs break-words text-muted-foreground">
                            The sitemap line is added for you. Live at{' '}
                            <a
                                href={robotsUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="break-all text-brand hover:underline"
                            >
                                {robotsUrl}
                            </a>
                        </p>
                    </Field>
                </SectionCard>

                <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-end gap-3 rounded-lg border bg-card px-4 py-3 shadow-xs">
                    {form.isDirty && (
                        <StatusBadge tone="warning" className="mr-auto">
                            Unsaved changes
                        </StatusBadge>
                    )}
                    <Button
                        type="submit"
                        disabled={processing}
                        className="min-h-10 md:min-h-9"
                    >
                        Save settings
                    </Button>
                </div>
            </form>
        </>
    );
}

// A checkbox with a label and one line of help.
function ToggleRow({
    checked,
    onChange,
    label,
    hint,
}: {
    checked: boolean;
    onChange: (checked: boolean) => void;
    label: string;
    hint: string;
}) {
    return (
        <label className="flex cursor-pointer items-start gap-3 rounded-md border p-3 text-sm transition-colors hover:bg-muted/50">
            <Checkbox
                checked={checked}
                onCheckedChange={(value) => onChange(value === true)}
                className="mt-0.5"
            />
            <span className="min-w-0">
                <span className="font-medium text-foreground">{label}</span>
                <span className="mt-0.5 block text-muted-foreground">
                    {hint}
                </span>
            </span>
        </label>
    );
}

// A label, a control and its error message.
function Field({
    label,
    id,
    error,
    className,
    children,
}: {
    label: string;
    id: string;
    error?: string;
    className?: string;
    children: ReactNode;
}) {
    return (
        <div className={cn('grid min-w-0 content-start gap-2', className)}>
            <Label htmlFor={id}>{label}</Label>
            {children}
            <InputError message={error} />
        </div>
    );
}

SiteSettingsPage.layout = {
    breadcrumbs: [{ title: 'Settings', href: edit() }],
};
