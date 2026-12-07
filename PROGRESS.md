# 24-Hour E-Commerce App: Master Plan & Progress Tracker

> **Read this file first whenever work resumes.** It is the single source of truth for
> what is done, what is left, and the decisions already made. Update the checkboxes
> and the "Last session" log at the end of every work session.

---

## 1. Assignment summary

Build a modern e-commerce **mobile app** in 24 hours.

| Layer    | Choice (final)                                              |
|----------|-------------------------------------------------------------|
| Frontend | React Native + **Expo SDK 58**, **React Navigation** (native stack + bottom tabs), Axios, AsyncStorage, **NativeWind v4** (Tailwind 3) |
| Backend  | **Node.js + Express 5 + MongoDB (Mongoose 8)**              |
| Auth     | JWT access token (15 min) + rotating refresh token (7 days, hashed in DB), bcrypt |
| Tests    | **Jest + Supertest + mongodb-memory-server** (no real DB needed) |

**Guiding rule: keep it simple and working. No overkill.**
**Build only the REQUIRED features. No bonus features until the user says which ones they want.**
No Redux (React Context instead), no Joi/Zod (hand-written validation), no microservices, no Docker.

Context: this assignment is for a **Backend Software Developer Intern** role, so the backend
(clean API, validation, error handling, tests, docs) matters most.

App name used in the UI: **ShopEase**. Brand color: indigo `#4F46E5`.

---

## 2. Folder structure

```
E-commerce assignmnet/
├── PROGRESS.md            ← this file
├── README.md              ← for the reviewer: features, setup, API table
├── backend/
│   ├── .env / .env.example
│   ├── jest.config.js
│   ├── src/
│   │   ├── app.js         ← express app (exported, used by tests)
│   │   ├── server.js      ← connects DB + listens on 0.0.0.0:5000
│   │   ├── config/db.js   ← connects to MONGO_URI; in dev starts a local MongoDB if none is running
│   │   ├── models/        ← User, Product, Cart, Order
│   │   ├── controllers/   ← auth, product, cart, order
│   │   ├── routes/        ← auth, product, cart, order
│   │   ├── middleware/    ← auth (JWT protect), errorHandler (+ 404)
│   │   ├── utils/         ← httpError, token
│   │   └── seed/          ← seedData.js (resetAndSeed, seedIfEmpty), seed.js (CLI), products.js
│   └── tests/             ← env.js, helpers.js, auth/products/cart/order tests
└── mobile/
    ├── App.js             ← providers (SafeArea, Auth, Cart), NavigationContainer, Toast
    ├── babel.config.js / metro.config.js / tailwind.config.js / global.css  ← NativeWind setup
    ├── .env.example       ← optional EXPO_PUBLIC_API_URL
    └── src/
        ├── navigation/    ← RootNavigator (splash → auth stack | app stack), MainTabs
        ├── screens/       ← Splash, auth/{Login,Signup,ForgotPassword}, Home, ProductList,
        │                    ProductDetails, Cart, Checkout, Profile
        ├── components/    ← Button, Input, ProductCard, Skeleton, Chip, HeroBanner, FilterSheet,
        │                    QuantityStepper, OrderSummary, Rating, SectionHeader, StateViews,
        │                    PressableScale, AuthLayout
        ├── context/       ← AuthContext (session + persistence), CartContext (server cart)
        ├── services/      ← api.js (axios + interceptors), endpoints.js (one fn per API)
        ├── hooks/         ← useAsync, useDebounce
        └── utils/         ← config (API_URL), format, validation, toast, theme, categories
```

---

## 3. Backend API (base URL: `http://<host>:5000/api`)

All responses are JSON. Errors always look like `{ "success": false, "message": "..." }`.
🔒 = needs header `Authorization: Bearer <token>`.

### Auth
| Method | Path               | Body                         | Notes |
|--------|--------------------|------------------------------|-------|
| POST   | `/register`        | `{ name, email, password }`  | returns `{ accessToken, refreshToken, user }` |
| POST   | `/login`           | `{ email, password }`        | returns `{ accessToken, refreshToken, user }` |
| POST   | `/refresh`         | `{ refreshToken }`           | rotates: returns a new pair, old one revoked. Reuse of a revoked token → all user sessions revoked |
| POST   | `/logout`          | `{ refreshToken }`           | revokes that session on the server |
| GET    | `/me` 🔒           | –                            | current user profile |
| POST   | `/forgot-password` | `{ email }`                  | creates reset token (valid 15 min). No email service: token is returned in the response when `NODE_ENV !== production` |
| POST   | `/reset-password`  | `{ token, password }`        | sets new password |

### Products
| Method | Path                   | Notes |
|--------|------------------------|-------|
| GET    | `/products`            | query: `q`, `category`, `minPrice`, `maxPrice`, `featured=true`, `trending=true`, `offers=true` (originalPrice > price), `sort` (`price_asc`, `price_desc`, `rating`, `newest`), `page`, `limit` |
| GET    | `/products/categories` | list of distinct categories |
| GET    | `/products/:id`        | returns `{ product, related }` |

### Cart 🔒
| Method | Path                  | Body                       | Notes |
|--------|-----------------------|----------------------------|-------|
| GET    | `/cart`               | –                          | `{ items, totalItems, totalPrice }` |
| POST   | `/cart`               | `{ productId, quantity }`  | adds / increments |
| PUT    | `/cart/:productId`    | `{ quantity }`             | sets quantity (0 = remove) |
| DELETE | `/cart/:productId`    | –                          | remove one item |
| DELETE | `/cart`               | –                          | clear cart |

### Orders 🔒
| Method | Path           | Body                                  | Notes |
|--------|----------------|---------------------------------------|-------|
| POST   | `/order`       | `{ shippingAddress, paymentMethod }`  | builds the order from the user's cart, uses DB prices, reduces stock atomically, clears the cart |
| GET    | `/orders`      | –                                     | order history (newest first) |
| GET    | `/orders/:id`  | –                                     | single order (owner only) |

`shippingAddress = { fullName, phone (10 digits), address, city, state, pincode (6 digits) }`
`paymentMethod = "COD" | "CARD"` (CARD is mocked, no real gateway)
Shipping: free if items total ≥ 999, else 49 (same constants in `mobile/src/utils/config.js`).

---

## 4. Progress checklist

### Phase 1: Backend ✅
- [x] Project setup, DB connection, models (User, Product, Cart, Order)
- [x] Auth: register, login, me, forgot/reset password, JWT middleware
- [x] Products: list (search/filter/sort/paginate/offers), categories, details + related
- [x] Cart: get, add, update qty, remove, clear
- [x] Orders: place order, history, single order
- [x] Central error handler + 404 handler
- [x] Seed script (16 products + demo user)
- [x] DB starts automatically: `npm run dev` connects to MONGO_URI, or starts a local MongoDB itself (dev only), and seeds it if empty

### Phase 2: Backend tests ✅
- [x] 72 Jest tests across auth, tokens, products, cart, orders and security. All passing.

### Phase 2c: Access + refresh tokens ✅ (2026-12-08, user requested)
- [x] Backend: models/RefreshToken.js (hash, expiresAt TTL, revokedAt), utils/token.js (issueTokens, rotateRefreshToken with atomic
      use-once + reuse detection, revoke), POST /refresh, POST /logout, reset-password revokes all, 'Access token expired' 401 message
- [x] Env: ACCESS_TOKEN_EXPIRES_IN=15m, REFRESH_TOKEN_DAYS=7 (replaced JWT_EXPIRES_IN)
- [x] tests/tokens.test.js (11 tests). Test helper registerUser() returns `token` as an alias of accessToken
- [x] Mobile: services/api.js does a silent refresh on 401 (one shared refresh promise, retry once, skips /login /register /refresh /logout),
      AuthContext stores access_token + refresh_token + auth_user, logout calls POST /logout
- [x] Verified the real api.js against the real backend with a 3s access TTL: 3 parallel expired requests → 1 refresh, all succeed;
      revoked session → logout; wrong password not treated as expiry

### Phase 2b: Security review ✅ (2026-12-08)
- [x] Secrets scan of every committed file: clean. `.gitignore` covers .env*, keys, node_modules, .mongo-data, build output, tool files
- [x] Fixed: reset token was leaked when NODE_ENV was unset → now dev/test only (`utils/env.js isDev()`)
- [x] Fixed: hard-coded fallback JWT secret → removed. Auto-generates `.env` with a random secret. Weak/placeholder secret = refuse to start
- [x] Fixed: NoSQL injection / 500s from non-string inputs → `requireStrings` in authController; array query params ignored
- [x] Added: helmet, 10kb body limit, auth rate limit (express-rate-limit), JWT pinned to HS256, 500 details hidden outside dev
- [x] npm audit: backend production deps 0 vulnerabilities. Moderate warnings only in dev tooling (jest/expo `minimatch`/`glob`), not shipped. `audit fix --force` would break jest/expo, so left as is
- [ ] Note: mobile stores the JWT in AsyncStorage (required by the assignment). expo-secure-store would be more secure

### Phase 3: Mobile app ✅ (code complete; bundles; not yet tried on a device)
- [x] Expo SDK 58 + NativeWind + React Navigation setup
- [x] services/api.js (axios, auto base URL, token interceptor, readable errors, 401 → logout)
- [x] AuthContext with persistence (AsyncStorage, validates the token with `/me` on start)
- [x] CartContext (server cart, tab badge)
- [x] Toast messages
- [x] Navigation: splash → Auth stack | Main tabs (Home, Shop, Cart, Profile) + ProductDetails + Checkout
- [x] Splash (animated logo + brand)
- [x] Login / Signup / Forgot password (2-step) with validation and errors
- [x] Home: auto-sliding hero banner, categories, featured, trending, special offers, pull to refresh
- [x] Shop: grid/list toggle, debounced search, category chips, sort + price filter sheet, infinite scroll
- [x] Product details: carousel, price/discount, rating, stock, qty, add to cart, related
- [x] Cart: qty +/-, remove, totals, free-shipping hint, checkout
- [x] Checkout: address form, payment method, summary, place order → Profile tab
- [x] Profile: user info, stats, order history, logout (with confirm)
- [x] Skeleton loaders, empty/error states with retry, press animations, responsive grid

### Phase 4: Polish & submission ⬜ (next)
- [x] App runs on a real phone with Expo Go (user confirmed 2026-12-08)
- [ ] Full manual test of every screen (checklist given to user) and fix anything found
- [ ] Screenshots + demo video (2–3 min) → add to README
- [x] Pushed to https://github.com/Kamran4074/E-commerce-Mobile (main, 3 commits: backend / mobile / docs) on 2026-12-08
- [ ] Postman collection
- [ ] Deploy backend (Render) + MongoDB Atlas; set `EXPO_PUBLIC_API_URL`
- [ ] GitHub Actions CI running `npm test`

### Phase 5: Bonus features (only the ones the user picks)
- [x] **Product hover/tap effects** (user requested 2026-12-08): hooks/useTapAnimation.js (press + hover values, useBounceOnIncrease),
      ProductCard = tap: shrink + image zoom + dim, hover: lift + zoom; utils/haptics.js (expo-haptics) = tap on card, tick on qty,
      success/error on add to cart; cart icon bounces in ProductDetails; PressableScale got hover; Home category tiles use it.
      Hover only fires with a mouse/trackpad (web/iPad); phones use tap.
- **User picked (2026-12-08): Wishlist, Dark Mode, Push Notifications, Admin Dashboard, Product Reviews.**
  NOT picked: Payment Gateway, so don't build it.

#### Plan (keep simple). Tick each box when done
**Backend**
- [x] Wishlist: `User.wishlist [ProductId]`. GET /wishlist, POST /wishlist/:productId, DELETE /wishlist/:productId (🔒)
- [x] Reviews: `Review` model {product, user, name, rating 1-5, comment}, one per user per product (unique index).
      GET /products/:id/reviews, POST /products/:id/reviews (🔒 create or update own), DELETE /products/:id/reviews (🔒 own).
      After every change, recompute Product.rating + numReviews from real reviews. The seed creates sample reviewers + reviews
- [x] Admin: `User.role` ('user' | 'admin'), `adminOnly` middleware. Register can never set role.
      GET /admin/stats, GET /admin/orders, PUT /admin/orders/:id/status, POST/PUT/DELETE /admin/products(/:id).
      Seeded admin: admin@shop.com / admin123
- [x] Push: `User.pushToken`. PUT /push-token (🔒). utils/push.js sends via the Expo Push API (fetch, no SDK); no-op in tests.
      Sent when an admin changes an order status ("Your order has shipped")
- [x] Tests for all of the above: wishlist/reviews/admin tests, 96/96 passing. Seed verified on a throwaway DB (47 reviews, admin login OK)

**Mobile**
- [x] Dark mode: CSS variables via NativeWind `vars()` on the root View (ThemeContext: system/light/dark saved in AsyncStorage).
      Tailwind colors → `rgb(var(--...))` tokens (surface, card, ink, ink-soft, ink-muted, line, muted, brand-light).
      JS colors via `useColors()`. Toggle in Profile
- [x] Wishlist: WishlistContext, heart on ProductCard + details, Wishlist tab
- [x] Reviews: section on ProductDetails (list + write/edit with star picker)
- [x] Admin: Profile shows "Admin Dashboard" for admins → AdminDashboard (stats, orders + status change), AdminProducts (list/delete), ProductForm (add/edit)
- [x] Push: expo-notifications. Local notification when an order is placed (works in Expo Go). Register the Expo push token if
      possible and send it to the backend. NOTE: remote push needs an EAS projectId + a development build (Expo Go on Android doesn't
      support remote push), so it degrades gracefully without them
- [x] Verified: expo-doctor 20/20, Android bundle OK, a scan for undefined names and unused imports over all mobile files is clean,
      backend 96/96 tests, and a smoke test on the user's real DB (admin login, 403 for normal users, wishlist, review → rating recalculated)
- Notes: the theme lives in utils/theme.js (palettes + getCssVars) + context/ThemeContext.js (vars() on the root View) + tailwind.config.js
  (`rgb(var(--color-x) / <alpha-value>)`), with light defaults in global.css `:root`. New UI must use tokens (bg-card, border-line,
  bg-muted, text-ink*) and `useColors()`, never bg-white/slate. Status pills use `bg-*-500/15 text-*-500` (works in both modes).
- Fixed: admin stats counted `role: 'user'`, which missed users saved before the role field existed → now `role: { $ne: 'admin' }`.

---

## 5. How to run (just 2 commands)

```bash
# Terminal 1: backend (the database starts and seeds itself)
cd backend && npm install && npm run dev

# Terminal 2: app
cd mobile && npm install && npx expo start      # scan the QR code with Expo Go (same Wi-Fi)
```

- `npm run seed` resets the DB to the sample data. `npm test` runs the Jest tests (in-memory DB).
- .env is optional in dev (defaults are in server.js). For Atlas, set `MONGO_URI` in `backend/.env`.
- The app finds the API at `http://<PC-IP>:5000/api` automatically. Override it with `EXPO_PUBLIC_API_URL` in `mobile/.env`.
- If the phone can't connect: allow Node.js through Windows Firewall, and make sure both devices are on the same Wi-Fi.

Demo login: **demo@shop.com / 123456**

---

## 6. Decisions log (don't re-discuss these)
- Express 5 → errors from async handlers reach the error handler automatically, so no try/catch wrappers.
- Routes match the assignment paths (`/register`, `/login`, `/products`, `/cart`, `/order`) under `/api`.
- Order prices always come from the DB, never the client. Stock is decremented with a `stock >= qty` condition, with rollback on failure.
- Cart is stored on the server (one document per user). The app keeps a copy in CartContext.
- Forgot password returns the token in dev instead of emailing it. The app pre-fills it and shows a "demo mode" note.
- Product images use `picsum.photos` seeded URLs.
- **Pinned Mongoose 8 + mongodb-memory-server 10 (driver 6.x). Do NOT upgrade to Mongoose 9**:
  with driver 7.x every connection inside Jest failed with
  `Missing required sub-document 'driver' in the client metadata document`.
- **React Navigation, not Expo Router**: the assignment requires React Navigation. `mobile/AGENTS.md` has a note about this.
- No MongoDB is installed on the dev machine, only mongosh. So in dev, `config/db.js` falls back to starting mongod (the binary from
  mongodb-memory-server) in-process on port 27017, with a persistent dbPath `backend/.mongo-data`. In production (NODE_ENV=production)
  there is no fallback, so a missing DB is an error. Server start runs `seedIfEmpty()`.
- `seedIfEmpty` must use `countDocuments()`, NOT `estimatedDocumentCount()`: after nodemon kills the process on Windows (unclean
  shutdown) the estimated count is 0, which re-seeded and wiped carts/orders. Fixed and verified.
- nodemon only watches `src/` (`nodemonConfig` in package.json). Otherwise writes to .mongo-data would cause restart loops.
- **Dev mode is an allow-list**: `isDev()` = NODE_ENV is "development" or "test". `npm run dev` sets it via `nodemonConfig.env`;
  `npm run seed` defaults to it. `npm start` with NODE_ENV unset = production behaviour (safe default for servers).
  .env.example deliberately has NO NODE_ENV line, because an auto-created .env on a server must not switch dev mode on.
- Unused template files are git-ignored rather than deleted: mobile/AGENTS.md, mobile/LICENSE (Expo's template license), mobile/assets/splash-icon.png.
- Dev gotcha: stopping a background shell doesn't always stop nodemon/mongod on Windows. Check ports 5000/27017 if you get EADDRINUSE.
- Removed the nested `mobile/.git` that create-expo-app made (it only held the template's initial commit), so one root repo can cover the whole project.
- Splash: SDK 58 doesn't allow a top-level `splash` key, so the native splash is set up via the `expo-splash-screen` plugin in app.json (indigo + splash-icon.png).
  App.js calls preventAutoHideAsync(). SplashScreen.js hides the native splash in onLayout and only THEN starts the animation (it used to run hidden underneath Expo's
  loading screen, so users went "straight to login"). It continues only on a finished animation, with a 4s fallback timer so it can never get stuck.
- Must install with `npx expo install <pkg>` in `mobile/` (picks versions that match the SDK).

---

## 7. Last session log
- **2026-12-07 (session 1)**: Plan written. Backend built. Jest tests passing.
- **2026-12-07 (session 2)**: Added the `offers` filter (50/50 tests), `npm run db`, and the full Expo app (all 8 required screens).
  Verified: Android bundle builds; expo-doctor 20/20; complete end-to-end API flow against the real
  local DB (login → products → cart → order → history).
  **Not yet verified: running the app on a phone/emulator.** That's the first thing to do next session.
  **Next step: Phase 4.**
- **2026-12-08 (session 3)**: User asked for "just start frontend + backend". Removed `npm run db`. The backend now starts
  the local DB and seeds it automatically. Verified from scratch (no DB, no data folder): auto start + seed + login OK;
  data and cart survive nodemon restarts without re-seeding. 50/50 tests pass.
  **Still not verified on a phone. Next step: Phase 4.**
- **2026-12-08 (session 4)**: Security review + .gitignore (see Phase 2b). 61/61 tests. `git init` done, nothing committed yet.
  A dry-run `git add` lists 92 files, all source/docs, no secrets. **Next: user commits + pushes to github.com/Kamran4074/E-commerce-Mobile.**
- **2026-12-08 (session 5)**: Added access + refresh tokens (Phase 2c). 72/72 tests, app bundles. Still not tested on a phone.
- **2026-12-08 (session 6)**: User confirmed the app runs on their phone. Gave them a manual test checklist. Waiting for their findings.
- **2026-12-08 (session 7)**: User reported "QR scan opens sign-in directly" (splash not seen). Fixed via expo-splash-screen hand-off (see decisions). doctor 20/20, bundles. Waiting for the user to confirm on their phone.
- **2026-12-08 (session 10)**: The user reported the demo login failing. Cause: the demo user was missing (the seed stopped partway, most likely
  because `npm run seed` ran during a nodemon restart, so the server's seedIfEmpty raced it). Fix: `ensureDemoUser()` runs on every dev start
  (like ensureAdmin), plus tests/seed.test.js. Recreated the demo user in the user's DB. 98/98 tests. Docs: stop the server before `npm run seed`.
- **2026-12-08 (session 9)**: Built all 5 picked bonus features (wishlist, dark mode, push, admin, reviews). Backend 96/96.
  The user's DB was seeded with the OLD seed (no reviews), so they should run `npm run seed` once (it resets products/carts/orders).
  Admin login: admin@shop.com / admin123 (dev only). **Next: the user tests the bonus features on the phone.**
- **2026-12-08 (session 8)**: Added product hover/tap effects + haptics (Phase 5). Bundles, doctor 20/20. Waiting for the user to try it on the phone.
