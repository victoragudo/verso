import { wordsOf } from '../text';
import type { AnalysisCheck, AnalysisContext, CheckOutcome } from '../types';
import { good, ok, percent, plural, problem } from './helpers';

// A length this many characters outside the range is only a small problem.
const LENGTH_TOLERANCE = 10;
const MIN_WORDS_FOR_DENSITY = 100;

// Checks the length of a text against a range in characters.
function lengthOutcome(
    length: number,
    min: number,
    max: number,
    name: string,
): CheckOutcome {
    if (length < min) {
        const message = `The ${name} is ${plural(length, 'character')}. Make it at least ${min}.`;

        return length >= min - LENGTH_TOLERANCE
            ? ok(message)
            : problem(message);
    }

    if (length > max) {
        const message = `The ${name} is ${plural(length, 'character')}. Google may cut it after ${max}.`;

        return length <= max + LENGTH_TOLERANCE
            ? ok(message)
            : problem(message);
    }

    return good(`The ${name} has a good length. Well done.`);
}

function subheadings(context: AnalysisContext): string[] {
    return context.content.headings
        .filter((heading) => heading.level === 2 || heading.level === 3)
        .map((heading) => heading.text);
}

export const SEO_CHECKS: AnalysisCheck[] = [
    {
        id: 'keyphrase-set',
        group: 'seo',
        label: 'Focus keyphrase',
        run: ({ keyphrase }) =>
            keyphrase.isEmpty
                ? problem('Set a focus keyphrase to get keyphrase tips.')
                : good('You set a focus keyphrase. Good.'),
    },
    {
        id: 'keyphrase-length',
        group: 'seo',
        label: 'Keyphrase length',
        needsKeyphrase: true,
        run: ({ keyphrase, config }) =>
            keyphrase.words.length > config.keyphraseMaxWords
                ? ok(
                      `The keyphrase has ${plural(keyphrase.words.length, 'main word')}. Try ${config.keyphraseMaxWords} or fewer.`,
                  )
                : good('The keyphrase has a good length.'),
    },
    {
        id: 'keyphrase-title',
        group: 'seo',
        label: 'Keyphrase in SEO title',
        needsKeyphrase: true,
        run: ({ keyphrase, input }) =>
            keyphrase.matches(input.seoTitle)
                ? good('The focus keyphrase is in the SEO title. Well done.')
                : problem('Add the focus keyphrase to the SEO title.'),
    },
    {
        id: 'keyphrase-intro',
        group: 'seo',
        label: 'Keyphrase in introduction',
        needsKeyphrase: true,
        run: ({ keyphrase, content }) => {
            if (content.firstParagraph === '') {
                return problem(
                    'Write a first paragraph that uses the focus keyphrase.',
                );
            }

            return keyphrase.matches(content.firstParagraph)
                ? good('The focus keyphrase is in the first paragraph. Good.')
                : problem('Use the focus keyphrase in the first paragraph.');
        },
    },
    {
        id: 'keyphrase-slug',
        group: 'seo',
        label: 'Keyphrase in slug',
        needsKeyphrase: true,
        run: ({ keyphrase, input }) =>
            keyphrase.matches(input.slug.replace(/[-_/]+/g, ' '))
                ? good('The focus keyphrase is in the slug. Great.')
                : ok('Add the focus keyphrase to the slug (the URL).'),
    },
    {
        id: 'keyphrase-description',
        group: 'seo',
        label: 'Keyphrase in meta description',
        needsKeyphrase: true,
        run: ({ keyphrase, input }) => {
            if (input.description.trim() === '') {
                return problem(
                    'Write a meta description that uses the focus keyphrase.',
                );
            }

            return keyphrase.matches(input.description)
                ? good('The focus keyphrase is in the meta description. Good.')
                : problem('Add the focus keyphrase to the meta description.');
        },
    },
    {
        id: 'keyphrase-headings',
        group: 'seo',
        label: 'Keyphrase in subheadings',
        needsKeyphrase: true,
        run: (context) => {
            const texts = subheadings(context);

            if (texts.length === 0) {
                return ok(
                    'Add H2 or H3 subheadings and use the focus keyphrase in one of them.',
                );
            }

            return texts.some((text) => context.keyphrase.matches(text))
                ? good('The focus keyphrase is in a subheading. Nice.')
                : problem(
                      'Use the focus keyphrase in at least one H2 or H3 subheading.',
                  );
        },
    },
    {
        id: 'keyphrase-density',
        group: 'seo',
        label: 'Keyphrase density',
        needsKeyphrase: true,
        run: ({ keyphrase, content, config }) => {
            const total = content.words.length;

            if (total < MIN_WORDS_FOR_DENSITY) {
                return null;
            }

            const count = keyphrase.count(content.text);
            const density = percent(count, total);
            const found = `The focus keyphrase shows up ${plural(count, 'time')} (${density}%).`;

            if (density < config.keyphraseDensityMin) {
                return problem(`${found} Use it a few more times.`);
            }

            if (density > config.keyphraseDensityMax) {
                return problem(
                    `${found} That is too often. Use it a bit less.`,
                );
            }

            return good(`${found} That is just right.`);
        },
    },
    {
        id: 'title-length',
        group: 'seo',
        label: 'SEO title length',
        run: ({ input, config }) => {
            const length = input.seoTitle.trim().length;

            if (length === 0) {
                return problem('Add an SEO title.');
            }

            return lengthOutcome(
                length,
                config.titleMin,
                config.titleMax,
                'SEO title',
            );
        },
    },
    {
        id: 'description-length',
        group: 'seo',
        label: 'Meta description length',
        run: ({ input, config }) => {
            const length = input.description.trim().length;

            if (length === 0) {
                return problem(
                    'Add a meta description. Google shows it under the title.',
                );
            }

            const outcome = lengthOutcome(
                length,
                config.descriptionMin,
                config.descriptionMax,
                'meta description',
            );

            return outcome.status === 'problem' ? ok(outcome.message) : outcome;
        },
    },
    {
        id: 'text-length',
        group: 'seo',
        label: 'Text length',
        run: ({ content, config }) => {
            const count = content.words.length;
            const found = `The text has ${plural(count, 'word')}.`;

            if (count >= config.minWords) {
                return good(`${found} Good job.`);
            }

            const advice = `${found} Write at least ${config.minWords}.`;

            return count >= config.minWords / 2 ? ok(advice) : problem(advice);
        },
    },
    {
        id: 'internal-links',
        group: 'seo',
        label: 'Internal links',
        run: ({ content }) => {
            const count = content.links.filter((link) => link.internal).length;

            return count > 0
                ? good(
                      `You link to ${plural(count, 'other page')} on your site. Good.`,
                  )
                : problem('Add a link to another page on your site.');
        },
    },
    {
        id: 'outbound-links',
        group: 'seo',
        label: 'Outbound links',
        run: ({ content }) => {
            const outbound = content.links.filter((link) => !link.internal);

            if (outbound.length === 0) {
                return ok('Add a link to a useful page on another site.');
            }

            if (outbound.every((link) => link.nofollow)) {
                return ok(
                    'All your links to other sites are nofollow. Make at least one a normal link.',
                );
            }

            return good(
                `You link to ${plural(outbound.length, 'page')} on other sites. Good.`,
            );
        },
    },
    {
        id: 'image-alt',
        group: 'seo',
        label: 'Image alt text',
        run: ({ content, keyphrase }) => {
            const images = content.images;

            if (images.length === 0) {
                return null;
            }

            const missing = images.filter((image) => image.alt === '').length;

            if (missing > 0) {
                return problem(
                    `${plural(missing, 'image')} ${missing === 1 ? 'has' : 'have'} no alt text. Describe each image for people who cannot see it.`,
                );
            }

            if (keyphrase.isEmpty) {
                return good('All images have alt text. Well done.');
            }

            return images.some((image) => keyphrase.matches(image.alt))
                ? good(
                      'All images have alt text, and one uses the focus keyphrase. Well done.',
                  )
                : good(
                      'All images have alt text. You can also use the focus keyphrase in one of them.',
                  );
        },
    },
    {
        id: 'images',
        group: 'seo',
        label: 'Images',
        run: ({ content, input }) =>
            content.images.length > 0 || input.hasFeaturedImage
                ? good('This page has images. Nice.')
                : ok(
                      'Add an image or a featured image to make the page more inviting.',
                  ),
    },
    {
        id: 'slug-length',
        group: 'seo',
        label: 'Slug length',
        run: ({ input, config }) => {
            const count = wordsOf(input.slug.replace(/[-_/]+/g, ' ')).length;

            if (count === 0) {
                return null;
            }

            return count > config.slugMaxWords
                ? ok(
                      `The slug has ${plural(count, 'word')}. Keep it to ${config.slugMaxWords} or fewer.`,
                  )
                : good('The slug is short and clear.');
        },
    },
    {
        id: 'single-h1',
        group: 'seo',
        label: 'Single H1',
        run: ({ content }) =>
            content.headings.some((heading) => heading.level === 1)
                ? problem(
                      'The page title is already the H1. Use H2 for sections.',
                  )
                : good('The page has only one H1, the title. Good.'),
    },
];
