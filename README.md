# museshift governed (preview)

Static preview of the governed tier of **muse_shift** — the methodology, the portal, and the supporting surfaces. Lives at `/var/www/museshift/governed/` on the droplet and is served under `https://apps.museshift.com/museshift-preview/governed/`.

## Live URLs (preview)

- [/](https://apps.museshift.com/museshift-preview/governed/) — homepage · new order
- [/services/](https://apps.museshift.com/museshift-preview/governed/services/) — free card + enterprise tier
- [/cases/](https://apps.museshift.com/museshift-preview/governed/cases/) — synthesis · live signal moved in
- [/states/](https://apps.museshift.com/museshift-preview/governed/states/) — video hero

## Tree

Flat static site, one directory per route, each with an `index.html`. No framework, no build step. Assets live in `/assets/`. Dashboard has its own CSS + JS.

```
governed/
├── index.html               (homepage)
├── about/
├── accessibility/
├── assets/                  (shared images)
├── book/
├── cases/                   (synthesis page with live signals)
├── dashboard/               (has own dashboard.css + dashboard.js)
├── data-use/
├── depths/
├── doctrine/
├── downloads/               (creative-remap.pdf etc.)
├── faq/
├── field-phase/
├── field-portal/
├── field-terms/
├── flow/
├── fuse/
├── ignition/
├── login/
├── methodology/
├── open-source/
├── services/                (free card + enterprise tier)
├── signup/
├── sitemap/
├── sms-opt-in/
├── states/                  (video hero)
├── sync/
├── what-is-field/
├── 404/
├── robots.txt
└── sitemap.xml
```

## Deployment

Served from nginx (`apps.museshift.com` vhost) as plain static files. No build, no CI — edits land by pushing to the droplet path directly.

## When to use / how to update

This is the **preview** environment — not production. Updates happen here first, get reviewed, and then eventually graduate to the canonical `muse_shift.com` site (separate repo).

Edit any `index.html` in its route folder and nginx serves it immediately.

## Related projects

- **heartcode-site-kit** — the design language most of these pages inherit from (pixel fonts, solid palette, ransom headlines, no motion).
- **field-system-canonical.md** — the theoretical grounding for the Field product that several of these pages talk about.
