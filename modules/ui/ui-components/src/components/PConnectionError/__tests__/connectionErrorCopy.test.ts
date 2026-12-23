import { connectionErrorCopy } from '../connectionErrorCopy';

describe('connectionErrorCopy', () => {
  it('keeps the identity the user learns to recognize', () => {
    expect(connectionErrorCopy).toEqual({
      title: 'Sin conexión',
      message: 'Revisa tu conexión a internet.',
      icon: 'wifiOff',
    });
  });
});
