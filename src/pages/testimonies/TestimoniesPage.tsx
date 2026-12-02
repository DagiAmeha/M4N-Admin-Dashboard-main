import { useState, type FormEvent } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Heart,
  MessageCircle,
  Eye,
  MessageSquareHeart,
} from "lucide-react";
import PageHeader from "../../components/ui/PageHeader";
import api from "../../api/axios";
import { apiErrorMessage } from "../../api/errors";
import useApiQuery from "../../api/useApiQuery";
import { maxTestimonyImages, requiredText, validateFiles, youtubeId as parseVideoId } from "../../lib/validation";
import { useFieldErrors } from "../../lib/useFieldErrors";
import type { PaginatedResponse, Testimony } from "../../types";
import Table from "../../components/ui/Table";
import Button from "../../components/ui/Button";
import Modal from "../../components/ui/Modal";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import { Input, Textarea } from "../../components/ui/Input";
import FileUpload from "../../components/ui/FileUpload";
import Pagination from "../../components/ui/Pagination";
import toast from "react-hot-toast";

export default function TestimoniesPage() {
  const [page, setPage] = useState(1);
  const list = useApiQuery<PaginatedResponse<Testimony>>(
    `/api/testimonies?page=${page}&limit=10`, "Couldn’t load testimonies.",
  );
  const testimonies = list.data?.data ?? [];
  const pages = list.data?.pagination?.pages ?? 1;
  const total = list.data?.pagination?.total ?? 0;

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Testimony | null>(null);
  const [viewTarget, setViewTarget] = useState<Testimony | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Testimony | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [textContent, setTextContent] = useState("");
  const [verse, setVerse] = useState("");
  const [postedBy, setPostedBy] = useState("");
  const [youtubeId, setYoutubeId] = useState("");
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);

  const { errors, check, clear, reset } = useFieldErrors<
    "title" | "content" | "postedBy" | "youtube" | "images"
  >();
  const imageSlots = Math.max(0, maxTestimonyImages - existingImages.length);
  const viewVideoId = viewTarget?.youtube_video_id ? parseVideoId(viewTarget.youtube_video_id) : null;

  function openCreate() {
    reset();
    setEditing(null);
    setTitle("");
    setTextContent("");
    setVerse("");
    setPostedBy("");
    setYoutubeId("");
    setImageFiles([]);
    setExistingImages([]);
    setModalOpen(true);
  }

  function openEdit(t: Testimony) {
    reset();
    setEditing(t);
    setTitle(t.title);
    setTextContent(t.text_content);
    setVerse(t.verse ?? "");
    setPostedBy(t.posted_by);
    setYoutubeId(t.youtube_video_id ?? "");
    setImageFiles([]);
    setExistingImages(t.images ?? []);
    setModalOpen(true);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const videoInput = youtubeId.trim();
    const video = parseVideoId(videoInput) ?? (videoInput === editing?.youtube_video_id ? videoInput : null);
    if (!check(event.currentTarget, {
      title: requiredText(title, "a title", 3),
      content: requiredText(textContent, "the testimony", 10),
      postedBy: requiredText(postedBy, "a name"),
      youtube: videoInput && !video ? "Enter a YouTube link or video ID." : undefined,
      images: validateFiles(imageFiles, "image", imageSlots),
    })) return;
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("title", title.trim());
      fd.append("text_content", textContent.trim());
      fd.append("posted_by", postedBy.trim());
      if (editing || verse.trim()) fd.append("verse", verse.trim());
      if (editing || video) fd.append("youtube_video_id", video ?? "");
      if (editing) fd.append("images", JSON.stringify(existingImages));
      imageFiles.forEach((f) => fd.append("images", f));

      if (editing) {
        await api.put(`/api/testimonies/${editing.id}`, fd);
        toast.success("Testimony updated");
      } else {
        await api.post("/api/testimonies", fd);
        toast.success("Testimony created");
      }
      setModalOpen(false);
      if (!editing && page !== 1) setPage(1);
      else list.reload();
    } catch (error) {
      toast.error(apiErrorMessage(error, "Couldn’t save the testimony."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await api.delete(`/api/testimonies/${deleteTarget.id}`);
      toast.success("Testimony deleted");
      setDeleteTarget(null);
      if (testimonies.length === 1 && page > 1) setPage(page - 1);
      else list.reload();
    } catch (error) {
      toast.error(apiErrorMessage(error, "Couldn’t delete the testimony."));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Testimonies"
        subtitle="Review and manage community testimonies"
        icon={MessageSquareHeart}
        color="bg-pink-500"
        count={total}
        action={
          <Button
            onClick={openCreate}
            variant="light"
            className="w-full justify-center sm:w-auto"
          >
            <Plus size={16} />
            New Testimony
          </Button>
        }
      />

      <Table
        keyExtractor={(t) => String(t.id)}
        loading={list.loading}
        error={list.error}
        onRetry={list.reload}
        data={testimonies}
        emptyMessage="No testimonies yet"
        columns={[
          {
            header: "Title",
            cell: (t) => <span className="font-medium">{t.title}</span>,
          },
          { header: "Posted by", cell: (t) => t.posted_by },
          {
            header: "Stats",
            cell: (t) => (
              <div className="flex items-center gap-3 text-gray-500 text-xs">
                <span className="flex items-center gap-1">
                  <Heart size={12} />
                  {t.like_count ?? t.likes?.length ?? 0}
                </span>
                <span className="flex items-center gap-1">
                  <MessageCircle size={12} />
                  {t.comment_count ?? t.comments?.length ?? 0}
                </span>
              </div>
            ),
          },
          {
            header: "Images",
            cell: (t) =>
              t.images?.length > 0 ? (
                <span className="text-xs text-gray-500">
                  {t.images.length} {t.images.length === 1 ? "image" : "images"}
                </span>
              ) : (
                <span className="text-xs text-gray-400">None</span>
              ),
          },
          {
            header: "Date",
            cell: (t) => new Date(t.createdAt).toLocaleDateString(),
          },
          {
            header: "Actions",
            cell: (t) => (
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`View ${t.title}`}
                  onClick={() => setViewTarget(t)}
                >
                  <Eye size={14} />
                </Button>
                <Button variant="ghost" size="sm" aria-label={`Edit ${t.title}`} onClick={() => openEdit(t)}>
                  <Pencil size={14} />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Delete ${t.title}`}
                  onClick={() => setDeleteTarget(t)}
                >
                  <Trash2 size={14} className="text-red-500" />
                </Button>
              </div>
            ),
          },
        ]}
      />

      <Pagination page={page} pages={pages} total={total} onChange={setPage} />

      {/* Create/Edit Modal */}
      <Modal
        open={modalOpen}
        busy={saving}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Testimony" : "New Testimony"}
        size="xl"
      >
        <form onSubmit={handleSave} noValidate>
          <fieldset disabled={saving} className="space-y-4">
            <Input
              label="Title *"
              required
              value={title}
              error={errors.title}
              onChange={(e) => { setTitle(e.target.value); clear("title"); }}
            />
            <Input
              label="Posted by *"
              required
              value={postedBy}
              error={errors.postedBy}
              onChange={(e) => { setPostedBy(e.target.value); clear("postedBy"); }}
              placeholder="Name of the person"
            />
            <Textarea
              label="Content *"
              required
              value={textContent}
              error={errors.content}
              onChange={(e) => { setTextContent(e.target.value); clear("content"); }}
            />
            <Input
              label="Bible Verse (optional)"
              value={verse}
              onChange={(e) => setVerse(e.target.value)}
              placeholder="e.g. John 3:16"
            />
            <Input
              label="YouTube link or video ID (optional)"
              value={youtubeId}
              error={errors.youtube}
              onChange={(e) => { setYoutubeId(e.target.value); clear("youtube"); }}
            />
            <FileUpload
              label={`Images (up to ${maxTestimonyImages})`}
              kind="image"
              multiple
              value={imageFiles}
              limit={imageSlots}
              error={errors.images}
              onChange={(files) => { setImageFiles(files); clear("images"); }}
            />
            {editing && existingImages.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {existingImages.map((image) => (
                  <div key={image} className="relative">
                    <img src={image} alt="Existing testimony" className="h-16 w-16 rounded object-cover" />
                    <button type="button" onClick={() => {
                      setExistingImages((images) => images.filter((item) => item !== image));
                      clear("images");
                    }}
                      className="absolute -right-2 -top-2 rounded-full bg-red-600 px-1.5 text-white" aria-label="Remove image">
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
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

      {/* View Modal */}
      <Modal
        open={!!viewTarget}
        onClose={() => setViewTarget(null)}
        title={viewTarget?.title ?? ""}
        size="xl"
      >
        {viewTarget && (
          <div className="space-y-4">
            <div>
              <p className="text-xs text-gray-500 mb-1">
                Posted by: <strong>{viewTarget.posted_by}</strong>
              </p>
              {viewTarget.verse && (
                <p className="text-sm italic text-indigo-600">
                  "{viewTarget.verse}"
                </p>
              )}
            </div>
            <p className="text-sm text-gray-700 whitespace-pre-wrap">
              {viewTarget.text_content}
            </p>
            {viewTarget.images?.length > 0 && (
              <div className="flex gap-2 flex-wrap">
                {viewTarget.images.map((img, i) => (
                  <img
                    key={i}
                    src={img}
                    alt=""
                    className="w-20 h-20 object-cover rounded-lg"
                  />
                ))}
              </div>
            )}
            {viewVideoId && (
              <a
                href={`https://www.youtube.com/watch?v=${viewVideoId}`}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-blue-600 underline"
              >
                Watch on YouTube
              </a>
            )}
            <div className="border-t pt-4">
              <p className="text-sm font-semibold text-gray-700 mb-2">
                Comments ({viewTarget.comments?.length ?? 0})
              </p>
              {!viewTarget.comments?.length && (
                <p className="text-sm text-gray-400">No comments</p>
              )}
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {viewTarget.comments?.map((c, i) => (
                  <div key={i} className="bg-gray-50 rounded-lg p-3 text-sm">
                    <p className="font-medium text-gray-800">{c.posted_by}</p>
                    <p className="text-gray-600 mt-0.5">{c.text}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(c.created_at).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        message={`Delete testimony "${deleteTarget?.title}"? This action cannot be undone.`}
      />
    </div>
  );
}
