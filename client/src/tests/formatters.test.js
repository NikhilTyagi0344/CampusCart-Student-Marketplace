import { describe, expect, it } from 'vitest';
import {
  evaluatePasswordStrength,
  formatINR,
  getAssetUrl,
} from '../utils/formatters';

describe('CampusCart formatting and password strength utilities', () => {
  it('formats Indian Rupee amounts cleanly without decimal noise', () => {
    expect(formatINR(890)).toBe('₹890');
    expect(formatINR(46500)).toBe('₹46,500');
    expect(formatINR(0)).toBe('₹0');
  });

  it('evaluates weak, fair, and strong student passwords accurately', () => {
    expect(evaluatePasswordStrength('abc').label).toBe('Weak');
    expect(evaluatePasswordStrength('Campus2026').label).toBe('Fair');
    expect(evaluatePasswordStrength('CampusCart2026').label).toBe('Good');
    expect(evaluatePasswordStrength('CampusCart@2026!').label).toBe('Strong');
  });

  it('normalizes local upload and absolute URLs', () => {
    expect(getAssetUrl('/uploads/seed/prod-01.png')).toBe('/uploads/seed/prod-01.png');
    expect(getAssetUrl('uploads/seed/prod-01.png')).toBe('/uploads/seed/prod-01.png');
    expect(getAssetUrl('https://example.com/img.png')).toBe('https://example.com/img.png');
  });
});
