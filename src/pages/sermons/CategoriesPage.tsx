import { useState, type FormEvent } from "react";
import { Plus, Pencil, Trash2, Star } from "lucide-react";
import PageHeader from "../../components/ui/PageHeader";
import api from "../../api/axios";
import { apiErrorMessage } from "../../api/errors";
import useApiQuery from "../../api/useApiQuery";
import { requiredText, validateFile } from "../../lib/validation";
import { useFieldErrors } from "../../lib/useFieldErrors";
import type { Category } from "../../types";
import Table from "../../components/ui/Table";
import Button from "../../components/ui/Button";
import Modal from "../../components/ui/Modal";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import { Input, Textarea } from "../../components/ui/Input";
import FileUpload from "../../components/ui/FileUpload";
import toast from "react-hot-toast";

export default function CategoriesPage() {
  const list = useApiQuery<{ data: Category[] }>("/api/sermons/categories", "Couldn’t load categories.");
  const categories = list.data?.data ?? [];
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);

  const { errors, check, clear, reset } = useFieldErrors<"name" | "image">();

  function openCreate() {
    reset();
    setEditing(null);
    setName("");
    setDescription("");
    setImageFile(null);
    setModalOpen(true);
  }

  function openEdit(cat: Category) {
    reset();
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description ?? "");
    setImageFile(null);
    setModalOpen(true);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const normalizedName = name.trim().toLowerCase();
    const duplicate = categories.some((category) =>
      category._id !== editing?._id && category.name.toLowerCase() === normalizedName);
    if (!check(event.currentTarget, {
      name: requiredText(name, "a name") ?? (duplicate ? "This name already exists." : undefined),
      image: validateFile(imageFile, "image", !editing),
    })) return;
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("name", name.trim());
      fd.append("description", description.trim());
      if (imageFile) fd.append("image", imageFile);
      if (editing) {
        await api.put(`/api/sermons/categories/${editing._id}`, fd);
        toast.success("Category updated");
      } else {
        await api.post("/api/sermons/categories", fd);
        toast.success("Category created");
      }
      setModalOpen(false);
      list.reload();
    } catch (error) {
      toast.error(apiErrorMessage(error, "Couldn’t save the category."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await api.delete(`/api/sermons/categories/${deleteTarget._id}`);
      toast.success("Category deleted");
      setDeleteTarget(null);
      list.reload();
    } catch (error) {
      toast.error(apiErrorMessage(error, "Couldn’t delete the category."));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Sermon Categories"
        subtitle="Organize sermons into categories"
        icon={Star}
        color="bg-yellow-500"
        count={categories.length}
        action={
          <Button
            onClick={openCreate}
            variant="light"
            className="w-full justify-center sm:w-auto"
          >
            <Plus size={16} />
            New Category
          </Button>
        }
      />

      <Table
        keyExtractor={(c) => c._id}
        loading={list.loading}
        error={list.error}
        onRetry={list.reload}
        data={categories}
        emptyMessage="No categories yet"
        columns={[
          {
            header: "Image",
            cell: (c) =>
              c.imageUrl ? (
                <img
                  src={c.imageUrl}
                  alt={c.name}
                  className="w-10 h-10 rounded-lg object-cover"
                />
              ) : (
                <div className="w-10 h-10 bg-gray-100 rounded-lg" />
              ),
          },
          {
            header: "Name",
            cell: (c) => <span className="font-medium">{c.name}</span>,
          },
          {
            header: "Description",
            cell: (c) => (
              <span className="text-gray-500 truncate max-w-xs block">
                {c.description ?? "—"}
              </span>
            ),
          },
          {
            header: "Actions",
            cell: (c) => (
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" aria-label={`Edit ${c.name}`} onClick={() => openEdit(c)}>
                  <Pencil size={14} />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Delete ${c.name}`}
                  onClick={() => setDeleteTarget(c)}
                >
                  <Trash2 size={14} className="text-red-500" />
                </Button>
              </div>
            ),
          },
        ]}
      />

      <Modal
        open={modalOpen}
        busy={saving}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Category" : "New Category"}
      >
        <form onSubmit={handleSave} noValidate className="space-y-4">
          <fieldset disabled={saving} className="space-y-4">
            <Input
              label="Name *"
              required
              value={name}
              error={errors.name}
              onChange={(e) => { setName(e.target.value); clear("name"); }}
              placeholder="e.g. Faith & Prayer"
            />
            <Textarea
              label="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional description"
            />
            <FileUpload
              label="Category image"
              kind="image"
              value={imageFile}
              required={!editing}
              error={errors.image}
              onChange={(file) => { setImageFile(file); clear("image"); }}
              current={editing?.imageUrl ? "Keep current image" : undefined}
            />
          </fieldset>
          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end sm:gap-3">
            <Button
              variant="secondary"
              onClick={() => setModalOpen(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        message={`Delete “${deleteTarget?.name}”? Move any sermons in this category first.`}
      />
    </div>
  );
}
