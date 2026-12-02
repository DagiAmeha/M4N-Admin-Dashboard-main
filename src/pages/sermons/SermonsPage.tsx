import { useState, type FormEvent } from "react";
import { Plus, Pencil, Trash2, Mic2 } from "lucide-react";
import api from "../../api/axios";
import { apiErrorMessage } from "../../api/errors";
import useApiQuery from "../../api/useApiQuery";
import { requiredText, validDate, validateFile } from "../../lib/validation";
import { useFieldErrors } from "../../lib/useFieldErrors";
import type { Sermon, Category } from "../../types";
import Table from "../../components/ui/Table";
import Button from "../../components/ui/Button";
import Modal from "../../components/ui/Modal";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import { Input, Select } from "../../components/ui/Input";
import FileUpload from "../../components/ui/FileUpload";
import Badge from "../../components/ui/Badge";
import PageHeader from "../../components/ui/PageHeader";
import toast from "react-hot-toast";

export default function SermonsPage() {
  const categoryList = useApiQuery<{ data: Category[] }>(
    "/api/sermons/categories", "Couldn’t load categories.",
  );
  const categories = categoryList.data?.data ?? [];
  const [categoryFilter, setCategoryFilter] = useState("");
  const selectedCategory = categories.find((category) => category._id === categoryFilter)?._id
    ?? categories[0]?._id ?? "";
  const list = useApiQuery<{ data: Sermon[] }>(
    selectedCategory ? `/api/sermons/admin?categoryId=${encodeURIComponent(selectedCategory)}` : null,
    "Couldn’t load sermons.",
  );
  const sermons = list.data?.data ?? [];
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Sermon | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Sermon | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [pastorName, setPastorName] = useState("");
  const [date, setDate] = useState("");
  const [categoryInput, setCategoryInput] = useState("");
  const [isPremium, setIsPremium] = useState(false);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);

  const { errors, check, clear, reset } = useFieldErrors<
    "title" | "pastor" | "date" | "category" | "cover" | "audio"
  >();

  function openCreate() {
    if (categories.length === 0) {
      toast.error("Create a sermon category first.");
      return;
    }
    reset();
    setEditing(null);
    setTitle("");
    setPastorName("");
    setDate("");
    setCategoryInput(selectedCategory || categories[0]?._id || "");
    setIsPremium(false);
    setCoverFile(null);
    setAudioFile(null);
    setModalOpen(true);
  }

  function openEdit(s: Sermon) {
    reset();
    setEditing(s);
    setTitle(s.title);
    setPastorName(s.pastor_name);
    setDate(s.date?.slice(0, 10) ?? "");
    setCategoryInput(typeof s.category === "string" ? s.category : s.category?._id ?? "");
    setIsPremium(s.is_premium);
    setCoverFile(null);
    setAudioFile(null);
    setModalOpen(true);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const category = categories.find((entry) => entry._id === categoryInput);
    if (!check(event.currentTarget, {
      title: requiredText(title, "a title"),
      pastor: requiredText(pastorName, "the pastor’s name"),
      date: validDate(date) ? undefined : "Choose a valid date.",
      category: category ? undefined : "Choose a category.",
      cover: validateFile(coverFile, "image", !editing),
      audio: validateFile(audioFile, "audio"),
    }) || !category) return;
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("title", title.trim());
      fd.append("pastor_name", pastorName.trim());
      fd.append("date", date);
      fd.append("category", editing ? category._id : category.name);
      fd.append("is_premium", String(isPremium));
      if (coverFile) fd.append("cover_image", coverFile);
      if (audioFile) fd.append("audio_file", audioFile);

      if (editing) {
        await api.put(`/api/sermons/update/${encodeURIComponent(editing.slug)}`, fd);
        toast.success("Sermon updated");
      } else {
        await api.post("/api/sermons/create", fd);
        toast.success("Sermon created");
      }
      setModalOpen(false);
      if (selectedCategory !== categoryInput) setCategoryFilter(categoryInput);
      else list.reload();
    } catch (error) {
      toast.error(apiErrorMessage(error, "Couldn’t save the sermon."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await api.delete(`/api/sermons/delete/${encodeURIComponent(deleteTarget.slug)}`);
      toast.success("Sermon deleted");
      setDeleteTarget(null);
      list.reload();
    } catch (error) {
      toast.error(apiErrorMessage(error, "Couldn’t delete the sermon."));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Sermons"
        subtitle="Manage and publish sermon content"
        icon={Mic2}
        color="bg-indigo-600"
        count={sermons.length}
        action={
          <Button
            onClick={openCreate}
            disabled={categoryList.loading || Boolean(categoryList.error)}
            variant="light"
            className="w-full justify-center sm:w-auto"
          >
            <Plus size={16} />
            New Sermon
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <label htmlFor="sermon-category" className="text-sm font-medium text-gray-700">Category</label>
        <select
          id="sermon-category"
          value={selectedCategory}
          disabled={categories.length === 0}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 sm:w-auto"
        >
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <Table
        keyExtractor={(s) => s._id}
        loading={categoryList.loading || list.loading}
        error={categoryList.error ?? list.error}
        onRetry={categoryList.error ? categoryList.reload : list.reload}
        data={sermons}
        emptyMessage={categories.length > 0 ? "No sermons in this category" : "Create a category to add sermons"}
        columns={[
          {
            header: "Cover",
            cell: (s) =>
              s.cover_image ? (
                <img
                  src={s.cover_image}
                  alt={s.title}
                  className="w-10 h-10 rounded-lg object-cover"
                />
              ) : (
                <div className="w-10 h-10 bg-gray-100 rounded-lg" />
              ),
          },
          {
            header: "Title",
            cell: (s) => <span className="font-medium">{s.title}</span>,
          },
          { header: "Pastor", cell: (s) => s.pastor_name },
          {
            header: "Date",
            cell: (s) => s.date ? new Date(s.date).toLocaleDateString(undefined, { timeZone: "UTC" }) : "—",
          },
          {
            header: "Premium",
            cell: (s) =>
              s.is_premium ? (
                <Badge variant="purple">Premium</Badge>
              ) : (
                <Badge variant="gray">Free</Badge>
              ),
          },
          {
            header: "Audio",
            cell: (s) =>
              s.audio_needs_upload ? (
                <Badge variant="yellow">Re-upload required</Badge>
              ) : s.audio_file ? (
                <Badge variant="green">Yes</Badge>
              ) : (
                <Badge variant="gray">No</Badge>
              ),
          },
          {
            header: "Actions",
            cell: (s) => (
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" aria-label={`Edit ${s.title}`} onClick={() => openEdit(s)}>
                  <Pencil size={14} />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Delete ${s.title}`}
                  onClick={() => setDeleteTarget(s)}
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
        title={editing ? "Edit Sermon" : "New Sermon"}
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
              label="Pastor Name *"
              required
              value={pastorName}
              error={errors.pastor}
              onChange={(e) => { setPastorName(e.target.value); clear("pastor"); }}
            />
            <Input
              label="Date *"
              required
              type="date"
              value={date}
              error={errors.date}
              onChange={(e) => { setDate(e.target.value); clear("date"); }}
            />
            <Select
              label="Category *"
              required
              value={categoryInput}
              error={errors.category}
              onChange={(e) => { setCategoryInput(e.target.value); clear("category"); }}
            >
              <option value="">Choose a category</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <div className="flex items-center gap-3 self-end pb-1">
              <input
                id="premium"
                type="checkbox"
                checked={isPremium}
                onChange={(e) => setIsPremium(e.target.checked)}
                className="w-4 h-4 accent-indigo-600"
              />
              <label
                htmlFor="premium"
                className="text-sm font-medium text-gray-700"
              >
                Premium content
              </label>
            </div>
            <div className="md:col-span-2">
              <FileUpload
                label="Cover image"
                kind="image"
                value={coverFile}
                required={!editing}
                error={errors.cover}
                onChange={(file) => { setCoverFile(file); clear("cover"); }}
                current={editing?.cover_image ? "Keep current cover" : undefined}
              />
            </div>
            <div className="md:col-span-2">
              <FileUpload
                label="Audio file (optional)"
                kind="audio"
                value={audioFile}
                error={errors.audio}
                onChange={(file) => { setAudioFile(file); clear("audio"); }}
                current={editing?.audio_file ? "Keep current audio" : undefined}
              />
              {editing?.audio_needs_upload && (
                <p className="mt-2 text-sm text-amber-700">
                  Re-upload the audio to restore playback and downloads.
                </p>
              )}
            </div>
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
        message={`Delete sermon "${deleteTarget?.title}"? This action cannot be undone.`}
      />
    </div>
  );
}
