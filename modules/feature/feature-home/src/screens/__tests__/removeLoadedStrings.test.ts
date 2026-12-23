import { removeLoadedStrings } from '../strings';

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

describe('the detail of a removal that stopped', () => {
  it('says how many were removed before it stopped', () => {
    expect(removeLoadedStrings.failureDetail(25, 40)).toContain(
      'Se eliminaron 25 de 40'
    );
    expect(removeLoadedStrings.failureDetail(0, 40)).toContain(
      'No se eliminó ningún producto'
    );
  });
});
