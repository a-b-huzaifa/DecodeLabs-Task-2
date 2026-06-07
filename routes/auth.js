import express from 'express';
import { validateRegister, validateLogin } from '../middleware/validator.js';

const router = express.Router();

// Seed user database in-memory
const users = [
  { name: 'Marcus Rashford', email: 'champion@kickvault.com', password: 'password123', role: 'user' },
  { name: 'Staff Admin', email: 'admin@kickvault.com', password: 'admin123', role: 'admin' }
];

// POST /api/auth/register - register a user
router.post('/register', validateRegister, (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    const exists = users.some(u => u.email.toLowerCase() === email.toLowerCase());
    if (exists) {
      return res.status(400).json({
        status: 400,
        error: 'Bad Request',
        message: 'Registration failed',
        details: { email: 'An account with this email already exists.' }
      });
    }

    const newUser = { name, email, password, role: 'user' };
    users.push(newUser);

    res.status(201).json({
      status: 201,
      message: 'Registration successful',
      user: { name, email, role: 'user' },
      token: `mock-token:${email}:user`
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login - authenticate a user
router.post('/login', validateLogin, (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = users.find(
      u => u.email.toLowerCase() === email.toLowerCase() && u.password === password
    );

    if (!user) {
      return res.status(401).json({
        status: 401,
        error: 'Unauthorized',
        message: 'Invalid email or password. Hint: champion@kickvault.com / password123'
      });
    }

    res.status(200).json({
      status: 200,
      message: 'Login successful',
      user: { name: user.name, email: user.email, role: user.role },
      token: `mock-token:${user.email}:${user.role}`
    });
  } catch (err) {
    next(err);
  }
});

export default router;
