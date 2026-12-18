import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Keyboard,
  Pressable,
  StyleSheet,
} from 'react-native';

import { colors, iconButtonSize, iconSize, opacity } from '../../theme';
import { PIcon } from '../PIcon';
import { PInput } from '../PInput';
import {
  countDigitsBefore,
  cursorAfterDigits,
  formatDateInput,
  formatIsoDate,
  parseDateText,
} from './dateFormat';

import type { TextInputSelectionChangeEvent, ViewStyle } from 'react-native';
import type { DateFormat } from './dateFormat';

export type { DateFormat } from './dateFormat';

export interface PickerRequest {
  /** The typed date as `YYYY-MM-DD`, or `null` when there is no valid one. */
  initialDate: string | null;
  maxDate?: string;
}

export interface PDateFieldProps {
  label: string;
  format: DateFormat;
  /** What the field shows. */
  value: string;
  /** `date` is `YYYY-MM-DD`, or `null` when the text is not a valid date. */
  onChange: (text: string, date: string | null) => void;
  placeholder: string;
  /** Latest valid day, as `YYYY-MM-DD`, included. */
  maxDate?: string;
  /** Decided by the screen: the field only shows it. */
  error?: string;
  onBlur?: () => void;
  /**
   * Opens the system date picker and resolves with the chosen day as
   * `YYYY-MM-DD`, or `null` if it was cancelled. Without it there is no icon.
   */
  openPicker?: (request: PickerRequest) => Promise<string | null>;
  /** Required when `openPicker` is given. */
  pickerAccessibilityLabel?: string;
  /** Defaults to `label`. */
  inputAccessibilityLabel?: string;
  disabled?: boolean;
  containerStyle?: ViewStyle;
}

// Date text field that writes its own separators and checks the date. It
// knows nothing about expiry and writes no error text: the screen does both.
export function PDateField({
  label,
  format,
  value,
  onChange,
  placeholder,
  maxDate,
  error,
  onBlur,
  openPicker,
  pickerAccessibilityLabel,
  inputAccessibilityLabel,
  disabled = false,
  containerStyle,
}: PDateFieldProps) {
  const lastSelection = useRef({ start: 0, end: 0 });
  // Set only after a reformat that must not send the cursor to the end.
  const [forcedSelection, setForcedSelection] = useState<
    { start: number; end: number } | undefined
  >();
  const isPickerOpen = useRef(false);
  // Pressing the icon closes the keyboard, which is not leaving the field.
  const ignoreNextBlur = useRef(false);
  // Read when the picker answers, to drop an answer nobody can use any more.
  const canReceiveDate = useRef(true);

  useEffect(() => {
    canReceiveDate.current = !disabled;
  }, [disabled]);

  useEffect(
    () => () => {
      canReceiveDate.current = false;
    },
    []
  );

  // The error is announced when it appears, without moving the focus.
  useEffect(() => {
    if (error) AccessibilityInfo.announceForAccessibility(error);
  }, [error]);

  const handleChangeText = (rawText: string) => {
    const text = formatDateInput(rawText, value, format);
    const { start } = lastSelection.current;
    const cursor = Math.min(
      Math.max(start + rawText.length - value.length, 0),
      rawText.length
    );
    if (cursor < rawText.length) {
      const position = cursorAfterDigits(
        text,
        countDigitsBefore(rawText, cursor)
      );
      setForcedSelection({ start: position, end: position });
    }
    onChange(text, parseDateText(text, format, maxDate));
  };

  const handleSelectionChange = (event: TextInputSelectionChangeEvent) => {
    const { selection } = event.nativeEvent;
    lastSelection.current = selection;
    const isForcedOne =
      forcedSelection?.start === selection.start &&
      forcedSelection.end === selection.end;
    if (isForcedOne) setForcedSelection(undefined);
  };

  const handleBlur = () => {
    if (ignoreNextBlur.current) {
      ignoreNextBlur.current = false;
      return;
    }
    onBlur?.();
  };

  const handlePickerPress = async () => {
    if (!openPicker || isPickerOpen.current) return;
    isPickerOpen.current = true;
    ignoreNextBlur.current = true;
    Keyboard.dismiss();
    try {
      const pickedDate = await openPicker({
        initialDate: parseDateText(value, format, maxDate),
        maxDate,
      });
      if (pickedDate === null || !canReceiveDate.current) return;
      const text = formatIsoDate(pickedDate, format);
      onChange(text, parseDateText(text, format, maxDate));
      AccessibilityInfo.announceForAccessibility(text);
    } catch {
      // A picker that cannot open leaves the typed date as it was.
    } finally {
      isPickerOpen.current = false;
      ignoreNextBlur.current = false;
    }
  };

  return (
    <PInput
      label={label}
      value={value}
      onChangeText={handleChangeText}
      onSelectionChange={handleSelectionChange}
      selection={forcedSelection}
      onBlur={handleBlur}
      placeholder={placeholder}
      keyboardType="number-pad"
      error={error}
      disabled={disabled}
      containerStyle={containerStyle}
      accessibilityLabel={inputAccessibilityLabel ?? label}
      rightIcon={
        openPicker && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={pickerAccessibilityLabel}
            accessibilityState={{ disabled }}
            disabled={disabled}
            onPress={handlePickerPress}
            style={({ pressed }) => [
              styles.pickerButton,
              pressed && styles.pickerButtonPressed,
            ]}
          >
            <PIcon
              name="calendar"
              size={iconSize.lg}
              color={disabled ? colors.textDisabled : colors.textSecondary}
            />
          </Pressable>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  pickerButton: {
    width: iconButtonSize,
    height: iconButtonSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerButtonPressed: {
    opacity: opacity.pressed,
  },
});
