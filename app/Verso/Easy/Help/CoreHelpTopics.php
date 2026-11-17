<?php

namespace App\Verso\Easy\Help;

use App\Verso\Core\Enums\Capability;

// The core topics of the help panel, in plain words, each with its own drawing.
class CoreHelpTopics
{
    public function register(HelpTopics $topics): void
    {
        foreach ($this->topics() as $topic) {
            $topics->register($topic);
        }
    }

    /** @return list<HelpTopic> */
    protected function topics(): array
    {
        return [
            new HelpTopic('choose-starter', 'Choose a ready made site', 'Get pages, menus and sample text for your kind of site in one click.', [
                'Open "Guided start" in the menu.',
                'Pick the kind of site that is closest to yours, like a restaurant or a portfolio.',
                'Press "Build my site". Your own pages stay as they are.',
                'Change the sample texts and pictures to your own.',
            ], 'starter', ['admin.easy.start', 'admin.dashboard'], ['starter', 'template', 'start', 'plantilla'], 10, capability: Capability::ManageSettings),
            new HelpTopic('make-it-yours', 'Make it yours', 'Add your logo and choose colors and fonts that fit your brand.', [
                'Open "Make it yours" in the menu.',
                'Drop your logo in the box. We take colors from it.',
                'Pick a color set and a font pair. The preview shows your site as you go.',
                'Press "Save" when you like what you see.',
            ], 'style', ['admin.easy.style', 'admin.site-editor'], ['logo', 'colors', 'fonts', 'brand', 'colores'], 20, capability: Capability::ManageThemes),
            new HelpTopic('edit-page', 'Change a page', 'Click any text or picture on the page and change it right there.', [
                'Open "Pages" and choose "Edit on the page", or press "Edit page" on your site.',
                'Click a title or a text and type. Press Escape to stop.',
                'Click a picture and choose "Replace image".',
                'Press "Save". Visitors see the change right away.',
            ], 'edit-page', ['admin.easy.pages.edit', 'admin.entries.index', 'admin.entries.edit'], ['edit', 'text', 'change', 'editar'], 30),
            new HelpTopic('add-section', 'Add a section', 'Add a ready block like prices, a gallery or a map to a page.', [
                'Open the page with "Edit on the page".',
                'Move the mouse between two sections and press "Add section".',
                'Pick a section from the gallery. It comes with sample text.',
                'Change the texts, then press "Save".',
            ], 'add-section', ['admin.easy.pages.edit'], ['section', 'block', 'gallery', 'map', 'prices', 'seccion'], 40),
            new HelpTopic('change-menu', 'Change the menu', 'Choose which pages show in the menu at the top of your site, and in which order.', [
                'Open "Menus".',
                'Pick the main menu.',
                'Add a page from the panels next to the menu, or drag a link by its handle to move it.',
                'Press "Save items".',
            ], 'menu', ['admin.site.menus.index'], ['menu', 'navigation', 'links', 'menú'], 50, capability: Capability::ManageThemes),
            new HelpTopic('write-post', 'Write a blog post', 'Share news, tips or stories. New posts show on your blog page.', [
                'Open "Blog posts" and press "New post".',
                'Give the post a title and write your text.',
                'Add a picture with the "+" button.',
                'Press "Publish" when you are ready.',
            ], 'blog-post', ['admin.entries.index', 'admin.entries.create', 'admin.entries.edit'], ['post', 'blog', 'news', 'article', 'entrada'], 60),
            new HelpTopic('upload-photos', 'Upload photos', 'Keep your pictures in one place and use them on any page.', [
                'Open "Photos and files".',
                'Drag pictures from your computer into the window, or press "Upload files".',
                'Add a short description of each picture for people who cannot see it.',
                'Use the pictures on your pages with "Replace image".',
            ], 'photos', ['admin.media.index'], ['photos', 'pictures', 'images', 'upload', 'media', 'fotos'], 70),
            new HelpTopic('go-live', 'Go live', 'Let search engines find your site when it is ready.', [
                'Work through the "Launch checklist" on the dashboard.',
                'Check your pages, contact details and privacy page.',
                'Press "Go live". Search engines may now show your site.',
                'Share your address with friends and customers.',
            ], 'go-live', ['admin.dashboard', 'admin.easy.details'], ['launch', 'publish', 'search engines', 'google', 'publicar'], 80, capability: Capability::ManageSettings),
        ];
    }
}
