# ShopEase: E-Commerce Mobile App

Full-stack e-commerce app built for a 24-hour assignment.

- **Mobile:** React Native (Expo SDK 58), React Navigation (stack + bottom tabs), Axios, AsyncStorage, NativeWind
- **Backend:** Node.js, Express 5, MongoDB (Mongoose), JWT auth with access + refresh tokens
- **Tests:** Jest + Supertest, with an in-memory MongoDB (98 API tests, including security, token, admin, wishlist and review tests)

## Features
- Animated splash screen
- Login, signup and forgot/reset password, with JWT auth, form validation and error messages
- Login persists across app restarts (AsyncStorage)
- Home screen: auto-sliding hero banner, categories, and Featured, Trending and Special Offers sliders, with pull to refresh
- Shop screen: search as you type, category chips, sort and price filters, grid/list toggle, infinite scroll
- Product details: image carousel, price/discount, rating, stock status, quantity, add to cart, related products
- Cart (stored on the server): change quantity, remove items, totals and free-shipping hint, live badge on the tab bar
- Checkout: validated address form, payment method (Cash on Delivery or a demo card option), order summary, place order
- Profile: user details, order history with status, logout
- Skeleton loaders, empty states, error states with retry, toast messages, press animations, responsive grid (2 columns on phones, 3 on tablets)

## Bonus features
- **Wishlist:** heart on every product, a Wishlist tab, saved on the server.
- **Product reviews:** 1–5 stars plus a comment, one review per user per product (you can edit or delete it). A product's rating is calculated from its real reviews.
- **Admin dashboard** (log in as `admin@shop.com` / `admin123`, then Profile → Admin Dashboard): revenue, order and stock stats, change order status (cancelling restocks the items), and add/edit/delete products.
- **Dark mode:** System, Light or Dark (Profile → Appearance), saved on the device.
- **Push notifications:** a local notification when an order is placed. When an admin changes an order's status, the customer gets a push notification (sent through Expo's push service).
  *Remote push needs a development build plus an EAS project ID; Expo Go on Android only supports local notifications.*
- **Tap and hover effects** on products, with haptic feedback.

## Run it locally

You need Node.js 18 or newer, plus the **Expo Go** app on your phone (or an Android emulator).

### 1. Backend (the database starts automatically)
```bash
cd backend
npm install
npm run dev      # API on http://localhost:5000/api
```
That's all. On start the backend connects to `MONGO_URI`
(default `mongodb://127.0.0.1:27017/ecommerce`). If no MongoDB is running there, it
**starts a local MongoDB by itself** (data saved in `backend/.mongo-data`; the first run downloads
MongoDB once). If the database is empty, it **loads 16 sample products and a demo user**.

- To use Atlas or your own MongoDB, copy `.env.example` to `.env` and set `MONGO_URI`.
- `npm run seed` resets the database to the sample data. **Stop the backend first** (Ctrl+C), then start it again.
- `npm test` runs 98 API tests and needs no database.

### 2. Mobile app
```bash
cd mobile
npm install
npx expo start
```
Scan the QR code with Expo Go. Your phone and PC must be on the **same Wi-Fi**.
The app automatically calls the API on the PC running Expo, at `http://<PC-IP>:5000/api`.
If Windows Firewall asks about Node.js, allow access on private networks.

**Demo login:** `demo@shop.com` / `123456`

## API

Base URL: `/api`. 🔒 means the request needs `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/register` | Create an account. Returns `{ accessToken, refreshToken, user }` |
| POST | `/login` | Log in. Returns `{ accessToken, refreshToken, user }` |
| POST | `/refresh` | `{ refreshToken }` → a new token pair (the old refresh token stops working) |
| POST | `/logout` | `{ refreshToken }` → cancels that session on the server |
| GET | `/me` 🔒 | Current user |
| POST | `/forgot-password` | Create a reset token (returned in the response in dev, since there's no email service) |
| POST | `/reset-password` | Set a new password using the token |
| GET | `/products` | Filters: `q`, `category`, `minPrice`, `maxPrice`, `featured`, `trending`, `offers`, `sort`, `page`, `limit` |
| GET | `/products/categories` | List of categories |
| GET | `/products/:id` | One product plus related products |
| GET | `/cart` 🔒 | Cart with totals |
| POST | `/cart` 🔒 | Add an item: `{ productId, quantity }` |
| PUT | `/cart/:productId` 🔒 | Set the quantity (0 removes the item) |
| DELETE | `/cart/:productId` 🔒 | Remove an item |
| POST | `/order` 🔒 | Place an order from the cart: `{ shippingAddress, paymentMethod }` |
| GET | `/orders` 🔒 | Order history |
| GET/POST/DELETE | `/wishlist`, `/wishlist/:productId` 🔒 | View, add and remove wishlist items |
| GET | `/products/:id/reviews` | A product's reviews |
| POST/DELETE | `/products/:id/reviews` 🔒 | Create or update, or delete, your own review |
| PUT/DELETE | `/push-token` 🔒 | Save or remove this device's Expo push token |
| GET | `/admin/stats`, `/admin/orders` 🔒👑 | Dashboard stats and all orders |
| PUT | `/admin/orders/:id/status` 🔒👑 | Change an order's status (the customer gets a push notification) |
| POST/PUT/DELETE | `/admin/products(/:id)` 🔒👑 | Add, edit or delete products |

👑 = admin only (403 for normal users).

Every error returns `{ "success": false, "message": "..." }` with the right HTTP status code.

## Authentication: access + refresh tokens
- **Access token:** a JWT (HS256) valid for **15 minutes**, sent with every request as `Authorization: Bearer`.
- **Refresh token:** a random 96-character string valid for **7 days**. It's only sent to `/refresh` and `/logout`.
  The database stores only its SHA-256 hash, and expired ones are deleted automatically.
- **Rotation:** each refresh token works once. `/refresh` cancels it and returns a new pair.
- **Reuse detection:** if an already-used refresh token is presented again (a sign it was stolen),
  **all of that user's sessions are cancelled**.
- Logout cancels the session on the server. A password reset logs the user out on every device.
- **Mobile:** when a request gets a 401, the app quietly calls `/refresh` once (one shared call even if
  several requests fail together) and retries the request. If refreshing fails, the user is logged out.

## Security
- Passwords hashed with bcrypt. Password and reset fields are never returned by the API.
- Access and refresh tokens (see above). JWTs are signed and verified with HS256 only. The server refuses to start with a weak or placeholder secret.
  On the first run, `backend/.env` is created with a random secret (git-ignored).
- Input type checks block NoSQL injection, e.g. `{"email": {"$ne": null}}` returns 400.
- Rate limit on auth routes (20 requests per 15 minutes per IP), Helmet security headers, 10 KB request body limit.
- Reset tokens are stored hashed, expire after 15 minutes, and are only returned by the API in development.
- Internal error details are hidden outside development.
- Development conveniences (auto local DB, demo reset token) only turn on with `NODE_ENV=development`, which `npm run dev` sets.
  An unset `NODE_ENV` counts as production.

**Deploying:** run `npm start` with `NODE_ENV=production`, a real `MONGO_URI` (e.g. Atlas),
and a random `JWT_SECRET` of 32+ characters.

## Design notes
- **Prices are never trusted from the client.** Order totals are calculated from database prices.
- **Stock is reduced atomically** (`stock >= qty` condition on the update) to prevent overselling, with rollback if any item fails.
- **Express 5** passes errors from async route handlers to one central error handler automatically.
- **Passwords are hashed with bcrypt.** Reset tokens are stored hashed and expire after 15 minutes.

## Project structure
```
backend/src   config · controllers · models · routes · middleware · utils · seed
backend/tests Jest + Supertest API tests
mobile/src    components · screens · navigation · services · context · hooks · utils
```
