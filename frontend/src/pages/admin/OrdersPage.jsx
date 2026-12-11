import { useCallback, useEffect, useMemo, useState } from "react";
import { getApiErrorMessage, orderApi } from "../../api/adminApi";
import { IconEye, IconSearch } from "../../components/admin/Icons";
import { Modal } from "../../components/admin/Modal";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../components/admin/StateViews";
import { OrderStatusBadge } from "../../components/admin/StatusBadge";
import { useToast } from "../../context/contextObjects";
import {
  ALLOWED_ORDER_STATUSES,
  formatCurrency,
  formatDate,
} from "../../utils/adminHelpers";

export const OrdersPage = () => {
  const toast = useToast();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);

  const fetchOrders = useCallback(async () => {
    try {
      const res = await orderApi.getAll();
      setOrders(res?.data || []);
      setError("");
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load orders."));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");
    await fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    void Promise.resolve().then(fetchOrders);
  }, [fetchOrders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesSearch =
        !q ||
        order._id?.toLowerCase().includes(q) ||
        order.user?.name?.toLowerCase().includes(q) ||
        order.user?.email?.toLowerCase().includes(q);

      const matchesStatus =
        statusFilter === "all" || order.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [orders, search, statusFilter]);

  const handleStatusChange = async (orderId, newStatus) => {
    setUpdatingOrderId(orderId);
    try {
      const res = await orderApi.updateStatus(orderId, newStatus);
      const updatedOrder = res?.data;
      setOrders((prev) =>
        prev.map((o) =>
          o._id === orderId ? updatedOrder || { ...o, status: newStatus } : o
        )
      );
      if (selectedOrder?._id === orderId) {
        setSelectedOrder((prev) =>
          updatedOrder ? updatedOrder : { ...prev, status: newStatus }
        );
      }
      toast.success(`Order status updated to "${newStatus}"`);
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          "Failed to update order status. Ensure the backend status endpoint is enabled."
        )
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const renderShippingAddress = (addr) => {
    if (!addr) return "No address provided";
    if (typeof addr === "string") return addr;
    return [
      addr.fullName || addr.name,
      addr.street || addr.addressLine1 || addr.line1,
      addr.addressLine2 || addr.line2,
      addr.city,
      addr.state,
      addr.postalCode || addr.pincode || addr.zip,
      addr.country,
      addr.phone ? `Phone: ${addr.phone}` : null,
    ]
      .filter(Boolean)
      .join(", ");
  };

  if (loading) return <LoadingState label="Loading customer orders..." />;
  if (error) return <ErrorState message={error} onRetry={loadOrders} />;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-nuvio-gold font-medium">
          Fulfillment
        </p>
        <h1 className="font-serif text-3xl font-semibold text-nuvio-obsidian mt-1">
          Orders
        </h1>
        <p className="text-sm text-nuvio-taupe mt-1">
          Review customer orders, inspect purchased variants, and update fulfillment status.
        </p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white p-4 rounded-2xl border border-nuvio-border">
        <div className="relative">
          <IconSearch className="w-4 h-4 text-nuvio-taupe absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Order ID, customer name, or email..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-nuvio-border bg-nuvio-ivory/40 text-sm focus:outline-none focus:border-nuvio-gold focus:bg-white"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-nuvio-border bg-nuvio-ivory/40 text-sm capitalize focus:outline-none focus:border-nuvio-gold focus:bg-white"
        >
          <option value="all">All Order Statuses</option>
          {ALLOWED_ORDER_STATUSES.map((status) => (
            <option key={status} value={status} className="capitalize">
              {status}
            </option>
          ))}
        </select>
      </div>

      {/* Orders Table */}
      {filteredOrders.length === 0 ? (
        <EmptyState
          title="No orders found"
          description="No customer orders match your current search or status filter."
        />
      ) : (
        <div className="rounded-2xl bg-white border border-nuvio-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-nuvio-border bg-nuvio-ivory/70 text-[11px] uppercase tracking-wider text-nuvio-taupe">
                  <th className="py-3.5 px-4 font-medium">Order ID</th>
                  <th className="py-3.5 px-4 font-medium">Customer</th>
                  <th className="py-3.5 px-4 font-medium">Items</th>
                  <th className="py-3.5 px-4 font-medium">Total</th>
                  <th className="py-3.5 px-4 font-medium">Status</th>
                  <th className="py-3.5 px-4 font-medium">Date</th>
                  <th className="py-3.5 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-nuvio-border text-sm">
                {filteredOrders.map((order) => (
                  <tr
                    key={order._id}
                    className="hover:bg-nuvio-ivory/50 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono text-xs text-nuvio-charcoal">
                      #{order._id.slice(-8).toUpperCase()}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-nuvio-obsidian">
                        {order.user?.name || "Customer"}
                      </p>
                      <p className="text-xs text-nuvio-taupe">
                        {order.user?.email || "—"}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-nuvio-taupe">
                      {order.items?.length || 0}{" "}
                      {(order.items?.length || 0) === 1 ? "item" : "items"}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-nuvio-obsidian">
                      {formatCurrency(order.totalAmount)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <select
                          value={order.status}
                          disabled={updatingOrderId === order._id}
                          onChange={(e) =>
                            handleStatusChange(order._id, e.target.value)
                          }
                          aria-label={`Order status for ${order._id}`}
                          className="rounded-lg border border-nuvio-border bg-white px-2.5 py-1 text-xs capitalize focus:outline-none focus:border-nuvio-gold cursor-pointer disabled:opacity-50"
                        >
                          {ALLOWED_ORDER_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-nuvio-taupe">
                      {formatDate(order.createdAt)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-nuvio-border text-xs font-medium text-nuvio-obsidian hover:bg-nuvio-alabaster transition-colors cursor-pointer"
                      >
                        <IconEye className="w-3.5 h-3.5" />
                        Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Order Details Modal */}
      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={`Order #${selectedOrder?._id?.slice(-8).toUpperCase() || ""}`}
        subtitle={`Placed on ${formatDate(selectedOrder?.createdAt)}`}
        maxWidth="max-w-3xl"
      >
        {selectedOrder && (
          <div className="space-y-6">
            {/* Customer & Status Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl border border-nuvio-border bg-nuvio-ivory/50 p-4">
                <p className="text-[11px] uppercase tracking-wider text-nuvio-taupe font-medium">
                  Customer Information
                </p>
                <p className="mt-1.5 text-sm font-medium text-nuvio-obsidian">
                  {selectedOrder.user?.name || "Customer"}
                </p>
                <p className="text-xs text-nuvio-taupe">
                  {selectedOrder.user?.email || "—"}
                </p>
              </div>

              <div className="rounded-xl border border-nuvio-border bg-nuvio-ivory/50 p-4 flex items-center justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-nuvio-taupe font-medium">
                    Current Status
                  </p>
                  <div className="mt-1.5">
                    <OrderStatusBadge status={selectedOrder.status} />
                  </div>
                </div>
                <select
                  value={selectedOrder.status}
                  disabled={updatingOrderId === selectedOrder._id}
                  onChange={(e) =>
                    handleStatusChange(selectedOrder._id, e.target.value)
                  }
                  className="rounded-lg border border-nuvio-border bg-white px-3 py-1.5 text-xs capitalize focus:outline-none focus:border-nuvio-gold cursor-pointer"
                >
                  {ALLOWED_ORDER_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Shipping Address */}
            <div className="rounded-xl border border-nuvio-border p-4">
              <p className="text-[11px] uppercase tracking-wider text-nuvio-taupe font-medium">
                Shipping Address
              </p>
              <p className="mt-1 text-sm text-nuvio-charcoal leading-relaxed">
                {renderShippingAddress(selectedOrder.shippingAddress)}
              </p>
            </div>

            {/* Ordered Items */}
            <div>
              <p className="text-[11px] uppercase tracking-wider text-nuvio-taupe font-medium mb-2">
                Ordered Items ({selectedOrder.items?.length || 0})
              </p>
              <div className="overflow-x-auto rounded-xl border border-nuvio-border">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="bg-nuvio-ivory text-[11px] uppercase tracking-wider text-nuvio-taupe border-b border-nuvio-border">
                      <th className="py-2.5 px-3">Product</th>
                      <th className="py-2.5 px-3">SKU</th>
                      <th className="py-2.5 px-3">Qty</th>
                      <th className="py-2.5 px-3">Unit Price</th>
                      <th className="py-2.5 px-3 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-nuvio-border">
                    {(selectedOrder.items || []).map((item, idx) => (
                      <tr key={`${item.sku}-${idx}`}>
                        <td className="py-2.5 px-3 font-medium text-nuvio-obsidian">
                          {item.productName}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-xs text-nuvio-taupe">
                          {item.sku}
                        </td>
                        <td className="py-2.5 px-3">{item.quantity}</td>
                        <td className="py-2.5 px-3">
                          <span>{formatCurrency(item.price)}</span>
                          {item.mrp > item.price && (
                            <span className="ml-1.5 text-xs text-nuvio-taupe line-through">
                              {formatCurrency(item.mrp)}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-medium text-nuvio-obsidian">
                          {formatCurrency(item.price * item.quantity)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Total */}
            <div className="flex items-center justify-between pt-3 border-t border-nuvio-border">
              <span className="text-sm font-medium text-nuvio-taupe">
                Order Total
              </span>
              <span className="font-serif text-2xl font-semibold text-nuvio-obsidian">
                {formatCurrency(selectedOrder.totalAmount)}
              </span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
