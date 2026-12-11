import { Navigate, Route, Routes } from "react-router";
import { AdminLayout } from "../../components/admin/AdminLayout";
import { AdminRoute } from "../../components/admin/AdminRoute";
import { AuthProvider } from "../../context/AuthContext";
import { ToastProvider } from "../../context/ToastContext";
import { AdminLogin } from "./AdminLogin";
import { CategoriesPage } from "./CategoriesPage";
import { CollectionsPage } from "./CollectionsPage";
import { DashboardOverview } from "./DashboardOverview";
import { InventoryPage } from "./InventoryPage";
import { OrdersPage } from "./OrdersPage";
import { ProductsPage } from "./ProductsPage";

export const AdminRoutes = () => {
  return (
    <AuthProvider>
      <ToastProvider>
        <Routes>
          <Route path="/admin/login" element={<AdminLogin />} />

          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<DashboardOverview />} />
              <Route path="products" element={<ProductsPage />} />
              <Route path="categories" element={<CategoriesPage />} />
              <Route path="collections" element={<CollectionsPage />} />
              <Route path="inventory" element={<InventoryPage />} />
              <Route path="orders" element={<OrdersPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </ToastProvider>
    </AuthProvider>
  );
};
