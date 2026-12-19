export const CATEGORIES = ['Food', 'Travel', 'Books', 'Rent', 'Entertainment', 'Other'];

export const CATEGORY_META = {
  Food: { emoji: '🍔', color: '#f59e0b' },
  Travel: { emoji: '✈️', color: '#06b6d4' },
  Books: { emoji: '📚', color: '#8b5cf6' },
  Rent: { emoji: '🏠', color: '#ef4444' },
  Entertainment: { emoji: '🎬', color: '#ec4899' },
  Other: { emoji: '🧾', color: '#6b7280' },
};

export const formatINR = (n) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(n || 0);