import React, { useCallback, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { PButton, PToast, spacing } from '../../../src';

import { ShowcaseSection } from './ShowcaseSection';
import { showcaseStyles as styles } from './showcaseStyles';

const ADDED = 'Producto añadido';
const SAVED = 'Cambios guardados';
const LONG =
  'Producto añadido a la despensa, con un texto largo para ver cómo crece ' +
  'el aviso en varias líneas';
const REPEAT_DELAY_MS = 1500;

export const ToastScreen = () => {
  const [toast, setToast] = useState<{ message: string; id: number } | null>(
    null
  );
  const nextId = useRef(0);
  const show = useCallback((message: string) => {
    nextId.current += 1;
    setToast({ message, id: nextId.current });
  }, []);
  const showTwice = () => {
    show(ADDED);
    setTimeout(() => show(ADDED), REPEAT_DELAY_MS);
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <ShowcaseSection title="Product added">
          <PButton title={ADDED} onPress={() => show(ADDED)} />
        </ShowcaseSection>
        <ShowcaseSection title="Changes saved">
          <PButton title={SAVED} onPress={() => show(SAVED)} />
        </ShowcaseSection>
        <ShowcaseSection title="Long text">
          <PButton title="Show long text" onPress={() => show(LONG)} />
        </ShowcaseSection>
        <ShowcaseSection title="Same text twice">
          <PButton title="Show twice" onPress={showTwice} />
        </ShowcaseSection>
      </ScrollView>
      <PToast
        message={toast?.message ?? null}
        messageId={toast?.id}
        onHide={() => setToast(null)}
        style={local.toast}
      />
    </View>
  );
};

const local = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.xxl,
  },
});
