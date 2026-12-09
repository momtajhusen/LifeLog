process.env.NODE_ENV = 'test';
process.env.PORT = '4100';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/lifelog-test-unused';
process.env.SETUP_SECRET = 'test-setup-secret-xyz';
process.env.ACCESS_TOKEN_SECRET = 'test-access-token-secret-min-32-chars!!';
process.env.REFRESH_TOKEN_SECRET = 'test-refresh-token-secret-min-32-chars!';
process.env.ACCESS_TOKEN_TTL = '15m';
process.env.REFRESH_TOKEN_TTL = '7d';
process.env.FIELD_ENCRYPTION_KEY =
  '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
process.env.CORS_ORIGIN = 'http://localhost:8081';
