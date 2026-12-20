import React from 'react';
import { render } from '@testing-library/react-native';

import { ListSkeleton } from '../ListSkeleton';

describe('ListSkeleton', () => {
  it('is announced once as a loading indicator', () => {
    const { getByLabelText, getByRole } = render(<ListSkeleton />);

    expect(getByLabelText('Cargando productos')).toBeTruthy();
    expect(getByRole('progressbar')).toBeTruthy();
  });
});
