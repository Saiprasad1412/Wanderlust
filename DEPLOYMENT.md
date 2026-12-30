# Deployment and recovery

The current catalog is a fictional, noncommercial portfolio demo. It consists of 61 stays, 84 credited photo assets, and 274 explicitly labeled sample reviews. The packaged manifest and static assets are in `init/portfolio-demo-catalog.json` and `public/demo-stays/`. They do not constitute real inventory or customer feedback.

## Install and verify

Use Node.js 24 and npm ci. Run npm test against an isolated test MongoDB server (TEST_MONGO_URL), never the production database. Start with node app.js. Configure ATLAS_URL, SECRET, PORT and any optional Google OAuth and support email settings through the hosting service. Do not commit credentials. Check GET /healthz for HTTP 200 and status ready; unavailable dependencies return a safe 503.

## Import the demo catalog

Set WANDERLUST_DEMO_TARGET_URL securely to the approved target database. First run:

    node init/import-demo-catalog.cjs

This is a dry run and reports counts without writing. Investigate any conflicts; do not delete existing records. Only after explicit approval of the database import, set WANDERLUST_DEMO_IMPORT=APPLY_LABELED_DEMO_ONLY and run:

    node init/import-demo-catalog.cjs --apply

Render can also perform the same guarded dry run and import on startup using its existing ATLAS_URL when WANDERLUST_DEMO_IMPORT=APPLY_LABELED_DEMO_ONLY is explicitly configured. A conflict prevents the new application from becoming ready; do not delete existing records to bypass this guard. The import validates asset hashes, preserves unrelated data, and is idempotent. It creates only dedicated demo identities, fictional listings and labeled sample reviews. Existing unrelated listings, accounts and bookings are not overwritten or removed. The separately gated WANDERLUST_ARCHIVE_LEGACY_DEMO=ARCHIVE_EXACT_SEED_ONLY option archives only exact original generated seed signatures (owner, title, category, location and generated description). Archive flags are reversible and preserve history.

## Live payment and map restrictions

Keep RAZORPAY_LIVE=false for portfolio/demo deployments. Real payments must not be enabled for demo listings. Real booking requires verified inventory and explicit eligibility. The India boundary layer uses the Survey of India outline for its noncommercial demo usage; verify appropriate commercial licensing before any commercial launch.

## Deployment smoke checks

Verify the public home, Stays and Explore Map, listing details, account sign-in, host editor, wishlist and review flows. Check missing and malformed listing links, service failures and unavailable payments for friendly recovery rather than raw errors. Confirm the catalog and photo assets render, sample reviews remain labeled, and the health endpoint is ready.