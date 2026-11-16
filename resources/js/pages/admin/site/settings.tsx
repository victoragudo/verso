import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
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
            <form
                onSubmit={submit}
                className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 p-4"
            >
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h1 className="text-xl font-semibold">Settings</h1>
                        <p className="text-sm text-muted-foreground">
                            How your site is named, read and found.
                        </p>
                    </div>
                    <Button type="submit" disabled={processing}>
                        Save settings
                    </Button>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>General</CardTitle>
                        <CardDescription>
                            The name and address of your site.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-4 sm:grid-cols-2">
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
                        <Field
                            label="Tagline"
                            id="tagline"
                            error={errors.tagline}
                        >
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
                            className="sm:col-span-2"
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
                        <Field
                            label="Language"
                            id="locale"
                            error={errors.locale}
                        >
                            <Select
                                value={data.locale}
                                onValueChange={(value) =>
                                    setData('locale', value)
                                }
                            >
                                <SelectTrigger id="locale">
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
                                <SelectTrigger id="timezone">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="max-h-72">
                                    {options.timezones.map((timezone) => (
                                        <SelectItem
                                            key={timezone}
                                            value={timezone}
                                        >
                                            {timezone}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </Field>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Reading</CardTitle>
                        <CardDescription>
                            What visitors see first and how lists are split.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-4 sm:grid-cols-2">
                        <Field
                            label="Home page shows"
                            id="front_page"
                            error={errors.front_page}
                            className="sm:col-span-2"
                        >
                            <Select
                                value={data.front_page}
                                onValueChange={(value) =>
                                    setData('front_page', value)
                                }
                            >
                                <SelectTrigger id="front_page">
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
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Discussion</CardTitle>
                        <CardDescription>
                            Let visitors leave comments on posts.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-4">
                        <label className="flex items-start gap-3 text-sm">
                            <Checkbox
                                checked={data.comments_enabled}
                                onCheckedChange={(checked) =>
                                    setData(
                                        'comments_enabled',
                                        checked === true,
                                    )
                                }
                                className="mt-0.5"
                            />
                            <span>
                                Allow comments
                                <span className="block text-muted-foreground">
                                    When off, no comment list or form is shown
                                    on the site.
                                </span>
                            </span>
                        </label>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Search engines</CardTitle>
                        <CardDescription>
                            Control how search engines crawl your site.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-4">
                        <label className="flex items-start gap-3 text-sm">
                            <Checkbox
                                checked={data.discourage_search}
                                onCheckedChange={(checked) =>
                                    setData(
                                        'discourage_search',
                                        checked === true,
                                    )
                                }
                                className="mt-0.5"
                            />
                            <span>
                                Ask search engines not to index this site
                                <span className="block text-muted-foreground">
                                    Adds a noindex tag to every page and blocks
                                    all robots.
                                </span>
                            </span>
                        </label>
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
                            <p className="text-xs text-muted-foreground">
                                The sitemap line is added for you. Live at{' '}
                                <a
                                    href={robotsUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-blue-600 hover:underline"
                                >
                                    {robotsUrl}
                                </a>
                            </p>
                        </Field>
                    </CardContent>
                </Card>
            </form>
        </>
    );
}

// A label, a control and its error message.
function Field({
    label,
    id,
    error,
    className = '',
    children,
}: {
    label: string;
    id: string;
    error?: string;
    className?: string;
    children: React.ReactNode;
}) {
    return (
        <div className={`grid content-start gap-2 ${className}`}>
            <Label htmlFor={id}>{label}</Label>
            {children}
            <InputError message={error} />
        </div>
    );
}

SiteSettingsPage.layout = {
    breadcrumbs: [{ title: 'Settings', href: edit() }],
};
