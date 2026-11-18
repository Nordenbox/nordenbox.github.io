# Website maintenance

This is a static GitHub Pages site. Generated HTML is committed; no server or new hosting service is required.

## Routine workflow

1. Edit article HTML in place (body text and screenplay paragraph classes remain unchanged).
2. Register new pages in `content-manifest.json`.
3. Run `npm run build`, then `npm test`.
4. Commit the HTML, manifest, generated index and supporting files together in GitHub Desktop; push as usual.

The build is deterministic. It updates metadata and common header/footer markup, not article paragraphs. Do not edit generated navigation separately on individual pages: use `templates/site-header.html` and `templates/site-footer.html`.

## Content manifest

Every HTML page outside `templates/` needs a `pages` entry with `title`, `language`, `kind` (`article` or `collection`) and `nav` (active main navigation key, or empty).

Pages appearing in dynamic feeds also require `section` and an ISO `date`. Fiction works require `format` (`literature` or `screenplay`). Chapter pages are registered but do not have `section`, so Fictions lists works, not individual chapters. Podcast entries are maintained in the `podcasts` array.

Dates were migrated from the pre-existing content index, preserving its ordering. These are website listing dates, not verified original composition/publication dates. Correct dates in the manifest if better source information becomes available; changing an HTML file does not change its listing date.

Optional fields: `description`, `excerpt`, `canonical` (another registered local page), `noindex`.

The 15 legacy travelling-writing URLs retain their original text and images. Canonical metadata and local links point to their maintained Non-fiction counterparts; legacy pages are omitted from dynamic feeds. Do not delete legacy pages without a redirect strategy. The abbreviated Asia Center article is a distinct edition and remains separate.

The `/` landing screen and `/home.html` are intentionally distinct pages; each has its own canonical URL. The landing design is preserved.

## Checks

`npm test` checks local file and fragment links, metadata, languages, canonical groups, content dates/formats, duplicate feed URLs, repeat-build stability, and basic copy-guard behavior. It does not verify external URLs, prove crawler resistance, or replace browser/mobile visual testing.

Copy blocking is a client-side deterrent, not access control. Readers can still screenshot or retrieve the HTML. Never store private or unpublished content here expecting the guard to protect it.

The one-time `scripts/migrate-content-manifest.js` refuses to overwrite an existing manifest. Old document-import scripts can still produce HTML; run the normal build and checks afterward and register any new pages first.
