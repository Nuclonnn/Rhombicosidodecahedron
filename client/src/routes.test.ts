import { describe, expect, it } from 'vitest';
import { NAV_ROUTES } from './routes';

describe('navigation routes', () => {
  it('defines unique paths for all main sections', () => {
    const paths = NAV_ROUTES.map((route) => route.path);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it('includes storefront and staff routes', () => {
    const paths = NAV_ROUTES.map((route) => route.path);
    expect(paths).toContain('/');
    expect(paths).toContain('/catalog');
    expect(paths).toContain('/account');
    expect(paths).toContain('/staff');
  });
});
