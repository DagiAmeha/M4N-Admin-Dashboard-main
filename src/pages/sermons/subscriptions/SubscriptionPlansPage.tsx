import { useState, type FormEvent } from "react";
import { Plus, CreditCard, Pencil, Trash2 } from "lucide-react";
import PageHeader from "../../../components/ui/PageHeader";
import api from "../../../api/axios";
import { apiErrorMessage } from "../../../api/errors";
import useApiQuery from "../../../api/useApiQuery";
import { positivePrice, requiredText, wholeNumber } from "../../../lib/validation";
import { useFieldErrors } from "../../../lib/useFieldErrors";
import type { SubscriptionPlan } from "../../../types";
import Table from "../../../components/ui/Table";
import Button from "../../../components/ui/Button";
import Modal from "../../../components/ui/Modal";
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import { Input, Textarea } from "../../../components/ui/Input";
import Badge from "../../../components/ui/Badge";
import toast from "react-hot-toast";

export default function SubscriptionPlansPage() {
  const list = useApiQuery<{ data: SubscriptionPlan[] }>(
    "/api/subscription/plans", "Couldn’t load plans.",
  );
  const plans = list.data?.data ?? [];
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SubscriptionPlan | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SubscriptionPlan | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [durationDays, setDurationDays] = useState("");
  const [description, setDescription] = useState("");

  const { errors, check, clear, reset } = useFieldErrors<
    "name" | "price" | "durationDays" | "description"
  >();

  function openCreate() {
    reset();
    setEditing(null);
    setName("");
    setPrice("");
    setDurationDays("");
    setDescription("");
    setModalOpen(true);
  }

  function openEdit(plan: SubscriptionPlan) {
    reset();
    setEditing(plan);
    setName(plan.name);
    setPrice(String(plan.price));
    setDurationDays(String(plan.durationDays));
    setDescription(plan.description ?? "");
    setModalOpen(true);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const amount = positivePrice(price);
    const days = wholeNumber(durationDays);
    const cleanName = name.trim();
    const cleanDescription = description.trim();
    if (!check(event.currentTarget, {
      name: requiredText(cleanName, "a plan name")
        ?? (cleanName.length > 80 ? "Use 80 characters or fewer." : undefined),
      price: amount === null ? "Enter a price above 0." : undefined,
      durationDays: days === null ? "Enter a whole number of days." : undefined,
      description: cleanDescription.length > 500
        ? "Use 500 characters or fewer."
        : undefined,
    }) || amount === null || days === null) return;
    setSaving(true);
    try {
      const payload = {
        name: cleanName,
        price: amount,
        durationDays: days,
        ...(cleanDescription ? { description: cleanDescription } : {}),
      };
      if (editing) {
        await api.put(`/api/subscription/plans/${editing._id}`, payload);
        toast.success("Plan updated");
      } else {
        await api.post("/api/subscription/plans/create", payload);
        toast.success("Plan created");
      }
      setModalOpen(false);
      list.reload();
    } catch (error) {
      toast.error(apiErrorMessage(error, "Couldn’t save the plan."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await api.delete(`/api/subscription/plans/${deleteTarget._id}`);
      toast.success("Plan deleted");
      setDeleteTarget(null);
      list.reload();
    } catch (error) {
      toast.error(apiErrorMessage(error, "Couldn’t delete the plan."));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Subscription Plans"
        subtitle="Create, edit, and remove plans"
        icon={CreditCard}
        color="bg-purple-600"
        count={plans.length}
        action={
          <Button
            onClick={openCreate}
            variant="light"
            className="w-full justify-center sm:w-auto"
          >
            <Plus size={16} />
            New Plan
          </Button>
        }
      />

      <Table
        keyExtractor={(p) => p._id}
        loading={list.loading}
        error={list.error}
        onRetry={list.reload}
        data={plans}
        emptyMessage="No subscription plans yet"
        columns={[
          {
            header: "Name",
            cell: (p) => <span className="font-medium">{p.name}</span>,
          },
          {
            header: "Price",
            cell: (p) => `${p.currency} ${p.price.toLocaleString()}`,
          },
          { header: "Duration", cell: (p) => `${p.durationDays} days` },
          {
            header: "Description",
            cell: (p) => (
              <span className="text-gray-500">{p.description ?? "—"}</span>
            ),
          },
          {
            header: "Status",
            cell: (p) =>
              p.status === "active" ? (
                <Badge variant="green">Active</Badge>
              ) : (
                <Badge variant="red">Inactive</Badge>
              ),
          },
          {
            header: "Created",
            cell: (p) => new Date(p.createdAt).toLocaleDateString(),
          },
          {
            header: "Actions",
            cell: (p) => (
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="sm" onClick={() => openEdit(p)} aria-label={`Edit ${p.name}`}>
                  <Pencil size={14} />
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-red-600"
                  onClick={() => setDeleteTarget(p)}
                  aria-label={`Delete ${p.name}`}
                >
                  <Trash2 size={14} />
                  Delete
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
        title={editing ? "Edit Subscription Plan" : "New Subscription Plan"}
      >
        <form onSubmit={handleSave} noValidate>
          <fieldset disabled={saving} className="space-y-4">
            <Input
              label="Plan Name *"
              required
              value={name}
              maxLength={80}
              error={errors.name}
              onChange={(e) => { setName(e.target.value); clear("name"); }}
              placeholder="e.g. Monthly Premium"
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
              label="Duration (days) *"
              required
              type="number"
              min="1"
              step="1"
              value={durationDays}
              error={errors.durationDays}
              onChange={(e) => { setDurationDays(e.target.value); clear("durationDays"); }}
              placeholder="e.g. 30"
            />
            <Textarea
              label="Description (optional)"
              value={description}
              maxLength={500}
              error={errors.description}
              onChange={(e) => { setDescription(e.target.value); clear("description"); }}
              rows={3}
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
              {saving ? "Saving…" : editing ? "Save Changes" : "Create Plan"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete plan"
        message={`Delete plan "${deleteTarget?.name}"? Existing subscriptions keep their access.`}
      />
    </div>
  );
}
