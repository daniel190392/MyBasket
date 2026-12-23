import { useEffect, useState } from 'react';

import { useDebouncedValue } from './useDebouncedValue';

import type { ProductFilter } from '../../domain/actions/productList';

// Waits for the user to stop typing before asking the backend.
const SEARCH_DEBOUNCE_MS = 300;

type ChangeFilter = (changes: Partial<ProductFilter>) => void;

// Keeps the text of the search field and applies it to the filter once the
// user stops typing.
export function useProductSearch(
  appliedQuery: string,
  changeFilter: ChangeFilter
) {
  const [query, setQuery] = useState(appliedQuery);
  // An emptied field applies at once. Waiting would leave the old term as the
  // debounced one, and typing it again in time would not filter.
  const debouncedQuery = useDebouncedValue(
    query,
    query === '' ? 0 : SEARCH_DEBOUNCE_MS
  );

  useEffect(() => {
    changeFilter({ query: debouncedQuery });
  }, [debouncedQuery, changeFilter]);

  // The filter is changed at once: clearing should not wait for the debounce.
  const clearSearch = () => {
    setQuery('');
    changeFilter({ query: '' });
  };

  return {
    query,
    setQuery,
    searchedTerm: appliedQuery.trim(),
    clearSearch,
  };
}
