const request = require('supertest');
const app = require('../src/app');
const db = require('./helpers/db');
const { registerUser, authHeader } = require('./helpers/auth');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

const addExpense = (token, body) =>
  request(app).post('/api/expenses').set(authHeader(token)).send(body);

describe('Summary and budgets API', () => {
  it('totals the requested month and excludes other months', async () => {
    const { token } = await registerUser();
    await addExpense(token, { amount: 80, category: 'Food', date: '2026-12-05' });
    await addExpense(token, { amount: 500, category: 'Travel', date: '2026-12-12' });
    await addExpense(token, { amount: 1200, category: 'Books', date: '2026-11-10' });

    const res = await request(app).get('/api/summary?month=2026-12').set(authHeader(token));
    expect(res.status).toBe(200);
    expect(res.body.totalSpent).toBe(580);
    expect(res.body.categories).toHaveLength(2);
    expect(res.body.categories[0].category).toBe('Travel');
  });

  it('returns zero for a month with no expenses', async () => {
    const { token } = await registerUser();
    const res = await request(app).get('/api/summary?month=2027-01').set(authHeader(token));
    expect(res.body.totalSpent).toBe(0);
    expect(res.body.categories).toEqual([]);
  });

  it('rejects an invalid month', async () => {
    const { token } = await registerUser();
    const res = await request(app).get('/api/summary?month=abc').set(authHeader(token));
    expect(res.status).toBe(400);
  });

  it('upserts a budget instead of creating a duplicate', async () => {
    const { token } = await registerUser();
    await request(app).put('/api/budgets').set(authHeader(token)).send({ category: 'Food', monthlyLimit: 100 });
    await request(app).put('/api/budgets').set(authHeader(token)).send({ category: 'Food', monthlyLimit: 120 });

    const res = await request(app).get('/api/budgets').set(authHeader(token));
    expect(res.body.budgets).toHaveLength(1);
    expect(res.body.budgets[0].monthlyLimit).toBe(120);
  });

  it('rejects an invalid budget', async () => {
    const { token } = await registerUser();
    const res = await request(app)
      .put('/api/budgets')
      .set(authHeader(token))
      .send({ category: 'Pizza', monthlyLimit: -5 });
    expect(res.status).toBe(400);
  });

  it('flags an exceeded budget in the summary', async () => {
    const { token } = await registerUser();
    await addExpense(token, { amount: 140, category: 'Food', date: '2026-12-05' });
    await request(app).put('/api/budgets').set(authHeader(token)).send({ category: 'Food', monthlyLimit: 120 });

    const res = await request(app).get('/api/summary?month=2026-12').set(authHeader(token));
    expect(res.body.budgetStatus[0]).toMatchObject({
      category: 'Food',
      limit: 120,
      spent: 140,
      exceeded: true,
    });
  });
});