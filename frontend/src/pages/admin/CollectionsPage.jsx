import { useCallback, useEffect, useMemo, useState } from "react";
import {
  collectionApi,
  getApiErrorMessage,
  productApi,
} from "../../api/adminApi";
import { ConfirmDialog } from "../../components/admin/ConfirmDialog";
import {
  IconEdit,
  IconPlus,
  IconSearch,
  IconTrash,
} from "../../components/admin/Icons";
import { Modal } from "../../components/admin/Modal";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../components/admin/StateViews";
import { ActiveBadge } from "../../components/admin/StatusBadge";
import { useToast } from "../../context/contextObjects";

const INITIAL_FORM = {
  name: "",
  description: "",
  image: "",
  products: [],
  isActive: true,
};

export const CollectionsPage = () => {
  const toast = useToast();

  const [collections, setCollections] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  // Create / Edit modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingCollection, setEditingCollection] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [productSearch, setProductSearch] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [colRes, prodRes] = await Promise.all([
        collectionApi.getAll(),
        productApi.getAll(),
      ]);
      setCollections(colRes?.data || []);
      setProducts(prodRes?.data || []);
      setError("");
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load collections."));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    await fetchData();
  }, [fetchData]);

  useEffect(() => {
    void Promise.resolve().then(fetchData);
  }, [fetchData]);

  const filteredCollections = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return collections;
    return collections.filter(
      (c) =>
        c.name?.toLowerCase().includes(q) ||
        c.description?.toLowerCase().includes(q)
    );
  }, [collections, search]);

  const filteredModalProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name?.toLowerCase().includes(q) ||
        p.variants?.some((v) => v.sku?.toLowerCase().includes(q))
    );
  }, [products, productSearch]);

  const openCreateModal = () => {
    setEditingCollection(null);
    setForm(INITIAL_FORM);
    setProductSearch("");
    setFormError("");
    setFormOpen(true);
  };

  const openEditModal = (col) => {
    setEditingCollection(col);
    setForm({
      name: col.name || "",
      description: col.description || "",
      image: col.image || "",
      products: (col.products || []).map((p) => (typeof p === "string" ? p : p._id)),
      isActive: col.isActive !== false,
    });
    setProductSearch("");
    setFormError("");
    setFormOpen(true);
  };

  const toggleProductAssignment = (productId) => {
    setForm((prev) => {
      const exists = prev.products.includes(productId);
      return {
        ...prev,
        products: exists
          ? prev.products.filter((id) => id !== productId)
          : [...prev.products, productId],
      };
    });
  };

  const handleRemoveProductInline = async (collection, productId) => {
    const updatedProductIds = (collection.products || [])
      .map((p) => (typeof p === "string" ? p : p._id))
      .filter((id) => id !== productId);

    try {
      await collectionApi.update(collection._id, {
        products: updatedProductIds,
      });
      toast.success("Product removed from collection");
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to update collection."));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!form.name.trim()) {
      setFormError("Collection name is required.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      image: form.image.trim(),
      products: form.products,
      ...(editingCollection ? { isActive: form.isActive } : {}),
    };

    setSaving(true);
    try {
      if (editingCollection) {
        await collectionApi.update(editingCollection._id, payload);
        toast.success("Collection updated successfully");
      } else {
        await collectionApi.create(payload);
        toast.success("Collection created successfully");
      }
      setFormOpen(false);
      await loadData();
    } catch (err) {
      setFormError(getApiErrorMessage(err, "Failed to save collection."));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await collectionApi.delete(deleteTarget._id);
      toast.success(`Collection "${deleteTarget.name}" deleted`);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to delete collection."));
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingState label="Loading collections..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-nuvio-gold font-medium">
            Curation
          </p>
          <h1 className="font-serif text-3xl font-semibold text-nuvio-obsidian mt-1">
            Collections
          </h1>
          <p className="text-sm text-nuvio-taupe mt-1">
            Curate seasonal gift edits and assign multiple products to each collection.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-nuvio-obsidian text-nuvio-ivory text-sm font-medium hover:bg-nuvio-charcoal transition-colors cursor-pointer self-start sm:self-auto"
        >
          <IconPlus className="w-4 h-4" />
          Create Collection
        </button>
      </div>

      {/* Search */}
      <div className="bg-white p-4 rounded-2xl border border-nuvio-border">
        <div className="relative max-w-md">
          <IconSearch className="w-4 h-4 text-nuvio-taupe absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search collections..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-nuvio-border bg-nuvio-ivory/40 text-sm focus:outline-none focus:border-nuvio-gold focus:bg-white"
          />
        </div>
      </div>

      {filteredCollections.length === 0 ? (
        <EmptyState
          title="No collections found"
          description="Create a curated collection to group luxury gift items."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2 rounded-xl bg-nuvio-obsidian text-nuvio-ivory text-sm font-medium cursor-pointer"
            >
              Create Collection
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredCollections.map((col) => {
            const assignedProducts = col.products || [];
            return (
              <div
                key={col._id}
                className="rounded-2xl bg-white border border-nuvio-border p-5 flex flex-col justify-between gap-4 hover:border-nuvio-gold/50 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      {col.image ? (
                        <img
                          src={col.image}
                          alt={col.name}
                          className="h-14 w-14 rounded-xl object-cover border border-nuvio-border bg-nuvio-alabaster shrink-0"
                        />
                      ) : (
                        <div className="h-14 w-14 rounded-xl border border-nuvio-border bg-nuvio-alabaster flex items-center justify-center text-xs text-nuvio-taupe shrink-0">
                          No Img
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h2 className="font-serif text-xl font-semibold text-nuvio-obsidian truncate">
                            {col.name}
                          </h2>
                          <ActiveBadge isActive={col.isActive !== false} />
                        </div>
                        <p className="text-xs text-nuvio-taupe font-mono">
                          /{col.slug}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(col)}
                        title="Edit Collection"
                        className="p-2 rounded-lg text-nuvio-taupe hover:text-nuvio-obsidian hover:bg-nuvio-alabaster cursor-pointer"
                      >
                        <IconEdit className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(col)}
                        title="Delete Collection"
                        className="p-2 rounded-lg text-nuvio-taupe hover:text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <IconTrash className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {col.description && (
                    <p className="mt-3 text-sm text-nuvio-taupe line-clamp-2">
                      {col.description}
                    </p>
                  )}

                  {/* Assigned Products */}
                  <div className="mt-4 pt-4 border-t border-nuvio-border">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs uppercase tracking-wider text-nuvio-taupe font-medium">
                        Assigned Products ({assignedProducts.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditModal(col)}
                        className="text-xs font-medium text-nuvio-gold-dark hover:underline cursor-pointer"
                      >
                        Assign / Manage
                      </button>
                    </div>

                    {assignedProducts.length === 0 ? (
                      <p className="text-xs text-nuvio-taupe italic">
                        No products assigned yet.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {assignedProducts.map((prod) => {
                          const pId = typeof prod === "string" ? prod : prod._id;
                          const pName =
                            typeof prod === "string" ? prod : prod.name;
                          return (
                            <span
                              key={pId}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-nuvio-ivory border border-nuvio-border text-nuvio-charcoal"
                            >
                              <span className="truncate max-w-[160px]">
                                {pName}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleRemoveProductInline(col, pId)
                                }
                                title="Remove product from collection"
                                className="text-nuvio-taupe hover:text-red-700 cursor-pointer"
                              >
                                ✕
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Collection Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingCollection ? "Edit Collection" : "Create Collection"}
        subtitle="Configure collection details and assign products."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-nuvio-charcoal mb-1">
                Collection Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Festive Royal Edit"
                className="w-full rounded-xl border border-nuvio-border px-3.5 py-2 text-sm focus:outline-none focus:border-nuvio-gold"
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-nuvio-charcoal mb-1">
                Banner Image URL
              </label>
              <input
                type="text"
                value={form.image}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
                placeholder="https://example.com/collection.jpg"
                className="w-full rounded-xl border border-nuvio-border px-3.5 py-2 text-sm focus:outline-none focus:border-nuvio-gold"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-nuvio-charcoal mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              placeholder="Curated selection for special occasions..."
              className="w-full rounded-xl border border-nuvio-border px-3.5 py-2 text-sm focus:outline-none focus:border-nuvio-gold"
            />
          </div>

          {editingCollection && (
            <label className="inline-flex items-center gap-2 text-sm text-nuvio-charcoal cursor-pointer">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) =>
                  setForm({ ...form, isActive: e.target.checked })
                }
                className="rounded border-nuvio-border accent-nuvio-gold"
              />
              Active Collection
            </label>
          )}

          {/* Product Picker */}
          <div className="border-t border-nuvio-border pt-4">
            <div className="flex items-center justify-between gap-2 mb-2">
              <label className="text-xs font-medium uppercase tracking-wider text-nuvio-charcoal">
                Assign Products ({form.products.length} selected)
              </label>
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Filter products..."
                className="px-3 py-1 rounded-lg border border-nuvio-border text-xs focus:outline-none focus:border-nuvio-gold"
              />
            </div>

            <div className="max-h-56 overflow-y-auto nuvio-scrollbar rounded-xl border border-nuvio-border divide-y divide-nuvio-border bg-nuvio-ivory/30">
              {filteredModalProducts.length === 0 ? (
                <p className="p-4 text-xs text-nuvio-taupe text-center">
                  No products available.
                </p>
              ) : (
                filteredModalProducts.map((prod) => {
                  const checked = form.products.includes(prod._id);
                  return (
                    <label
                      key={prod._id}
                      className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-nuvio-ivory cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleProductAssignment(prod._id)}
                        className="rounded border-nuvio-border accent-nuvio-gold"
                      />
                      {prod.images?.[0] && (
                        <img
                          src={prod.images[0]}
                          alt={prod.name}
                          className="h-8 w-8 rounded object-cover border border-nuvio-border shrink-0"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-nuvio-obsidian truncate">
                          {prod.name}
                        </p>
                        <p className="text-xs text-nuvio-taupe">
                          {prod.category?.name || "Uncategorized"} ·{" "}
                          {prod.variants?.length || 0} variants
                        </p>
                      </div>
                    </label>
                  );
                })
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-nuvio-border">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 rounded-xl border border-nuvio-border text-sm font-medium text-nuvio-obsidian hover:bg-nuvio-alabaster cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-nuvio-obsidian text-nuvio-ivory text-sm font-medium hover:bg-nuvio-charcoal cursor-pointer disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : editingCollection
                ? "Save Changes"
                : "Create Collection"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Collection"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? Products inside it will not be deleted.`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
