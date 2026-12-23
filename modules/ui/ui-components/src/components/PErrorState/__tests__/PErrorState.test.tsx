import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

import { PErrorState } from '../PErrorState';

const props = {
  icon: 'alertTriangle',
  title: 'Algo ha fallado',
  message: 'Inténtalo en unos minutos.',
  actionLabel: 'Reintentar',
} as const;

describe('PErrorState', () => {
  it('shows the title, the message and the action', () => {
    const { getByText } = render(
      <PErrorState {...props} onActionPress={jest.fn()} />
    );

    expect(getByText(props.title)).toBeTruthy();
    expect(getByText(props.message)).toBeTruthy();
    expect(getByText(props.actionLabel)).toBeTruthy();
  });

  // The container is not an accessibility element on its own: that would
  // group the button into it, so the role is looked up by property.
  it('is announced as an alert', () => {
    const { UNSAFE_getByProps } = render(
      <PErrorState {...props} onActionPress={jest.fn()} />
    );

    expect(UNSAFE_getByProps({ accessibilityRole: 'alert' })).toBeTruthy();
  });

  it('runs the action when it is pressed', () => {
    const onActionPress = jest.fn();
    const { getByText } = render(
      <PErrorState {...props} onActionPress={onActionPress} />
    );

    fireEvent.press(getByText(props.actionLabel));

    expect(onActionPress).toHaveBeenCalledTimes(1);
  });
});
