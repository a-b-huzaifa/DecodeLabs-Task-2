import express from 'express';
import { validateContact, validateNewsletter } from '../middleware/validator.js';

const router = express.Router();

const newsletters = [];
const contacts = [];

// POST /api/contact/newsletter - subscribe to newsletter
router.post('/newsletter', validateNewsletter, (req, res, next) => {
  try {
    const { email } = req.body;

    const exists = newsletters.includes(email.toLowerCase());
    if (exists) {
      return res.status(200).json({
        status: 200,
        message: 'You are already subscribed to the game drops newsletter!'
      });
    }

    newsletters.push(email.toLowerCase());

    res.status(201).json({
      status: 201,
      message: 'Subscription successful! Check your inbox for exclusive gear codes.'
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/contact - submit contact form message
router.post('/contact', validateContact, (req, res, next) => {
  try {
    const { name, email, subject, message } = req.body;

    const newContact = {
      id: 'MSG-' + Math.random().toString(36).substring(2, 7).toUpperCase(),
      name,
      email,
      subject,
      message,
      createdAt: new Date().toISOString()
    };

    contacts.push(newContact);

    res.status(201).json({
      status: 201,
      message: 'Inquiry received. The vault staff will reply shortly.',
      inquiry: { id: newContact.id, subject: newContact.subject }
    });
  } catch (err) {
    next(err);
  }
});

export default router;
