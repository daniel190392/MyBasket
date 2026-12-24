import { renderHook } from '@testing-library/react-native';

import { useFieldPositions } from '../useFieldPositions';

import type { LayoutChangeEvent, ScrollView } from 'react-native';

const layout = (y: number, height: number) =>
  ({ nativeEvent: { layout: { y, height } } }) as LayoutChangeEvent;

function renderPositions() {
  const scrollTo = jest.fn();
  const scrollRef = { current: { scrollTo } as unknown as ScrollView };
  const { result } = renderHook(() => useFieldPositions(scrollRef));
  result.current.onLayout(layout(0, 500));
  return { form: result.current, scrollTo };
}

describe('useFieldPositions', () => {
  it('stays put when the field with the error is whole on screen', () => {
    const { form, scrollTo } = renderPositions();
    form.measureField('name')(layout(100, 80));

    form.showFirstError({ name: true });

    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('scrolls to a field that is only partly on screen', () => {
    const { form, scrollTo } = renderPositions();
    form.measureField('expirationDate')(layout(480, 100));

    form.showFirstError({ expirationDate: true });

    expect(scrollTo).toHaveBeenCalledWith({ y: 96, animated: true });
  });

  it('reveals a field once it has grown', () => {
    const { form, scrollTo } = renderPositions();
    form.measureField('expirationDate')(layout(300, 100));

    form.revealOnResize('expirationDate');
    expect(scrollTo).not.toHaveBeenCalled();
    form.measureField('expirationDate')(layout(300, 260));

    expect(scrollTo).toHaveBeenCalledWith({ y: 76, animated: true });
  });
});
