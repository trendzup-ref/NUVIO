import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
  categoryApi,
  collectionApi,
  getApiErrorMessage,
  orderApi,
  productApi,
} from "../../api/adminApi";
import {
  ErrorState,
  LoadingState,
} from "../../components/admin/StateViews";
import {
  OrderStatusBadge,
  StockStatusBadge,
} from "../../components/admin/StatusBadge";
import {
  LOW_STOCK_THRESHOLD,
  formatCurrency,
  formatDate,
} from "../../utils/adminHelpers";

export const DashboardOverview = () => {
  const [data, setData] = useState({
    products: [],
    categories: [],
    collections: [],
    orders: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOverviewData = useCallback(async () => {
    try {
      const [prodRes, catRes, colRes, ordRes] = await Promise.all([
        productApi.getAll(),
        categoryApi.getAll(),
        collectionApi.getAll(),
        orderApi.getAll(),
      ]);

      setData({
        products: prodRes?.data || [],
        categories: catRes?.data || [],
        collections: colRes?.data || [],
        orders: ordRes?.data || [],
      });
      setError("");
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load dashboard statistics."));
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    setError("");
    await loadOverviewData();
  }, [loadOverviewData]);

  useEffect(() => {
    void Promise.resolve().then(loadOverviewData);
  }, [loadOverviewData]);

  const stats = useMemo(() => {
    const pendingOrders = data.orders.filter(
      (o) => o.status === "pending"
    ).length;

    const lowStockProducts = data.products.filter((product) =>
      (product.variants || []).some(
        (v) => Number(v.stock) <= LOW_STOCK_THRESHOLD
      )
    ).length;

    const totalRevenue = data.orders
      .filter((o) => o.status !== "cancelled")
      .reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);

    return {
      totalProducts: data.products.length,
      totalCategories: data.categories.length,
      totalCollections: data.collections.length,
      totalOrders: data.orders.length,
      pendingOrders,
      lowStockProducts,
      totalRevenue,
    };
  }, [data]);

  const lowStockVariants = useMemo(() => {
    const list = [];
    for (const product of data.products) {
      for (const variant of product.variants || []) {
        if (Number(variant.stock) <= LOW_STOCK_THRESHOLD) {
          list.push({
            productId: product._id,
            productName: product.name,
            image: product.images?.[0],
            sku: variant.sku,
            size: variant.size,
            color: variant.color,
            stock: variant.stock,
          });
        }
      }
    }
    return list.sort((a, b) => a.stock - b.stock).slice(0, 6);
  }, [data.products]);

  const recentOrders = useMemo(() => data.orders.slice(0, 6), [data.orders]);

  const orderStatusBreakdown = useMemo(() => {
    const counts = {
      pending: 0,
      confirmed: 0,
      processing: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    };
    for (const o of data.orders) {
      if (counts[o.status] !== undefined) {
        counts[o.status] += 1;
      }
    }
    return counts;
  }, [data.orders]);

  if (loading) return <LoadingState label="Loading store overview..." />;
  if (error) return <ErrorState message={error} onRetry={fetchOverview} />;

  const statCards = [
    {
      label: "Total Products",
      value: stats.totalProducts,
      to: "/admin/products",
      accent: "text-nuvio-obsidian",
    },
    {
      label: "Total Categories",
      value: stats.totalCategories,
      to: "/admin/categories",
      accent: "text-nuvio-obsidian",
    },
    {
      label: "Total Collections",
      value: stats.totalCollections,
      to: "/admin/collections",
      accent: "text-nuvio-obsidian",
    },
    {
      label: "Total Orders",
      value: stats.totalOrders,
      to: "/admin/orders",
      accent: "text-nuvio-obsidian",
    },
    {
      label: "Pending Orders",
      value: stats.pendingOrders,
      to: "/admin/orders",
      accent: stats.pendingOrders > 0 ? "text-amber-700" : "text-nuvio-obsidian",
    },
    {
      label: "Low Stock Products",
      value: stats.lowStockProducts,
      to: "/admin/inventory",
      accent:
        stats.lowStockProducts > 0 ? "text-red-700" : "text-emerald-700",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-nuvio-gold font-medium">
            Overview
          </p>
          <h1 className="font-serif text-3xl font-semibold text-nuvio-obsidian mt-1">
            Dashboard
          </h1>
          <p className="text-sm text-nuvio-taupe mt-1">
            Real-time snapshot of NUVIO luxury gifting catalog, inventory, and orders.
          </p>
        </div>
        <div className="rounded-xl bg-white border border-nuvio-border px-4 py-2.5 text-right">
          <p className="text-[11px] uppercase tracking-wider text-nuvio-taupe">
            Active Order Volume
          </p>
          <p className="font-serif text-xl font-semibold text-nuvio-obsidian">
            {formatCurrency(stats.totalRevenue)}
          </p>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map((card) => (
          <Link
            key={card.label}
            to={card.to}
            className="group rounded-2xl bg-white border border-nuvio-border p-5 hover:border-nuvio-gold/60 hover:shadow-md transition-all"
          >
            <p className="text-xs uppercase tracking-wider text-nuvio-taupe">
              {card.label}
            </p>
            <div className="mt-2 flex items-baseline justify-between">
              <span className={`font-serif text-3xl font-semibold ${card.accent}`}>
                {card.value}
              </span>
              <span className="text-xs text-nuvio-gold opacity-0 group-hover:opacity-100 transition-opacity">
                View →
              </span>
            </div>
          </Link>
        ))}
      </div>

      {/* Main Grid: Recent Orders & Store Activity / Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Orders */}
        <section className="lg:col-span-2 rounded-2xl bg-white border border-nuvio-border overflow-hidden">
          <div className="px-6 py-4 border-b border-nuvio-border flex items-center justify-between">
            <div>
              <h2 className="font-serif text-xl font-semibold text-nuvio-obsidian">
                Recent Orders
              </h2>
              <p className="text-xs text-nuvio-taupe">
                Latest customer orders placed on NUVIO
              </p>
            </div>
            <Link
              to="/admin/orders"
              className="text-xs font-medium text-nuvio-gold-dark hover:underline"
            >
              View All Orders →
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className="p-8 text-center text-sm text-nuvio-taupe">
              No orders have been placed yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-nuvio-border bg-nuvio-ivory/70 text-[11px] uppercase tracking-wider text-nuvio-taupe">
                    <th className="py-3 px-4 font-medium">Order ID</th>
                    <th className="py-3 px-4 font-medium">Customer</th>
                    <th className="py-3 px-4 font-medium">Items</th>
                    <th className="py-3 px-4 font-medium">Total</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-nuvio-border text-sm">
                  {recentOrders.map((order) => (
                    <tr
                      key={order._id}
                      className="hover:bg-nuvio-ivory/50 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-xs text-nuvio-charcoal">
                        #{order._id.slice(-6).toUpperCase()}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-nuvio-obsidian">
                          {order.user?.name || "Customer"}
                        </p>
                        <p className="text-xs text-nuvio-taupe">
                          {order.user?.email || ""}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-nuvio-taupe">
                        {order.items?.length || 0}
                      </td>
                      <td className="py-3 px-4 font-medium text-nuvio-obsidian">
                        {formatCurrency(order.totalAmount)}
                      </td>
                      <td className="py-3 px-4">
                        <OrderStatusBadge status={order.status} />
                      </td>
                      <td className="py-3 px-4 text-xs text-nuvio-taupe">
                        {formatDate(order.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Store Activity & Low Stock Alerts */}
        <div className="space-y-6">
          <section className="rounded-2xl bg-white border border-nuvio-border p-5">
            <h2 className="font-serif text-lg font-semibold text-nuvio-obsidian">
              Order Activity Breakdown
            </h2>
            <div className="mt-4 space-y-2.5">
              {Object.entries(orderStatusBreakdown).map(([status, count]) => (
                <div
                  key={status}
                  className="flex items-center justify-between text-sm"
                >
                  <OrderStatusBadge status={status} />
                  <span className="font-medium text-nuvio-obsidian">
                    {count}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl bg-white border border-nuvio-border p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-serif text-lg font-semibold text-nuvio-obsidian">
                Stock Alerts
              </h2>
              <Link
                to="/admin/inventory"
                className="text-xs font-medium text-nuvio-gold-dark hover:underline"
              >
                Manage →
              </Link>
            </div>
            {lowStockVariants.length === 0 ? (
              <p className="text-sm text-nuvio-taupe">
                All product variants are well stocked.
              </p>
            ) : (
              <div className="space-y-3">
                {lowStockVariants.map((item) => (
                  <div
                    key={`${item.productId}-${item.sku}`}
                    className="flex items-center justify-between gap-3 py-2 border-b border-nuvio-border last:border-0"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-nuvio-obsidian truncate">
                        {item.productName}
                      </p>
                      <p className="text-xs text-nuvio-taupe">
                        SKU: {item.sku} · Qty: {item.stock}
                      </p>
                    </div>
                    <StockStatusBadge stock={item.stock} />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
