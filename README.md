# VoltEdge Electronics — E-Commerce Storefront & Admin Dashboard

An Amazon-inspired full-featured electronics e-commerce platform designed in **Deep Navy, Electric Blue, and Amber** branding (USD `$`), built with **React + TypeScript + Vite + Firebase (Auth & Firestore)** and ready for free hosting on **GitHub Pages**.

## Key Features

### Customer Storefront
- **Hero Showcase Carousel** with curated flagship electronics campaigns
- **Department Navigation & Instant Search Autocomplete** scoped by category, brand, or SKU
- **Multi-Facet Catalog Filtering & Sorting** (Department, Brand, Max Price slider/tiers, Customer Rating, In-Stock, Deals, Grid/List views)
- **Product Detail Pages (PDP)** with studio galleries, selectable hardware variants (dynamic SKU & USD price), Amazon-style Buy Box, optional **2-Year VoltCare Accidental Protection**, technical specifications table, verified customer reviews + review form, and Customer Q&A
- **Side-by-Side Technical Comparison** for up to 4 electronics
- **Shopping Cart & Save for Later**, live promo codes (`VOLT10`, `SAVE50`, `TECH20`, `FREESHIP`), and free shipping progress indicator
- **Multi-Step Checkout** (saved/new US addresses, Standard / VoltFast 2-Day / Next-Day Air delivery, Card / VoltPay Wallet / COD)
- **Account & Live Shipment Tracking** with 6-stage order progress stepper, printable invoices, one-click cancellation, return requests, wishlist, and address book

### Admin Operations Dashboard (`/#/admin`)
- **KPI Analytics**: Gross revenue, order volume, AOV, pending fulfillment queue, low-stock alerts, and revenue by department
- **Order Processing Center**: Filter/search orders, advance order status (`Pending → Confirmed → Packed → Shipped → Out for Delivery → Delivered / Cancelled / Refunded`), assign shipping carriers & tracking numbers, manage return refunds (with automatic inventory restocking), and view audit timelines
- **Products & Inventory CRUD**: Add/edit/delete electronics, toggle deals, and quick-restock low-stock SKUs
- **Coupons & Promotions Manager** and **Customer & Role Management**

---

## Hosting Free on GitHub Pages + Firebase Spark Tier

The app works **out of the box** on GitHub Pages using built-in Demo Local Storage mode (including one-click **Demo Customer** and **Demo Admin** sign-in). Whenever you're ready for real multi-device accounts and shared Firestore order processing:

1. **Create a Free Firebase Spark Project** at [console.firebase.google.com](https://console.firebase.google.com/):
   - Enable **Authentication** → **Email/Password** and **Google** providers.
   - Under **Authentication → Settings → Authorized domains**, add `balachandarj-hash.github.io`.
   - Create a **Firestore Database** in production mode and paste the rules from [`firestore.rules`](./firestore.rules) into **Firestore → Rules**.
   - Register a **Web App** in Firebase Project Settings to get your `firebaseConfig`.
2. **Add GitHub Repository Variables**:
   - In your GitHub repo, go to **Settings → Secrets and variables → Actions → Variables** and add:
     - `VITE_FIREBASE_API_KEY`
     - `VITE_FIREBASE_AUTH_DOMAIN`
     - `VITE_FIREBASE_PROJECT_ID`
     - `VITE_FIREBASE_STORAGE_BUCKET`
     - `VITE_FIREBASE_MESSAGING_SENDER_ID`
     - `VITE_FIREBASE_APP_ID`
     - `VITE_ADMIN_EMAILS` (e.g., `your-email@gmail.com`)
3. **Enable GitHub Pages**:
   - Go to **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
   - Re-run or push to `main` — your live store will deploy to `https://balachandarj-hash.github.io/Electronics-Ecommerce/`.
4. **Seed Starter Catalog**:
   - Sign in with your Admin email, open **Admin Dashboard → Firebase Cloud**, and click **Seed Starter Catalog to Firestore**.

## Local Development

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env.local` if you want to connect your local dev server to Firebase.
