const Expense = require('../models/Expense');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

// GET /api/summary?month=2026-12
exports.getSummary = asyncHandler(async (req, res) => {
  const { month } = req.query;

  // Validate month format: YYYY-MM
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month || '')) {
    throw new ApiError(400, 'Invalid month format, expected YYYY-MM');
  }

  // Build the range covering the requested month
  const [year, monthNum] = month.split('-').map(Number);
  const start = new Date(Date.UTC(year, monthNum - 1, 1));
  const end = new Date(Date.UTC(year, monthNum, 1));

  const pipeline = [
    { $match: { user: req.user._id, date: { $gte: start, $lt: end } } },
    { $group: { _id: '$category', total: { $sum: '$amount' } } },
    {
      $group: {
        _id: null,
        total: { $sum: '$total' },
        categories: { $push: { category: '$_id', total: '$total' } },
      },
    },
  ];

  const [summary] = await Expense.aggregate(pipeline);

  res.json({
    month,
    totalSpent: summary ? summary.total : 0,
    categories: summary
      ? summary.categories.sort((a, b) => b.total - a.total)
      : [],
  });
});