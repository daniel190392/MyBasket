import React from 'react';
import { PBanner } from 'ui-components';

import { addProductStrings } from '../strings';

import type { ExpiryWarning } from '../../domain/product/expiration';

type ExpiryWarningBannerProps = {
  warning: ExpiryWarning | null;
};

// Informs, never blocks: no action and no way to close it. The icon differs
// per case so the meaning does not rest on the color alone.
export function ExpiryWarningBanner({ warning }: ExpiryWarningBannerProps) {
  if (warning === 'expired') {
    return (
      <PBanner
        variant="danger"
        icon="alertTriangle"
        message={addProductStrings.expiredWarning}
      />
    );
  }
  if (warning === 'today') {
    return (
      <PBanner
        variant="warning"
        icon="clock"
        message={addProductStrings.todayWarning}
      />
    );
  }
  return null;
}
