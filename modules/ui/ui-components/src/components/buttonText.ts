import { colors } from '../theme/colors';
import { typography } from '../theme/typography';

export type ButtonVariant = 'primary' | 'secondary' | 'destructive';

// The text of the outlined variants is darker than their border and bold, so
// the button reads as a button even though its fill is the screen's own.
export function getButtonTextColor(
  variant: ButtonVariant,
  isDisabled: boolean
): string {
  if (isDisabled) return colors.textDisabled;
  if (variant === 'primary') return colors.onPrimary;
  return variant === 'destructive'
    ? colors.dangerText
    : colors.primaryTextStrong;
}

export function getButtonTextWeight(
  variant: ButtonVariant,
  isDisabled: boolean
) {
  const isOutlined = variant !== 'primary';
  return isOutlined && !isDisabled
    ? typography.weights.bold
    : typography.weights.medium;
}
