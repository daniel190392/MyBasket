import React, { useState } from 'react';
import { ScrollView } from 'react-native';

import { PBottomSheet, PInput, POptionList, PSelectField } from '../../../src';

import { ShowcaseSection } from './ShowcaseSection';
import { showcaseStyles as styles } from './showcaseStyles';

const OPTIONS = [
  { value: 'food', label: 'Alimentos', icon: 'apple' },
  { value: 'drinks', label: 'Bebidas', icon: 'cupSoda' },
  { value: 'other', label: 'Otros', icon: 'shapes' },
] as const;

const LONG_VALUE = 'A very long value that has to wrap onto a second line';

const noop = () => undefined;

// Enough rows for the panel to scroll.
const MANY_OPTIONS = Array.from({ length: 20 }, (_, index) => ({
  value: String(index),
  label: `Option ${index + 1}`,
}));

// `PSelectField` opening a `PBottomSheet` with a `POptionList`.
export const SelectionScreen = () => {
  const [value, setValue] =
    useState<(typeof OPTIONS)[number]['value']>('other');
  const [isOpen, setIsOpen] = useState(false);
  const [extra, setExtra] = useState<'form' | 'long' | null>(null);
  const [text, setText] = useState('');
  const selected = OPTIONS.find((option) => option.value === value);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <ShowcaseSection title="With icon">
        <PSelectField
          label="Category"
          value={selected?.label ?? ''}
          icon={selected?.icon}
          onPress={() => setIsOpen(true)}
        />
      </ShowcaseSection>
      <ShowcaseSection title="Without icon, long value">
        <PSelectField label="Label" value={LONG_VALUE} onPress={noop} />
      </ShowcaseSection>
      <ShowcaseSection title="Disabled">
        <PSelectField label="Label" value="Value" isDisabled onPress={noop} />
      </ShowcaseSection>
      <ShowcaseSection title="Options without selection">
        <POptionList options={OPTIONS} selectedValue={null} onSelect={noop} />
      </ShowcaseSection>
      <ShowcaseSection title="Sheet with a field, and with scroll">
        <PSelectField
          label="Form"
          value={text}
          onPress={() => setExtra('form')}
        />
        <PSelectField
          label="Long list"
          value=""
          onPress={() => setExtra('long')}
        />
      </ShowcaseSection>
      <PBottomSheet
        isVisible={extra === 'form'}
        title="Form"
        closeLabel="Cancel"
        onClose={() => setExtra(null)}
      >
        <PInput label="Value" value={text} onChangeText={setText} />
      </PBottomSheet>
      <PBottomSheet
        isVisible={extra === 'long'}
        title="Long list"
        closeLabel="Cancel"
        onClose={() => setExtra(null)}
      >
        <POptionList
          options={MANY_OPTIONS}
          selectedValue={null}
          onSelect={() => setExtra(null)}
        />
      </PBottomSheet>
      <PBottomSheet
        isVisible={isOpen}
        title="Category"
        closeLabel="Cancel"
        onClose={() => setIsOpen(false)}
      >
        <POptionList
          options={OPTIONS}
          selectedValue={value}
          onSelect={(next) => {
            setValue(next);
            setIsOpen(false);
          }}
        />
      </PBottomSheet>
    </ScrollView>
  );
};
