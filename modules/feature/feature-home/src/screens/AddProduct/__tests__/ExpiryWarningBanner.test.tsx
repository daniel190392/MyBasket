import React from 'react';
import { render } from '@testing-library/react-native';

import { ExpiryWarningBanner } from '../ExpiryWarningBanner';

describe('ExpiryWarningBanner', () => {
  it('says where an expired product will go and that it can be added', () => {
    const { getByText } = render(<ExpiryWarningBanner warning="expired" />);

    expect(
      getByText(
        'Este producto ya está caducado y se guardará en Caducados. Puedes añadirlo igualmente.'
      )
    ).toBeTruthy();
  });

  it('warns that a product expires today', () => {
    const { getByText } = render(<ExpiryWarningBanner warning="today" />);

    expect(
      getByText('Este producto caduca hoy. Puedes añadirlo igualmente.')
    ).toBeTruthy();
  });

  it('shows nothing without a warning', () => {
    const { toJSON } = render(<ExpiryWarningBanner warning={null} />);

    expect(toJSON()).toBeNull();
  });
});
