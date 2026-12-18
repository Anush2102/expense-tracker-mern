const express = require('express');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/expenses', require('./routes/expenseRoutes'));
app.use('/api/summary', require('./routes/summaryRoutes'));
app.use('/api/budgets', require('./routes/budgetRoutes'));


app.use(notFound);
app.use(errorHandler);

module.exports = app;