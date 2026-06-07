# KICKVAULT — RESTful API Server

This directory contains the backend RESTful API server for **KICKVAULT**. Built with Node.js and Express.js, it handles business logic validation, order processing, catalog indexing, authentication role controls, and security middlewares.

---

## 🛠️ Local Server Setup & Running

### 1. Configure Environment Variables
Copy the environment variables template to set up your configurations:
```bash
copy .env.example .env
```
*(On Unix/macOS systems, use `cp .env.example .env`)*

By default, the server configuration uses:
* **PORT**: `5000`
* **NODE_ENV**: `development`
* **JWT_SECRET**: `supersecretkickvaultkey2026`

### 2. Install Dependencies
Install the required packages:
```bash
npm install
```

### 3. Run the Server
To spin up the Express server:
```bash
node server.js
```
The server will start listening at **`http://localhost:5000`**.

---

## 🧪 Automated Testing

We have built a custom API testing script asserting security, rate limiting, input validation, and CRUD operations.
To run the verification test suite:
```bash
node test-api.js
```

---

## 🛣️ API Endpoints Index

### 1. Authentication Router (`/api/auth`)
* `POST /api/auth/register` — Creates a new athlete account.
* `POST /api/auth/login` — Verifies credentials, returning a session role token.

### 2. Product Catalog Router (`/api/products`)
* `GET /api/products` — Retrieves products (supports brand/category filters, keyword search, price/rating sorting, and pagination).
* `GET /api/products/:id` — Retrieves details of a single product.
* `POST /api/products` — Adds a new product **(Admin Only)**.
* `PUT /api/products/:id` — Edits details of an existing product **(Admin Only)**.
* `DELETE /api/products/:id` — Deletes a product from the catalog **(Admin Only)**.

### 3. Orders & Transactions Router (`/api/orders`)
* `POST /api/orders` — Submits a checkout transaction (validates card specifications and item structures).
* `GET /api/orders` — Retrieves a list of all customer checkouts **(Admin Only)**.
* `GET /api/orders/my-orders` — Retrieves order history for the currently logged-in user.
* `PUT /api/orders/:id/status` — Modifies the processing status of an order **(Admin Only)**.

### 4. Contact & Forms Router (`/api/contact`)
* `POST /api/contact/contact` — Submits customer messages.
* `POST /api/contact/newsletter` — Enrolls emails in the newsletter campaign.

---

## 🛡️ Middlewares & Gateway Security

The server enforces strict gateway controls at every entry point:
* **Validation Controller (`middleware/validator.js`)**: Follows the *"Never Trust the Client"* paradigm. Validates credit card formats, quantity bounds, text fields, and email shapes before hitting controllers.
* **Authentication Controller (`middleware/admin.js`)**: Decodes bearer token headers to authorize guest users (`requireAuth`) and restrict access to administrative endpoints (`requireAdmin`).
* **Rate Limiting (`middleware/rateLimiter.js`)**: Counters brute force and spam scripts. Standard endpoints allow 100 requests/min, while high-frequency routes (like checkouts and newsletter signups) are limited to 5 requests/10s.
* **Global Error Handler (`middleware/errorHandler.js`)**: Intercepts unhandled syntax or runtime errors, logging details while returning standard formatted JSON responses.
