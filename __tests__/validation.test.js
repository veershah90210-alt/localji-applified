import {
  isValidEmail,
  isValidMobile,
  isNonEmpty,
  isStrongPassword,
  formatCurrency,
} from '../src/Utils/validation';
import { scoreSearchMatch } from '../src/Utils/search';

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

  test('isStrongPassword requires length >= 6, at least 1 number and 1 symbol', () => {
    expect(isStrongPassword('Pass@1')).toBe(true);
    expect(isStrongPassword('Customer@123')).toBe(true);
    expect(isStrongPassword('Password123')).toBe(false);
    expect(isStrongPassword('Password@')).toBe(false);
    expect(isStrongPassword('Pa@1')).toBe(false);
  });

  test('scoreSearchMatch ranks exact/primary matches above body-only matches', () => {
    const exactScore = scoreSearchMatch('pizza', ['Pizza Paradise'], ['Food'], ['Great crust']);
    const tagScore = scoreSearchMatch('pizza', ['Local Bistro'], ['Wood-fired Pizza'], ['Dinner']);
    const bodyScore = scoreSearchMatch('pizza', ['Corner Cafe'], ['Cafe'], ['Also serves pizza']);
    const noMatch = scoreSearchMatch('pizza', ['Hair Studio'], ['Salon'], ['Haircut']);

    expect(exactScore).toBeGreaterThan(tagScore);
    expect(tagScore).toBeGreaterThan(bodyScore);
    expect(bodyScore).toBeGreaterThan(0);
    expect(noMatch).toBe(0);
  });
});
