import React, { useMemo, useState } from 'react';
import {
  AccessibilityInfo,
  Keyboard,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  PButton,
  PChip,
  PDateField,
  PInput,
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
import { expirationPickerProps } from './expirationPickerProps';
import { ExpiryWarningBanner } from './ExpiryWarningBanner';
import { useAddProductForm } from './useAddProductForm';
import { useScrollToEndOnAppear } from './useScrollToEndOnAppear';

import type { BarcodeScanner } from '../../ports/BarcodeScanner';
import type { DatePicker } from '../../ports/DatePicker';
import type {
  MeasureUnit,
  Packaging,
  ProductCategory,
} from '../../domain/product/product';

type AddProductScreenProps = {
  onProductAdded: () => void;
  // Without one (no camera on this host) the form offers no scan button.
  barcodeScanner?: BarcodeScanner;
  // Without one (no calendar on this host) the date is only typed.
  datePicker?: DatePicker;
};

const CATEGORIES = Object.keys(categoryLabels) as ProductCategory[];
const PACKAGINGS = Object.keys(packagingLabels) as Packaging[];
const CONTENT_UNITS = Object.keys(contentUnitLabels) as MeasureUnit[];
// Keeps the submit button clear of the screen edge when the form scrolls.
const BOTTOM_CLEARANCE = spacing.xxl * 2;

export function AddProductScreen({
  onProductAdded,
  barcodeScanner,
  datePicker,
}: AddProductScreenProps) {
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
  } = useAddProductForm(onProductAdded);
  const [isScanning, setIsScanning] = useState(false);
  // Read once per visit: the form is not open across midnight in practice.
  const latestDate = useMemo(() => latestExpirationDate(new Date()), []);
  // Read again only when the date changes, so the box does not flip by itself.
  const warning = useMemo(
    () => expiryWarning(values.expirationDate, new Date()),
    [values.expirationDate]
  );
  const { scrollRef, onContentSizeChange } = useScrollToEndOnAppear(
    warning !== null
  );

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
    <>
      <ScrollView
        ref={scrollRef}
        onContentSizeChange={onContentSizeChange}
        style={styles.screen}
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

        <Text style={styles.sectionLabel}>
          {addProductStrings.categoryLabel}
        </Text>
        <View style={styles.chips}>
          {CATEGORIES.map((category) => (
            <PChip
              key={category}
              label={categoryLabels[category]}
              isSelected={values.category === category}
              onPress={() => setValue('category', category)}
            />
          ))}
        </View>

        <PInput
          label={addProductStrings.nameLabel}
          accessibilityLabel={addProductStrings.nameAccessibilityLabel}
          placeholder={addProductStrings.namePlaceholder}
          value={values.name}
          onChangeText={(text) => setValue('name', text)}
          onBlur={() => leaveField('name')}
          error={errors.name ? addProductStrings.nameError : undefined}
        />

        <PInput
          label={addProductStrings.countLabel}
          accessibilityLabel={addProductStrings.countAccessibilityLabel}
          placeholder={addProductStrings.countPlaceholder}
          keyboardType="number-pad"
          value={values.countText}
          onChangeText={(text) => setValue('countText', text)}
          onBlur={() => leaveField('count')}
          error={errors.count ? addProductStrings.countError : undefined}
        />

        <Text style={styles.sectionLabel}>
          {addProductStrings.packagingLabel}
        </Text>
        <View style={styles.chips}>
          {PACKAGINGS.map((packaging) => (
            <PChip
              key={packaging}
              label={packagingLabels[packaging].chip}
              isSelected={values.packaging === packaging}
              onPress={() =>
                setValue(
                  'packaging',
                  values.packaging === packaging ? null : packaging
                )
              }
            />
          ))}
        </View>

        <PInput
          label={addProductStrings.contentLabel}
          placeholder={addProductStrings.contentPlaceholder}
          keyboardType="decimal-pad"
          value={values.contentSizeText}
          onChangeText={(text) => setValue('contentSizeText', text)}
          onBlur={() => leaveField('content')}
          error={errors.content ? addProductStrings.contentError : undefined}
        />
        <View style={styles.chips}>
          {CONTENT_UNITS.map((unit) => (
            <PChip
              key={unit}
              label={contentUnitLabels[unit]}
              isSelected={values.contentUnit === unit}
              onPress={() =>
                setValue(
                  'contentUnit',
                  values.contentUnit === unit ? null : unit
                )
              }
            />
          ))}
        </View>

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
        />
        <ExpiryWarningBanner warning={warning} />

        <PButton
          title={addProductStrings.submit}
          isLoading={isSubmitting}
          onPress={submit}
        />
        <Text style={styles.requiredFieldsNote}>
          {addProductStrings.requiredFieldsNote}
        </Text>
      </ScrollView>
      <SubmitErrorDialog
        errorCode={submitErrorCode}
        detail={addProductStrings.submitErrorDetail}
        onRetryPress={submit}
        onCancelPress={dismissSubmitError}
      />
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: BOTTOM_CLEARANCE,
    gap: spacing.lg,
  },
  sectionLabel: {
    ...textPresets.subtitle,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  requiredFieldsNote: {
    ...textPresets.captionSmall,
    textAlign: 'center',
  },
});
