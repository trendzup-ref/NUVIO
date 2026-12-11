
import { createBrowserRouter, Navigate, RouterProvider } from "react-router";
import "./App.css";

// Context Providers
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";

// Admin Layout, Guard & Pages
import { AdminLayout } from "./components/admin/AdminLayout";
import { AdminRoute } from "./components/admin/AdminRoute";
import { AdminLogin } from "./pages/admin/AdminLogin";
import { DashboardOverview } from "./pages/admin/DashboardOverview";
import { ProductsPage } from "./pages/admin/ProductsPage";
import { CategoriesPage } from "./pages/admin/CategoriesPage";
import { CollectionsPage } from "./pages/admin/CollectionsPage";
import { InventoryPage } from "./pages/admin/InventoryPage";
import { OrdersPage } from "./pages/admin/OrdersPage";

const router = createBrowserRouter([
  {
    path: "/admin/login",
    element: <AdminLogin />,
  },
  {
    path: "/admin",
    element: <AdminRoute />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          {
            index: true,
            element: <DashboardOverview />,
          },
          {
            path: "products",
            element: <ProductsPage />,
          },
          {
            path: "categories",
            element: <CategoriesPage />,
          },
          {
            path: "collections",
            element: <CollectionsPage />,
          },
          {
            path: "inventory",
            element: <InventoryPage />,
          },
          {
            path: "orders",
            element: <OrdersPage />,
          },
        ],
      },
    ],
  },
  {
    path: "*",
    element: <Navigate to="/admin" replace />,
  },
]);

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
