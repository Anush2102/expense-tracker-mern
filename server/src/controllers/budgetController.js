const Budget = require('../models/Budget');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

exports.getBudgets = asyncHandler(async (req, res) => {
  const budgets = await Budget.find({ user: req.user._id }).sort({ category: 1 });
  res.json({ budgets });
});

// Create or update the budget for a category
exports.upsertBudget = asyncHandler(async (req, res) => {
  const { category, monthlyLimit } = req.body;
  const budget = await Budget.findOneAndUpdate(
    { user: req.user._id, category },
    { $set: { monthlyLimit } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  res.json({ budget });
});

exports.deleteBudget = asyncHandler(async (req, res) => {
  const budget = await Budget.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });
  if (!budget) throw new ApiError(404, 'Budget not found');
  res.json({ message: 'Budget deleted' });
});