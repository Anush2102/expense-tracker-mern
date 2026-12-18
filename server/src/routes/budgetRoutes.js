const express = require('express');
const { body } = require('express-validator');
const { getBudgets, upsertBudget, deleteBudget } = require('../controllers/budgetController');
const protect = require('../middleware/auth');
const validate = require('../middleware/validate');
const { CATEGORIES } = require('../models/Expense');

const router = express.Router();
router.use(protect);

router.get('/', getBudgets);
router.put(
  '/',
  [
    body('category').isIn(CATEGORIES).withMessage('Invalid category'),
    body('monthlyLimit').isFloat({ gt: 0 }).withMessage('Monthly limit must be greater than 0'),
  ],
  validate,
  upsertBudget
);
router.delete('/:id', deleteBudget);

module.exports = router;