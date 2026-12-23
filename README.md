# HEMORA - Blood Donation Application (Server)

REST API for HEMORA, a blood donation platform for Bangladesh.

## Live URL

https://blood-donation-server-black-three.vercel.app

Client repository: https://github.com/mdimranuddin/blood-donation-client

## Key Features

- Express.js modular structure (config, middleware, routes)
- JWT verification (via the BetterAuth JWKS endpoint) to protect private APIs
- Role-based permissions for admin, volunteer and donor
- Blocked users cannot create requests
- Donation requests: create, edit, delete, donate, status update, filters and pagination
- User management for admins: block, unblock, change role
- Dashboard statistics and daily, weekly, monthly chart data
- Public donor search by blood group, district and upazila
- Stripe checkout with server-side payment verification, funding records
- Gemini-powered blood donation chatbot with a simple rate limit

## npm Packages Used (Server)

- `cors`
- `dotenv`
- `express`
- `jose`
- `mongodb`
- `stripe`

## Run Locally

```bash
npm install
node index.js
```

Create a `.env` file with:

```
PORT=5000
CLIENT_URL=http://localhost:3000
MONGODB_URI=
STRIPE_SECRET_KEY=
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite
```
