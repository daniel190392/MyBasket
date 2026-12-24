import { ApiError } from 'api-client';

import { createApiProductRepository } from '../apiProductRepository';

import type { ApiClient } from 'api-client';

const errorWithCode = (code: string) => expect.objectContaining({ code });

const createApiClientReturning = (response: unknown) => {
  const request = jest.fn().mockResolvedValue(response);
  return { apiClient: { request } as ApiClient, request };
};

describe('createApiProductRepository', () => {
  it('lists the products and the next cursor of the backend response', async () => {
    const { apiClient, request } = createApiClientReturning({
      nextCursor: 'next-page',
      products: [
        {
          productId: 'a1',
          name: 'Milk',
          quantity: 2,
          packaging: 'bottle',
          size: 1,
          sizeUnit: 'L',
          category: 'dairy',
          expirationDate: '2026-12-01',
        },
      ],
    });

    const page = await createApiProductRepository(apiClient).list();

    expect(request).toHaveBeenCalledWith('/products');
    expect(page.nextCursor).toBe('next-page');
    expect(page.products).toEqual([
      {
        id: 'a1',
        name: 'Milk',
        category: 'dairy',
        quantity: {
          count: 2,
          packaging: 'bottle',
          content: { size: 1, unit: 'l' },
        },
        expirationDate: '2026-12-01',
      },
    ]);
  });

  it('lists nothing for an empty inventory', async () => {
    const { apiClient } = createApiClientReturning({
      products: [],
      nextCursor: null,
    });

    expect(await createApiProductRepository(apiClient).list()).toEqual({
      products: [],
      nextCursor: null,
    });
  });

  it('sends the cursor, the query and the category, encoded', async () => {
    const { apiClient, request } = createApiClientReturning({
      products: [],
      nextCursor: null,
    });

    await createApiProductRepository(apiClient).list({
      cursor: 'a+b/c=',
      query: 'limón & sal',
      category: 'dairy',
    });

    expect(request).toHaveBeenCalledWith(
      '/products?cursor=a%2Bb%2Fc%3D&q=lim%C3%B3n%20%26%20sal&category=dairy'
    );
  });

  it('sends the scope together with the day on the device', async () => {
    const { apiClient, request } = createApiClientReturning({
      products: [],
      nextCursor: null,
    });

    await createApiProductRepository(apiClient).list({
      scope: { kind: 'expired', today: '2026-12-19' },
    });

    expect(request).toHaveBeenCalledWith(
      '/products?scope=expired&today=2026-12-19'
    );
  });

  it('creates a product with a POST and returns it mapped', async () => {
    const { apiClient, request } = createApiClientReturning({
      productId: 'b2',
      name: 'Rice',
      quantity: 2,
      packaging: 'box',
      category: 'food',
      expirationDate: '2027-01-31',
    });

    const product = await createApiProductRepository(apiClient).create({
      name: 'Rice',
      category: 'food',
      quantity: { count: 2, packaging: 'box' },
      expirationDate: '2027-01-31',
    });

    expect(request).toHaveBeenCalledWith('/products', {
      method: 'POST',
      body: {
        name: 'Rice',
        category: 'food',
        expirationDate: '2027-01-31',
        quantity: 2,
        packaging: 'box',
      },
    });
    expect(product).toEqual(
      expect.objectContaining({ id: 'b2', name: 'Rice' })
    );
  });

  it.each([
    ['network', 'offline'],
    ['unauthorized', 'unauthorized'],
    ['server', 'server'],
    ['validation', 'unknown'],
    ['not-found', 'not-found'],
    ['conflict', 'conflict'],
  ] as const)(
    'reports the api error %s as %s when listing',
    async (apiCode, expected) => {
      const apiClient = {
        request: jest.fn().mockRejectedValue(new ApiError(apiCode)),
      } as unknown as ApiClient;

      await expect(
        createApiProductRepository(apiClient).list()
      ).rejects.toEqual(errorWithCode(expected));
    }
  );

  it('reports the api error when creating too', async () => {
    const apiClient = {
      request: jest.fn().mockRejectedValue(new ApiError('network')),
    } as unknown as ApiClient;

    await expect(
      createApiProductRepository(apiClient).create({
        name: 'Rice',
        category: 'food',
        quantity: { count: 1 },
        expirationDate: '2027-01-31',
      })
    ).rejects.toEqual(errorWithCode('offline'));
  });

  it('updates the counts with one PATCH, sending them as the quantity', async () => {
    const { apiClient, request } = createApiClientReturning(undefined);

    await createApiProductRepository(apiClient).updateQuantities([
      { productId: 'a1', count: 5 },
      { productId: 'b2', count: 0 },
    ]);

    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith('/products', {
      method: 'PATCH',
      body: {
        products: [
          { productId: 'a1', quantity: 5 },
          { productId: 'b2', quantity: 0 },
        ],
      },
    });
  });

  it('removes the products with one batch delete', async () => {
    const { apiClient, request } = createApiClientReturning(undefined);

    await createApiProductRepository(apiClient).remove(['a1', 'b2']);

    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith('/products/batch-delete', {
      method: 'POST',
      body: { productIds: ['a1', 'b2'] },
    });
  });

  it('splits more than 25 entries into several calls', async () => {
    const { apiClient, request } = createApiClientReturning(undefined);
    const productIds = Array.from({ length: 26 }, (_, index) => `id-${index}`);

    await createApiProductRepository(apiClient).remove(productIds);

    expect(request).toHaveBeenCalledTimes(2);
    expect(request.mock.calls[0][1].body.productIds).toHaveLength(25);
    expect(request.mock.calls[1][1].body.productIds).toEqual(['id-25']);
  });

  it('sends nothing when there is nothing to change', async () => {
    const { apiClient, request } = createApiClientReturning(undefined);
    const repository = createApiProductRepository(apiClient);

    await repository.updateQuantities([]);
    await repository.remove([]);

    expect(request).not.toHaveBeenCalled();
  });

  it('reports a failed bulk call by its cause', async () => {
    const apiClient = {
      request: jest.fn().mockRejectedValue(new ApiError('server')),
    } as unknown as ApiClient;
    const repository = createApiProductRepository(apiClient);

    await expect(
      repository.updateQuantities([{ productId: 'a1', count: 1 }])
    ).rejects.toEqual(errorWithCode('server'));
    await expect(repository.remove(['a1'])).rejects.toEqual(
      errorWithCode('server')
    );
  });

  it('carries the ids a bulk delete says the server no longer has', async () => {
    const apiClient = {
      request: jest
        .fn()
        .mockRejectedValue(
          new ApiError('not-found', 404, 'Products not found: a1, c3')
        ),
    } as unknown as ApiClient;

    await expect(
      createApiProductRepository(apiClient).remove(['a1', 'b2', 'c3'])
    ).rejects.toMatchObject({ code: 'not-found', missingIds: ['a1', 'c3'] });
  });

  it('carries no ids for a not found that does not list them', async () => {
    const apiClient = {
      request: jest
        .fn()
        .mockRejectedValue(new ApiError('not-found', 404, 'Product not found')),
    } as unknown as ApiClient;

    const error = await createApiProductRepository(apiClient)
      .remove(['a1'])
      .catch((caught: unknown) => caught);

    expect(error).toMatchObject({ code: 'not-found' });
    expect(error).not.toHaveProperty('missingIds');
  });

  it('reports an unexpected failure as unknown', async () => {
    const apiClient = {
      request: jest.fn().mockRejectedValue(new Error('crashed')),
    } as unknown as ApiClient;

    await expect(createApiProductRepository(apiClient).list()).rejects.toEqual(
      errorWithCode('unknown')
    );
  });

  it('lists the favorites of the day with their stock', async () => {
    const { apiClient, request } = createApiClientReturning({
      favorites: [
        {
          barcode: '08410000000013',
          name: 'Milk',
          packaging: 'Bottle',
          size: 1,
          sizeUnit: 'L',
          totalStock: 5,
          nearestExpiration: '2027-01-01',
          expired: false,
        },
      ],
    });

    const favorites =
      await createApiProductRepository(apiClient).favorites!.list('2026-12-24');

    expect(request).toHaveBeenCalledWith('/favorites?today=2026-12-24');
    expect(favorites).toEqual([
      {
        barcode: '08410000000013',
        name: 'Milk',
        packaging: 'bottle',
        content: { size: 1, unit: 'l' },
        totalStock: 5,
        nearestExpiration: '2027-01-01',
        isExpired: false,
      },
    ]);
  });

  it('adds and removes a favorite by its barcode', async () => {
    const { apiClient, request } = createApiClientReturning(undefined);
    const { favorites } = createApiProductRepository(apiClient);

    await favorites!.add({
      barcode: '08410000000013',
      name: 'Milk',
      content: { size: 1, unit: 'l' },
    });
    await favorites!.remove('08410000000013');

    expect(request.mock.calls).toEqual([
      [
        '/favorites/08410000000013',
        { method: 'PUT', body: { name: 'Milk', size: 1, sizeUnit: 'l' } },
      ],
      ['/favorites/08410000000013', { method: 'DELETE' }],
    ]);
  });
});
