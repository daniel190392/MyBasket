import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';
import {
  PBadge,
  PCard,
  PIconButton,
  PLink,
  borderRadius,
  colors,
  opacity,
  spacing,
  textPresets,
  typography,
} from 'ui-components';

import type { PBadgeProps } from 'ui-components';

const COUNT_MIN_WIDTH = 32;
const CHANGED_BAR_WIDTH = 4;

type EditableProductRowProps = {
  name: string;
  count: number;
  // What the count counts, for example "botellas · 1 l".
  unitLabel: string;
  isCountChanged: boolean;
  // Said by the screen reader instead of the bare number when it was changed.
  changedCountAccessibilityLabel: string;
  isRemoved: boolean;
  // Shown instead of the stepper while the product is marked for removal.
  removedQuantityLabel: string;
  expiration: PBadgeProps;
  removedBadgeLabel: string;
  undoRemovalLabel: string;
  decreaseAccessibilityLabel: string;
  increaseAccessibilityLabel: string;
  removeAccessibilityLabel: string;
  onDecreasePress: () => void;
  onIncreasePress: () => void;
  onRemovalTogglePress: () => void;
};

// Two lines, no initial: when editing, the quantity matters and the name
// already says which product it is. Line 1 is the name and its expiration;
// line 2 is the stepper, the unit and the trash (or the undo).
export function EditableProductRow({
  name,
  count,
  unitLabel,
  isCountChanged,
  changedCountAccessibilityLabel,
  isRemoved,
  removedQuantityLabel,
  expiration,
  removedBadgeLabel,
  undoRemovalLabel,
  decreaseAccessibilityLabel,
  increaseAccessibilityLabel,
  removeAccessibilityLabel,
  onDecreasePress,
  onIncreasePress,
  onRemovalTogglePress,
}: EditableProductRowProps) {
  // The row changes under the user's finger: say what it became. The first
  // render is not a change.
  const wasRemoved = useRef(isRemoved);
  useEffect(() => {
    if (isRemoved && !wasRemoved.current) {
      AccessibilityInfo.announceForAccessibility(
        `${removedBadgeLabel}. ${undoRemovalLabel}`
      );
    }
    wasRemoved.current = isRemoved;
  }, [isRemoved, removedBadgeLabel, undoRemovalLabel]);

  return (
    <PCard style={styles.card}>
      {/* A shape, not only a color, tells the count was changed. */}
      {isCountChanged && !isRemoved && (
        <View
          style={styles.changedBar}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        />
      )}
      <View style={styles.rows}>
        <View style={[styles.line, isRemoved && styles.removedContent]}>
          <Text
            style={[styles.name, isRemoved && styles.removedName]}
            numberOfLines={2}
          >
            {name}
          </Text>
          {isRemoved ? (
            <PBadge title={removedBadgeLabel} />
          ) : (
            <PBadge {...expiration} />
          )}
        </View>

        <View style={styles.line}>
          {isRemoved ? (
            <>
              <Text style={[styles.unit, styles.removedContent]}>
                {removedQuantityLabel}
              </Text>
              <PLink
                link={undoRemovalLabel}
                accessibilityRole="button"
                onPress={onRemovalTogglePress}
              />
            </>
          ) : (
            <>
              <View style={styles.stepper}>
                <PIconButton
                  icon="minus"
                  accessibilityLabel={decreaseAccessibilityLabel}
                  onPress={onDecreasePress}
                />
                <Text
                  style={[styles.count, isCountChanged && styles.changed]}
                  accessibilityLabel={
                    isCountChanged ? changedCountAccessibilityLabel : undefined
                  }
                >
                  {count}
                </Text>
                <PIconButton
                  icon="plus"
                  accessibilityLabel={increaseAccessibilityLabel}
                  onPress={onIncreasePress}
                />
                <Text style={styles.unit}>{unitLabel}</Text>
              </View>
              <PIconButton
                icon="trash"
                variant="destructive"
                accessibilityLabel={removeAccessibilityLabel}
                onPress={onRemovalTogglePress}
              />
            </>
          )}
        </View>
      </View>
    </PCard>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.md,
  },
  rows: {
    flex: 1,
    gap: spacing.xs,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  // Only the product dims; the undo link must stay easy to see.
  removedContent: {
    opacity: opacity.muted,
  },
  changedBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: CHANGED_BAR_WIDTH,
    borderTopLeftRadius: borderRadius.md,
    borderBottomLeftRadius: borderRadius.md,
    backgroundColor: colors.primaryText,
  },
  name: {
    ...textPresets.title,
    flex: 1,
  },
  removedName: {
    textDecorationLine: 'line-through',
  },
  stepper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  count: {
    minWidth: COUNT_MIN_WIDTH,
    textAlign: 'center',
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  // A count that differs from the saved one is pending until saved.
  changed: {
    color: colors.primaryText,
  },
  unit: {
    ...textPresets.caption,
    flexShrink: 1,
  },
});
