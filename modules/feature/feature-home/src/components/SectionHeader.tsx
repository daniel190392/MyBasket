import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { spacing, textPresets } from 'ui-components';

type SectionHeaderProps = {
  title: string;
  countLabel: string;
  // What a screen reader says for the count, when it differs from the text.
  spokenCount?: string;
};

export function SectionHeader({
  title,
  countLabel,
  spokenCount = countLabel,
}: SectionHeaderProps) {
  return (
    // Read as one heading: "Caducados, 2 productos".
    <View
      style={styles.header}
      accessible
      accessibilityRole="header"
      accessibilityLabel={`${title}, ${spokenCount}`}
    >
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.count}>{countLabel}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  title: {
    ...textPresets.title,
  },
  count: {
    ...textPresets.caption,
  },
});
