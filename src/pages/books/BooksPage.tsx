import { useState, type FormEvent } from "react";
import { Plus, Pencil, Trash2, BookOpen } from "lucide-react";
import PageHeader from "../../components/ui/PageHeader";
import api from "../../api/axios";
import { apiErrorMessage } from "../../api/errors";
import useApiQuery from "../../api/useApiQuery";
import { positivePrice, requiredText, validateFile } from "../../lib/validation";
import { useFieldErrors } from "../../lib/useFieldErrors";
import type { Book } from "../../types";
import Table from "../../components/ui/Table";
import Button from "../../components/ui/Button";
import Modal from "../../components/ui/Modal";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import { Input, Textarea } from "../../components/ui/Input";
import FileUpload from "../../components/ui/FileUpload";
import toast from "react-hot-toast";

export default function BooksPage() {
  const list = useApiQuery<{ data: Book[] }>("/api/books", "Couldn’t load books.");
  const books = list.data?.data ?? [];
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Book | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Book | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [bookFile, setBookFile] = useState<File | null>(null);

  const { errors, check, clear, reset } = useFieldErrors<
    "title" | "author" | "price" | "category" | "description" | "cover" | "file"
  >();

  function openCreate() {
    reset();
    setEditing(null);
    setTitle("");
    setAuthor("");
    setPrice("");
    setCategory("");
    setDescription("");
    setCoverFile(null);
    setBookFile(null);
    setModalOpen(true);
  }

  function openEdit(b: Book) {
    reset();
    setEditing(b);
    setTitle(b.title);
    setAuthor(b.author);
    setPrice(String(b.price));
    setCategory(b.category);
    setDescription(b.description ?? "");
    setCoverFile(null);
    setBookFile(null);
    setModalOpen(true);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    if (!check(event.currentTarget, {
      title: requiredText(title, "a title"),
      author: requiredText(author, "an author"),
      price: positivePrice(price) === null ? "Enter a price above 0." : undefined,
      category: requiredText(category, "a category"),
      description: requiredText(description, "a description"),
      cover: validateFile(coverFile, "image", !editing),
      file: validateFile(bookFile, "pdf", !editing),
    })) return;
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("title", title.trim());
      fd.append("author", author.trim());
      fd.append("price", price.trim());
      fd.append("category", category.trim());
      fd.append("description", description.trim());
      if (coverFile) fd.append("coverImage", coverFile);
      if (bookFile) fd.append("file", bookFile);

      if (editing) {
        await api.put(`/api/books/update/${editing._id}`, fd);
        toast.success("Book updated");
      } else {
        await api.post("/api/books/create", fd);
        toast.success("Book created");
      }
      setModalOpen(false);
      list.reload();
    } catch (error) {
      toast.error(apiErrorMessage(error, "Couldn’t save the book."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await api.delete(`/api/books/delete/${deleteTarget._id}`);
      toast.success("Book deleted");
      setDeleteTarget(null);
      list.reload();
    } catch (error) {
      toast.error(apiErrorMessage(error, "Couldn’t delete the book."));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Books"
        subtitle="Manage book library and digital content"
        icon={BookOpen}
        color="bg-blue-600"
        count={books.length}
        action={
          <Button
            onClick={openCreate}
            variant="light"
            className="w-full justify-center sm:w-auto"
          >
            <Plus size={16} />
            New Book
          </Button>
        }
      />

      <Table
        keyExtractor={(b) => b._id}
        loading={list.loading}
        error={list.error}
        onRetry={list.reload}
        data={books}
        emptyMessage="No books yet"
        columns={[
          {
            header: "Cover",
            cell: (b) =>
              b.coverImage ? (
                <img
                  src={b.coverImage}
                  alt={b.title}
                  className="w-10 h-14 rounded object-cover"
                />
              ) : (
                <div className="w-10 h-14 bg-gray-100 rounded" />
              ),
          },
          {
            header: "Title",
            cell: (b) => <span className="font-medium">{b.title}</span>,
          },
          { header: "Author", cell: (b) => b.author },
          { header: "Category", cell: (b) => b.category },
          { header: "Price", cell: (b) => `ETB ${b.price.toLocaleString()}` },
          {
            header: "Actions",
            cell: (b) => (
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" aria-label={`Edit ${b.title}`} onClick={() => openEdit(b)}>
                  <Pencil size={14} />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Delete ${b.title}`}
                  onClick={() => setDeleteTarget(b)}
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
        title={editing ? "Edit Book" : "New Book"}
        size="xl"
      >
        <form onSubmit={handleSave} noValidate>
          <fieldset disabled={saving} className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Input
              label="Title *"
              required
              value={title}
              error={errors.title}
              onChange={(e) => { setTitle(e.target.value); clear("title"); }}
              containerClassName="md:col-span-2"
            />
            <Input
              label="Author *"
              required
              value={author}
              error={errors.author}
              onChange={(e) => { setAuthor(e.target.value); clear("author"); }}
            />
            <Input
              label="Price (ETB) *"
              required
              type="number"
              min="0"
              step="any"
              value={price}
              error={errors.price}
              onChange={(e) => { setPrice(e.target.value); clear("price"); }}
            />
            <Input
              label="Category *"
              required
              value={category}
              error={errors.category}
              onChange={(e) => { setCategory(e.target.value); clear("category"); }}
              placeholder="e.g. Theology"
            />
            <Textarea
              label="Description *"
              required
              value={description}
              error={errors.description}
              onChange={(e) => { setDescription(e.target.value); clear("description"); }}
              containerClassName="md:col-span-2"
            />
            <FileUpload
              label="Cover image"
              kind="image"
              value={coverFile}
              required={!editing}
              error={errors.cover}
              onChange={(file) => { setCoverFile(file); clear("cover"); }}
              current={editing?.coverImage ? "Keep current cover" : undefined}
            />
            <FileUpload
              label="Book PDF"
              kind="pdf"
              value={bookFile}
              required={!editing}
              error={errors.file}
              onChange={(file) => { setBookFile(file); clear("file"); }}
              current={editing ? "Keep current PDF" : undefined}
            />
          </fieldset>
          <div className="flex flex-col-reverse gap-2 pt-4 sm:flex-row sm:justify-end sm:gap-3">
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
        message={`Delete book "${deleteTarget?.title}"? This action cannot be undone.`}
      />
    </div>
  );
}
