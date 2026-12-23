import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { PButton, PConnectionError, PErrorState } from '../../../src';

import { ShowcaseSection } from './ShowcaseSection';
import { showcaseStyles as styles } from './showcaseStyles';

const LONG_DETAIL =
  'No se pudieron cargar tus productos y los de tu hogar, incluidos los que ' +
  'caducan esta semana. Vuelve a intentarlo cuando tengas cobertura.';

const NOTICE_HEIGHT = 380;

const localStyles = StyleSheet.create({
  notice: { height: NOTICE_HEIGHT },
});

export const ErrorStateScreen = () => {
  const [isRetrying, setIsRetrying] = useState(false);
  const [isDialogVisible, setIsDialogVisible] = useState(false);
  const closeDialog = () => setIsDialogVisible(false);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <ShowcaseSection title="PConnectionError notice">
        <View style={localStyles.notice}>
          <PConnectionError
            variant="notice"
            detail="No se pudo cargar tu despensa."
            onRetryPress={() => undefined}
          />
        </View>
      </ShowcaseSection>
      <ShowcaseSection title="Retry in progress">
        <View style={localStyles.notice}>
          <PConnectionError
            variant="notice"
            isRetrying={isRetrying}
            onRetryPress={() => setIsRetrying(true)}
          />
        </View>
        <PButton
          title="Stop the retry"
          variant="secondary"
          onPress={() => setIsRetrying(false)}
        />
      </ShowcaseSection>
      <ShowcaseSection title="Long detail">
        <View style={localStyles.notice}>
          <PConnectionError
            variant="notice"
            detail={LONG_DETAIL}
            onRetryPress={() => undefined}
          />
        </View>
      </ShowcaseSection>
      <ShowcaseSection title="Server error (PErrorState)">
        <View style={localStyles.notice}>
          <PErrorState
            icon="alertTriangle"
            title="Algo ha fallado"
            message="No es culpa tuya. No se pudo cargar tu despensa; inténtalo en unos minutos."
            actionLabel="Reintentar"
            onActionPress={() => undefined}
          />
        </View>
      </ShowcaseSection>
      <ShowcaseSection title="PConnectionError dialog">
        <PButton
          title="Open the dialog"
          onPress={() => setIsDialogVisible(true)}
        />
      </ShowcaseSection>

      <PConnectionError
        variant="dialog"
        isVisible={isDialogVisible}
        detail="No se pudo guardar el producto. Lo que escribiste sigue aquí."
        onRetryPress={closeDialog}
        onCancelPress={closeDialog}
      />
    </ScrollView>
  );
};
