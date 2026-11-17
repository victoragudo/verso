# QA pass (November 2026)

A full product check in a real browser (Playwright, Chromium) on branch `feat/qa`. The database was reset with `migrate:fresh --seed`, and all demo plugins (AI Assistant, Analytics, Memberships, Newsletter, Shop) were enabled from the Plugins page. WCAG 2.2 AA was the target, with the `better-accessibility` checklist.

Screenshots of every page are in `.verso-state/screenshots/qa/` (local only): `<page>-1440.png`, `<page>-390.png`, `<page>-dark.png` and `flow-*.png`.

## What was checked

**Admin pages** at 1440px and 390px, in light and dark mode: dashboard, posts, pages, products (list, editor, inventory), categories, tags, media, comments, users, menus, redirects, site settings, themes, customizer, plugins, extensions (upload and browse), importer, AI assistant, analytics, members, plans, campaigns, new campaign, newsletter settings, subscribers, orders, order detail, shop settings and the account settings pages.

For each page a script checked: no horizontal scroll, no console errors, no failed requests, one `h1`, one `main`, a name on every input, button and link, `alt` on every image, no positive `tabindex`, and text contrast against its real background (light and dark).

**Public site** at 1440px and 390px: home, blog, post, page, category, tag, search (with and without results), 404, shop, cart, checkout, order page, log in, sign up, forgot password, feed (`application/rss+xml`) and `sitemap.xml`. Keyboard walk on a post: the skip link is the first stop, moves focus to `main`, and every stop has a visible 3px outline.

**Flows**, all done through the UI:

| Flow | Result |
| --- | --- |
| Post with paragraph, heading, list, quote, uploaded image, separator, published with terms | Works. Public page shows every block, image with srcset. |
| Scheduled post with the date picker (keyboard arrows in the grid, time spinbuttons) | Works. |
| Page with a parent (searchable select, typed search, Enter) | Works, `/contact/opening-hours` answers 200. |
| Menu edit: add a page, nest it, reorder, save | Works, footer menu shows the nested item. |
| Moderate a comment from the row menu | Works, toast in a polite live region. |
| Invite a user (duplicate email error, then success) | Works. |
| Buy a product as a guest with bank transfer (390px) | Works, order ORD-00001 and thank-you page. Server errors are shown inline with `aria-invalid` and `aria-describedby`. |
| Newsletter signup block, subscribe as a guest, confirm with the emailed link | Works (queue run with `queue:work --stop-when-empty`). |
| Plan, member with an end date, entry restricted to the plan | Guest sees the teaser, the member sees the full post. |
| Upload a plugin zip, review, install and enable, then remove | Works. A bad provider class is rolled back with a clear message. |
| Admin keyboard: skip link, mobile nav sheet, Cmd+K | Works after the fixes below. |

## What was fixed

Each fix is its own commit with tests where possible.

| Fix | WCAG / impact | Tests |
| --- | --- | --- |
| Muted text token was 4.42:1 on muted backgrounds (table headers, avatars). Light destructive text was 4.33:1 on muted. | 1.4.3 | `tests/ui/color-contrast.test.ts` checks token pairs in both themes |
| Delete actions used `text-destructive`, which is a dark red background color in dark mode (1.65:1). They now use the destructive text token, lightened for dark mode. | 1.4.3 | contrast test |
| Block editor placeholders, labels and handles used fixed zinc colors (2.6:1 in light, 4.1:1 in dark). They now use the muted token. | 1.4.3, 1.4.11 | contrast test |
| Inactive appearance tabs were 4.35:1. | 1.4.3 | |
| Auth pages had no `main` landmark, and the logo link was named after the page title. | 1.3.1, 2.4.4 | `tests/auth/auth-layout.test.tsx` |
| Log in and sign up used positive `tabindex`. The show password button could not be reached with the keyboard. | 2.4.3, 2.1.1 | auth layout test |
| The admin had no skip link before about 25 nav links. | 2.4.1 | `tests/shell/admin-shell.test.tsx` |
| Closing the mobile nav sheet or the command menu dropped focus on `body`. A `useReturnFocus` hook sends it back to the button that opened it. | 2.4.3 | hook and shell tests |
| Every table row menu was called "Row actions". `DataTable` takes a `rowLabel`, so menus read "Actions for Market Day in Braga". Wired on every admin table. | 2.4.6, 4.1.2 | `tests/ui/data-table.test.tsx` |
| Field errors were not linked to their inputs. `InputError` now marks its field `aria-invalid` and adds itself to `aria-describedby`, for all 84 uses. | 3.3.1, 1.3.1 | `tests/ui/input-error.test.tsx` |
| Menu move up and down buttons were enabled when they could do nothing (first and last item). | usability | `tests/site/menu-tree.test.ts` (first tests for the tree helpers) |
| After "Create", the entry and campaign editors kept the empty create form: a published entry showed "Publish date: Not set" until reload. The form is now keyed by the record id. | bug | `tests/content/entry-edit.test.tsx` (fails without the fix) |
| Membership "Ends on" used a native date input. It now uses the shared `DatePicker`. | design system | |
| The AI permission showed as "Ai.use" on the plugin and review pages. `Capability::label()` and `Capability::labels()` give readable names in one place. | readability | `tests/Unit/Core/CapabilityTest.php`, plugins feature test |

## What remains

- The "unlabeled select" hits in the automated scan are Radix hidden native selects (`aria-hidden`, `tabindex=-1`). The visible comboboxes have names. Not a problem.
- The admin sidebar is wrapped in `aside` (a complementary landmark) and the nav group titles are paragraphs, not labels of their lists. Low priority.
- Fixed on feat/pending: the plugin detail page removes a plugin with the design system dialog (the list page already did).
- The extensions upload keeps "Check package" disabled until a file is chosen. Validation on submit would be friendlier.
- The product inventory page puts the status badge inside the `h1`, so its name reads "Handmade Ceramic Coffee Mug published".
- Fixed on feat/pending: the newsletter signup title is an h2 by default and the editor can pick h3 or h4.
- Fixed on feat/pending: after an Inertia visit to another path, focus moves to the page heading; visits that only change the query (live search, filters) and open dialogs keep their focus.
- The checkout country field accepts any two letters (for example `ZZ`). A country list would be safer.
- Not checked: screen readers (VoiceOver, NVDA), 200% text zoom, Windows forced colors, the Stripe payment path, the AI assistant against the real API, and the WordPress importer with a real WXR file.
- Local setup note: a fresh worktree needs `php artisan storage:link` (already in the README), or uploaded images answer 403.
