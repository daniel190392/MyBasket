import React from 'react';
import {
  PBanner,
  PConnectionError,
  PErrorState,
  connectionErrorCopy,
} from 'ui-components';

import { listErrorStrings } from '../strings';

import type { ProductErrorCode } from '../../domain/repository/ProductRepositoryError';

type ListErrorProps = {
  code: ProductErrorCode;
  // Whether the list still shows products: a banner warns over them; without
  // any, the error takes the place of the list.
  hasProducts: boolean;
  isRetrying: boolean;
  onRetryPress: () => void;
};

// Why the list could not load or refresh, in the container that fits: no
// connection has the identity every screen shares, a server failure says
// "Algo ha fallado" so it does not look like the user's internet.
export function ListError({
  code,
  hasProducts,
  isRetrying,
  onRetryPress,
}: ListErrorProps) {
  if (code === 'unauthorized') {
    // Trying again cannot fix it: no retry.
    return (
      <PBanner
        variant={hasProducts ? 'warning' : 'danger'}
        icon="alertTriangle"
        message={listErrorStrings.unauthorized}
      />
    );
  }
  if (hasProducts) {
    return (
      <PBanner
        variant="warning"
        icon={code === 'offline' ? connectionErrorCopy.icon : 'alertTriangle'}
        message={listErrorStrings.withProducts(code)}
        actionLabel={listErrorStrings.retry}
        onActionPress={onRetryPress}
        isActionLoading={isRetrying}
      />
    );
  }
  if (code === 'offline') {
    return (
      <PConnectionError
        variant="notice"
        onRetryPress={onRetryPress}
        isRetrying={isRetrying}
      />
    );
  }
  return (
    <PErrorState
      icon="alertTriangle"
      title={listErrorStrings.failedTitle}
      message={listErrorStrings.failedMessage}
      actionLabel={listErrorStrings.retry}
      onActionPress={onRetryPress}
      isActionLoading={isRetrying}
    />
  );
}
