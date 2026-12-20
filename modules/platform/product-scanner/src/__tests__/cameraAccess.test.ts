import { toCameraAccess } from '../cameraAccess';

describe('toCameraAccess', () => {
  it('grants access when the system granted the permission', () => {
    expect(toCameraAccess('granted')).toBe('granted');
  });

  it('blocks when the system will not ask again', () => {
    expect(toCameraAccess('never_ask_again')).toBe('blocked');
  });

  it('keeps asking possible when the user only denied it', () => {
    expect(toCameraAccess('denied')).toBe('denied');
  });

  it('treats an unknown result as denied', () => {
    expect(toCameraAccess('something-new')).toBe('denied');
  });
});
