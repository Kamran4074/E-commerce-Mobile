module.exports = {
  testEnvironment: 'node',
  setupFiles: ['<rootDir>/tests/env.js'],
  testTimeout: 60000,
  collectCoverageFrom: ['src/**/*.js', '!src/server.js', '!src/seed/**'],
};
