# G Kart – Festive E-Commerce Web Application

A full-stack online store inspired by Amazon and Flipkart. Customers can browse products, pay with a Razorpay test payment, track orders and download invoices. Admins manage products, orders, coupons and PDF reports.

## Live demo

| | Link |
|---|---|
| Website (frontend, Render) | https://g-kart.onrender.com |
| API health check (backend, Vercel) | https://g-kart-dusky.vercel.app/api/health |

The site is on a free host, so the first page load after a quiet period can take about a minute.

## Demo login (for evaluation)

Click **Demo login** in the header. The same details are shown inside the login window.

| Field | Value |
|---|---|
| User ID | gandhiramakrishnan398+mentor@gmail.com |
| Password |123456789 |
| Role | Admin |

You can also choose **Create an account** in the same window. New accounts must click the verification link sent to their email before placing orders.

## Test payment (Razorpay test mode)

No real money is charged. At checkout, choose **Pay Online (Razorpay Test)**, then use either:

- **Netbanking:** pick any bank, then click **Success**.
- **Card:** `5267 3181 8797 5449`, any future expiry date, any CVV and name. Complete the next page with **Success**.

UPI is not available in Razorpay's test mode.

## Features

**Customers**
- 350 products in 7 categories (Audio, Fashion, Watches, Home & Decor, Cameras, Electronics, Beauty)
- Search, category filters, sorting and product detail pages with reviews and Q&A
- Flash deals with a daily countdown timer
- Cart, coupon `FESTIVE10` (extra 10% off above ₹2,000) and free delivery above ₹999
- Pincode delivery check and live price calculation
- Razorpay test payment or Cash on Delivery
- Order history, status tracking, cancellation and returns
- Download an invoice as a PDF for every order

**Admin**
- Product management (add, edit, delete) and stock tracking
- Order and return management
- Coupon management
- PDF downloads: Inventory report, Orders report and Sales report

## Tech stack

| Part | Technology | Hosting |
|---|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS | Render (static site) |
| Backend (REST API) | Node.js, Express | Vercel |
| Login and database | Firebase Authentication, Cloud Firestore | Firebase |
| Payments | Razorpay (test mode) | Razorpay |
| PDF reports | jsPDF, jspdf-autotable | In the browser |

## How it works

1. The React app calls `/api/...` for the catalogue, pincode checks, pricing and payments.
2. Render forwards every `/api/*` request to the Express backend on Vercel.
3. For payments, the backend works out the amount, creates the Razorpay order and checks Razorpay's signature after payment.
4. Login, carts, orders, reviews and admin data are stored in Firebase and protected by `firestore.rules`.

## REST API

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Server status |
| GET | `/api/categories` | Product categories |
| GET | `/api/products` | List and search products |
| GET | `/api/products/:id` | One product |
| GET | `/api/deals/flash` | Flash deals |
| GET | `/api/pincode/:code` | Delivery check |
| GET | `/api/coupons` | Active coupons |
| POST | `/api/coupons/validate` | Check a coupon code |
| POST | `/api/pricing/calculate` | Order price breakdown |
| POST | `/api/payments/razorpay/order` | Create a Razorpay order |
| POST | `/api/payments/razorpay/verify` | Verify a payment signature |

## Folder structure

```
backend/     Express routes and catalogue data
frontend/    React components, context, Firebase and PDF helpers
src/         App entry point, styles and images
api/         Bundled backend used by Vercel
server.ts    Local development server
firestore.rules   Database security rules
```

## Run locally

Requirements: Node.js 20 or newer.

```
npm install --legacy-peer-deps
npm run dev
```

Open http://localhost:3000.

For payments, create a `.env` file in the main folder:

```
RAZORPAY_KEY_ID=rzp_test_xxxxxxxx
RAZORPAY_KEY_SECRET=your-test-secret
```

Never upload `.env` to GitHub.

## Deployment

**Backend (Vercel):** import the repository. `vercel.json` sets everything up. Add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` under Settings → Environment Variables, then redeploy. After changing backend code, rebuild the bundle before pushing:

```
npx esbuild backend/vercel.ts --bundle --platform=node --format=esm --packages=external --outfile=api/index.js
```

**Frontend (Render static site):**

| Setting | Value |
|---|---|
| Build command | `npm install --include=dev && npm run build` |
| Publish directory | `dist` |
| Rewrite `/api/*` | `https://g-kart-dusky.vercel.app/api/*` |
| Rewrite `/*` | `/index.html` |

Add the Render domain to Firebase → Authentication → Authorized domains.

## How to evaluate

1. Browse, search and filter products. Check the flash deal timer.
2. Click **Demo login**, or create a new account.
3. Add items to the bag, apply `FESTIVE10` on an order above ₹2,000 and check out with the Razorpay test payment.
4. Open **Orders** and download the invoice PDF.
5. Open **Admin** and try the product, order and coupon tabs, and the three PDF report buttons.

## Limitations

- Payments run in Razorpay test mode, so no real money moves. UPI is not available in test mode.
- Many products share the same sample photo.
- After the server confirms a payment, the order is saved to Firebase from the browser.