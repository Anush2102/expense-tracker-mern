import { useCallback, useEffect, useState } from 'react';
import api, { getErrorMessage } from '../services/api';
import { CATEGORIES } from '../constants';

const emptyForm = { amount: '', category: 'Food', date: '', note: '' };

export default function Expenses() {
  const [expenses, setExpenses] = useState([]);
  const [filters, setFilters] = useState({ category: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 8 };
      Object.entries(filters).forEach(([k, v]) => v && (params[k] = v));
      const res = await api.get('/expenses', { params });
      setExpenses(res.data.expenses);
      setPages(res.data.pages || 1);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => { load(); }, [load]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const payload = { amount: Number(form.amount), category: form.category, note: form.note };
    if (form.date) payload.date = form.date;
    try {
      if (editingId) await api.put(`/expenses/${editingId}`, payload);
      else await api.post('/expenses', payload);
      setForm(emptyForm);
      setEditingId(null);
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleEdit = (exp) => {
    setEditingId(exp._id);
    setForm({
      amount: exp.amount,
      category: exp.category,
      date: exp.date.slice(0, 10),
      note: exp.note || '',
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this expense?')) return;
    try {
      await api.delete(`/expenses/${id}`);
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const setFilter = (e) => {
    setPage(1);
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  return (
    <div>
      <h2>Expenses</h2>
      {error && <p className="error">{error}</p>}

      <form className="card row" onSubmit={handleSubmit}>
        <input type="number" step="0.01" min="0.01" placeholder="Amount" value={form.amount}
          onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
        <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
        <input placeholder="Note (optional)" maxLength={200} value={form.note}
          onChange={(e) => setForm({ ...form, note: e.target.value })} />
        <button className="btn">{editingId ? 'Update' : 'Add'}</button>
        {editingId && (
          <button type="button" className="btn btn-secondary"
            onClick={() => { setEditingId(null); setForm(emptyForm); }}>Cancel</button>
        )}
      </form>

      <div className="card row">
        <select name="category" value={filters.category} onChange={setFilter}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <input type="date" name="from" value={filters.from} onChange={setFilter} />
        <input type="date" name="to" value={filters.to} onChange={setFilter} />
      </div>

      {loading ? (
        <p className="center">Loading...</p>
      ) : expenses.length === 0 ? (
        <p className="center muted">No expenses found.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Date</th><th>Category</th><th>Amount</th><th>Note</th><th></th></tr>
            </thead>
            <tbody>
              {expenses.map((e) => (
                <tr key={e._id}>
                  <td>{new Date(e.date).toLocaleDateString()}</td>
                  <td>{e.category}</td>
                  <td>₹{e.amount}</td>
                  <td>{e.note}</td>
                  <td>
                    <button className="btn btn-secondary" onClick={() => handleEdit(e)}>Edit</button>{' '}
                    <button className="btn btn-danger" onClick={() => handleDelete(e._id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="row center">
        <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
        <span>Page {page} of {pages}</span>
        <button className="btn btn-secondary" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </div>
  );
}