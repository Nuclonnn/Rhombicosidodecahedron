import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { AccountPage } from './pages/AccountPage';
import { CartPage } from './pages/CartPage';
import { CatalogPage } from './pages/CatalogPage';
import { CustomPage } from './pages/CustomPage';
import { HomePage } from './pages/HomePage';
import { ProductPage } from './pages/ProductPage';
import { StaffPage } from './pages/StaffPage';

export function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/catalog" element={<CatalogPage />} />
        <Route path="/product/:slug" element={<ProductPage />} />
        <Route path="/custom" element={<CustomPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/staff" element={<StaffPage />} />
      </Routes>
    </Layout>
  );
}
