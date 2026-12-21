import { removeLoadedErrorMessage, removeLoadedStrings } from '../strings';

describe('the confirmation of removing the products on screen', () => {
  it('gives the exact count and that it cannot be undone', () => {
    expect(removeLoadedStrings.confirmMessage(25, false)).toBe(
      'Se eliminarán los 25 productos caducados de la lista. No se puede deshacer.'
    );
  });

  it('uses the singular for one product', () => {
    expect(removeLoadedStrings.confirmMessage(1, false)).toContain(
      'Se eliminará el producto caducado'
    );
    expect(removeLoadedStrings.removed(1, false)).toBe('Producto eliminado');
  });

  it('warns that unloaded expired products are not removed', () => {
    const message = removeLoadedStrings.confirmMessage(20, true);

    expect(message).toContain('cargados en la lista');
    expect(message).toContain('y no se eliminarán');
    expect(removeLoadedStrings.removed(20, true)).toBe(
      '20 productos eliminados. Quedan más caducados.'
    );
  });
});

describe('the failure of removing the products on screen', () => {
  it('says how many were removed before it stopped', () => {
    expect(removeLoadedErrorMessage('offline', 25, 40)).toContain(
      'Se eliminaron 25 de 40.'
    );
    expect(removeLoadedErrorMessage('offline', 0, 40)).toContain(
      'No se eliminó ningún producto.'
    );
  });

  it('asks to wait when the server fails', () => {
    expect(removeLoadedErrorMessage('server', 0, 5, 10)).toContain(
      'Podrás reintentar en unos 10 segundos'
    );
  });

  it('says when the server wait is over', () => {
    expect(removeLoadedErrorMessage('server', 25, 40, null)).toContain(
      'Ya puedes volver a intentarlo'
    );
  });

  it('does not offer a retry when the session is not valid', () => {
    expect(removeLoadedErrorMessage('unauthorized', 0, 5)).toContain(
      'Cierra sesión'
    );
  });
});
