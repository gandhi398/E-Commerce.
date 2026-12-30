# G Kart – Festive E-Commerce Web Application

A full-stack online store , with product browsing, cart, checkout, order management and an admin dashboard.

## Live demo
- Website: https://g-kart.onrender.com
- API health check: https://g-kart-dusky.vercel.app/api/health

## Demo login (for evaluation)
Click **Demo login** in the header.

| Field | Value |
|---|---|
| User ID | gandhiramakrishnan398+mentor@gmail.com |
| Password | 123456789 |
| Role | Admin |

## Features
- Product catalogue in 7 categories, with search, filters and sorting
- Cart and checkout with coupon `FESTIVE10` and pincode delivery check
- UPI, Cash on Delivery and card options (simulated; no real money is taken)
- Order history, tracking, cancellation and returns
- Reviews, questions and answers, flash deals
- Admin dashboard for managing the store

## Tech stack
| Part | Technology | Hosting |
|---|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS | Render |
| Backend (REST API) | Node.js, Express | Vercel |
| Login and database | Firebase Authentication, Cloud Firestore | Firebase |

## How it works
The React app calls `/api/...` for the catalogue, pincode checks and pricing. Render forwards those calls to the Express API on Vercel. Login, carts and orders go directly to Firebase, protected by `firestore.rules`.

## Folder structure
```
frontend/    React components, context and Firebase services
backend/     Express API and catalogue data
src/         App entry point, styles and images
server.ts    Local development server
```

## Run locally
```
npm install --legacy-peer-deps
npm run dev
```
Open http://localhost:3000

## How to evaluate
1. Browse, search and filter products.
2. Add items to the bag and apply `FESTIVE10` on orders above ₹2,000.
3. Sign in with the demo account and place a test order.
4. Open **Orders**, then **Admin**.

## Limitations
- Payments use Razorpay test mode. Test card:5267 3181 8797 5449, any future expiry date, any CVV.
- Some products share the same sample photo.