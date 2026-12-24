import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Keyboard,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text,
  View,
  findNodeHandle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  PButton,
  PDateField,
  PInput,
  PSelectField,
  borderWidth,
  colors,
  spacing,
  textPresets,
} from 'ui-components';

import { SubmitErrorDialog } from '../../components/SubmitErrorDialog';
import {
  expiryWarning,
  latestExpirationDate,
} from '../../domain/product/expiration';
import { BarcodeField } from './Barcode/BarcodeField';
import { BarcodeScannerModal } from './Barcode/BarcodeScannerModal';
import {
  addProductStrings,
  categoryLabels,
  contentUnitLabels,
  packagingLabels,
} from '../strings';
import { barcodeStrings } from './Barcode/strings';
import { categoryIcons } from './categoryIcons';
import { ContentSheet } from './ContentSheet';
import { DetailRow, DetailsTable } from './DetailsTable';
import { expirationPickerProps } from './expirationPickerProps';
import { ExpiryWarningBanner } from './ExpiryWarningBanner';
import { CategorySheet, PackagingSheet } from './OptionSheets';
import { useAddProductForm } from './useAddProductForm';
import { useFieldPositions } from './useFieldPositions';
import { useKeyboardRoom } from './useKeyboardRoom';

import type { BarcodeScanner } from '../../ports/BarcodeScanner';
import type { DatePicker } from '../../ports/DatePicker';

type AddProductScreenProps = {
  onProductAdded: () => void;
  // Without one (no camera on this host) the form offers no scan button.
  barcodeScanner?: BarcodeScanner;
  // Without one (no calendar on this host) the date is only typed.
  datePicker?: DatePicker;
};

type Sheet = 'category' | 'packaging' | 'content';

export function AddProductScreen({
  onProductAdded,
  barcodeScanner,
  datePicker,
}: AddProductScreenProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [openSheet, setOpenSheet] = useState<Sheet | null>(null);
  // Read once per visit: the form is not open across midnight in practice.
  const latestDate = useMemo(() => latestExpirationDate(new Date()), []);
  const openers = {
    category: useRef<View>(null),
    packaging: useRef<View>(null),
    content: useRef<View>(null),
  };
  const scrollRef = useRef<ScrollView>(null);
  const { measureField, onScroll, onLayout, showFirstError, revealOnResize } =
    useFieldPositions(scrollRef);
  const {
    values,
    errors,
    isSubmitting,
    submitErrorCode,
    dismissSubmitError,
    setValue,
    setExpiration,
    leaveField,
    submit,
  } = useAddProductForm(onProductAdded, showFirstError);
  // Read again only when the date changes, so the box does not flip by itself.
  const warning = useMemo(
    () => expiryWarning(values.expirationDate, new Date()),
    [values.expirationDate]
  );
  // The warning grows under the date, where the keyboard would cover it.
  const hasWarning = warning !== null;
  useEffect(() => {
    if (hasWarning) revealOnResize('expirationDate');
  }, [hasWarning, revealOnResize]);

  const { screenRef, measureTop, keyboardProps } = useKeyboardRoom();

  const showSheet = (sheet: Sheet) => {
    Keyboard.dismiss();
    setOpenSheet(sheet);
  };
  // The screen reader goes back to what opened the panel, which by then reads
  // the new value. Not before the panel is gone: its window keeps the focus.
  const closedSheet = useRef<Sheet | null>(null);
  const closeSheet = () => {
    closedSheet.current = openSheet;
    setOpenSheet(null);
  };
  const focusOpener = () => {
    const sheet = closedSheet.current;
    closedSheet.current = null;
    const node = sheet && findNodeHandle(openers[sheet].current);
    if (node) AccessibilityInfo.setAccessibilityFocus(node);
  };

  const handleScanPress = () => {
    Keyboard.dismiss();
    setIsScanning(true);
  };

  const handleBarcodeScanned = (barcode: string) => {
    setValue('barcode', barcode);
    setIsScanning(false);
    AccessibilityInfo.announceForAccessibility(barcodeStrings.scanned);
  };

  return (
    <View ref={screenRef} onLayout={measureTop} style={styles.screen}>
      <KeyboardAvoidingView {...keyboardProps} style={styles.avoiding}>
        <ScrollView
          ref={scrollRef}
          onScroll={onScroll}
          onLayout={onLayout}
          scrollEventThrottle={16}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {barcodeScanner && (
            <BarcodeField
              barcode={values.barcode}
              onScanPress={handleScanPress}
              onRemovePress={() => setValue('barcode', null)}
            />
          )}
          {barcodeScanner && isScanning && (
            <BarcodeScannerModal
              scanner={barcodeScanner}
              onBarcodeScanned={handleBarcodeScanned}
              onCancel={() => setIsScanning(false)}
            />
          )}

          <Text style={styles.requiredFieldsNote}>
            {addProductStrings.requiredFieldsNote}
          </Text>

          <View onLayout={measureField('name')}>
            <PInput
              label={addProductStrings.nameLabel}
              accessibilityLabel={addProductStrings.nameAccessibilityLabel}
              placeholder={addProductStrings.namePlaceholder}
              value={values.name}
              onChangeText={(text) => setValue('name', text)}
              onBlur={() => leaveField('name')}
              error={errors.name ? addProductStrings.nameError : undefined}
              containerStyle={styles.field}
            />
          </View>

          <View onLayout={measureField('count')}>
            <PInput
              label={addProductStrings.countLabel}
              accessibilityLabel={addProductStrings.countAccessibilityLabel}
              placeholder={addProductStrings.countPlaceholder}
              keyboardType="number-pad"
              value={values.countText}
              onChangeText={(text) => setValue('countText', text)}
              onBlur={() => leaveField('count')}
              error={errors.count ? addProductStrings.countError : undefined}
              containerStyle={styles.field}
            />
          </View>

          <View onLayout={measureField('expirationDate')} style={styles.date}>
            <PDateField
              label={addProductStrings.expirationLabel}
              inputAccessibilityLabel={
                addProductStrings.expirationAccessibilityLabel
              }
              format="DD/MM/YYYY"
              placeholder={addProductStrings.expirationPlaceholder}
              maxDate={latestDate}
              value={values.expirationText}
              onChange={setExpiration}
              onBlur={() => leaveField('expirationDate')}
              {...expirationPickerProps(datePicker)}
              error={
                errors.expirationDate
                  ? addProductStrings.expirationError
                  : undefined
              }
              containerStyle={styles.field}
            />
            <ExpiryWarningBanner warning={warning} />
          </View>

          <PSelectField
            ref={openers.category}
            label={addProductStrings.categoryLabel}
            accessibilityLabel={addProductStrings.categoryAccessibilityLabel(
              categoryLabels[values.category]
            )}
            value={categoryLabels[values.category]}
            icon={categoryIcons[values.category]}
            onPress={() => showSheet('category')}
          />

          <View onLayout={measureField('content')}>
            <DetailsTable>
              <DetailRow
                ref={openers.packaging}
                isFirst
                label={addProductStrings.packagingLabel}
                value={
                  values.packaging && packagingLabels[values.packaging].chip
                }
                onPress={() => showSheet('packaging')}
              />
              <DetailRow
                ref={openers.content}
                label={addProductStrings.contentRowLabel}
                value={
                  values.contentUnit &&
                  `${values.contentSizeText.replace('.', ',')} ${contentUnitLabels[values.contentUnit]}`
                }
                onPress={() => showSheet('content')}
              />
            </DetailsTable>
          </View>
        </ScrollView>

        <SafeAreaView edges={['bottom']} style={styles.submitBar}>
          <PButton
            title={addProductStrings.submit}
            isLoading={isSubmitting}
            onPress={submit}
          />
        </SafeAreaView>

        <CategorySheet
          isVisible={openSheet === 'category'}
          category={values.category}
          onSelect={(category) => {
            setValue('category', category);
            closeSheet();
          }}
          onClose={closeSheet}
          onClosed={focusOpener}
        />
        <PackagingSheet
          isVisible={openSheet === 'packaging'}
          packaging={values.packaging}
          onSelect={(packaging) => {
            setValue('packaging', packaging);
            closeSheet();
          }}
          onClose={closeSheet}
          onClosed={focusOpener}
        />
        <ContentSheet
          isVisible={openSheet === 'content'}
          sizeText={values.contentSizeText}
          unit={values.contentUnit}
          onDone={(sizeText, unit) => {
            setValue('contentSizeText', sizeText);
            setValue('contentUnit', unit);
            closeSheet();
          }}
          onClose={closeSheet}
          onClosed={focusOpener}
        />
        <SubmitErrorDialog
          errorCode={submitErrorCode}
          detail={addProductStrings.submitErrorDetail}
          onRetryPress={submit}
          onCancelPress={dismissSubmitError}
        />
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  avoiding: {
    flex: 1,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  // The gap of the form separates the fields.
  field: {
    marginBottom: 0,
  },
  date: {
    gap: spacing.sm,
  },
  submitBar: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderTopWidth: borderWidth.thin,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  requiredFieldsNote: {
    ...textPresets.captionSmall,
  },
});
