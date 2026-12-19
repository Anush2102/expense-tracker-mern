import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../services/api';
import { CATEGORIES, CATEGORY_META, formatINR } from '../constants';

export default function Budgets() {
  const [budgets, setBudgets] = useState([]);
  const [spent, setSpent] = useState({});
  const [category, setCategory] = useState('Food');
  const [monthlyLimit, setMonthlyLimit] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const month = new Date().toISOString().slice(0, 7);
      const [b, s] = await Promise.all([
        api.get('/budgets'),
        api.get('/summary', { params: { month } }),
      ]);
      setBudgets(b.data.budgets);
      setSpent(Object.fromEntries(s.data.categories.map((c) => [c.category, c.total])));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.put('/budgets', { category, monthlyLimit: Number(monthlyLimit) });
      setMonthlyLimit('');
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/budgets/${id}`);
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Budgets</h1>
          <p className="muted">Set a monthly limit for each category</p>
        </div>
      </div>

      {error && <p className="error">{error}</p>}

      <form className="card" onSubmit={handleSubmit}>
        <h3>Set a budget</h3>
        <div className="row">
          <div className="field">
            <label>Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_META[c].emoji} {c}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Monthly limit (₹)</label>
            <input type="number" min="1" placeholder="e.g. 5000" value={monthlyLimit}
              onChange={(e) => setMonthlyLimit(e.target.value)} required />
          </div>
          <button className="btn" style={{ alignSelf: 'flex-end' }}>Save budget</button>
        </div>
      </form>

      {budgets.length === 0 ? (
        <div className="card empty">
          <div className="big">🎯</div>
          No budgets set yet.
        </div>
      ) : (
        <div className="budget-grid">
          {budgets.map((b) => {
            const used = spent[b.category] || 0;
            const pct = Math.min(100, Math.round((used / b.monthlyLimit) * 100));
            const over = used > b.monthlyLimit;
            const cls = over ? 'over' : pct >= 80 ? 'warn' : '';
            return (
              <div className="card" key={b._id}>
                <div className="budget-top">
                  <strong>{CATEGORY_META[b.category].emoji} {b.category}</strong>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(b._id)}>Delete</button>
                </div>
                <div className="progress" style={{ margin: '0.6rem 0' }}>
                  <span className={cls} style={{ width: `${pct}%` }} />
                </div>
                <p className="muted" style={{ fontSize: '0.85rem' }}>
                  {formatINR(used)} of {formatINR(b.monthlyLimit)} this month{over ? ' · over budget' : ''}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}