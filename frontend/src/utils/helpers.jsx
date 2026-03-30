
export const formatCurrency = (value) => {
  return `GH₵ ${value.toLocaleString('en-US')}`;
};

export const calculatePercentage = (spent, allocated) => {
  if (allocated === 0) return 0;
  return (spent / allocated) * 100;
};

export const getBudgetStatus = (percentage) => {
  if (percentage >= 90) return { color: 'bg-red-500', status: 'Critical' };
  if (percentage >= 75) return { color: 'bg-orange-500', status: 'Warning' };
  return { color: 'bg-green-500', status: 'Good' };
};