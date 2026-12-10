import {
  isValidEmail,
  isValidMobile,
  isNonEmpty,
  formatCurrency,
} from '../src/Utils/validation';

describe('Validation & Formatting Helpers', () => {
  test('isValidEmail validates emails', () => {
    expect(isValidEmail('user@localji.in')).toBe(true);
    expect(isValidEmail('invalid-email')).toBe(false);
  });

  test('isValidMobile validates 10-digit numbers', () => {
    expect(isValidMobile('9876543210')).toBe(true);
    expect(isValidMobile('12345')).toBe(false);
  });

  test('isNonEmpty trims whitespace', () => {
    expect(isNonEmpty('Localji')).toBe(true);
    expect(isNonEmpty('   ')).toBe(false);
  });

  test('formatCurrency formats INR values', () => {
    expect(formatCurrency(100)).toBe('₹100');
    expect(formatCurrency(45.5)).toBe('₹45.50');
  });
});
