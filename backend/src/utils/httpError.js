// Small helper to throw errors with an HTTP status code.
// Usage: throw httpError(404, 'Product not found')
function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

module.exports = httpError;
