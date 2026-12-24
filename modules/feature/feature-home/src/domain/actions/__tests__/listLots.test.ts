import { listLots } from '../listLots';
import { buildProduct } from '../../product/__tests__/fixtures';

import type { ProductRepository } from '../../repository/ProductRepository';

const CODE = '08410000000020';

describe('listLots', () => {
  it('reads every page and keeps the items of the code, closest first', async () => {
    const list = jest
      .fn()
      .mockResolvedValueOnce({
        nextCursor: 'two',
        products: [
          buildProduct({
            id: 'later',
            barcode: CODE,
            expirationDate: '2027-05-01',
          }),
          buildProduct({ id: 'other' }),
        ],
      })
      .mockResolvedValueOnce({
        nextCursor: null,
        products: [
          buildProduct({
            id: 'sooner',
            barcode: CODE,
            expirationDate: '2027-01-01',
          }),
          buildProduct({
            id: 'empty',
            barcode: CODE,
            quantity: { count: 0 },
          }),
        ],
      });

    const lots = await listLots({ list } as unknown as ProductRepository, CODE);

    expect(lots.map(({ id }) => id)).toEqual(['sooner', 'later']);
    expect(list.mock.calls).toEqual([[{}], [{ cursor: 'two' }]]);
  });
});
