import { renderHook } from '@testing-library/react-native';

import { useScrollToEndOnAppear } from '../useScrollToEndOnAppear';

function renderScrolling(initiallyVisible: boolean) {
  const scrollToEnd = jest.fn();
  const rendered = renderHook<
    ReturnType<typeof useScrollToEndOnAppear>,
    { isVisible: boolean }
  >(({ isVisible }) => useScrollToEndOnAppear(isVisible), {
    initialProps: { isVisible: initiallyVisible },
  });
  // A real ScrollView would be attached by the ref prop.
  (rendered.result.current.scrollRef as { current: unknown }).current = {
    scrollToEnd,
  };
  return { ...rendered, scrollToEnd };
}

describe('useScrollToEndOnAppear', () => {
  it('scrolls once the content has grown after the box appears', () => {
    const { result, rerender, scrollToEnd } = renderScrolling(false);

    rerender({ isVisible: true });
    expect(scrollToEnd).not.toHaveBeenCalled();

    result.current.onContentSizeChange();
    expect(scrollToEnd).toHaveBeenCalledTimes(1);

    result.current.onContentSizeChange();
    expect(scrollToEnd).toHaveBeenCalledTimes(1);
  });

  it('does nothing when the content changes with no box appearing', () => {
    const { result, scrollToEnd } = renderScrolling(false);

    result.current.onContentSizeChange();

    expect(scrollToEnd).not.toHaveBeenCalled();
  });

  it('does not scroll again while the box only changes its text', () => {
    const { result, rerender, scrollToEnd } = renderScrolling(false);
    rerender({ isVisible: true });
    result.current.onContentSizeChange();

    rerender({ isVisible: true });
    result.current.onContentSizeChange();

    expect(scrollToEnd).toHaveBeenCalledTimes(1);
  });
});
