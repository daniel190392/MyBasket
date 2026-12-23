import { dialogButtons, dismissAction } from '../dialogButtons';

const onSafePress = jest.fn();
const onActionPress = jest.fn();
const actions = {
  safeLabel: 'Seguir editando',
  onSafePress,
  actionLabel: 'Descartar',
  onActionPress,
};

describe('dialogButtons', () => {
  it('puts the safe action first and the destructive one last when destructive', () => {
    const buttons = dialogButtons({ variant: 'destructive', ...actions });

    expect(buttons.map(({ key, variant }) => [key, variant])).toEqual([
      ['safe', 'primary'],
      ['action', 'destructive'],
    ]);
    expect(buttons.map(({ title }) => title)).toEqual([
      'Seguir editando',
      'Descartar',
    ]);
  });

  it('puts the confirmed action first and the safe one last when confirm', () => {
    const buttons = dialogButtons({ variant: 'confirm', ...actions });

    expect(buttons.map(({ key, variant }) => [key, variant])).toEqual([
      ['action', 'primary'],
      ['safe', 'secondary'],
    ]);
  });

  it.each(['destructive', 'confirm'] as const)(
    'wires each button to its own handler when %s',
    (variant) => {
      const buttons = dialogButtons({ variant, ...actions });

      buttons.find(({ key }) => key === 'safe')?.onPress();
      expect(onSafePress).toHaveBeenCalledTimes(1);
      expect(onActionPress).not.toHaveBeenCalled();

      buttons.find(({ key }) => key === 'action')?.onPress();
      expect(onActionPress).toHaveBeenCalledTimes(1);
      onSafePress.mockClear();
      onActionPress.mockClear();
    }
  );
});

describe('notify variant', () => {
  const notice = {
    variant: 'notify' as const,
    actionLabel: 'Iniciar sesión',
    onActionPress,
  };

  afterEach(() => {
    onSafePress.mockClear();
    onActionPress.mockClear();
  });

  it('has only its action, as the primary button', () => {
    const buttons = dialogButtons(notice);

    expect(
      buttons.map(({ key, variant, title }) => [key, variant, title])
    ).toEqual([['action', 'primary', 'Iniciar sesión']]);
  });

  it('calls nothing when tapping outside or going back', () => {
    dismissAction(notice)();

    expect(onActionPress).not.toHaveBeenCalled();
    expect(onSafePress).not.toHaveBeenCalled();
  });

  it('runs its action only through the button', () => {
    dialogButtons(notice)[0].onPress();

    expect(onActionPress).toHaveBeenCalledTimes(1);
  });
});

describe('dismissAction', () => {
  it.each(['destructive', 'confirm'] as const)(
    'runs the safe action when %s',
    (variant) => {
      dismissAction({ variant, ...actions })();

      expect(onSafePress).toHaveBeenCalledTimes(1);
      expect(onActionPress).not.toHaveBeenCalled();
      onSafePress.mockClear();
    }
  );
});
