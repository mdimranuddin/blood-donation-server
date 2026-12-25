# ⚙️ HEMORA — Blood Donation Application (Server)

> REST API for **HEMORA**, a blood donation platform for Bangladesh. **Every connection can save a life.**

![Express](https://img.shields.io/badge/Express.js-API-black?logo=express)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)
![Stripe](https://img.shields.io/badge/Stripe-Test%20Mode-635BFF?logo=stripe&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT-orange)

## 🌐 Live Links

| | Link |
|---|---|
| 🔌 Live API | https://blood-donation-server-black-three.vercel.app |
| 🚀 Live Site | https://blood-donation-client-eta.vercel.app |
| ⚙️ Server Repository | https://github.com/mdimranuddin/blood-donation-server |
| 🖥️ Client Repository | https://github.com/mdimranuddin/blood-donation-client |

## 🎯 Purpose

This server powers HEMORA. It stores users, donation requests and funding records, enforces who is allowed to do what, and talks to Stripe and the Gemini API.

## ✨ Key Features

- 🧱 Modular Express.js structure (`config`, `middleware`, `routes`)
- 🔐 **JWT verification** through the BetterAuth JWKS endpoint to protect private APIs
- 🛡️ Role-based permissions for admin, volunteer and donor (checked on the server)
- 🚫 Blocked users cannot create, edit or donate to requests
- 🩸 Donation requests: create, edit, delete, donate, status update, filters and pagination
- 👥 User management for admins: block, unblock, change role
- 📊 Dashboard statistics and daily, weekly, monthly chart data
- 🔎 Public donor search by blood group, district and upazila
- 💳 Stripe checkout with server-side payment verification and funding records
- 🤖 Gemini-powered blood donation chatbot with a simple rate limit

## 🧭 API Overview

| Method | Endpoint | Access |
|---|---|---|
| GET | `/` | Public (health check) |
| GET | `/api/me` | Logged in |
| GET | `/api/donation-requests/public` | Public (pending only) |
| GET | `/api/donation-requests/my` | Logged in |
| GET | `/api/donation-requests` | Admin, Volunteer |
| POST | `/api/donation-requests` | Active user |
| GET | `/api/donation-requests/:id` | Logged in |
| PATCH | `/api/donation-requests/:id` | Owner, Admin |
| PATCH | `/api/donation-requests/:id/donate` | Active user |
| PATCH | `/api/donation-requests/:id/status` | Owner, Admin, Volunteer |
| DELETE | `/api/donation-requests/:id` | Owner, Admin |
| GET | `/api/users` | Admin |
| PATCH | `/api/users/status` | Admin |
| PATCH | `/api/users/role` | Admin |
| GET | `/api/stats` | Admin, Volunteer |
| GET | `/api/stats/charts` | Admin, Volunteer |
| GET | `/api/funding` | Logged in |
| POST | `/api/funding/checkout` | Logged in |
| POST | `/api/funding/confirm` | Logged in |
| GET | `/api/donors/search` | Public |
| POST | `/api/chatbot` | Public (rate limited) |

## 🛠️ Tech Stack

Node.js, Express.js, MongoDB Atlas, Stripe, Google Gemini API, deployed on Vercel.

## 📦 npm Packages Used

| Package | Purpose |
|---|---|
| `cors` | Cross-origin access control |
| `dotenv` | Loads environment variables |
| `express` | Web framework |
| `jose` | JWT verification with the JWKS endpoint |
| `mongodb` | MongoDB driver |
| `stripe` | Stripe checkout and payment verification |

## 🔑 Environment Variables

Create a `.env` file (values are never committed):

~~~
PORT=5000
CLIENT_URL=http://localhost:3000
MONGODB_URI=
STRIPE_SECRET_KEY=
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite
~~~

## 🚀 Run Locally

~~~bash
git clone https://github.com/mdimranuddin/blood-donation-server.git
cd blood-donation-server
npm install
node index.js
~~~

## 🗂️ Project Structure

~~~
config/       database connection
middleware/   JWT and role checks
routes/       donation requests, users, stats, charts, funding, donors, chatbot
scripts/      admin helper scripts
~~~

## 👨‍💻 Author

**Mohammad Imran Uddin**                           

🐙 [GitHub](https://github.com/mdimranuddin) · 💼 [LinkedIn](https://www.linkedin.com/in/mohammadimranuddin) · 🌐 [Portfolio](https://mdimranuddin.vercel.app)
