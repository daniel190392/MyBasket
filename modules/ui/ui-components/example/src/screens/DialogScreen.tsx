import React, { useState } from 'react';
import { ScrollView } from 'react-native';

import { PButton, PDialog } from '../../../src';

import { ShowcaseSection } from './ShowcaseSection';
import { showcaseStyles as styles } from './showcaseStyles';

type ShownDialog =
  'destructive' | 'confirm' | 'long' | 'offline' | 'server' | 'expired' | null;

const LONG_MESSAGE =
  'Si sigues adelante se perderán todos los cambios que has hecho en esta ' +
  'pantalla, incluidas las cantidades modificadas y los productos marcados ' +
  'para eliminar. Esta acción no se puede deshacer.';

export const DialogScreen = () => {
  const [shown, setShown] = useState<ShownDialog>(null);
  const close = () => setShown(null);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <ShowcaseSection title="Destructive">
        <PButton
          title="Discard changes"
          onPress={() => setShown('destructive')}
        />
      </ShowcaseSection>
      <ShowcaseSection title="Confirm">
        <PButton
          title="Confirm an action"
          onPress={() => setShown('confirm')}
        />
      </ShowcaseSection>
      <ShowcaseSection title="Error with a retry">
        <PButton title="No connection" onPress={() => setShown('offline')} />
        <PButton title="Server error" onPress={() => setShown('server')} />
      </ShowcaseSection>
      <ShowcaseSection title="Notice with one button">
        <PButton title="Session expired" onPress={() => setShown('expired')} />
      </ShowcaseSection>
      <ShowcaseSection title="Long text">
        <PButton title="Long message" onPress={() => setShown('long')} />
      </ShowcaseSection>

      <PDialog
        isVisible={shown === 'destructive'}
        variant="destructive"
        title="¿Descartar los cambios?"
        message="Los cambios sin guardar se perderán."
        safeLabel="Seguir editando"
        onSafePress={close}
        actionLabel="Descartar"
        onActionPress={close}
      />
      <PDialog
        isVisible={shown === 'confirm'}
        variant="confirm"
        title="¿Marcar como consumido?"
        message="El producto saldrá de la despensa."
        safeLabel="Cancelar"
        onSafePress={close}
        actionLabel="Marcar"
        onActionPress={close}
      />
      <PDialog
        isVisible={shown === 'offline'}
        variant="confirm"
        icon="wifiOff"
        title="Sin conexión"
        message="Revisa tu conexión a internet."
        detail="No se pudo guardar el producto. Lo que escribiste sigue aquí."
        safeLabel="Cancelar"
        onSafePress={close}
        actionLabel="Reintentar"
        onActionPress={close}
      />
      <PDialog
        isVisible={shown === 'server'}
        variant="confirm"
        icon="alertTriangle"
        title="Algo ha fallado"
        message="No es culpa tuya. Inténtalo de nuevo en unos minutos."
        safeLabel="Cancelar"
        onSafePress={close}
        actionLabel="Reintentar"
        onActionPress={close}
      />
      <PDialog
        isVisible={shown === 'expired'}
        variant="notify"
        icon="lock"
        title="Tu sesión caducó"
        message="Vuelve a iniciar sesión para continuar."
        actionLabel="Iniciar sesión"
        onActionPress={close}
      />
      <PDialog
        isVisible={shown === 'long'}
        variant="destructive"
        title="¿Descartar todos los cambios de esta pantalla?"
        message={LONG_MESSAGE}
        safeLabel="Seguir editando"
        onSafePress={close}
        actionLabel="Descartar"
        onActionPress={close}
      />
    </ScrollView>
  );
};
