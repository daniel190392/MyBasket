import React from 'react';
import { PBanner } from 'ui-components';

import { homeStrings, listErrorMessage } from '../strings';

import type { ProductErrorCode } from '../../domain/repository/ProductRepositoryError';

type ListErrorBannerProps = {
  code: ProductErrorCode;
  // Whether the list still shows products: the banner warns instead of failing.
  hasProducts: boolean;
  isRetrying: boolean;
  onRetryPress: () => void;
};

export function ListErrorBanner({
  code,
  hasProducts,
  isRetrying,
  onRetryPress,
}: ListErrorBannerProps) {
  const isUnauthorized = code === 'unauthorized';
  return (
    <PBanner
      variant={hasProducts ? 'warning' : 'danger'}
      icon={code === 'offline' ? 'wifiOff' : 'alertTriangle'}
      message={listErrorMessage(code, hasProducts)}
      actionLabel={isUnauthorized ? undefined : homeStrings.retry}
      onActionPress={isUnauthorized ? undefined : onRetryPress}
      isActionLoading={isRetrying}
    />
  );
}
