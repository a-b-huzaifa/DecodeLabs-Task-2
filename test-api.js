import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 5000;
const BASE_URL = `http://localhost:${PORT}`;

console.log("🚀 [TEST] Starting KickVault API Test Suite...");

// 1. Spawn server process
const serverProcess = spawn('node', ['server.js'], {
  cwd: __dirname,
  env: { ...process.env, PORT: PORT.toString(), NODE_ENV: 'test' }
});

let serverOutput = '';
serverProcess.stdout.on('data', (data) => {
  serverOutput += data.toString();
  console.log(`[Server Logs]: ${data.toString().trim()}`);
});

serverProcess.stderr.on('data', (data) => {
  console.error(`[Server Error Logs]: ${data.toString()}`);
});

// Wait for server to boot up
await new Promise(resolve => setTimeout(resolve, 1500));

let failedTestsCount = 0;

async function runAssertion(testName, action) {
  try {
    await action();
    console.log(`✅ [PASS] ${testName}`);
  } catch (error) {
    console.error(`❌ [FAIL] ${testName}`);
    console.error(`         Reason: ${error.message}`);
    failedTestsCount++;
  }
}

try {
  // Test 1: Gateway Server Status
  await runAssertion("GET / - Check Gateway Status", async () => {
    const res = await fetch(`${BASE_URL}/`);
    if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
    const data = await res.json();
    if (!data.message.includes("API Gateway is active")) throw new Error("Incorrect gateway status message");
  });

  // Test 2: Product Catalog Filtering
  await runAssertion("GET /api/products - Fetch All Products", async () => {
    const res = await fetch(`${BASE_URL}/api/products`);
    if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data.products) || data.products.length !== 8) throw new Error("Incorrect product list length");
  });

  // Test 3: Get single product detail
  await runAssertion("GET /api/products/1 - Get Predator Boots", async () => {
    const res = await fetch(`${BASE_URL}/api/products/1`);
    if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
    const data = await res.json();
    if (data.name !== "Adidas Predator Elite FG") throw new Error(`Incorrect product name: ${data.name}`);
  });

  // Test 4: Single product not found
  await runAssertion("GET /api/products/999 - Get invalid ID (404 check)", async () => {
    const res = await fetch(`${BASE_URL}/api/products/999`);
    if (res.status !== 404) throw new Error(`Expected status 404, got ${res.status}`);
    const data = await res.json();
    if (!data.message.includes("does not exist")) throw new Error("Invalid 404 response payload");
  });

  // Test 5: Register User (Validation Success)
  const testEmail = `newchamp-${Date.now()}@domain.com`;
  await runAssertion("POST /api/auth/register - Create New Account (201 check)", async () => {
    const res = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Cristiano Ronaldo',
        email: testEmail,
        password: 'siuuupassword7'
      })
    });
    if (res.status !== 201) throw new Error(`Expected status 201, got ${res.status}`);
    const data = await res.json();
    if (data.user.email !== testEmail || !data.token) throw new Error("Registration payload missing token/user data");
  });

  // Test 6: Register User (Validation Failure - 400 check)
  await runAssertion("POST /api/auth/register - Reject invalid email (400 check)", async () => {
    const res = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Cristiano',
        email: 'invalid-email-format',
        password: '123' // too short
      })
    });
    if (res.status !== 400) throw new Error(`Expected status 400, got ${res.status}`);
    const data = await res.json();
    if (!data.details.email || !data.details.password) throw new Error("Validation details missing field logs");
  });

  // Test 7: Login (Success - 200 check)
  await runAssertion("POST /api/auth/login - Valid login (200 check)", async () => {
    const res = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'champion@kickvault.com',
        password: 'password123'
      })
    });
    if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
    const data = await res.json();
    if (!data.token || data.user.name !== 'Marcus Rashford') throw new Error("Login token missing");
  });

  // Test 8: Login (Fail - 401 check)
  await runAssertion("POST /api/auth/login - Invalid password (401 check)", async () => {
    const res = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'champion@kickvault.com',
        password: 'wrongpassword'
      })
    });
    if (res.status !== 401) throw new Error(`Expected status 401, got ${res.status}`);
    const data = await res.json();
    if (!data.message.includes("Invalid email or password")) throw new Error("Incorrect unauthorized message format");
  });

  // Test 9: Checkout Order (Success - 201 check)
  await runAssertion("POST /api/orders - Complete valid order (201 check)", async () => {
    const res = await fetch(`${BASE_URL}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        shippingDetails: {
          name: 'Marcus Rashford',
          email: 'champion@kickvault.com',
          address: '74 Sir Matt Busby Way',
          city: 'Manchester',
          postalCode: 'M16 0RA',
          country: 'United Kingdom'
        },
        paymentDetails: {
          cardNumber: '1111222233334444',
          expiry: '12/28',
          cvc: '123'
        },
        items: [
          {
            product: { id: 1, price: 250, name: 'Adidas Predator Elite FG' },
            qty: 1,
            size: 'US 10',
            color: 'Electric Lime'
          }
        ]
      })
    });
    if (res.status !== 201) throw new Error(`Expected status 201, got ${res.status}`);
    const data = await res.json();
    if (!data.order.orderId || data.order.pricing.total !== 250) throw new Error("Order pricing/id calculation error");
  });

  // Test 10: Checkout Order (Failure - 400 check)
  await runAssertion("POST /api/orders - Reject order with invalid card (400 check)", async () => {
    const res = await fetch(`${BASE_URL}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        shippingDetails: {
          name: 'Marcus Rashford',
          email: 'champion@kickvault.com',
          address: '74 Sir Matt Busby Way',
          city: 'Manchester',
          postalCode: 'M16 0RA',
          country: 'United Kingdom'
        },
        paymentDetails: {
          cardNumber: '12345', // invalid length
          expiry: '99/99', // invalid month
          cvc: 'abc' // non-digits
        },
        items: [] // empty
      })
    });
    if (res.status !== 400) throw new Error(`Expected status 400, got ${res.status}`);
    const data = await res.json();
    if (!data.details['paymentDetails.cardNumber'] || !data.details.items) throw new Error("Mismatching error details report");
  });

  // Test 11: Contact Form (Success - 201 check)
  await runAssertion("POST /api/contact/contact - Send message (201 check)", async () => {
    const res = await fetch(`${BASE_URL}/api/contact/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Jordan Kick',
        email: 'jordan@vault.com',
        subject: 'Bulk order inquiry',
        message: 'Looking to purchase 50 balls for local youth academy.'
      })
    });
    if (res.status !== 201) throw new Error(`Expected status 201, got ${res.status}`);
    const data = await res.json();
    if (!data.inquiry.id) throw new Error("Contact response payload error");
  });

  // Test 13: Admin Order List Authorization Checks (401, 403, 200 checks)
  await runAssertion("GET /api/orders - Admin Order Access Control Checks", async () => {
    // 1. Without Token
    const resNoToken = await fetch(`${BASE_URL}/api/orders`);
    if (resNoToken.status !== 401) throw new Error(`Expected unauthorized status 401, got ${resNoToken.status}`);

    // 2. With Regular User Token
    const resUserToken = await fetch(`${BASE_URL}/api/orders`, {
      headers: { 'Authorization': 'Bearer mock-token:champion@kickvault.com:user' }
    });
    if (resUserToken.status !== 403) throw new Error(`Expected forbidden status 403, got ${resUserToken.status}`);

    // 3. With Admin Token
    const resAdminToken = await fetch(`${BASE_URL}/api/orders`, {
      headers: { 'Authorization': 'Bearer mock-token:admin@kickvault.com:admin' }
    });
    if (resAdminToken.status !== 200) throw new Error(`Expected success status 200, got ${resAdminToken.status}`);
    const data = await resAdminToken.json();
    if (!Array.isArray(data.orders)) throw new Error("Orders property is not an array");
  });

  // Test 14: Update Order Status (Admin Only)
  await runAssertion("PUT /api/orders/:id/status - Update Status (200 check)", async () => {
    const res = await fetch(`${BASE_URL}/api/orders/ORD-77A91BC/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer mock-token:admin@kickvault.com:admin'
      },
      body: JSON.stringify({ status: 'Shipped' })
    });
    if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
    const data = await res.json();
    if (data.order.status !== 'Shipped') throw new Error(`Expected status Shipped, got ${data.order.status}`);
  });

  // Test 15: Product CRUD Operations (Admin Only)
  await runAssertion("CRUD /api/products - Admin product creation, update, and deletion", async () => {
    // 1. Create Product
    const createRes = await fetch(`${BASE_URL}/api/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer mock-token:admin@kickvault.com:admin'
      },
      body: JSON.stringify({
        name: 'Test Golden Boot',
        brand: 'Nike',
        price: 999.99,
        category: 'boots',
        image: '/images/boots_nike_mercurial_1779502131460.png',
        description: 'Elite testing shoes.',
        sizes: ['US 9', 'US 10'],
        colors: ['Gold']
      })
    });
    if (createRes.status !== 201) throw new Error(`Expected create status 201, got ${createRes.status}`);
    const createdProduct = await createRes.json();
    const newProductId = createdProduct.id;

    // 2. Update Product
    const updateRes = await fetch(`${BASE_URL}/api/products/${newProductId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer mock-token:admin@kickvault.com:admin'
      },
      body: JSON.stringify({
        price: 888.88,
        description: 'Updated testing description.'
      })
    });
    if (updateRes.status !== 200) throw new Error(`Expected update status 200, got ${updateRes.status}`);
    const updatedProduct = await updateRes.json();
    if (updatedProduct.price !== 888.88 || updatedProduct.description !== 'Updated testing description.') {
      throw new Error("Update did not persist values correctly");
    }

    // 3. Delete Product
    const deleteRes = await fetch(`${BASE_URL}/api/products/${newProductId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': 'Bearer mock-token:admin@kickvault.com:admin'
      }
    });
    if (deleteRes.status !== 200) throw new Error(`Expected delete status 200, got ${deleteRes.status}`);

    // 4. Verify Not Found
    const verifyRes = await fetch(`${BASE_URL}/api/products/${newProductId}`);
    if (verifyRes.status !== 404) throw new Error(`Expected 404 on deleted product, got ${verifyRes.status}`);
  });

  // Test 12: Rate Limiting trigger (429 check)
  await runAssertion("POST /api/contact/newsletter - Attack endpoint (429 rate limit check)", async () => {
    let triggered429 = false;
    // Spam requests rapidly (strict limit is max 5 requests)
    for (let i = 0; i < 8; i++) {
      const res = await fetch(`${BASE_URL}/api/contact/newsletter`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: `spam-${i}@vault.com` })
      });
      if (res.status === 429) {
        triggered429 = true;
        const data = await res.json();
        console.log(`[Rate Limit Message]: ${data.message}`);
        break;
      }
    }
    if (!triggered429) throw new Error("Failed to trigger rate limiting error 429");
  });

} catch (error) {
  console.error("💥 Critical uncaught test logic error:", error);
  failedTestsCount++;
} finally {
  console.log("\n🛑 [TEST] Shutting down API server process...");
  serverProcess.kill('SIGTERM');
  await new Promise(resolve => setTimeout(resolve, 500));

  console.log("==========================================");
  if (failedTestsCount === 0) {
    console.log("🎉 [SUCCESS] All backend API assertions passed successfully!");
    process.exit(0);
  } else {
    console.error(`💥 [FAILED] Backend API verification failed with ${failedTestsCount} errors.`);
    process.exit(1);
  }
}
