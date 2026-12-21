import { colors } from './colors';
import { typography } from './typography';

export const textPresets = {
  // The title of a screen of the app itself (the system header uses `title`).
  screenTitle: {
    fontSize: typography.sizes['3xl'],
    fontWeight: typography.weights.bold,
    color: colors.primaryText,
  },
  title: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.medium,
    color: colors.textPrimary,
  },
  body: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.regular,
    color: colors.textPrimary,
  },
  // The label of a form field.
  label: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.medium,
    color: colors.textPrimary,
  },
  caption: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.regular,
    color: colors.textSecondary,
  },
  // A secondary note under a field or a list. Support text only: nothing the
  // user needs in order to act goes in it.
  captionSmall: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.regular,
    color: colors.textMuted,
  },
  // The text of a `PBadge`; its color comes from the variant.
  badge: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
  },
} as const;
