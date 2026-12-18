const Expense = require('../models/Expense');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

// Only these fields can be set by the client (prevents setting `user` directly)
const pickFields = (body) => {
  const { amount, category, date, note } = body;
  const fields = { amount, category, date, note };
  Object.keys(fields).forEach((k) => fields[k] === undefined && delete fields[k]);
  return fields;
};

exports.createExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.create({ ...pickFields(req.body), user: req.user._id });
  res.status(201).json({ expense });
});

exports.getExpenses = asyncHandler(async (req, res) => {
  const { category, from, to } = req.query;
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);

  const filter = { user: req.user._id };
  if (category) filter.category = category;
  if (from || to) {
    filter.date = {};
    if (from) filter.date.$gte = new Date(from);
    if (to) filter.date.$lte = new Date(to);
  }

  const [expenses, total] = await Promise.all([
    Expense.find(filter)
      .sort({ date: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Expense.countDocuments(filter),
  ]);

  res.json({ expenses, page, pages: Math.ceil(total / limit), total });
});

exports.updateExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    pickFields(req.body),
    { new: true, runValidators: true }
  );
  if (!expense) throw new ApiError(404, 'Expense not found');
  res.json({ expense });
});

exports.deleteExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });
  if (!expense) throw new ApiError(404, 'Expense not found');
  res.json({ message: 'Expense deleted' });
});