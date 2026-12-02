import { useState, type FormEvent } from "react";
import { Plus, CreditCard } from "lucide-react";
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
import { Input, Textarea } from "../../../components/ui/Input";
import Badge from "../../../components/ui/Badge";
import toast from "react-hot-toast";

export default function SubscriptionPlansPage() {
  const list = useApiQuery<{ data: SubscriptionPlan[] }>(
    "/api/subscription/plans", "Couldn’t load plans.",
  );
  const plans = list.data?.data ?? [];
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [durationDays, setDurationDays] = useState("");
  const [description, setDescription] = useState("");

  const { errors, check, clear, reset } = useFieldErrors<"name" | "price" | "durationDays">();

  function openCreate() {
    reset();
    setName("");
    setPrice("");
    setDurationDays("");
    setDescription("");
    setModalOpen(true);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const amount = positivePrice(price);
    const days = wholeNumber(durationDays);
    if (!check(event.currentTarget, {
      name: requiredText(name, "a plan name"),
      price: amount === null ? "Enter a price above 0." : undefined,
      durationDays: days === null ? "Enter a whole number of days." : undefined,
    }) || amount === null || days === null) return;
    setSaving(true);
    try {
      await api.post("/api/subscription/plans/create", {
        name: name.trim(),
        price: amount,
        durationDays: days,
        ...(description.trim() ? { description: description.trim() } : {}),
      });
      toast.success("Plan created");
      setModalOpen(false);
      list.reload();
    } catch (error) {
      toast.error(apiErrorMessage(error, "Couldn’t create the plan."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Subscription Plans"
        subtitle="Create and view active plans"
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
        ]}
      />

      <Modal
        open={modalOpen}
        busy={saving}
        onClose={() => setModalOpen(false)}
        title="New Subscription Plan"
      >
        <form onSubmit={handleSave} noValidate>
          <fieldset disabled={saving} className="space-y-4">
            <Input
              label="Plan Name *"
              required
              value={name}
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
              onChange={(e) => setDescription(e.target.value)}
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
              {saving ? "Saving…" : "Create Plan"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
