const request = require('supertest');
const app = require('../src/app');
const db = require('./helpers/db');
const { registerUser, authHeader } = require('./helpers/auth');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

const createExpense = (token, body) =>
  request(app).post('/api/expenses').set(authHeader(token)).send(body);

describe('Expenses API', () => {
  it('creates an expense owned by the logged-in user', async () => {
    const { token, user } = await registerUser();
    const res = await createExpense(token, { amount: 250, category: 'Food', note: 'Lunch' });
    expect(res.status).toBe(201);
    expect(res.body.expense.amount).toBe(250);
    expect(res.body.expense.user).toBe(user.id);
  });

  it('rejects a negative amount', async () => {
    const { token } = await registerUser();
    const res = await createExpense(token, { amount: -5, category: 'Food' });
    expect(res.status).toBe(400);
  });

  it('rejects an invalid category', async () => {
    const { token } = await registerUser();
    const res = await createExpense(token, { amount: 10, category: 'Pizza' });
    expect(res.status).toBe(400);
  });

  it('requires a token', async () => {
    const res = await request(app).get('/api/expenses');
    expect(res.status).toBe(401);
  });

  it("lists only the current user's expenses", async () => {
    const a = await registerUser();
    const b = await registerUser({ email: 'other@example.com' });
    await createExpense(a.token, { amount: 100, category: 'Food' });
    await createExpense(b.token, { amount: 200, category: 'Travel' });

    const res = await request(app).get('/api/expenses').set(authHeader(a.token));
    expect(res.body.total).toBe(1);
    expect(res.body.expenses[0].amount).toBe(100);
  });

  it('filters by category', async () => {
    const { token } = await registerUser();
    await createExpense(token, { amount: 10, category: 'Food' });
    await createExpense(token, { amount: 20, category: 'Travel' });

    const res = await request(app).get('/api/expenses?category=Food').set(authHeader(token));
    expect(res.body.total).toBe(1);
    expect(res.body.expenses[0].category).toBe('Food');
  });

  it('paginates results', async () => {
    const { token } = await registerUser();
    for (let i = 1; i <= 3; i++) {
      await createExpense(token, { amount: i, category: 'Food' });
    }
    const res = await request(app).get('/api/expenses?limit=2&page=1').set(authHeader(token));
    expect(res.body.expenses).toHaveLength(2);
    expect(res.body.total).toBe(3);
    expect(res.body.pages).toBe(2);
  });

  it('updates only the fields sent', async () => {
    const { token } = await registerUser();
    const created = await createExpense(token, { amount: 50, category: 'Food', note: 'Tea' });
    const id = created.body.expense._id;

    const res = await request(app)
      .put(`/api/expenses/${id}`)
      .set(authHeader(token))
      .send({ amount: 60 });
    expect(res.status).toBe(200);
    expect(res.body.expense.amount).toBe(60);
    expect(res.body.expense.note).toBe('Tea');
  });

  it('returns 400 for a malformed id', async () => {
    const { token } = await registerUser();
    const res = await request(app).delete('/api/expenses/not-an-id').set(authHeader(token));
    expect(res.status).toBe(400);
  });

  it('does not let another user update or delete my expense', async () => {
    const a = await registerUser();
    const b = await registerUser({ email: 'other@example.com' });
    const created = await createExpense(a.token, { amount: 100, category: 'Food' });
    const id = created.body.expense._id;

    const upd = await request(app)
      .put(`/api/expenses/${id}`)
      .set(authHeader(b.token))
      .send({ amount: 1 });
    const del = await request(app).delete(`/api/expenses/${id}`).set(authHeader(b.token));
    expect(upd.status).toBe(404);
    expect(del.status).toBe(404);

    const list = await request(app).get('/api/expenses').set(authHeader(a.token));
    expect(list.body.expenses[0].amount).toBe(100);
  });

  it('deletes my own expense', async () => {
    const { token } = await registerUser();
    const created = await createExpense(token, { amount: 100, category: 'Food' });
    const id = created.body.expense._id;

    const del = await request(app).delete(`/api/expenses/${id}`).set(authHeader(token));
    expect(del.status).toBe(200);
    const again = await request(app).delete(`/api/expenses/${id}`).set(authHeader(token));
    expect(again.status).toBe(404);
  });
});