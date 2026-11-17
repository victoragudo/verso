import { Head, Link, router, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { ChoiceCard } from '@/components/verso/easy/choice-card';
import { ColorField } from '@/components/verso/easy/color-field';
import { ContrastWarnings } from '@/components/verso/easy/contrast-warnings';
import { LogoDrop } from '@/components/verso/easy/logo-drop';
import type { LogoInfo } from '@/components/verso/easy/logo-drop';
import { PaletteSwatch } from '@/components/verso/easy/palette-swatch';
import { StylePreview } from '@/components/verso/easy/style-preview';
import { uploadMedia } from '@/components/verso/media/media-api';
import { PageHeader, SectionCard } from '@/components/verso/ui';
import { fixWarning, reviewPalette } from '@/lib/easy/contrast';
import type { ColorRole, ContrastWarning, Palette } from '@/lib/easy/contrast';
import { loadFontFaces } from '@/lib/easy/font-faces';
import type { FontFaceInfo } from '@/lib/easy/font-faces';
import { readImagePixels } from '@/lib/easy/image-pixels';
import {
    extractColors,
    palettesFromColors,
    pickRoles,
} from '@/lib/easy/palette';
import type { LogoColor, PaletteChoice } from '@/lib/easy/palette';
import { choiceTokens, previewSrc } from '@/lib/easy/style-choice';
import type {
    ColorRoleInfo,
    FontPairInfo,
    StylePresetInfo,
} from '@/lib/easy/style-choice';
import { dashboard } from '@/routes/admin';
import { style as stylePage } from '@/routes/admin/easy';
import { update } from '@/routes/admin/easy/style';
import type { SitePreviewWidths } from '@/types';

type Props = {
    theme: { name: string; slug: string };
    roles: ColorRoleInfo[];
    colors: Palette;
    presets: StylePresetInfo[];
    fontPairs: FontPairInfo[];
    fontFaces: FontFaceInfo[];
    preset: string | null;
    fontPair: string | null;
    logo: LogoInfo | null;
    logoSupported: boolean;
    canUpload: boolean;
    previewUrl: string;
    previewWidths: SitePreviewWidths;
    previewDelay: number;
    palette: { sampleSize: number; maxColors: number };
};

// Picture types the media library takes and a browser can read colors from.
const LOGO_TYPES = 'image/png,image/jpeg,image/webp,image/gif,image/avif';

// Key of the palette card that keeps the colors the site has now.
const CURRENT = 'current';

// "Make it yours": logo, palette, fonts and style, with the real site changing live next to the controls.
export default function MakeItYours(props: Props) {
    const errors =
        usePage<{ errors?: Record<string, string> }>().props.errors ?? {};
    const roleKeys = useMemo(
        () => props.roles.map((role) => role.role),
        [props.roles],
    );
    const [colors, setColors] = useState<Palette>(props.colors);
    const [paletteKey, setPaletteKey] = useState<string | null>(CURRENT);
    const [fromLogo, setFromLogo] = useState(false);
    const [palettes, setPalettes] = useState<PaletteChoice[]>(() =>
        palettesFromColors([
            { hex: props.colors.accent ?? '#2e5e4e', share: 1 },
        ]),
    );
    const [presetKey, setPresetKey] = useState(props.preset);
    const [fontPairKey, setFontPairKey] = useState(props.fontPair);
    const [logo, setLogo] = useState<LogoInfo | null>(props.logo);
    const [logoChanged, setLogoChanged] = useState(false);
    const [logoStatus, setLogoStatus] = useState('');
    const [busy, setBusy] = useState(false);
    const [saving, setSaving] = useState(false);
    const [frameSrc, setFrameSrc] = useState<string | null>(null);
    const firstLogo = props.logo?.url;

    const preset = props.presets.find((item) => item.key === presetKey) ?? null;
    const fontPair =
        props.fontPairs.find((item) => item.key === fontPairKey) ?? null;
    const shown = pickRoles(colors, roleKeys);
    const warnings = reviewPalette(shown);
    const src = previewSrc(
        props.previewUrl,
        choiceTokens({ colors: shown, preset, fontPair }, props.roles),
        logoChanged ? (logo?.id ?? null) : undefined,
    );

    useEffect(() => loadFontFaces(props.fontFaces), [props.fontFaces]);

    useEffect(() => {
        const timer = window.setTimeout(
            () => setFrameSrc(src),
            props.previewDelay,
        );

        return () => window.clearTimeout(timer);
    }, [src, props.previewDelay]);

    const showLogoColors = (found: LogoColor[], select: boolean) => {
        if (found.length === 0) {
            return;
        }

        const choices = palettesFromColors(found);
        setPalettes(choices);
        setFromLogo(true);

        if (select) {
            setColors(choices[0].colors);
            setPaletteKey(choices[0].key);
        }
    };

    const readColors = async (source: string) =>
        extractColors(
            await readImagePixels(source, props.palette.sampleSize),
            props.palette.maxColors,
        );
    const readFirstLogo = useRef(() => {
        if (firstLogo) {
            readColors(firstLogo)
                .then((found) => showLogoColors(found, false))
                .catch(() => undefined);
        }
    });

    useEffect(() => readFirstLogo.current(), []);

    const takeLogo = async (file: File) => {
        if (!LOGO_TYPES.split(',').includes(file.type)) {
            setLogoStatus(
                'This file is not a picture we can use. Pick a PNG or JPG file.',
            );

            return;
        }

        setBusy(true);
        const local = URL.createObjectURL(file);

        try {
            const found = await readColors(local);
            showLogoColors(found, true);
            setLogoStatus(
                found.length > 0
                    ? `We found ${found.length} ${found.length === 1 ? 'color' : 'colors'} in your logo and made palettes from them.`
                    : 'We could not find colors in this picture. Pick a palette below.',
            );
        } catch {
            setLogoStatus(
                'We could not read the colors of this picture. Pick a palette below.',
            );
        }

        if (props.canUpload) {
            try {
                const uploaded = await uploadMedia(file);
                setLogo({
                    id: uploaded.id,
                    url: uploaded.url,
                    filename: uploaded.filename,
                });
                setLogoChanged(true);
            } catch (error) {
                setLogoStatus(
                    error instanceof Error
                        ? `The logo was not uploaded: ${error.message}`
                        : 'The logo was not uploaded.',
                );
            }
        }

        URL.revokeObjectURL(local);
        setBusy(false);
    };

    const removeLogo = () => {
        setLogo(null);
        setLogoChanged(true);
        setLogoStatus('The logo is removed. Save to keep this change.');
    };

    const pickPalette = (key: string) => {
        setPaletteKey(key);
        setColors(
            key === CURRENT
                ? props.colors
                : (palettes.find((item) => item.key === key)?.colors ?? colors),
        );
    };

    const setColor = (role: ColorRole, value: string) => {
        setColors((current) => ({ ...current, [role]: value }));
        setPaletteKey(null);
    };

    const fix = (warning: ContrastWarning) => {
        setColors((current) => fixWarning(current, warning));
        setPaletteKey(null);
    };

    const pickPreset = (key: string) => {
        setPresetKey(key);
        const suggested = props.presets.find(
            (item) => item.key === key,
        )?.fontPair;

        if (
            suggested &&
            props.fontPairs.some((pair) => pair.key === suggested)
        ) {
            setFontPairKey(suggested);
        }
    };

    const save = (event: FormEvent) => {
        event.preventDefault();

        router.put(
            update.url(),
            {
                colors: shown,
                preset: presetKey,
                fontPair: fontPairKey,
                ...(logoChanged ? { logo: logo?.id ?? null } : {}),
            },
            {
                preserveScroll: true,
                onStart: () => setSaving(true),
                onFinish: () => setSaving(false),
            },
        );
    };

    const paletteCards = [
        {
            key: CURRENT,
            label: 'Your colors now',
            description: 'Keep the colors the site has today.',
            colors: props.colors,
        },
        ...(fromLogo ? palettes : palettes.map(withoutLogo)),
    ];

    return (
        <>
            <Head title="Make it yours" />
            <PageHeader
                icon="palette"
                title="Make it yours"
                description={`Add your logo, pick colors, fonts and a style. The preview shows your real site with ${props.theme.name} as you go. Nothing changes for visitors until you save.`}
            />

            <div className="grid items-start gap-6 @5xl/page:grid-cols-[minmax(24rem,32rem)_minmax(0,1fr)] @[120rem]/page:grid-cols-[minmax(28rem,40rem)_minmax(0,1fr)]">
                <form
                    onSubmit={save}
                    aria-busy={saving}
                    className="grid min-w-0 gap-6"
                >
                    {props.logoSupported && (
                        <SectionCard title="Your logo" icon="media">
                            <LogoDrop
                                logo={logo}
                                busy={busy}
                                status={logoStatus}
                                error={errors.logo}
                                accept={LOGO_TYPES}
                                onFile={(file) => void takeLogo(file)}
                                onRemove={removeLogo}
                            />
                        </SectionCard>
                    )}

                    {props.roles.length > 0 && (
                        <SectionCard
                            title="Colors"
                            icon="palette"
                            description="Pick a palette, then change any color if you like."
                        >
                            <fieldset>
                                <legend className="sr-only">
                                    Color palette
                                </legend>
                                <div className="auto-fit-grid gap-3 [--grid-min:9.5rem]">
                                    {paletteCards.map((choice) => (
                                        <ChoiceCard
                                            key={choice.key}
                                            name="palette"
                                            value={choice.key}
                                            label={choice.label}
                                            description={choice.description}
                                            checked={paletteKey === choice.key}
                                            onSelect={pickPalette}
                                        >
                                            <PaletteSwatch
                                                colors={pickRoles(
                                                    choice.colors,
                                                    roleKeys,
                                                )}
                                            />
                                        </ChoiceCard>
                                    ))}
                                </div>
                            </fieldset>

                            <fieldset className="mt-6">
                                <legend className="mb-3 text-sm font-semibold">
                                    Each color
                                </legend>
                                <div className="auto-grid gap-4 [--grid-min:13rem]">
                                    {props.roles.map((role) => (
                                        <ColorField
                                            key={role.role}
                                            label={role.label}
                                            value={
                                                colors[role.role] ?? '#000000'
                                            }
                                            error={
                                                errors[`colors.${role.role}`]
                                            }
                                            onChange={(value) =>
                                                setColor(role.role, value)
                                            }
                                        />
                                    ))}
                                </div>
                            </fieldset>

                            <div className="mt-6">
                                <ContrastWarnings
                                    warnings={warnings}
                                    onFix={fix}
                                />
                            </div>
                        </SectionCard>
                    )}

                    {props.fontPairs.length > 0 && (
                        <SectionCard
                            title="Fonts"
                            icon="posts"
                            description="Each card is written in its own fonts."
                        >
                            <fieldset>
                                <legend className="sr-only">Font pair</legend>
                                <div className="auto-fit-grid gap-3 [--grid-min:14rem]">
                                    {props.fontPairs.map((pair) => (
                                        <ChoiceCard
                                            key={pair.key}
                                            name="font-pair"
                                            value={pair.key}
                                            label={pair.label}
                                            description={`${pair.headingLabel} and ${pair.bodyLabel}`}
                                            checked={fontPairKey === pair.key}
                                            onSelect={setFontPairKey}
                                        >
                                            <span
                                                aria-hidden="true"
                                                className="grid gap-1 rounded-md bg-muted px-3 py-2.5"
                                            >
                                                <span
                                                    className="text-xl leading-tight font-semibold"
                                                    style={{
                                                        fontFamily:
                                                            pair.headingStack,
                                                    }}
                                                >
                                                    {pair.label}
                                                </span>
                                                <span
                                                    className="text-sm text-muted-foreground"
                                                    style={{
                                                        fontFamily:
                                                            pair.bodyStack,
                                                    }}
                                                >
                                                    {pair.sample}
                                                </span>
                                            </span>
                                        </ChoiceCard>
                                    ))}
                                </div>
                            </fieldset>
                            <InputError message={errors.fontPair} />
                        </SectionCard>
                    )}

                    {props.presets.length > 0 && (
                        <SectionCard
                            title="Style"
                            icon="customize"
                            description="Corners and spacing for the whole site."
                        >
                            <fieldset>
                                <legend className="sr-only">Style</legend>
                                <div className="auto-fit-grid gap-3 [--grid-min:11rem]">
                                    {props.presets.map((item) => (
                                        <ChoiceCard
                                            key={item.key}
                                            name="style-preset"
                                            value={item.key}
                                            label={item.label}
                                            description={item.description}
                                            checked={presetKey === item.key}
                                            onSelect={pickPreset}
                                        >
                                            <PresetDrawing preset={item} />
                                        </ChoiceCard>
                                    ))}
                                </div>
                            </fieldset>
                            <InputError message={errors.preset} />
                        </SectionCard>
                    )}

                    <InputError message={errors.style} />

                    <div className="sticky bottom-0 z-10 flex flex-col gap-3 border-t bg-background/95 py-4 backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between">
                        <Button
                            asChild
                            variant="ghost"
                            className="min-h-10 md:min-h-9"
                        >
                            <Link href={dashboard().url}>Skip for now</Link>
                        </Button>
                        <Button
                            type="submit"
                            disabled={saving || busy}
                            className="min-h-10 md:min-h-9"
                        >
                            {saving ? 'Saving' : 'Save my look'}
                        </Button>
                    </div>
                </form>

                <div className="min-w-0 @5xl/page:sticky @5xl/page:top-16">
                    <StylePreview
                        src={frameSrc ?? src}
                        widths={props.previewWidths}
                    />
                </div>
            </div>
        </>
    );
}

// Before a logo is read, palettes come from the accent color, so the main one gets a plain name.
function withoutLogo(choice: PaletteChoice): PaletteChoice {
    return choice.key === 'light'
        ? {
              ...choice,
              label: 'Light',
              description:
                  'A light page with your accent color for links and buttons.',
          }
        : choice;
}

// A small drawing of a preset: a card and a button with its corners and gaps.
function PresetDrawing({ preset }: { preset: StylePresetInfo }) {
    const radius = preset.tokens['radius.base'] ?? '6px';
    const gap = preset.tokens['spacing.small'] ?? '0.5rem';

    return (
        <span
            aria-hidden="true"
            className="flex items-end rounded-md bg-muted p-3"
            style={{ gap }}
        >
            <span
                className="block h-10 flex-1 border bg-card"
                style={{ borderRadius: radius }}
            />
            <span
                className="block h-6 w-12 bg-brand"
                style={{ borderRadius: radius }}
            />
        </span>
    );
}

MakeItYours.layout = {
    breadcrumbs: [{ title: 'Make it yours', href: stylePage() }],
};
