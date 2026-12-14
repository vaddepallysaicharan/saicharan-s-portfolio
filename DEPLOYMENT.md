# Deployment — free Render + Web3Forms

Use the existing Render Node Web Service and GitHub repository. No paid upgrade is needed for the changes in this patch.

1. Back up your working tree. Extract the patch ZIP directly into the existing Git project (keep `.git` and local environment files).
2. Run `npm ci`, `npm run test:repair`, `npm run typecheck`, `npm run lint`, `npm run build`. Stop if any fails.
3. Commit and push the changed files. Verify Render deploys the new commit. Build: `npm ci && npm run build`; start: `npm start`.
4. In Render Environment, set `WEB3FORMS_ACCESS_KEY` to the public form access key from the Web3Forms dashboard. The registered recipient is configured in that dashboard, not supplied by visitors. Optional canonical URL: `NEXT_PUBLIC_SITE_URL=https://saicharan-s-portfolio.onrender.com`. Do not set an invalid PORT; Render's default is 10000.
5. Visit `/api/contact?status=1` on the deployed site. Expected JSON: `{"provider":"web3forms-browser","release":"portfolio-repair-1","configured":true}`. This status URL never includes the key. If the old response or HTTP 405 is returned, check the deployed commit. If configured is false, check the Render environment variable and redeploy.
6. Hard-refresh the site, submit a legitimate test message, and confirm receipt in Gmail (also check Spam). A successful provider response is not proof of inbox delivery.

## Free email architecture

The Next.js GET `/api/contact` route serves only the public Web3Forms form identifier. The visitor's browser sends validated form fields directly to `https://api.web3forms.com/submit`. Web3Forms keys are public form identifiers, not secret server API credentials. The old server-side proxy POST is disabled because server-side forwarding has paid-plan/IP restrictions. The browser handles field validation, honeypot checks, in-flight duplicate prevention, and errors; the provider handles its own abuse controls and quota. If Web3Forms rejects the Render domain, check its free-account/domain policy with support before spending money. Do not expose unrelated secrets or use a paid plan without approval.

## Browser verification

Test fresh Chrome/Brave sessions and physical Android/iOS devices if available. Record the final intro transition, character typing, portrait pointer and touch motion, idle atmospheric stars and project switching. Audible autoplay cannot be forced when the browser denies it; the site attempts playback with sound enabled, continues automatically if blocked, and synchronizes audio after a trusted gesture. Test context loss and fallback paths. Verify contact delivery on mobile and desktop. Keep reference assets outside public/.
