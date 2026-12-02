import {
  Mic2,
  BookOpen,
  Calendar,
  MessageSquareHeart,
  Users,
  CreditCard,
  TrendingUp,
} from "lucide-react";
import { Link } from "react-router-dom";
import StatsCard from "../components/ui/StatsCard";
import { useAuth } from "../context/AuthContext";
import useApiQuery from "../api/useApiQuery";
import ErrorNotice from "../components/ui/ErrorNotice";
import YearlyPerformanceDashboard from "../components/dashboard/YearlyPerformanceDashboard";

interface CountResponse {
  data?: unknown[];
  pagination?: { total: number };
}

function readCount(response: CountResponse | undefined) {
  return response?.pagination?.total ?? response?.data?.length ?? "—";
}

export default function DashboardPage() {
  const { user } = useAuth();
  const sermons = useApiQuery<CountResponse>("/api/sermons/admin", "Couldn’t load sermons.");
  const books = useApiQuery<CountResponse>("/api/books", "Couldn’t load books.");
  const events = useApiQuery<CountResponse>("/api/events?limit=1", "Couldn’t load events.");
  const testimonies = useApiQuery<CountResponse>("/api/testimonies?limit=1", "Couldn’t load testimonies.");
  const users = useApiQuery<CountResponse>("/api/auth/users?limit=1", "Couldn’t load users.");
  const plans = useApiQuery<CountResponse>("/api/subscription/plans", "Couldn’t load plans.");
  const queries = [sermons, books, events, testimonies, users, plans];
  const loading = queries.some((query) => query.loading);
  const failed = queries.filter((query) => query.error);

  const cards = [
    {
      label: "Sermons",
      value: readCount(sermons.data),
      icon: Mic2,
      color: "indigo" as const,
    },
    {
      label: "Books",
      value: readCount(books.data),
      icon: BookOpen,
      color: "blue" as const,
    },
    {
      label: "Events",
      value: readCount(events.data),
      icon: Calendar,
      color: "green" as const,
    },
    {
      label: "Testimonies",
      value: readCount(testimonies.data),
      icon: MessageSquareHeart,
      color: "pink" as const,
    },
    {
      label: "Registered Users",
      value: readCount(users.data),
      icon: Users,
      color: "orange" as const,
    },
    {
      label: "Active plans",
      value: readCount(plans.data),
      icon: CreditCard,
      color: "purple" as const,
    },
  ];

  const quickLinks = [
    { to: "/sermons", label: "Manage Sermons", color: "bg-indigo-500" },
    { to: "/books", label: "Manage Books", color: "bg-blue-500" },
    { to: "/events", label: "Manage Events", color: "bg-green-500" },
    { to: "/testimonies", label: "Manage Testimonies", color: "bg-pink-500" },
    {
      to: "/subscriptions",
      label: "Subscription Plans",
      color: "bg-purple-500",
    },
    { to: "/categories", label: "Sermon Categories", color: "bg-yellow-500" },
    { to: "/users", label: "View Users", color: "bg-orange-500" },
    { to: "/payments", label: "View Payments", color: "bg-teal-500" },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Banner */}
      <div className="flex flex-col gap-4 rounded-2xl bg-indigo-600 p-4 text-white sm:p-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3 sm:items-center sm:gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20 sm:h-14 sm:w-14">
            <TrendingUp size={28} className="text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-bold sm:text-xl">
              Welcome back, {user?.username ?? "Admin"}!
            </h1>
          </div>
        </div>
      </div>

      <YearlyPerformanceDashboard />

      {/* Stats */}
      {failed.length > 0 && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3">
          <ErrorNotice
            message="Some counts couldn’t load."
            onRetry={() => failed.forEach((query) => query.reload())}
          />
        </div>
      )}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="bg-white rounded-xl p-5 border border-gray-200 animate-pulse h-24"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => (
            <StatsCard key={card.label} {...card} />
          ))}
        </div>
      )}

      {/* Quick Links */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4">
          Quick Actions
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {quickLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="group flex items-center gap-3 p-3 rounded-xl border border-gray-100 hover:border-indigo-200 hover:bg-indigo-50 transition-all"
            >
              <div className={`w-2 h-8 ${link.color} rounded-full shrink-0`} />
              <span className="text-sm font-medium text-gray-600 group-hover:text-indigo-700">
                {link.label}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
