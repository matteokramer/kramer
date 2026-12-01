# build/texts/ — published editorial texts

**This folder is in the public repo. Only finished texts go here.** Drafts live in the vault
(`STRATEGY/WEB-AUDIT/EDITORIAL/`), never in `WEB/`. A file here is published by the next build.

One file per text and language: `<slug>.md`, front matter then body.

```
---
slug: assurer-une-oeuvre-d-art        # URL, lowercase, ASCII, never changed once live
title: Assurer une œuvre d'art
desc: ~150 characters, becomes the meta description
date: 2026-12-20                       # YYYY-MM-DD, first published
updated: 2027-01-15                    # optional, only when the text really changed
lang: fr                               # fr → /textes/<slug>/   en → /en/texts/<slug>/
alt: insuring-an-artwork               # optional: slug of the same text in the other language (adds hreflang)
about: Hugo Hectus, KR04               # optional: artists and show codes the text is about (Article.about)
---
```

Body: Markdown. `##` and `###` headings, paragraphs, `-` lists, `>` quotes, `*em*`, `**strong**`,
`[label](url)`. **Internal links:** `[[Hugo Hectus]]` links an artist's page, `[[KR04]]` a show's page,
with the name or title as the anchor. Use them wherever the text names an artist or a show.

No `<h1>` (the title is it), no HTML, no images yet. Never state commission percentages, prices
or details of an open insurance claim.
