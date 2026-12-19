import React, { useEffect, useRef, useState } from 'react';
import { ScrollView } from 'react-native';

import { PBanner } from '../../../src';

import { ShowcaseSection } from './ShowcaseSection';
import { showcaseStyles as styles } from './showcaseStyles';

const RETRY_DELAY_MS = 1500;

const LONG_MESSAGE =
  'Sin conexión. Mostrando los últimos datos cargados, que pueden no estar ' +
  'al día. Comprueba tu conexión a internet y vuelve a intentarlo en unos ' +
  'minutos.';

const ignorePress = () => {};

export const BannerScreen = () => {
  const [isRetrying, setIsRetrying] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const retry = () => {
    setIsRetrying(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setIsRetrying(false), RETRY_DELAY_MS);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <ShowcaseSection title="Expired (informative, no action)">
        <PBanner
          variant="danger"
          icon="alertTriangle"
          message="Este producto ya está caducado. Puedes añadirlo igualmente."
        />
      </ShowcaseSection>
      <ShowcaseSection title="Expires today (informative, no action)">
        <PBanner
          variant="warning"
          icon="clock"
          message="Este producto caduca hoy. Puedes añadirlo igualmente."
        />
      </ShowcaseSection>
      <ShowcaseSection title="Error with action, with previous data">
        <PBanner
          variant="warning"
          icon="wifiOff"
          message="Sin conexión. Mostrando los últimos datos cargados."
          actionLabel="Reintentar"
          onActionPress={ignorePress}
        />
      </ShowcaseSection>
      <ShowcaseSection title="Error with action, no data (tap to retry)">
        <PBanner
          variant="danger"
          icon="wifiOff"
          message="Sin conexión. No se pudieron cargar tus productos."
          actionLabel="Reintentar"
          onActionPress={retry}
          isActionLoading={isRetrying}
        />
      </ShowcaseSection>
      <ShowcaseSection title="Action loading">
        <PBanner
          variant="danger"
          icon="alertTriangle"
          message="El servidor no responde. Inténtalo de nuevo en unos minutos."
          actionLabel="Reintentar"
          onActionPress={ignorePress}
          isActionLoading
        />
      </ShowcaseSection>
      <ShowcaseSection title="Invalid session (no action)">
        <PBanner
          variant="warning"
          icon="alertTriangle"
          message="Tu sesión ya no es válida. Cierra sesión y vuelve a entrar."
        />
      </ShowcaseSection>
      <ShowcaseSection title="Long message">
        <PBanner
          variant="warning"
          icon="wifiOff"
          message={LONG_MESSAGE}
          actionLabel="Reintentar"
          onActionPress={ignorePress}
        />
      </ShowcaseSection>
    </ScrollView>
  );
};
