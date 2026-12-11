import { useCallback, useEffect, useMemo, useState } from "react";
import { categoryApi, getApiErrorMessage } from "../../api/adminApi";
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
import { formatDate } from "../../utils/adminHelpers";

const INITIAL_FORM = {
  name: "",
  description: "",
  image: "",
  isActive: true,
};

export const CategoriesPage = () => {
  const toast = useToast();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCategories = useCallback(async () => {
    try {
      const res = await categoryApi.getAll();
      setCategories(res?.data || []);
      setError("");
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load categories."));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError("");
    await fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    void Promise.resolve().then(fetchCategories);
  }, [fetchCategories]);

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (c) =>
        c.name?.toLowerCase().includes(q) ||
        c.description?.toLowerCase().includes(q)
    );
  }, [categories, search]);

  const openCreateModal = () => {
    setEditingCategory(null);
    setForm(INITIAL_FORM);
    setFormError("");
    setFormOpen(true);
  };

  const openEditModal = (category) => {
    setEditingCategory(category);
    setForm({
      name: category.name || "",
      description: category.description || "",
      image: category.image || "",
      isActive: category.isActive !== false,
    });
    setFormError("");
    setFormOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!form.name.trim()) {
      setFormError("Category name is required.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      image: form.image.trim(),
      ...(editingCategory ? { isActive: form.isActive } : {}),
    };

    setSaving(true);
    try {
      if (editingCategory) {
        await categoryApi.update(editingCategory._id, payload);
        toast.success("Category updated successfully");
      } else {
        await categoryApi.create(payload);
        toast.success("Category created successfully");
      }
      setFormOpen(false);
      await loadCategories();
    } catch (err) {
      setFormError(getApiErrorMessage(err, "Failed to save category."));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await categoryApi.delete(deleteTarget._id);
      toast.success(`Category "${deleteTarget.name}" deleted`);
      setDeleteTarget(null);
      await loadCategories();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to delete category."));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingState label="Loading categories..." />;
  if (error) return <ErrorState message={error} onRetry={loadCategories} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-nuvio-gold font-medium">
            Taxonomy
          </p>
          <h1 className="font-serif text-3xl font-semibold text-nuvio-obsidian mt-1">
            Categories
          </h1>
          <p className="text-sm text-nuvio-taupe mt-1">
            Organize gifting categories, descriptions, and visual banners.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-nuvio-obsidian text-nuvio-ivory text-sm font-medium hover:bg-nuvio-charcoal transition-colors cursor-pointer self-start sm:self-auto"
        >
          <IconPlus className="w-4 h-4" />
          Add Category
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
            placeholder="Search categories..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-nuvio-border bg-nuvio-ivory/40 text-sm focus:outline-none focus:border-nuvio-gold focus:bg-white"
          />
        </div>
      </div>

      {filteredCategories.length === 0 ? (
        <EmptyState
          title="No categories found"
          description="Create your first category to begin organizing NUVIO products."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2 rounded-xl bg-nuvio-obsidian text-nuvio-ivory text-sm font-medium cursor-pointer"
            >
              Add Category
            </button>
          }
        />
      ) : (
        <div className="rounded-2xl bg-white border border-nuvio-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-nuvio-border bg-nuvio-ivory/70 text-[11px] uppercase tracking-wider text-nuvio-taupe">
                  <th className="py-3.5 px-4 font-medium">Category</th>
                  <th className="py-3.5 px-4 font-medium">Description</th>
                  <th className="py-3.5 px-4 font-medium">Status</th>
                  <th className="py-3.5 px-4 font-medium">Created</th>
                  <th className="py-3.5 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-nuvio-border text-sm">
                {filteredCategories.map((cat) => (
                  <tr
                    key={cat._id}
                    className="hover:bg-nuvio-ivory/50 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        {cat.image ? (
                          <img
                            src={cat.image}
                            alt={cat.name}
                            className="h-11 w-11 rounded-lg object-cover border border-nuvio-border bg-nuvio-alabaster shrink-0"
                          />
                        ) : (
                          <div className="h-11 w-11 rounded-lg border border-nuvio-border bg-nuvio-alabaster flex items-center justify-center text-xs text-nuvio-taupe shrink-0">
                            No Img
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-nuvio-obsidian">
                            {cat.name}
                          </p>
                          <p className="text-xs text-nuvio-taupe font-mono">
                            /{cat.slug}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-nuvio-taupe max-w-md">
                      <p className="line-clamp-2">
                        {cat.description || "No description"}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <ActiveBadge isActive={cat.isActive !== false} />
                    </td>
                    <td className="py-3.5 px-4 text-xs text-nuvio-taupe">
                      {formatDate(cat.createdAt)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(cat)}
                          title="Edit Category"
                          className="p-2 rounded-lg text-nuvio-taupe hover:text-nuvio-obsidian hover:bg-nuvio-alabaster transition-colors cursor-pointer"
                        >
                          <IconEdit className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(cat)}
                          title="Delete Category"
                          className="p-2 rounded-lg text-nuvio-taupe hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <IconTrash className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingCategory ? "Edit Category" : "Add Category"}
        subtitle="Manage category name, description, and display image."
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-nuvio-charcoal mb-1">
              Category Name *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Bespoke Hampers"
              className="w-full rounded-xl border border-nuvio-border px-3.5 py-2 text-sm focus:outline-none focus:border-nuvio-gold"
            />
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-nuvio-charcoal mb-1">
              Description
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              placeholder="Brief description of this category..."
              className="w-full rounded-xl border border-nuvio-border px-3.5 py-2 text-sm focus:outline-none focus:border-nuvio-gold"
            />
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-nuvio-charcoal mb-1">
              Image URL
            </label>
            <input
              type="text"
              value={form.image}
              onChange={(e) => setForm({ ...form, image: e.target.value })}
              placeholder="https://example.com/category.jpg"
              className="w-full rounded-xl border border-nuvio-border px-3.5 py-2 text-sm focus:outline-none focus:border-nuvio-gold"
            />
          </div>

          {editingCategory && (
            <label className="inline-flex items-center gap-2 text-sm text-nuvio-charcoal cursor-pointer">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) =>
                  setForm({ ...form, isActive: e.target.checked })
                }
                className="rounded border-nuvio-border accent-nuvio-gold"
              />
              Active Category
            </label>
          )}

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
                : editingCategory
                ? "Save Changes"
                : "Create Category"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Category"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? Categories with assigned products cannot be deleted until products are reassigned.`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
