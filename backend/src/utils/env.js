// Development conveniences (demo reset tokens, detailed errors, auto-started local DB)
// are ON only when NODE_ENV is explicitly "development" or "test".
// An unset NODE_ENV (e.g. a fresh server running `npm start`) is treated as production.
// `npm run dev` sets NODE_ENV=development (see nodemonConfig in package.json).
const isDev = () => ['development', 'test'].includes(process.env.NODE_ENV);

module.exports = { isDev };
