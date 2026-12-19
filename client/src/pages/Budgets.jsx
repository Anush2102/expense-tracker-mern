import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../services/api';
import { CATEGORIES } from '../constants';

export default function Budgets() {
  const [budgets, setBudgets] = useState([]);
  const [category, setCategory] = useState('Food');
  const [monthlyLimit, setMonthlyLimit] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const res = await api.get('/budgets');
      setBudgets(res.data.budgets);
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
      <h2>Monthly budgets</h2>
      {error && <p className="error">{error}</p>}
      <form className="card row" onSubmit={handleSubmit}>
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <input type="number" min="1" placeholder="Monthly limit" value={monthlyLimit}
          onChange={(e) => setMonthlyLimit(e.target.value)} required />
        <button className="btn">Save budget</button>
      </form>

      {budgets.length === 0 ? (
        <p className="center muted">No budgets set yet.</p>
      ) : (
        <div className="card">
          {budgets.map((b) => (
            <div className="row spread" key={b._id}>
              <span>{b.category}: ₹{b.monthlyLimit} / month</span>
              <button className="btn btn-danger" onClick={() => handleDelete(b._id)}>Delete</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}