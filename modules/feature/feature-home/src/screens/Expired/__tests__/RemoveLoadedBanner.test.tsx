import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

import { RemoveLoadedBanner } from '../RemoveLoadedNotices';

import type { useRemoveLoadedExpired } from '../useRemoveLoadedExpired';

type Removal = ReturnType<typeof useRemoveLoadedExpired>;

function buildRemoval(overrides: Partial<Removal>): Removal {
  return {
    phase: { step: 'idle' },
    failure: { code: 'server', removed: 25, total: 40 },
    toast: null,
    isBusy: false,
    isCoolingDown: false,
    retryAfterSeconds: null,
    canStart: true,
    ask: jest.fn(),
    cancel: jest.fn(),
    confirm: jest.fn(),
    hideToast: jest.fn(),
    ...overrides,
  };
}

describe('RemoveLoadedBanner after a server failure', () => {
  it('says how long to wait and offers no retry yet', () => {
    const { getByText, queryByLabelText } = render(
      <RemoveLoadedBanner
        removal={buildRemoval({
          isCoolingDown: true,
          retryAfterSeconds: 10,
          canStart: false,
        })}
      />
    );

    expect(getByText(/Podrás reintentar en unos 10 segundos/)).toBeTruthy();
    expect(queryByLabelText('Reintentar')).toBeNull();
  });

  it('says the wait is over and offers the retry', () => {
    const ask = jest.fn();
    const { getByText, getByLabelText } = render(
      <RemoveLoadedBanner removal={buildRemoval({ ask })} />
    );

    expect(getByText(/Ya puedes volver a intentarlo/)).toBeTruthy();
    fireEvent.press(getByLabelText('Reintentar'));

    expect(ask).toHaveBeenCalledTimes(1);
  });

  it('offers no retry for a failure that is not the server', () => {
    const { queryByLabelText } = render(
      <RemoveLoadedBanner
        removal={buildRemoval({
          failure: { code: 'offline', removed: 0, total: 40 },
        })}
      />
    );

    expect(queryByLabelText('Reintentar')).toBeNull();
  });
});
