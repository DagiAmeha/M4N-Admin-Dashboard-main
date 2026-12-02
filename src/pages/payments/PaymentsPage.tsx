import { useMemo, useState, type ReactNode } from "react";
import { ShoppingBag } from "lucide-react";
import PageHeader from "../../components/ui/PageHeader";
import api from "../../api/axios";
import useApiQuery from "../../api/useApiQuery";
import type { Book, SubscriptionPlan } from "../../types";
import Table from "../../components/ui/Table";
import Badge from "../../components/ui/Badge";
import Pagination from "../../components/ui/Pagination";
import { Input, Select } from "../../components/ui/Input";

type PaymentType = "books" | "subscriptions" | "donations";
type SortOption = "newest" | "oldest" | "amount_desc" | "amount_asc";
type PaymentRecord = {
  _id: string;
  amount: number;
  paymentRef: string;
  status?: string;
  paymentStatus?: string;
  createdAt: string;
  paidAt?: string;
  paid_at?: string;
  startDate?: string;
  book?: Pick<Book, "title" | "coverImage"> | string | null;
  plan?: Pick<SubscriptionPlan, "name" | "currency"> | string | null;
  planName?: string;
  user?: { username: string; email?: string } | null;
  currency?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  message?: string;
};
type PaymentColumn = { header: string; cell: (record: PaymentRecord) => ReactNode };

const PAGE_SIZE = 20;
const FETCH_LIMIT = 100;
const emptyPayments: PaymentRecord[] = [];
const paymentSources = {
  books: { path: "/api/purchase/all", failure: "Couldn’t load purchases." },
  subscriptions: { path: "/api/subscription/all", failure: "Couldn’t load subscriptions." },
  donations: { path: "/api/donations/all", failure: "Couldn’t load donations." },
};
const paymentStatuses = ["completed", "pending", "failed", "abandoned"];
const subscriptionStatuses = ["active", "pending", "expired", "cancelled", "failed", "abandoned"];
const documentId = /^[a-f0-9]{24}$/i;

interface ListResponse<T> {
  data?: T[];
  pagination?: {
    page?: number;
    limit?: number;
    pages?: number;
    total?: number;
  };
}

const HIGH_VALUE_DEFAULT: Record<PaymentType, string> = {
  books: "1000",
  subscriptions: "1500",
  donations: "5000",
};

function bookTitle(book: PaymentRecord["book"]): string {
  if (typeof book === "string") return documentId.test(book) ? "Book unavailable" : book;
  return book?.title ?? "Book unavailable";
}

function planName(record: PaymentRecord): string {
  if (record.planName) return record.planName;
  const plan = record.plan;
  if (typeof plan === "string") return documentId.test(plan) ? "Plan unavailable" : plan;
  return plan?.name ?? "Plan unavailable";
}

function getRecordStatus(record: PaymentRecord): string {
  const status = (record.status ?? record.paymentStatus ?? "").toString().trim().toLowerCase();
  return status === "success" || status === "paid" ? "completed" : status;
}

function statusLabel(status: string) {
  return status ? status[0].toUpperCase() + status.slice(1) : "—";
}

function getCurrency(record: PaymentRecord) {
  const planCurrency = typeof record.plan === "object" ? record.plan?.currency : undefined;
  return (record.currency || planCurrency || "ETB").toUpperCase();
}

function getPaidDate(record: PaymentRecord) {
  const status = getRecordStatus(record);
  if (["pending", "failed", "abandoned"].includes(status)) return undefined;
  return record.paidAt ?? record.paid_at ?? record.startDate;
}

function getRecordAmount(record: PaymentRecord): number {
  const amount = Number(record.amount);
  return Number.isFinite(amount) ? amount : 0;
}

function getRecordTimestamp(record: PaymentRecord): number {
  const rawDate = getPaidDate(record) ?? record.createdAt;
  const value = rawDate ? new Date(rawDate).getTime() : NaN;
  return Number.isNaN(value) ? 0 : value;
}

function getRecordUserName(record: PaymentRecord): string {
  const donationName = [record.firstName, record.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();
  return record.user?.username || donationName || "Unknown";
}

function getRecordSearchText(record: PaymentRecord, selectedType: PaymentType): string {
  const typeText =
    selectedType === "books"
      ? bookTitle(record.book)
      : selectedType === "subscriptions"
        ? planName(record)
        : (record.message ?? "Donation").toString();

  return [
    getRecordUserName(record),
    record.paymentRef ?? "",
    record.user?.email ?? record.email ?? "",
    typeText,
  ]
    .join(" ")
    .toLowerCase();
}

async function fetchAllPayments(endpoint: string, signal: AbortSignal): Promise<PaymentRecord[]> {
  const rows = new Map<string, PaymentRecord>();
  let currentPage = 1;
  let totalPages = 1;

  do {
    const res = await api.get<ListResponse<PaymentRecord>>(endpoint, {
      params: { page: currentPage, limit: FETCH_LIMIT },
      signal,
    });

    const pageRows = res.data?.data;
    if (!Array.isArray(pageRows)) throw new Error("Invalid payment list");
    if (pageRows.length === 0) break;
    for (const row of pageRows) {
      if (!rows.has(row._id)) rows.set(row._id, row);
    }

    const pagesFromApi = Number(res.data?.pagination?.pages ?? 1);
    totalPages =
      Number.isSafeInteger(pagesFromApi) && pagesFromApi > 0 ? pagesFromApi : 1;
    currentPage += 1;
  } while (currentPage <= totalPages);

  return Array.from(rows.values());
}

export default function PaymentsPage() {
  const [page, setPage] = useState(1);
  const [selectedType, setSelectedType] = useState<PaymentType>("books");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [highValueOnly, setHighValueOnly] = useState(false);
  const [highValueThreshold, setHighValueThreshold] = useState(
    HIGH_VALUE_DEFAULT.books,
  );
  const [sortBy, setSortBy] = useState<SortOption>("newest");

  const source = paymentSources[selectedType];
  const list = useApiQuery(source.path, source.failure, fetchAllPayments);
  const activeRecords = list.data ?? emptyPayments;
  const availableStatuses = selectedType === "subscriptions" ? subscriptionStatuses : paymentStatuses;
  const minimumAmount = Number(highValueThreshold);
  const amountError = highValueOnly &&
    (!highValueThreshold.trim() || !Number.isFinite(minimumAmount) || minimumAmount < 0)
    ? "Enter an amount of 0 or more."
    : undefined;

  const filteredRecords = useMemo(() => {
    if (amountError) return [];
    const query = searchQuery.trim().toLowerCase();

    const results = activeRecords.filter((record) => {
      const amount = getRecordAmount(record);
      const status = getRecordStatus(record);
      const searchable = getRecordSearchText(record, selectedType);

      if (query && !searchable.includes(query)) return false;

      if (statusFilter !== "all" && status !== statusFilter) return false;

      if (highValueOnly && (getCurrency(record) !== "ETB" || amount < minimumAmount)) {
        return false;
      }

      return true;
    });

    results.sort((a, b) => {
      if (sortBy === "amount_desc") {
        return getRecordAmount(b) - getRecordAmount(a);
      }
      if (sortBy === "amount_asc") {
        return getRecordAmount(a) - getRecordAmount(b);
      }
      if (sortBy === "oldest") {
        return getRecordTimestamp(a) - getRecordTimestamp(b);
      }
      return getRecordTimestamp(b) - getRecordTimestamp(a);
    });

    return results;
  }, [
    activeRecords,
    amountError,
    highValueOnly,
    minimumAmount,
    searchQuery,
    selectedType,
    sortBy,
    statusFilter,
  ]);

  const pages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));

  const currentPage = Math.min(page, pages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pagedRecords = filteredRecords.slice(start, start + PAGE_SIZE);

  const hasActiveFilters =
    searchQuery.trim() !== "" || statusFilter !== "all" || highValueOnly;

  function changeType(type: PaymentType) {
    setSelectedType(type);
    setStatusFilter("all");
    setHighValueThreshold(HIGH_VALUE_DEFAULT[type]);
    setPage(1);
  }

  function resetFilters() {
    setSearchQuery("");
    setStatusFilter("all");
    setHighValueOnly(false);
    setHighValueThreshold(HIGH_VALUE_DEFAULT[selectedType]);
    setSortBy("newest");
    setPage(1);
  }

  const columns: PaymentColumn[] = [
    ...(selectedType === "books"
      ? [
          {
            header: "Book",
            cell: (p: PaymentRecord) => (
              <div className="flex items-center gap-2">
                {typeof p.book !== "string" && p.book?.coverImage && (
                  <img
                    src={p.book.coverImage}
                    alt=""
                    className="w-8 h-10 rounded object-cover"
                  />
                )}
                <span className="font-medium">{bookTitle(p.book)}</span>
              </div>
            ),
          },
        ]
      : selectedType === "subscriptions"
        ? [
            {
              header: "Plan",
              cell: (s: PaymentRecord) => planName(s),
            },
          ]
        : [
            {
              header: "Note",
              cell: (d: PaymentRecord) => (
                <span className="block max-w-52 truncate" title={d.message}>{d.message || "—"}</span>
              ),
            },
          ]),
    {
      header: "User",
      cell: (r: PaymentRecord) => (
        <span className="font-medium text-gray-700 truncate max-w-[150px] block">
          {getRecordUserName(r)}
        </span>
      ),
    },
    {
      header: "Amount",
      cell: (r: PaymentRecord) => (
        <span className="font-semibold text-gray-900">
          {r.amount != null && Number.isFinite(Number(r.amount))
            ? `${getCurrency(r)} ${Number(r.amount).toLocaleString()}`
            : "—"}
        </span>
      ),
    },
    {
      header: "Status",
      cell: (r: PaymentRecord) => {
        const status = getRecordStatus(r);
        const v: Record<string, "green" | "yellow" | "red" | "gray"> = {
          completed: "green",
          pending: "yellow",
          failed: "red",
          active: "green",
          cancelled: "gray",
          expired: "gray",
          abandoned: "gray",
        };
        return (
          <Badge variant={v[status] ?? "gray"}>
            {statusLabel(status)}
          </Badge>
        );
      },
    },
    {
      header: "Reference",
      cell: (r: PaymentRecord) => (
        <span className="font-mono text-xs text-gray-400">
          {r.paymentRef ?? "—"}
        </span>
      ),
    },
    {
      header: "Paid at",
      cell: (r: PaymentRecord) => {
        const paidAt = getPaidDate(r);
        const date = paidAt ? new Date(paidAt) : null;
        return date && Number.isFinite(date.getTime()) ? date.toLocaleString() : "—";
      },
    },
    {
      header: "Created",
      cell: (p: PaymentRecord) =>
        p.createdAt ? (
          new Date(p.createdAt).toLocaleDateString()
        ) : (
          <span className="text-gray-400">—</span>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Payments & Purchases"
        subtitle="Book purchases, subscriptions, and donations"
        icon={ShoppingBag}
        color="bg-teal-600"
        count={list.loading || list.error ? undefined : filteredRecords.length}
      />

      <div className="mb-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Select label="Type" value={selectedType}
            onChange={(event) => changeType(event.target.value as PaymentType)}>
            <option value="books">Books</option>
            <option value="subscriptions">Subscriptions</option>
            <option value="donations">Donations</option>
          </Select>

          <Select label="Status" value={statusFilter} onChange={(event) => {
            setStatusFilter(event.target.value);
            setPage(1);
          }}>
            <option value="all">All statuses</option>
            {availableStatuses.map((status) =>
              <option key={status} value={status}>{statusLabel(status)}</option>
            )}
          </Select>

          <Select label="Sort by" value={sortBy} onChange={(event) => {
            setSortBy(event.target.value as SortOption);
            setPage(1);
          }}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="amount_desc">Amount, high to low</option>
            <option value="amount_asc">Amount, low to high</option>
          </Select>

          <Input
            label="Search"
            containerClassName="sm:col-span-2"
            type="search"
            value={searchQuery}
            onChange={(event) => {
              setSearchQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Name, email, reference or item"
          />

          <div className="flex items-center gap-2 pt-1 sm:pt-6">
            <input
              id="high-value-only"
              type="checkbox"
              checked={highValueOnly}
              onChange={(event) => {
                setHighValueOnly(event.target.checked);
                setPage(1);
              }}
              className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
            />
            <label
              htmlFor="high-value-only"
              className="text-sm font-medium text-gray-700"
            >
              Filter by amount
            </label>
          </div>

          <Input
            label="Minimum amount (ETB)"
            type="number"
            min="0"
            step="any"
            value={highValueThreshold}
            error={amountError}
            onChange={(event) => {
              setHighValueThreshold(event.target.value);
              setPage(1);
            }}
            disabled={!highValueOnly}
          />
        </div>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <p className="text-xs text-gray-500">
            {!list.loading && !list.error && !amountError &&
              `Showing ${pagedRecords.length} of ${filteredRecords.length} transactions`}
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Clear filters
          </button>
        </div>
      </div>

      <Table
        keyExtractor={(p) => p._id}
        loading={list.loading}
        error={list.error}
        onRetry={list.reload}
        data={pagedRecords}
        emptyMessage={
          amountError
            ? "Fix the minimum amount to see results"
            : hasActiveFilters ? "No matching transactions" : "No transactions found"
        }
        columns={columns}
      />
      <Pagination
        page={currentPage}
        pages={pages}
        total={filteredRecords.length}
        onChange={setPage}
      />
    </div>
  );
}
