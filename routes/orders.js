import express from 'express';
import { validateOrder } from '../middleware/validator.js';
import { requireAuth, requireAdmin } from '../middleware/admin.js';

const router = express.Router();

// Seed orders database in-memory
const orders = [
  // Seed a demo order for Marcus Rashford so the profile shows order history immediately
  {
    orderId: 'ORD-77A91BC',
    shippingDetails: {
      name: 'Marcus Rashford',
      email: 'champion@kickvault.com',
      address: '74 Sir Matt Busby Way',
      city: 'Manchester',
      postalCode: 'M16 0RA',
      country: 'United Kingdom'
    },
    items: [
      {
        productId: 1,
        name: 'Adidas Predator Elite FG',
        qty: 1,
        size: 'US 10',
        color: 'Electric Lime',
        price: 250
      }
    ],
    pricing: {
      subtotal: 250,
      shipping: 0,
      total: 250
    },
    status: 'Delivered',
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString() // 3 days ago
  }
];

// GET /api/orders - Get all orders (Admin Only)
router.get('/', requireAdmin, (req, res, next) => {
  try {
    res.status(200).json({
      status: 200,
      total: orders.length,
      orders: [...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/orders/my-orders - Get logged in user's orders (Authenticated Users)
router.get('/my-orders', requireAuth, (req, res, next) => {
  try {
    const userOrders = orders.filter(
      order => order.shippingDetails.email.toLowerCase() === req.user.email.toLowerCase()
    );

    res.status(200).json({
      status: 200,
      total: userOrders.length,
      orders: userOrders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/orders - place a new checkout order
router.post('/', validateOrder, (req, res, next) => {
  try {
    const { shippingDetails, paymentDetails, items } = req.body;

    // Calculate total order amount
    const subtotal = items.reduce((sum, item) => sum + item.product.price * item.qty, 0);
    const shipping = subtotal >= 100 ? 0 : 9.99;
    const total = subtotal + shipping;

    const orderId = 'ORD-' + Math.random().toString(36).substring(2, 9).toUpperCase();
    const newOrder = {
      orderId,
      shippingDetails: {
        name: shippingDetails.name,
        email: shippingDetails.email,
        address: shippingDetails.address,
        city: shippingDetails.city,
        postalCode: shippingDetails.postalCode,
        country: shippingDetails.country
      },
      items: items.map(item => ({
        productId: item.product.id,
        name: item.product.name,
        qty: item.qty,
        size: item.size,
        color: item.color,
        price: item.product.price
      })),
      pricing: {
        subtotal,
        shipping,
        total
      },
      status: 'Processing',
      createdAt: new Date().toISOString()
    };

    orders.push(newOrder);

    // Return 201 Created
    res.status(201).json({
      status: 201,
      message: 'Order created successfully in the vault!',
      order: newOrder
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/orders/:id/status - Update order status (Admin Only)
router.put('/:id/status', requireAdmin, (req, res, next) => {
  try {
    const { status } = req.body;
    const orderId = req.params.id;

    if (!status || !['Processing', 'Shipped', 'Delivered', 'Cancelled'].includes(status)) {
      return res.status(400).json({
        status: 400,
        error: 'Bad Request',
        message: 'Invalid order status. Allowed: Processing, Shipped, Delivered, Cancelled.'
      });
    }

    const order = orders.find(o => o.orderId === orderId);
    if (!order) {
      return res.status(404).json({
        status: 404,
        error: 'Not Found',
        message: `Order with ID ${orderId} not found.`
      });
    }

    order.status = status;

    res.status(200).json({
      status: 200,
      message: `Order ${orderId} status successfully updated to ${status}.`,
      order
    });
  } catch (err) {
    next(err);
  }
});

export default router;
