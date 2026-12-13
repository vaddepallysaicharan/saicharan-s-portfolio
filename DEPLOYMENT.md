# Deployment Guide — Vaddepally Saicharan Developer Portfolio

## 1. Build & Start Commands

- Typecheck: `npm run typecheck`
- Lint: `npm run lint`
- Production build: `npm run build`
- Production start: `npm run start`

## 2. Hosting Requirements

- Node.js runtime host (e.g., Vercel, Netlify Next.js runtime, Cloudflare OpenNext, or self-hosted Node server) supporting Next.js App Router dynamic Route Handlers (`POST /api/contact`).
- Dynamic routes produced by build: `/api/contact`. Static routes: `/`, `/icon`, `/opengraph-image`, `/robots.txt`, `/sitemap.xml`.

## 3. Environment Variables

See `.env.example`:

- `NEXT_PUBLIC_SITE_URL`: Full canonical base URL once domain is assigned (for example `https://yourdomain.com`). Enables canonical tags and production sitemap URLs.
- `RESEND_API_KEY`: Optional server-only API key for Resend transactional email delivery.
- `CONTACT_FROM_EMAIL`: Verified sender address matching your Resend domain.
- `CONTACT_TO_EMAIL`: Recipient address (defaults to `vaddepallysaicharan938@gmail.com`).
- `CONTACT_WEBHOOK_URL`: Optional alternative server-side webhook URL for contact submissions.

If neither `RESEND_API_KEY` nor `CONTACT_WEBHOOK_URL` is set, `/api/contact` returns an explicit fallback state (`mode: "mailto-fallback"`) so visitors can open a prefilled draft in their own email client without seeing a false sent confirmation.

## 4. Production Asset Hygiene

- Only runtime imagery belongs in `public/` (`portrait.webp`, `028dc0d8a715ce7272ea22074220b40f.jpg`, and future approved project/certificate media inside `public/projects/` and `public/certificates/`).
- Source reference documents and development video (`Saicharan_Personal_Profile.pdf`, `Beyond_the_Code_Voiceover_Script.pdf`, `WhatsApp Video...mp4`, `Pasted image...png`) reside in `reference-assets/` outside `public/` so they are preserved locally without being publicly served in production.

## 5. Pre-Deployment Verification

1. Run `npm run typecheck && npm run lint && npm run build`.
2. Start server with `npm run start`.
3. Verify HTTP 200 on `/`, `/robots.txt`, `/sitemap.xml`, `/icon`, and `/opengraph-image`.
4. Confirm reference documents in `reference-assets/` return HTTP 404 from the web root.
5. Verify Contact form delivery or mailto fallback behavior before connecting a custom domain.
