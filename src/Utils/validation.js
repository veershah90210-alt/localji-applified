export const isValidEmail = email => {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(String(email || '').trim());
};

export const isValidMobile = phone => {
  const cleaned = String(phone || '').replace(/\D/g, '');
  return cleaned.length === 10;
};

export const isNonEmpty = val => {
  return String(val || '').trim().length > 0;
};

export const isStrongPassword = val => {
  const str = String(val || '').trim();
  return str.length >= 6 && /\d/.test(str) && /[^A-Za-z0-9\s]/.test(str);
};

export const formatCurrency = amount => {
  const num = Number(amount || 0);
  if (Number.isNaN(num)) {
    return '₹0';
  }
  return `₹${num.toFixed(num % 1 === 0 ? 0 : 2)}`;
};

export const formatDate = isoString => {
  if (!isoString) {
    return 'N/A';
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return String(isoString);
  }
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};
