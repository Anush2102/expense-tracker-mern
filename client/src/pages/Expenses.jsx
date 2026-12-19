import { useCallback, useEffect, useState } from 'react';
import api, { getErrorMessage } from '../services/api';
import { CATEGORIES, CATEGORY_META, formatINR } from '../constants';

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
    window.scrollTo({ top: 0, behavior: 'smooth' });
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

  const clearFilters = () => {
    setPage(1);
    setFilters({ category: '', from: '', to: '' });
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Expenses</h1>
          <p className="muted">Add, edit and filter your spending</p>
        </div>
      </div>

      {error && <p className="error">{error}</p>}

      <form className="card" onSubmit={handleSubmit}>
        <h3>{editingId ? 'Edit expense' : 'Add expense'}</h3>
        <div className="row">
          <div className="field">
            <label>Amount (₹)</label>
            <input type="number" step="0.01" min="0.01" placeholder="0.00" value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
          </div>
          <div className="field">
            <label>Category</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_META[c].emoji} {c}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Date</label>
            <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>
          <div className="field" style={{ flex: 2 }}>
            <label>Note</label>
            <input placeholder="Optional" maxLength={200} value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </div>
        </div>
        <div className="row" style={{ marginTop: '1rem' }}>
          <button className="btn">{editingId ? 'Update expense' : 'Add expense'}</button>
          {editingId && (
            <button type="button" className="btn btn-secondary"
              onClick={() => { setEditingId(null); setForm(emptyForm); }}>Cancel</button>
          )}
        </div>
      </form>

      <div className="card">
        <div className="row">
          <div className="field">
            <label>Category</label>
            <select name="category" value={filters.category} onChange={setFilter}>
              <option value="">All categories</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="field">
            <label>From</label>
            <input type="date" name="from" value={filters.from} onChange={setFilter} />
          </div>
          <div className="field">
            <label>To</label>
            <input type="date" name="to" value={filters.to} onChange={setFilter} />
          </div>
          <button className="btn btn-secondary" style={{ alignSelf: 'flex-end' }} onClick={clearFilters} type="button">
            Clear
          </button>
        </div>
      </div>

      {loading ? (
        <div className="spinner" />
      ) : expenses.length === 0 ? (
        <div className="card empty">
          <div className="big">🧾</div>
          No expenses found.
        </div>
      ) : (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr><th>Date</th><th>Category</th><th>Note</th><th>Amount</th><th></th></tr>
            </thead>
            <tbody>
              {expenses.map((e) => {
                const meta = CATEGORY_META[e.category];
                return (
                  <tr key={e._id}>
                    <td>{new Date(e.date).toLocaleDateString()}</td>
                    <td>
                      <span className="badge" style={{ background: `${meta.color}1a`, color: meta.color }}>
                        {meta.emoji} {e.category}
                      </span>
                    </td>
                    <td className="muted">{e.note || '—'}</td>
                    <td className="amount">{formatINR(e.amount)}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(e)}>Edit</button>{' '}
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(e._id)}>Delete</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="pagination">
        <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Prev</button>
        <span className="muted">Page {page} of {pages}</span>
        <button className="btn btn-secondary btn-sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next →</button>
      </div>
    </div>
  );
}