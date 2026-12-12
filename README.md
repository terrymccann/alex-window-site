# Alex Affordable Window Cleaning & More

The website for affordablewindowservices.com: a single static page, served from
Cloudflare Workers static assets. No build step.

## Layout

- `public/index.html` — the page. Text, sections and inline styles live here.
- `public/assets/css/site.css` — base styles, hover and focus states, the phone-width rules.
- `public/assets/js/squeegee.js` — the drag-to-clean glass in the hero, the sparkles, and the quote form.
- `public/assets/img/` — photos, the logo, the squeegee cutout and the mask for the cleared band.
- `wrangler.jsonc` — Cloudflare config: serves `public/`, attaches the two domains.
- `docs/PRODUCT.md` — who the site is for and what has and hasn't been confirmed by the owner.

## Run it locally

    npm install
    npm run dev

or, with nothing installed, `python3 -m http.server --directory public`.

## Deploy

Deploys run on Cloudflare. Two ways:

1. **From Git (recommended).** In the Cloudflare dashboard go to Workers & Pages, create a
   Worker by importing this repository, leave the build command empty and keep the deploy
   command as `npx wrangler deploy`. Every push to `main` then deploys.
2. **From your machine.** `npx wrangler login`, then `npm run deploy`.

## How the hero works

Two photos are stacked: clean glass underneath, soaped glass on a `<canvas>` on top.
The band behind the headline is cut out of the soap with `glass-band-mask.png`.
Dragging erases a blade-wide swath of the soap layer and the squeegee image follows the
pointer, turning to stay square to the direction of travel. Sparkles are drawn on a second
canvas and are skipped when the visitor has reduced motion turned on. Without JavaScript the
page shows the clean street with all text and links working.

## Before this is promoted

- The photos are AI-generated stand-ins. Replace them with photos of real jobs.
- Several lines describe services the owner has not confirmed in writing (cleaning between
  tenants, several buildings for one manager, a set price per visit). See `docs/PRODUCT.md`.
- Prices, service towns and insurance are not on the page yet because they are not known.
- The quote form has no server. It opens the visitor's email app with the details filled in,
  addressed to the business email. Replace it with a real form handler when there is one.
