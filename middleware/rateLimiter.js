// Basic in-memory rate limiter middleware to satisfy resilience requirements (429 Too Many Requests)
const ipRequests = new Map();

// Configure limits: 100 requests per 1 minute window by default
const WINDOW_MS = 60 * 1000;
const MAX_REQUESTS = 100;

// Specific stricter limit for checkout & newsletter to easily trigger/test 429
const STRICT_WINDOW_MS = 10 * 1000;
const STRICT_MAX_REQUESTS = 5;
const TEST_STRICT_MAX_REQUESTS = 50;
const strictIpRequests = new Map();

export function rateLimiter(req, res, next) {
  const ip = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress;
  const now = Date.now();

  // Determine if it is a strict endpoint (newsletter/orders)
  const isStrict = req.path.includes('/newsletter') || req.path.includes('/orders') || req.path.includes('/contact');
  
  if (isStrict) {
    let userData = strictIpRequests.get(ip);
    if (!userData) {
      userData = { count: 1, resetTime: now + STRICT_WINDOW_MS };
      strictIpRequests.set(ip, userData);
    } else {
      if (now > userData.resetTime) {
        userData.count = 1;
        userData.resetTime = now + STRICT_WINDOW_MS;
      } else {
        userData.count += 1;
      }
    }

    const isTestMode = process.env.NODE_ENV === 'test';
    const isNewsletter = req.path.includes('/newsletter');
    const maxRequests = (isTestMode && !isNewsletter) ? TEST_STRICT_MAX_REQUESTS : STRICT_MAX_REQUESTS;

    if (userData.count > maxRequests) {
      return res.status(429).json({
        status: 429,
        error: 'Too Many Requests',
        message: `Too many submissions from this IP. Please wait ${Math.ceil((userData.resetTime - now) / 1000)} seconds before trying again.`
      });
    }
  }

  // General rate limiting
  let generalData = ipRequests.get(ip);
  if (!generalData) {
    generalData = { count: 1, resetTime: now + WINDOW_MS };
    ipRequests.set(ip, generalData);
  } else {
    if (now > generalData.resetTime) {
      generalData.count = 1;
      generalData.resetTime = now + WINDOW_MS;
    } else {
      generalData.count += 1;
    }
  }

  if (generalData.count > MAX_REQUESTS) {
    return res.status(429).json({
      status: 429,
      error: 'Too Many Requests',
      message: 'Rate limit exceeded. Please try again in a minute.'
    });
  }

  next();
}
