import { describe, expect, it } from 'vitest';
import {
  GUEST_CART_KEY,
  GUEST_FAVOURITES_KEY,
  clearGuestFavourites,
  loadGuestCart,
  loadGuestFavourites,
  mergeFavouriteIds,
  saveGuestCart,
  saveGuestFavourites,
  toggleGuestFavourite,
  upsertGuestCartItem,
  type StorageLike,
} from './guestStorage';

function createMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

describe('guestStorage', () => {
  it('saves and loads cart items and ignores corrupted JSON', () => {
    const storage = createMemoryStorage();
    saveGuestCart([{ variantId: 10, quantity: 2 }], storage);
    expect(loadGuestCart(storage)).toEqual([{ variantId: 10, quantity: 2 }]);

    storage.setItem(GUEST_CART_KEY, '{broken-json');
    expect(loadGuestCart(storage)).toEqual([]);
  });

  it('clamps cart quantity to available stock and removes zeroed items', () => {
    const added = upsertGuestCartItem([], 5, 4, 3);
    expect(added).toEqual([{ variantId: 5, quantity: 3 }]);

    const reduced = upsertGuestCartItem(added, 5, -3, 3);
    expect(reduced).toEqual([]);

    const outOfStock = upsertGuestCartItem([{ variantId: 5, quantity: 2 }], 5, 1, 0);
    expect(outOfStock).toEqual([]);
  });

  it('toggles favourites and removes duplicates on save', () => {
    const storage = createMemoryStorage();
    const list = toggleGuestFavourite([1, 2], 3);
    expect(list).toEqual([1, 2, 3]);
    expect(toggleGuestFavourite(list, 2)).toEqual([1, 3]);

    saveGuestFavourites([1, 1, 4, 4], storage);
    expect(loadGuestFavourites(storage)).toEqual([1, 4]);
  });

  it('merges guest favourites into account list without duplicates', () => {
    expect(mergeFavouriteIds([2, 5], [5, 7, 2, 9])).toEqual([2, 5, 7, 9]);
  });

  it('clears guest favourites after migration to account', () => {
    const storage = createMemoryStorage();
    storage.setItem(GUEST_FAVOURITES_KEY, '[1, 2]');
    clearGuestFavourites(storage);
    expect(loadGuestFavourites(storage)).toEqual([]);
  });
});
