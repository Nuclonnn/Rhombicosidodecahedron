import { describe, expect, it } from 'vitest';
import { getVisibleNavRoutes, isStaffRole, NAV_ROUTES } from './routes';

describe('navigation routes', () => {
  it('defines unique paths for all main sections', () => {
    const paths = NAV_ROUTES.map((route) => route.path);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it('includes storefront and staff routes in full definition', () => {
    const paths = NAV_ROUTES.map((route) => route.path);
    expect(paths).toContain('/');
    expect(paths).toContain('/catalog');
    expect(paths).toContain('/account');
    expect(paths).toContain('/staff');
  });

  it('hides staff route from guests and customers', () => {
    expect(isStaffRole(undefined)).toBe(false);
    expect(isStaffRole('customer')).toBe(false);

    const guestPaths = getVisibleNavRoutes(undefined).map((route) => route.path);
    const customerPaths = getVisibleNavRoutes('customer').map((route) => route.path);

    expect(guestPaths).not.toContain('/staff');
    expect(customerPaths).not.toContain('/staff');
  });

  it('shows staff route only to managers and admins', () => {
    expect(isStaffRole('manager')).toBe(true);
    expect(isStaffRole('admin')).toBe(true);

    const managerPaths = getVisibleNavRoutes('manager').map((route) => route.path);
    const adminPaths = getVisibleNavRoutes('admin').map((route) => route.path);

    expect(managerPaths).toContain('/staff');
    expect(adminPaths).toContain('/staff');
  });
});
