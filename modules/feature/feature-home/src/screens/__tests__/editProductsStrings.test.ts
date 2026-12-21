import { editProductsStrings } from '../strings';

describe('editProductsStrings', () => {
  it('says one pending change in the singular', () => {
    expect(editProductsStrings.pendingChanges(1)).toBe(
      '1 cambio pendiente · Se aplican todos a la vez al guardar'
    );
  });

  it('says several pending changes in the plural', () => {
    expect(editProductsStrings.pendingChanges(3)).toBe(
      '3 cambios pendientes · Se aplican todos a la vez al guardar'
    );
  });
});
