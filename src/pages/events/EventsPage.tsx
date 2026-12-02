import { useState, type FormEvent } from "react";
import { Plus, Pencil, Trash2, Users, Calendar, Eye } from "lucide-react";
import PageHeader from "../../components/ui/PageHeader";
import api from "../../api/axios";
import { apiErrorMessage } from "../../api/errors";
import useApiQuery from "../../api/useApiQuery";
import { requiredText, validateFile, wholeNumber } from "../../lib/validation";
import { useFieldErrors } from "../../lib/useFieldErrors";
import type { Event, PaginatedResponse } from "../../types";
import Table from "../../components/ui/Table";
import Button from "../../components/ui/Button";
import Modal from "../../components/ui/Modal";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import { Input, Textarea } from "../../components/ui/Input";
import FileUpload from "../../components/ui/FileUpload";
import ErrorNotice from "../../components/ui/ErrorNotice";
import Badge from "../../components/ui/Badge";
import Pagination from "../../components/ui/Pagination";
import toast from "react-hot-toast";

interface RegisteredUserItem {
  _id: string;
  username: string;
  email?: string;
  phone_number?: string;
  profile_image?: string;
  registeredAt?: string;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (typeof value === "object" && value !== null) {
    return value as Record<string, unknown>;
  }
  return null;
}

function pickString(
  source: Record<string, unknown>,
  keys: string[],
): string | undefined {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.trim().length > 0) {
      return value;
    }
  }
  return undefined;
}

function normalizeRegisteredUsers(value: unknown): RegisteredUserItem[] {
  if (!Array.isArray(value)) return [];

  const users: RegisteredUserItem[] = [];

  value.forEach((item, index) => {
    const itemRecord = asRecord(item);
    if (!itemRecord) return;

    const nestedUser = asRecord(itemRecord.user);
    const source = nestedUser ?? itemRecord;

    const normalized: RegisteredUserItem = {
      _id:
        pickString(itemRecord, ["_id", "id"]) ??
        pickString(source, ["_id", "id"]) ??
        `user-${index}`,
      username:
        pickString(source, ["username", "name"]) ??
        pickString(itemRecord, ["username", "name"]) ??
        "Unknown user",
    };

    const email =
      pickString(source, ["email"]) ?? pickString(itemRecord, ["email"]);
    const phoneNumber =
      pickString(source, ["phone_number", "phone", "phoneNumber"]) ??
      pickString(itemRecord, ["phone_number", "phone", "phoneNumber"]);
    const profileImage =
      pickString(source, ["profile_image", "avatar", "profileImage"]) ??
      pickString(itemRecord, ["profile_image", "avatar", "profileImage"]);
    const registeredAt =
      pickString(itemRecord, [
        "registeredAt",
        "register_at",
        "registered_at",
        "createdAt",
      ]) ??
      pickString(source, [
        "registeredAt",
        "register_at",
        "registered_at",
        "createdAt",
      ]);

    if (email) normalized.email = email;
    if (phoneNumber) normalized.phone_number = phoneNumber;
    if (profileImage) normalized.profile_image = profileImage;
    if (registeredAt) normalized.registeredAt = registeredAt;

    users.push(normalized);
  });

  return users;
}

function localDateTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function EventsPage() {
  const [page, setPage] = useState(1);
  const list = useApiQuery<PaginatedResponse<Event>>(
    `/api/events?page=${page}&limit=10`, "Couldn’t load events.",
  );
  const events = list.data?.data ?? [];
  const pages = list.data?.pagination?.pages ?? 1;
  const total = list.data?.pagination?.total ?? 0;
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Event | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Event | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [registrationsEvent, setRegistrationsEvent] = useState<Event | null>(null);
  const registrations = useApiQuery<{ data: unknown }>(
    registrationsEvent ? `/api/events/${registrationsEvent._id}/registrations` : null,
    "Couldn’t load registrations.",
  );
  const payload = registrations.data?.data ?? registrations.data;
  const payloadRecord = asRecord(payload);
  const registeredUsers = normalizeRegisteredUsers(
    Array.isArray(payload) ? payload : payloadRecord?.registrations ?? payloadRecord?.users,
  );

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dateTime, setDateTime] = useState("");
  const [location, setLocation] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [allowsRegistration, setAllowsRegistration] = useState(true);
  const [isFull, setIsFull] = useState(false);
  const [capacity, setCapacity] = useState("");
  const { errors, check, clear, reset } = useFieldErrors<
    "title" | "description" | "dateTime" | "location" | "capacity" | "cover"
  >();

  function openCreate() {
    setEditing(null);
    setTitle("");
    setDescription("");
    setDateTime("");
    setLocation("");
    setCoverFile(null);
    setAllowsRegistration(true);
    setIsFull(false);
    setCapacity("");
    reset();
    setModalOpen(true);
  }

  function openEdit(ev: Event) {
    setEditing(ev);
    setTitle(ev.title);
    setDescription(ev.description);
    setDateTime(localDateTime(ev.date_time));
    setLocation(ev.location);
    setCoverFile(null);
    setAllowsRegistration(ev.allows_registration);
    setIsFull(ev.manually_full ?? (ev.is_full &&
      (ev.capacity == null || ev.registration_count < ev.capacity)));
    setCapacity(ev.capacity == null ? "" : String(ev.capacity));
    reset();
    setModalOpen(true);
  }

  function closeRegistrationsModal() {
    setRegistrationsEvent(null);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const date = new Date(dateTime);
    const isoDate = Number.isFinite(date.getTime()) ? date.toISOString() : undefined;
    const validTime = isoDate && localDateTime(isoDate) === dateTime;
    if (!check(event.currentTarget, {
      title: requiredText(title, "a title", 3),
      description: requiredText(description, "a description"),
      dateTime: validTime ? undefined : "Choose a valid date and time.",
      location: requiredText(location, "a location"),
      cover: validateFile(coverFile, "image"),
      capacity: capacity && wholeNumber(capacity) === null ? "Enter a whole number above 0." : undefined,
    }) || !isoDate) return;

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("title", title.trim());
      fd.append("description", description.trim());
      fd.append("date_time", editing && localDateTime(editing.date_time) === dateTime
        ? editing.date_time : isoDate);
      fd.append("location", location.trim());
      fd.append("allows_registration", String(allowsRegistration));
      fd.append("capacity", capacity);
      if (editing) fd.append("is_full", String(isFull));
      if (coverFile) fd.append("cover_image", coverFile);

      if (editing) {
        await api.put(`/api/events/${editing._id}`, fd);
        toast.success("Event updated");
      } else {
        await api.post("/api/events", fd);
        toast.success("Event created");
      }
      setModalOpen(false);
      list.reload();
    } catch (error) {
      toast.error(apiErrorMessage(error, "Couldn’t save the event."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await api.delete(`/api/events/${deleteTarget._id}`);
      toast.success("Event deleted");
      setDeleteTarget(null);
      if (events.length === 1 && page > 1) setPage(page - 1);
      else list.reload();
    } catch (error) {
      toast.error(apiErrorMessage(error, "Couldn’t delete the event."));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Events"
        subtitle="Schedule and manage church events"
        icon={Calendar}
        color="bg-green-600"
        count={total}
        action={
          <Button
            onClick={openCreate}
            variant="light"
            className="w-full justify-center sm:w-auto"
          >
            <Plus size={16} />
            New Event
          </Button>
        }
      />

      <Table
        keyExtractor={(e) => e._id}
        loading={list.loading}
        error={list.error}
        onRetry={list.reload}
        data={events}
        emptyMessage="No events yet"
        columns={[
          {
            header: "Cover",
            cell: (e) =>
              e.cover_image ? (
                <img
                  src={e.cover_image}
                  alt={e.title}
                  className="w-10 h-10 rounded-lg object-cover"
                />
              ) : (
                <div className="w-10 h-10 bg-gray-100 rounded-lg" />
              ),
          },
          {
            header: "Title",
            cell: (e) => <span className="font-medium">{e.title}</span>,
          },
          {
            header: "Date & Time",
            cell: (e) => new Date(e.date_time).toLocaleString(),
          },
          { header: "Location", cell: (e) => e.location },
          {
            header: "Registrations",
            cell: (e) => (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <Users size={14} className="text-gray-400" />
                  <span>{e.registration_count}{e.capacity != null ? ` / ${e.capacity}` : ""}</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-indigo-600 hover:text-indigo-700"
                  onClick={() => {
                    setRegistrationsEvent(e);
                    registrations.reload();
                  }}
                >
                  <Eye size={14} />
                  View
                </Button>
              </div>
            ),
          },
          {
            header: "Status",
            cell: (e) => !e.allows_registration
              ? <Badge variant="gray">Registration off</Badge>
              : e.is_full
                ? <Badge variant="red">Full</Badge>
                : <Badge variant="green">Open</Badge>,
          },
          {
            header: "Actions",
            cell: (e) => (
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" aria-label={`Edit ${e.title}`} onClick={() => openEdit(e)}>
                  <Pencil size={14} />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Delete ${e.title}`}
                  onClick={() => setDeleteTarget(e)}
                >
                  <Trash2 size={14} className="text-red-500" />
                </Button>
              </div>
            ),
          },
        ]}
      />

      <Pagination page={page} pages={pages} total={total} onChange={setPage} />

      <Modal
        open={Boolean(registrationsEvent)}
        onClose={closeRegistrationsModal}
        title={
          registrationsEvent
            ? `Registered Users - ${registrationsEvent.title}`
            : "Registered Users"
        }
        size="xl"
      >
        {registrations.loading ? (
          <div className="py-10 text-center">
            <div className="inline-flex items-center gap-2 text-gray-500">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
              <span className="text-sm">Loading registrations...</span>
            </div>
          </div>
        ) : registrations.error ? (
          <div className="py-8">
            <ErrorNotice message={registrations.error} onRetry={registrations.reload} />
          </div>
        ) : registeredUsers.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-500">
            No users registered for this event yet.
          </p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-gray-200">
            <div className="overflow-x-auto">
              <table className="w-full min-w-160 divide-y divide-gray-100">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-gray-500">
                      User
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-gray-500">
                      Email
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-gray-500">
                      Phone
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-gray-500">
                      Registered At
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {registeredUsers.map((u) => (
                    <tr key={u._id} className="bg-white">
                      <td className="px-4 py-3 text-sm text-gray-700">
                        <div className="flex items-center gap-3">
                          {u.profile_image ? (
                            <img
                              src={u.profile_image}
                              alt={u.username}
                              className="h-9 w-9 rounded-full object-cover"
                            />
                          ) : (
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700">
                              {(
                                u.username.trim().charAt(0) || "U"
                              ).toUpperCase()}
                            </div>
                          )}
                          <span className="font-medium text-gray-900">
                            {u.username}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">
                        {u.email ?? <span className="text-gray-400">-</span>}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">
                        {u.phone_number ?? (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">
                        {u.registeredAt ? (
                          new Date(u.registeredAt).toLocaleString()
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="flex justify-end pt-4">
          <Button variant="secondary" onClick={closeRegistrationsModal}>
            Close
          </Button>
        </div>
      </Modal>

      <Modal
        open={modalOpen}
        busy={saving}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Event" : "New Event"}
        size="xl"
      >
        <form onSubmit={handleSave} noValidate>
          <fieldset disabled={saving} className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Input
              label="Title *"
              required
              value={title}
              placeholder="e.g. Sunday service"
              error={errors.title}
              onChange={(e) => {
                setTitle(e.target.value);
                clear("title");
              }}
              containerClassName="md:col-span-2"
            />
            <Textarea
              label="Description *"
              required
              value={description}
              error={errors.description}
              onChange={(e) => {
                setDescription(e.target.value);
                clear("description");
              }}
              containerClassName="md:col-span-2"
            />
            <Input
              label="Date and time (local) *"
              required
              type="datetime-local"
              value={dateTime}
              error={errors.dateTime}
              onChange={(e) => {
                setDateTime(e.target.value);
                clear("dateTime");
              }}
            />
            <Input
              label="Location *"
              required
              value={location}
              placeholder="e.g. Main Sanctuary / Online"
              error={errors.location}
              onChange={(e) => {
                setLocation(e.target.value);
                clear("location");
              }}
            />
            <FileUpload
              label="Cover image (optional)"
              kind="image"
              value={coverFile}
              error={errors.cover}
              onChange={(file) => { setCoverFile(file); clear("cover"); }}
              current={editing?.cover_image ? "Keep current cover" : undefined}
            />
            <Input
              label="Registration capacity"
              type="number"
              min="1"
              step="1"
              placeholder="Unlimited"
              value={capacity}
              error={errors.capacity}
              onChange={(e) => {
                setCapacity(e.target.value);
                clear("capacity");
              }}
            />
            <div className="flex items-center gap-3">
              <input
                id="allows_reg"
                type="checkbox"
                checked={allowsRegistration}
                onChange={(e) => setAllowsRegistration(e.target.checked)}
                className="w-4 h-4 accent-indigo-600"
              />
              <label
                htmlFor="allows_reg"
                className="text-sm font-medium text-gray-700"
              >
                Allow registration
              </label>
            </div>
            {editing && (
              <div className="flex items-center gap-3">
                <input
                  id="is_full"
                  type="checkbox"
                  checked={isFull}
                  onChange={(e) => setIsFull(e.target.checked)}
                  className="w-4 h-4 accent-red-600"
                />
                <label
                  htmlFor="is_full"
                  className="text-sm font-medium text-gray-700"
                >
                  Mark as full
                </label>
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

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        message={`Delete event "${deleteTarget?.title}"? This action cannot be undone.`}
      />
    </div>
  );
}
