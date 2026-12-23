import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { getButtonTextColor, getButtonTextWeight } from '../buttonText';

describe('getButtonTextColor', () => {
  it('uses the strong orange for secondary and the dark red for destructive', () => {
    expect(getButtonTextColor('secondary', false)).toBe(
      colors.primaryTextStrong
    );
    expect(getButtonTextColor('destructive', false)).toBe(colors.dangerText);
  });

  it('keeps the text of the primary button on the fill color', () => {
    expect(getButtonTextColor('primary', false)).toBe(colors.onPrimary);
  });

  it.each(['primary', 'secondary', 'destructive'] as const)(
    'greys out a disabled %s button',
    (variant) => {
      expect(getButtonTextColor(variant, true)).toBe(colors.textDisabled);
    }
  );
});

describe('getButtonTextWeight', () => {
  it.each(['secondary', 'destructive'] as const)(
    'is bold for %s when enabled',
    (variant) => {
      expect(getButtonTextWeight(variant, false)).toBe(typography.weights.bold);
    }
  );

  it('keeps the medium weight for primary and for any disabled button', () => {
    expect(getButtonTextWeight('primary', false)).toBe(
      typography.weights.medium
    );
    expect(getButtonTextWeight('secondary', true)).toBe(
      typography.weights.medium
    );
    expect(getButtonTextWeight('destructive', true)).toBe(
      typography.weights.medium
    );
  });
});
