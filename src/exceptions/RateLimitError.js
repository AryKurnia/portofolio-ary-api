const ClientError = require('./ClientError');

class RateLimitError extends ClientError {
  constructor(message = 'Too many attempts. Try again later.') {
    super(message, { statusCode: 429, code: 'RATE_LIMITED' });
    this.name = 'RateLimitError';
  }
}

module.exports = RateLimitError;
