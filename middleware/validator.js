// Validation Middleware enforcing the "Never Trust the Client" Gatekeeper rule.
// Checks types, formats, boundaries and constraints, returning 400 Bad Request.

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CARD_REGEX = /^\d{16}$/;
const EXPIRY_REGEX = /^(0[1-9]|1[0-2])\/\d{2}$/;
const CVC_REGEX = /^\d{3,4}$/;

function sendError(res, errors) {
  return res.status(400).json({
    status: 400,
    error: 'Bad Request',
    message: 'Data validation failed',
    details: errors
  });
}

export function validateRegister(req, res, next) {
  const { name, email, password } = req.body;
  const errors = {};

  if (!name || typeof name !== 'string' || name.trim().length < 3) {
    errors.name = 'Name is required and must be at least 3 characters.';
  }
  if (!email || !EMAIL_REGEX.test(email)) {
    errors.email = 'A valid email address is required.';
  }
  if (!password || typeof password !== 'string' || password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  if (Object.keys(errors).length > 0) {
    return sendError(res, errors);
  }
  next();
}

export function validateLogin(req, res, next) {
  const { email, password } = req.body;
  const errors = {};

  if (!email || !EMAIL_REGEX.test(email)) {
    errors.email = 'A valid email address is required.';
  }
  if (!password || typeof password !== 'string' || password.trim().length === 0) {
    errors.password = 'Password is required.';
  }

  if (Object.keys(errors).length > 0) {
    return sendError(res, errors);
  }
  next();
}

export function validateOrder(req, res, next) {
  const { shippingDetails, paymentDetails, items } = req.body;
  const errors = {};

  // 1. Shipping validation
  if (!shippingDetails || typeof shippingDetails !== 'object') {
    errors.shippingDetails = 'Shipping details object is required.';
  } else {
    const { name, email, address, city, postalCode, country } = shippingDetails;
    if (!name || typeof name !== 'string' || name.trim().length < 3) errors['shippingDetails.name'] = 'Full Name is required.';
    if (!email || !EMAIL_REGEX.test(email)) errors['shippingDetails.email'] = 'A valid email is required.';
    if (!address || typeof address !== 'string' || address.trim().length < 5) errors['shippingDetails.address'] = 'Street address is required.';
    if (!city || typeof city !== 'string' || city.trim().length === 0) errors['shippingDetails.city'] = 'City is required.';
    if (!postalCode || typeof postalCode !== 'string' || postalCode.trim().length < 3) errors['shippingDetails.postalCode'] = 'Postal/ZIP code is required.';
    if (!country || typeof country !== 'string' || country.trim().length === 0) errors['shippingDetails.country'] = 'Country is required.';
  }

  // 2. Payment validation
  if (!paymentDetails || typeof paymentDetails !== 'object') {
    errors.paymentDetails = 'Payment details object is required.';
  } else {
    const { cardNumber, expiry, cvc } = paymentDetails;
    if (!cardNumber || !CARD_REGEX.test(cardNumber.replace(/\s/g, ''))) errors['paymentDetails.cardNumber'] = 'Card number must be 16 digits.';
    if (!expiry || !EXPIRY_REGEX.test(expiry)) errors['paymentDetails.expiry'] = 'Expiry must be in MM/YY format.';
    if (!cvc || !CVC_REGEX.test(cvc)) errors['paymentDetails.cvc'] = 'CVC must be 3 or 4 digits.';
  }

  // 3. Items validation
  if (!items || !Array.isArray(items) || items.length === 0) {
    errors.items = 'Cart items list cannot be empty.';
  } else {
    items.forEach((item, index) => {
      if (!item.product || typeof item.product !== 'object' || !item.product.id) {
        errors[`items[${index}].product`] = 'Product details are missing.';
      }
      if (!item.qty || typeof item.qty !== 'number' || item.qty < 1) {
        errors[`items[${index}].qty`] = 'Quantity must be a positive number.';
      }
      if (!item.size || typeof item.size !== 'string') {
        errors[`items[${index}].size`] = 'Size option is required.';
      }
      if (!item.color || typeof item.color !== 'string') {
        errors[`items[${index}].color`] = 'Color option is required.';
      }
    });
  }

  if (Object.keys(errors).length > 0) {
    return sendError(res, errors);
  }
  next();
}

export function validateContact(req, res, next) {
  const { name, email, subject, message } = req.body;
  const errors = {};

  if (!name || typeof name !== 'string' || name.trim().length === 0) errors.name = 'Name is required.';
  if (!email || !EMAIL_REGEX.test(email)) errors.email = 'A valid email is required.';
  if (!subject || typeof subject !== 'string' || subject.trim().length === 0) errors.subject = 'Subject is required.';
  if (!message || typeof message !== 'string' || message.trim().length < 5) errors.message = 'Message must be at least 5 characters.';

  if (Object.keys(errors).length > 0) {
    return sendError(res, errors);
  }
  next();
}

export function validateNewsletter(req, res, next) {
  const { email } = req.body;
  const errors = {};

  if (!email || !EMAIL_REGEX.test(email)) {
    errors.email = 'A valid email is required.';
  }

  if (Object.keys(errors).length > 0) {
    return sendError(res, errors);
  }
  next();
}
