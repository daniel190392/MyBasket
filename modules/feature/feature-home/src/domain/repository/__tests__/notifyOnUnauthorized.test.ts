import { notifyOnUnauthorized } from '../notifyOnUnauthorized';

import type { ProductRepository } from '../ProductRepository';

const errorWithCode = (code: string) =>
  Object.assign(new Error(code), { code });

const failingRepository = (code: string): ProductRepository => {
  const fail = jest.fn().mockRejectedValue(errorWithCode(code));
  return {
    list: fail,
    create: fail,
    updateQuantities: fail,
    remove: fail,
    setFavorite: fail,
  };
};

describe('notifyOnUnauthorized', () => {
  it.each([
    ['list', (r: ProductRepository) => r.list()],
    ['create', (r: ProductRepository) => r.create({} as never)],
    ['updateQuantities', (r: ProductRepository) => r.updateQuantities([])],
    ['remove', (r: ProductRepository) => r.remove([])],
    ['setFavorite', (r: ProductRepository) => r.setFavorite!('a', true)],
  ])(
    'tells the owner when %s fails with an invalid session',
    async (_, run) => {
      const onUnauthorized = jest.fn();
      const repository = notifyOnUnauthorized(
        failingRepository('unauthorized'),
        onUnauthorized
      );

      await expect(run(repository)).rejects.toEqual(
        errorWithCode('unauthorized')
      );
      expect(onUnauthorized).toHaveBeenCalledTimes(1);
    }
  );

  it.each([['offline'], ['server'], ['unknown'], ['conflict']])(
    'stays quiet for the cause %s',
    async (code) => {
      const onUnauthorized = jest.fn();
      const repository = notifyOnUnauthorized(
        failingRepository(code),
        onUnauthorized
      );

      await expect(repository.list()).rejects.toEqual(errorWithCode(code));
      expect(onUnauthorized).not.toHaveBeenCalled();
    }
  );

  it('returns what the repository returns', async () => {
    const page = { products: [], nextCursor: null };
    const repository = notifyOnUnauthorized(
      { ...failingRepository('x'), list: jest.fn().mockResolvedValue(page) },
      jest.fn()
    );

    await expect(repository.list()).resolves.toBe(page);
  });

  it('offers no favorites when the repository has none', () => {
    const { setFavorite, ...withoutFavorites } = failingRepository('x');
    void setFavorite;

    expect(
      notifyOnUnauthorized(withoutFavorites, jest.fn()).setFavorite
    ).toBeUndefined();
  });
});
