import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';
import {
  PBottomSheet,
  PButton,
  PChip,
  PInput,
  PLink,
  colors,
  spacing,
  textPresets,
} from 'ui-components';

import { parseContent } from '../../domain/actions/productForm';
import { addProductStrings, contentUnitLabels } from '../strings';

import type { MeasureUnit } from '../../domain/product/product';

const UNITS = Object.keys(contentUnitLabels) as MeasureUnit[];

type ContentSheetProps = {
  isVisible: boolean;
  sizeText: string;
  unit: MeasureUnit | null;
  // Only complete content, or none, ever leaves the panel.
  onDone: (sizeText: string, unit: MeasureUnit | null) => void;
  onClose: () => void;
  onClosed: () => void;
};

export function ContentSheet({
  isVisible,
  sizeText,
  unit,
  onDone,
  onClose,
  onClosed,
}: ContentSheetProps) {
  const [draftSize, setDraftSize] = useState(sizeText);
  const [draftUnit, setDraftUnit] = useState(unit);
  const [hasError, setHasError] = useState(false);

  // Each opening starts from what the form holds: what was typed and then
  // cancelled is gone.
  useEffect(() => {
    if (!isVisible) return;
    setDraftSize(sizeText);
    setDraftUnit(unit);
    setHasError(false);
  }, [isVisible, sizeText, unit]);

  const handleDone = () => {
    if (parseContent(draftSize, draftUnit) === null) {
      setHasError(true);
      AccessibilityInfo.announceForAccessibility(
        addProductStrings.contentError
      );
      return;
    }
    onDone(draftSize.trim(), draftUnit);
  };

  return (
    <PBottomSheet
      isVisible={isVisible}
      title={addProductStrings.contentLabel}
      closeLabel={addProductStrings.sheetCancel}
      onClose={onClose}
      onClosed={onClosed}
    >
      <PInput
        label={addProductStrings.contentSizeLabel}
        placeholder={addProductStrings.contentPlaceholder}
        keyboardType="decimal-pad"
        value={draftSize}
        onChangeText={(text) => {
          setDraftSize(text);
          setHasError(false);
        }}
        containerStyle={styles.input}
      />
      <View>
        <Text style={styles.label}>{addProductStrings.contentUnitLabel}</Text>
        <View style={styles.chips}>
          {UNITS.map((candidate) => (
            <PChip
              key={candidate}
              label={contentUnitLabels[candidate]}
              isSelected={draftUnit === candidate}
              onPress={() => {
                setDraftUnit(draftUnit === candidate ? null : candidate);
                setHasError(false);
              }}
            />
          ))}
        </View>
        {hasError && (
          <Text accessibilityRole="alert" style={styles.error}>
            {addProductStrings.contentError}
          </Text>
        )}
      </View>
      <PButton
        accessibilityRole="button"
        title={addProductStrings.sheetDone}
        onPress={handleDone}
      />
      {sizeText !== '' && (
        <PLink
          accessibilityRole="button"
          link={addProductStrings.sheetRemove}
          align="center"
          onPress={() => onDone('', null)}
        />
      )}
    </PBottomSheet>
  );
}

const styles = StyleSheet.create({
  input: {
    marginBottom: 0,
  },
  label: {
    ...textPresets.label,
    marginBottom: spacing.xs,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  error: {
    ...textPresets.caption,
    color: colors.error,
    marginTop: spacing.xs,
  },
});
