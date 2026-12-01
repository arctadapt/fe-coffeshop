# Coffee Shop Web — Phase 07

Customer-facing mobile-first frontend for the existing Phase 06 Express/Sequelize POS backend.

## Run locally

Use Node 22.16+ and npm. Configure the backend following the [backend README](https://github.com/arctadapt/be-coffeshop), run pending migrations on an isolated development database, and create a merchant with real menu data. The backend must allow that merchant in `PUBLIC_MENU_MERCHANT_IDS` and allow `http://localhost:5173` in `CORS_ORIGINS`. No merchant credentials or real payment keys belong in the frontend.

```sh
npm install
```

Copy `.env.example` to `.env.local`, set `VITE_API_URL` to the backend `/v1` URL and `VITE_MERCHANT_ID` to the opted-in merchant UUID. `VITE_SHOP_NAME` is a provisional configurable brand name. The API is not called with staff credentials. Public read endpoints only:

- `GET /v1/menu/categories`
- `GET /v1/menu/products?page=1&limit=50`
- `GET /v1/menu/products/:id`

```sh
npm run dev
npm test
npm run build
```

Open `http://localhost:5173`. Browse menu, choose category and product options, favorite, add to cart, adjust quantities. Reload to verify local cart and favorite persistence, scoped by merchant. Set `VITE_MOCK_ORDER=1` explicitly for UI-only checkout simulation; the default is disabled. No order is created on the server, no payment is made, and a simulated receipt is clearly labeled. `VITE_ESTIMATED_TAX_PERCENT` is optional; leave blank if tax is unknown. The backend must determine real tax and price when a public order contract is approved. Promo is hidden, Orders has an honest empty/unavailable state. No real customer checkout is implemented.

## Design & QA

Reference: private project UI reference and PRD (not published). Unslop by Damir Sokolovsky, [heydamir/unslop](https://github.com/heydamir/unslop), CC BY 4.0. No Tailwind, animation library, state library, or fetching library. CSS tokens and native Web Animations/View Transitions use a single easing. The provided fallback illustration is original SVG, not a photo; real product images are provided by the opted-in merchant. No reference collage is used as a runtime asset.

For browser QA: run the app with a populated development database, verify at 390×844 and 320×568, use keyboard navigation and reduced-motion, test failed fetches, missing images, long names, add-on selection, cart persistence, and checkout simulation. Inspect actual contrast and LCP on simulated 4G. Full build and browser checks are pending dependency installation.

## Phase 08: browser QA and hosting

Hosted builds require an HTTPS backend URL ending in `/v1` and a merchant UUID. `VITE_MOCK_ORDER` remains opt-in and never sends a real order. Node 22 required. Once dependencies are installed, run a fixture-only browser QA build using the environment values in `.github/workflows/qa.yml`, then `npx playwright install chromium` and `npm run test:e2e`. This suite intercepts API requests and writes four screenshots under `test-results/`; it has not been run yet. For release, repeat the flow against an actual preview API and review the images against the private project PRD. No payment or email integration is exercised by the fixture suite.
