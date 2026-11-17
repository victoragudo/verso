import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { useMemo } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field, ToggleRow } from '@/components/verso/site/settings-fields';
import { SlotItemView, useSlotItems } from '@/components/verso/slots';
import type { SlotItem } from '@/components/verso/slots';
import {
    FilterTabs,
    PageHeader,
    SearchableSelect,
    SectionCard,
    StatusBadge,
} from '@/components/verso/ui';
import type { FilterTab } from '@/components/verso/ui';
import { localeOptions, timezoneOptions } from '@/lib/select-options';
import { edit, update } from '@/routes/admin/site/settings';
import type { SiteSettings, SiteSettingsOptions } from '@/types';

type Props = {
    settings: SiteSettings;
    options: SiteSettingsOptions;
    seoUrl: string;
};

type SettingsForm = Omit<SiteSettings, 'front_page'> & { front_page: string };

const LATEST_POSTS = 'latest';

const GENERAL_TAB = 'general';

// General settings: site identity, reading options and discussion.
export default function SiteSettingsPage({ settings, options, seoUrl }: Props) {
    const form = useForm<SettingsForm>({
        ...settings,
        front_page: settings.front_page
            ? String(settings.front_page)
            : LATEST_POSTS,
    });
    const { data, setData, errors, processing } = form;
    const tabs = useSettingsTabs();
    const locales = useMemo(
        () => localeOptions(options.locales),
        [options.locales],
    );
    const pages = useMemo(
        () => [
            { value: LATEST_POSTS, label: 'Latest posts' },
            ...options.pages.map((page) => ({
                value: String(page.id),
                label: page.title,
            })),
        ],
        [options.pages],
    );
    const timezones = useMemo(
        () => timezoneOptions(options.timezones),
        [options.timezones],
    );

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

            {tabs.list.length > 1 && (
                <div className="mb-4">
                    <FilterTabs
                        tabs={tabs.list}
                        active={tabs.active?.key ?? GENERAL_TAB}
                        label="Settings sections"
                    />
                </div>
            )}

            {tabs.active ? (
                <SlotItemView<'settings-tabs'>
                    item={tabs.active}
                    context={{}}
                />
            ) : (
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
                        <Field
                            label="Language"
                            id="locale"
                            error={errors.locale}
                        >
                            <SearchableSelect
                                id="locale"
                                value={data.locale}
                                onValueChange={(value) =>
                                    setData('locale', value)
                                }
                                options={locales}
                                searchPlaceholder="Search languages"
                                emptyText="No language matches."
                                aria-invalid={Boolean(errors.locale)}
                                className="w-full"
                            />
                        </Field>
                        <Field
                            label="Timezone"
                            id="timezone"
                            error={errors.timezone}
                        >
                            <SearchableSelect
                                id="timezone"
                                value={data.timezone}
                                onValueChange={(value) =>
                                    setData('timezone', value)
                                }
                                options={timezones}
                                searchPlaceholder="Search time zones"
                                emptyText="No time zone matches."
                                aria-invalid={Boolean(errors.timezone)}
                                className="w-full"
                            />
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
                            <SearchableSelect
                                id="front_page"
                                value={data.front_page}
                                onValueChange={(value) =>
                                    setData('front_page', value)
                                }
                                options={pages}
                                searchPlaceholder="Search pages"
                                emptyText="No page matches."
                                aria-invalid={Boolean(errors.front_page)}
                                className="w-full"
                            />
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
                        description="URL structure, sitemap, robots.txt and search engine settings."
                    >
                        <p className="text-sm text-muted-foreground">
                            These settings live on their own page.{' '}
                            <Link
                                href={seoUrl}
                                className="font-medium text-brand hover:underline"
                            >
                                Open Permalinks and SEO
                            </Link>
                        </p>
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
            )}
        </>
    );
}

// The General tab plus the tabs plugins add. The active one comes from ?tab= in the URL.
function useSettingsTabs(): { list: FilterTab[]; active: SlotItem | null } {
    const items = useSlotItems('settings-tabs');
    const [path, query = ''] = usePage().url.split('?');
    const activeKey = new URLSearchParams(query).get('tab');

    return {
        list: [
            { key: GENERAL_TAB, label: 'General', href: path },
            ...items.map((item) => ({
                key: item.key,
                label: item.label ?? item.key,
                href: `${path}?tab=${encodeURIComponent(item.key)}`,
            })),
        ],
        active: items.find((item) => item.key === activeKey) ?? null,
    };
}

SiteSettingsPage.layout = {
    breadcrumbs: [{ title: 'Settings', href: edit() }],
};
