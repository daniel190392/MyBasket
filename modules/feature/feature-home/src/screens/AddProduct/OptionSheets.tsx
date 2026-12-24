import React from 'react';
import { PBottomSheet, PLink, POptionList } from 'ui-components';

import { addProductStrings, categoryLabels, packagingLabels } from '../strings';
import { categoryIcons } from './categoryIcons';

import type { Packaging, ProductCategory } from '../../domain/product/product';

const CATEGORY_OPTIONS = (Object.keys(categoryLabels) as ProductCategory[]).map(
  (value) => ({
    value,
    label: categoryLabels[value],
    icon: categoryIcons[value],
  })
);
const PACKAGING_OPTIONS = (Object.keys(packagingLabels) as Packaging[]).map(
  (value) => ({ value, label: packagingLabels[value].chip })
);

type CategorySheetProps = {
  isVisible: boolean;
  category: ProductCategory;
  onSelect: (category: ProductCategory) => void;
  onClose: () => void;
  onClosed: () => void;
};

export function CategorySheet({
  isVisible,
  category,
  onSelect,
  onClose,
  onClosed,
}: CategorySheetProps) {
  return (
    <PBottomSheet
      isVisible={isVisible}
      title={addProductStrings.categoryTitle}
      closeLabel={addProductStrings.sheetCancel}
      onClose={onClose}
      onClosed={onClosed}
    >
      <POptionList
        options={CATEGORY_OPTIONS}
        selectedValue={category}
        onSelect={onSelect}
      />
    </PBottomSheet>
  );
}

type PackagingSheetProps = {
  isVisible: boolean;
  packaging: Packaging | null;
  onSelect: (packaging: Packaging | null) => void;
  onClose: () => void;
  onClosed: () => void;
};

export function PackagingSheet({
  isVisible,
  packaging,
  onSelect,
  onClose,
  onClosed,
}: PackagingSheetProps) {
  return (
    <PBottomSheet
      isVisible={isVisible}
      title={addProductStrings.packagingLabel}
      closeLabel={addProductStrings.sheetCancel}
      onClose={onClose}
      onClosed={onClosed}
    >
      <POptionList
        options={PACKAGING_OPTIONS}
        selectedValue={packaging}
        onSelect={onSelect}
      />
      {packaging !== null && (
        <PLink
          accessibilityRole="button"
          link={addProductStrings.sheetRemove}
          align="center"
          onPress={() => onSelect(null)}
        />
      )}
    </PBottomSheet>
  );
}
