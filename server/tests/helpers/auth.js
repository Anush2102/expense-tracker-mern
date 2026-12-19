const request = require('supertest');
const app = require('../../src/app');

exports.registerUser = async (overrides = {}) => {
  const body = {
    name: 'Test User',
    email: 'test@example.com',
    password: 'password123',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(body);
  return { token: res.body.token, user: res.body.user };
};

exports.authHeader = (token) => ({ Authorization: `Bearer ${token}` });