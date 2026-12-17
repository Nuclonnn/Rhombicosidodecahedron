export interface GuestCartItem {
  variantId: number;
  quantity: number;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const GUEST_CART_KEY = 'rhombicosi:guest-cart';
export const GUEST_FAVOURITES_KEY = 'rhombicosi:guest-favourites';
export const CART_UPDATED_EVENT = 'rhombicosi:cart-updated';

function getDefaultStorage(): StorageLike | null {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null;
  }
  return window.localStorage;
}

function safeParseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) {
    return fallback;
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadGuestCart(storage: StorageLike | null = getDefaultStorage()): GuestCartItem[] {
  if (!storage) {
    return [];
  }

  const parsed = safeParseJson<unknown>(storage.getItem(GUEST_CART_KEY), []);
  if (!Array.isArray(parsed)) {
    return [];
  }

  return parsed.filter(
    (item): item is GuestCartItem =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as GuestCartItem).variantId === 'number' &&
      Number.isSafeInteger((item as GuestCartItem).variantId) &&
      (item as GuestCartItem).variantId > 0 &&
      typeof (item as GuestCartItem).quantity === 'number' &&
      Number.isInteger((item as GuestCartItem).quantity) &&
      (item as GuestCartItem).quantity > 0,
  );
}

export function saveGuestCart(
  items: GuestCartItem[],
  storage: StorageLike | null = getDefaultStorage(),
): void {
  if (!storage) {
    return;
  }
  storage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  if (typeof window !== 'undefined' && storage === getDefaultStorage()) {
    window.dispatchEvent(new Event(CART_UPDATED_EVENT));
  }
}

export function countCartItems(items: GuestCartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

export function upsertGuestCartItem(
  items: GuestCartItem[],
  variantId: number,
  quantityDelta: number,
  maxStock: number,
): GuestCartItem[] {
  if (maxStock <= 0) {
    return items.filter((item) => item.variantId !== variantId);
  }

  const existing = items.find((item) => item.variantId === variantId);
  const nextQuantity = Math.min(maxStock, (existing?.quantity ?? 0) + quantityDelta);

  if (nextQuantity <= 0) {
    return items.filter((item) => item.variantId !== variantId);
  }

  if (existing) {
    return items.map((item) =>
      item.variantId === variantId ? { ...item, quantity: nextQuantity } : item,
    );
  }

  return [...items, { variantId, quantity: nextQuantity }];
}

export function loadGuestFavourites(storage: StorageLike | null = getDefaultStorage()): number[] {
  if (!storage) {
    return [];
  }

  const parsed = safeParseJson<unknown>(storage.getItem(GUEST_FAVOURITES_KEY), []);
  if (!Array.isArray(parsed)) {
    return [];
  }

  return Array.from(
    new Set(
      parsed.filter(
        (id): id is number => typeof id === 'number' && Number.isSafeInteger(id) && id > 0,
      ),
    ),
  ).slice(0, 100);
}

export function saveGuestFavourites(
  productIds: number[],
  storage: StorageLike | null = getDefaultStorage(),
): void {
  if (!storage) {
    return;
  }
  storage.setItem(GUEST_FAVOURITES_KEY, JSON.stringify(Array.from(new Set(productIds))));
}

export function toggleGuestFavourite(productIds: number[], productId: number): number[] {
  return productIds.includes(productId)
    ? productIds.filter((id) => id !== productId)
    : [...productIds, productId];
}

export function mergeFavouriteIds(accountIds: number[], guestIds: number[]): number[] {
  return Array.from(new Set([...accountIds, ...guestIds]));
}

export function clearGuestFavourites(storage: StorageLike | null = getDefaultStorage()): void {
  storage?.removeItem(GUEST_FAVOURITES_KEY);
}
