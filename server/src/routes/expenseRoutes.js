const express = require('express');
const { body } = require('express-validator');
const {
  createExpense,
  getExpenses,
  updateExpense,
  deleteExpense,
} = require('../controllers/expenseController');
const protect = require('../middleware/auth');
const validate = require('../middleware/validate');
const { CATEGORIES } = require('../models/Expense');

const router = express.Router();
router.use(protect);

const createRules = [
  body('amount').isFloat({ gt: 0 }).withMessage('Amount must be greater than 0'),
  body('category').isIn(CATEGORIES).withMessage('Invalid category'),
  body('date').optional().isISO8601().withMessage('Invalid date'),
  body('note').optional().isLength({ max: 200 }).withMessage('Note too long'),
];

const updateRules = [
  body('amount').optional().isFloat({ gt: 0 }).withMessage('Amount must be greater than 0'),
  body('category').optional().isIn(CATEGORIES).withMessage('Invalid category'),
  body('date').optional().isISO8601().withMessage('Invalid date'),
  body('note').optional().isLength({ max: 200 }).withMessage('Note too long'),
];

router.route('/').get(getExpenses).post(createRules, validate, createExpense);
router.route('/:id').put(updateRules, validate, updateExpense).delete(deleteExpense);

module.exports = router;