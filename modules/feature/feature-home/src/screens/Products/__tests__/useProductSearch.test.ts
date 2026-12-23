import { act, renderHook } from '@testing-library/react-native';

import { useProductSearch } from '../useProductSearch';

const DEBOUNCE_MS = 300;

describe('useProductSearch', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('applies the typed text once the user stops typing', () => {
    const changeFilter = jest.fn();
    const { result } = renderHook(() => useProductSearch('', changeFilter));
    changeFilter.mockClear();

    act(() => result.current.setQuery('leche'));
    expect(changeFilter).not.toHaveBeenCalled();

    act(() => jest.advanceTimersByTime(DEBOUNCE_MS));
    expect(changeFilter).toHaveBeenCalledWith({ query: 'leche' });
  });

  it('applies an emptied field at once', () => {
    const changeFilter = jest.fn();
    const { result } = renderHook(() =>
      useProductSearch('leche', changeFilter)
    );
    changeFilter.mockClear();

    act(() => result.current.setQuery(''));
    act(() => jest.advanceTimersByTime(0));

    expect(changeFilter).toHaveBeenCalledWith({ query: '' });
  });

  it('clears the field and the filter without waiting', () => {
    const changeFilter = jest.fn();
    const { result } = renderHook(() =>
      useProductSearch('leche', changeFilter)
    );
    changeFilter.mockClear();

    act(() => result.current.clearSearch());

    expect(result.current.query).toBe('');
    expect(changeFilter).toHaveBeenCalledWith({ query: '' });
  });

  it('reports the applied term without surrounding spaces', () => {
    const { result } = renderHook(() =>
      useProductSearch('  leche ', jest.fn())
    );

    expect(result.current.searchedTerm).toBe('leche');
  });
});
