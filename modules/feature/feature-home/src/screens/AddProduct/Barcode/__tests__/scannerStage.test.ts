import { scannerStage } from '../scannerStage';

describe('scannerStage', () => {
  it('scans only with access and a working camera', () => {
    expect(scannerStage('granted', false)).toBe('scanning');
    expect(scannerStage('granted', true)).toBe('failed');
  });

  it('explains the permission before any camera failure', () => {
    expect(scannerStage('requesting', false)).toBe('waiting');
    expect(scannerStage('denied', true)).toBe('denied');
    expect(scannerStage('blocked', false)).toBe('blocked');
  });
});
