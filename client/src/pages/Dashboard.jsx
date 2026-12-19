import { useEffect, useState } from 'react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import api, { getErrorMessage } from '../services/api';
import { CATEGORY_META, formatINR } from '../constants';

const currentMonth = () => new Date().toISOString().slice(0, 7);
const colorOf = (c) => CATEGORY_META[c]?.color || '#6b7280';

export default function Dashboard() {
  const [month, setMonth] = useState(currentMonth());
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .get('/summary', { params: { month } })
      .then((res) => setSummary(res.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [month]);

  const top = summary?.categories?.[0];
  const overCount = summary?.budgetStatus?.filter((b) => b.exceeded).length || 0;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">Your spending at a glance</p>
        </div>
        <input
          type="month"
          style={{ width: 'auto' }}
          value={month}
          onChange={(e) => e.target.value && setMonth(e.target.value)}
        />
      </div>

      {error && <p className="error">{error}</p>}
      {loading && <div className="spinner" />}

      {summary && !loading && (
        <>
          <div className="stats">
            <div className="card stat hero">
              <div className="stat-icon">💰</div>
              <div>
                <div className="stat-label">Total spent</div>
                <div className="stat-value">{formatINR(summary.totalSpent)}</div>
              </div>
            </div>
            <div className="card stat">
              <div className="stat-icon">{top ? CATEGORY_META[top.category]?.emoji : '📊'}</div>
              <div>
                <div className="stat-label">Top category</div>
                <div className="stat-value">{top ? top.category : '—'}</div>
              </div>
            </div>
            <div className="card stat">
              <div className="stat-icon">{overCount ? '⚠️' : '✅'}</div>
              <div>
                <div className="stat-label">Budgets exceeded</div>
                <div className="stat-value">{overCount}</div>
              </div>
            </div>
          </div>

          {summary.categories.length === 0 ? (
            <div className="card empty">
              <div className="big">🪙</div>
              No expenses in this month yet.
            </div>
          ) : (
            <div className="card">
              <h3>Spending by category</h3>
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={summary.categories}
                    dataKey="total"
                    nameKey="category"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={3}
                  >
                    {summary.categories.map((c) => (
                      <Cell key={c.category} fill={colorOf(c.category)} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatINR(v)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}

          {summary.budgetStatus?.length > 0 && (
            <div className="card">
              <h3>Budget progress</h3>
              {summary.budgetStatus.map((b) => {
                const pct = Math.min(100, Math.round((b.spent / b.limit) * 100));
                const cls = b.exceeded ? 'over' : pct >= 80 ? 'warn' : '';
                return (
                  <div className="budget-item" key={b.category}>
                    <div className="budget-top">
                      <span>
                        {CATEGORY_META[b.category]?.emoji} {b.category}
                      </span>
                      <span className={b.exceeded ? '' : 'muted'} style={b.exceeded ? { color: '#b91c1c', fontWeight: 600 } : {}}>
                        {formatINR(b.spent)} / {formatINR(b.limit)}
                      </span>
                    </div>
                    <div className="progress">
                      <span className={cls} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}