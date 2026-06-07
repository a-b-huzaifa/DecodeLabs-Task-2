import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { rateLimiter } from './middleware/rateLimiter.js';
import { errorHandler } from './middleware/errorHandler.js';

// Load routers
import productsRouter from './routes/products.js';
import authRouter from './routes/auth.js';
import ordersRouter from './routes/orders.js';
import contactRouter from './routes/contact.js';

// Load environmental variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// 1. Logging Middleware (Dev environment)
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// 2. Security & Gateway Control middlewares
app.use(cors()); // Allow cross-origin requests from React dev server
app.use(express.json({ limit: '10kb' })); // Limit body sizes to prevent heap exploits
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(rateLimiter); // Apply rate limiting to all requests

// 3. API Routes mount points
app.use('/api/products', productsRouter);
app.use('/api/auth', authRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/contact', contactRouter);

// 4. Default index status check
app.get('/', (req, res) => {
  res.status(200).json({
    status: 200,
    message: 'KICKVAULT API Gateway is active & secure.',
    version: '1.0.0',
    env: process.env.NODE_ENV
  });
});

// 5. Fallback 404 Route for unmatched paths
app.use('*', (req, res) => {
  res.status(404).json({
    status: 404,
    error: 'Not Found',
    message: `Requested resource ${req.baseUrl || req.originalUrl} does not exist on this server.`
  });
});

// 6. Global Error Handler Middleware (Autonomic defense)
app.use(errorHandler);

// Start the server
const server = app.listen(PORT, () => {
  console.log(`⚡ [SERVER] KICKVAULT API is running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});

// Self-healing: Catch unhandled promise rejections outside route loops
process.on('unhandledRejection', (err) => {
  console.error(`💥 [ERROR] Unhandled Promise Rejection: ${err.message}`);
  // Gracefully close server & exit process
  server.close(() => process.exit(1));
});
