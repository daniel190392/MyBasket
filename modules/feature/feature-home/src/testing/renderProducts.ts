import { renderHook } from '@testing-library/react-native';
import { createElement } from 'react';

import { ProductsProvider, useProducts } from '../state/ProductsProvider';

import type { RenderHookResult } from '@testing-library/react-native';
import type { ProductRepository } from '../domain/repository/ProductRepository';
import type { ReactNode } from 'react';

// Renders the products state the way the screens read it: through the
// provider and `useProducts`, so the tests do not depend on how the state is
// split inside.
export function renderProducts(
  repository: ProductRepository
): RenderHookResult<ReturnType<typeof useProducts>, unknown> {
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(ProductsProvider, { repository, children });
  return renderHook(() => useProducts(), { wrapper });
}

export function repositoryError(code?: string): Error {
  return Object.assign(new Error('failed'), code ? { code } : {});
}
