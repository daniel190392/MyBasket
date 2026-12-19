import { shouldAnnounce } from '../shouldAnnounce';

const idle = (message: string) => ({ message, isActionLoading: false });
const loading = (message: string) => ({ message, isActionLoading: true });

describe('shouldAnnounce', () => {
  it('announces when the banner appears', () => {
    expect(shouldAnnounce(null, idle('Sin conexión'))).toBe(true);
  });

  it('does not announce again while the message is the same', () => {
    expect(shouldAnnounce(idle('Sin conexión'), idle('Sin conexión'))).toBe(
      false
    );
  });

  it('announces when the message changes', () => {
    expect(
      shouldAnnounce(idle('Sin conexión'), idle('El servidor no responde'))
    ).toBe(true);
  });

  it('does not announce when a retry starts', () => {
    expect(shouldAnnounce(idle('Sin conexión'), loading('Sin conexión'))).toBe(
      false
    );
  });

  it('announces when a retry ends with the same message', () => {
    expect(shouldAnnounce(loading('Sin conexión'), idle('Sin conexión'))).toBe(
      true
    );
  });
});
