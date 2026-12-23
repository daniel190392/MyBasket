import React, { useCallback, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { PButton, PToast, spacing } from '../../../src';
import type { IconName } from '../../../src/components/iconShapes';

import { ShowcaseSection } from './ShowcaseSection';
import { showcaseStyles as styles } from './showcaseStyles';

const ADDED = 'Producto añadido';
const SAVED = 'Cambios guardados';
const GONE = 'Este producto ya no está. Hemos actualizado la lista.';
const FAVORITES_LIMIT =
  'Ya tienes 50 favoritos. Quita alguno para añadir otro.';
const LONG =
  'Producto añadido a la despensa, con un texto largo para ver cómo crece ' +
  'el aviso en varias líneas';
const REPEAT_DELAY_MS = 1500;

type ShownToast = {
  message: string;
  id: number;
  /** Present when it is an informative toast; `icon` is optional. */
  info?: { icon?: IconName };
};

export const ToastScreen = () => {
  const [toast, setToast] = useState<ShownToast | null>(null);
  const nextId = useRef(0);
  const show = useCallback((message: string, info?: ShownToast['info']) => {
    nextId.current += 1;
    setToast({ message, id: nextId.current, info });
  }, []);
  const toastProps = {
    message: toast?.message ?? null,
    messageId: toast?.id,
    onHide: () => setToast(null),
    style: local.toast,
  };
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
        <ShowcaseSection title="Info">
          <PButton title="Product is gone" onPress={() => show(GONE, {})} />
          <PButton
            title="Favorites limit"
            onPress={() => show(FAVORITES_LIMIT, { icon: 'star' })}
          />
        </ShowcaseSection>
        <ShowcaseSection title="Long text">
          <PButton title="Show long text" onPress={() => show(LONG)} />
        </ShowcaseSection>
        <ShowcaseSection title="Same text twice">
          <PButton title="Show twice" onPress={showTwice} />
        </ShowcaseSection>
      </ScrollView>
      {toast?.info ? (
        <PToast variant="info" icon={toast.info.icon} {...toastProps} />
      ) : (
        <PToast {...toastProps} />
      )}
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
