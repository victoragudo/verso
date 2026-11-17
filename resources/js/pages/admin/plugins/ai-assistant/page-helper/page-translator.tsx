import { useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import type { PageEditorContext } from '@/lib/easy/page-editor-registry';
import type { Block } from '@/types';
import { askAssistant } from '../ai-api';
import type { TranslateResult } from '../types';
import {
    BusyBar,
    ChangesPreview,
    HelperDialog,
    HelperError,
    SELECT_CLASS,
    useHelperTask,
} from './helper-parts';
import { changedTexts } from './page-text';
import type { PageHelperProps } from './types';

type Props = {
    config: PageHelperProps;
    context: PageEditorContext;
    onClose: () => void;
};

// "Translate this page": every text of the page in another language, shown before and after.
export function PageTranslator({ config, context, onClose }: Props) {
    const { busy, error, run } = useHelperTask();
    const [locale, setLocale] = useState(config.locales[0]?.code ?? '');
    const [translated, setTranslated] = useState<{
        blocks: Block[];
        language: string;
    } | null>(null);
    const selectId = useId();
    const changes = translated
        ? changedTexts(context.blocks, translated.blocks)
        : [];

    const translate = async () => {
        const language =
            config.locales.find((item) => item.code === locale)?.name ?? locale;
        const result = await run((signal) =>
            askAssistant<TranslateResult>(
                config.endpoints.translate,
                {
                    title: context.entry.title,
                    blocks: context.blocks,
                    locale,
                },
                signal,
            ),
        );

        if (result) {
            setTranslated({ blocks: result.blocks, language });
        }
    };

    const accept = () => {
        if (!translated) {
            return;
        }

        onClose();
        context.change(
            translated.blocks,
            `Page translated to ${translated.language}`,
        );
    };

    return (
        <HelperDialog
            title="Translate this page"
            description="The helper translates every text of this page. Nothing changes until you accept it."
            busy={busy}
            status={
                translated
                    ? `${changes.length} translated texts are ready. Check them, then accept or discard.`
                    : ''
            }
            onClose={onClose}
            footer={
                <>
                    <Button
                        type="button"
                        variant="ghost"
                        className="h-11"
                        onClick={onClose}
                    >
                        Discard
                    </Button>
                    {translated ? (
                        <Button
                            type="button"
                            className="h-11"
                            disabled={busy || changes.length === 0}
                            onClick={accept}
                        >
                            Use the {translated.language} texts
                        </Button>
                    ) : (
                        <Button
                            type="button"
                            className="h-11"
                            disabled={
                                busy ||
                                locale === '' ||
                                context.blocks.length === 0
                            }
                            onClick={translate}
                        >
                            Translate the page
                        </Button>
                    )}
                </>
            }
        >
            {!translated && (
                <div className="flex flex-col gap-2">
                    <Label htmlFor={selectId}>Language</Label>
                    <select
                        id={selectId}
                        className={SELECT_CLASS}
                        value={locale}
                        disabled={busy}
                        onChange={(event) => setLocale(event.target.value)}
                    >
                        {config.locales.map((item) => (
                            <option key={item.code} value={item.code}>
                                {item.name}
                            </option>
                        ))}
                    </select>
                    <p className="text-xs text-muted-foreground">
                        The page name stays as it is. Save the page when you are
                        happy with the texts.
                    </p>
                </div>
            )}
            {busy && <BusyBar label="Translating the page…" />}
            <HelperError message={error} />
            {translated && !busy && changes.length === 0 && (
                <p className="text-sm text-muted-foreground">
                    The texts are already in {translated.language}.
                </p>
            )}
            {translated && !busy && changes.length > 0 && (
                <ChangesPreview changes={changes} />
            )}
        </HelperDialog>
    );
}
