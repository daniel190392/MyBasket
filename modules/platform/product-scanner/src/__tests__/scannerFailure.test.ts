import { isBlockingScannerError } from '../scannerFailure';

describe('isBlockingScannerError', () => {
  it('does not block on a frame that could not be analysed', () => {
    // It can arrive on every frame while the camera keeps working.
    expect(isBlockingScannerError('analysis-failed')).toBe(false);
  });

  it.each(['camera-failed', 'a-code-from-the-future'])(
    'blocks on %s',
    (code) => {
      expect(isBlockingScannerError(code)).toBe(true);
    }
  );
});
