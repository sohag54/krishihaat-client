"use client";

import * as React from "react";
import Link from "next/link";
import { Download, Loader2, ShoppingBag, Star } from "lucide-react";
import { toast } from "sonner";
import { RoleGuard } from "@/components/auth/role-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api-client";
import { downloadOrderInvoicePdf } from "@/lib/invoice-pdf";

interface BuyerOrder {
  _id: string;
  batchTitle: string;
  cropName?: string;
  farmName: string;
  image: string;
  buyerName?: string;
  buyerEmail?: string;
  buyerPhone?: string;
  deliveryAddress?: string;
  deliveryDistrict?: string;
  quantityKg: number;
  pricePerKg?: number;
  deliveryCharge?: number;
  totalAmount: number;
  harvestDate: string;
  createdAt?: string;
  status: string;
  paymentStatus: string;
  tranId: string;
  review?: {
    rating: number;
    comment?: string;
    createdAt?: string;
  } | null;
}

const STATUS_FILTERS = [
  "all",
  "confirmed",
  "dispatched",
  "delivered",
  "cancelled",
  "failed",
] as const;

export default function UserOrdersPage() {
  const [orders, setOrders] = React.useState<BuyerOrder[]>([]);
  const [filter, setFilter] = React.useState<string>("all");
  const [loading, setLoading] = React.useState(true);
  const [reviewOrder, setReviewOrder] = React.useState<BuyerOrder | null>(null);
  const [ratingValue, setRatingValue] = React.useState(5);
  const [reviewComment, setReviewComment] = React.useState("");
  const [submittingReview, setSubmittingReview] = React.useState(false);

  const loadOrders = React.useCallback(async (currentFilter: string) => {
    const query =
      currentFilter !== "all" ? `?status=${encodeURIComponent(currentFilter)}` : "";
    const res = await apiFetch<{ orders: BuyerOrder[] }>(`/orders/my${query}`);
    if (res?.orders) setOrders(res.orders);
  }, []);

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!reviewOrder) return;
    setSubmittingReview(true);
    try {
      await apiFetch(`/orders/${reviewOrder._id}/review`, {
        method: "PATCH",
        body: JSON.stringify({
          rating: ratingValue,
          comment: reviewComment.trim(),
        }),
      });
      toast.success("Thank you for rating your harvest!");
      setReviewOrder(null);
      setReviewComment("");
      setRatingValue(5);
      await loadOrders(filter);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit review.");
    } finally {
      setSubmittingReview(false);
    }
  }

  React.useEffect(() => {
    let active = true;
    const query = filter !== "all" ? `?status=${encodeURIComponent(filter)}` : "";
    apiFetch<{ orders: BuyerOrder[] }>(`/orders/my${query}`)
      .then((res) => {
        if (active && res?.orders) setOrders(res.orders);
      })
      .catch((err) => {
        if (active) {
          setOrders([]);
          toast.error(err instanceof Error ? err.message : "Failed to load orders.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filter]);

  return (
    <RoleGuard allowedRoles={["user"]}>
      <DashboardShell role="user">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">My Orders</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              View your harvest pre-orders and delivery progress.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {STATUS_FILTERS.map((s) => (
              <Button
                key={s}
                size="sm"
                variant={filter === s ? "default" : "outline"}
                onClick={() => {
                  setLoading(true);
                  setFilter(s);
                }}
                className="capitalize"
              >
                {s}
              </Button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="mt-8 flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : orders.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-border bg-surface p-12 text-center">
            <ShoppingBag className="mx-auto h-10 w-10 text-muted-foreground" />
            <p className="mt-3 font-semibold">No orders found</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Browse open harvest batches to place your first pre-order.
            </p>
            <Link href="/batches" className="mt-5 inline-block">
              <Button>Browse Harvests</Button>
            </Link>
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="mt-6 space-y-3 md:hidden">
              {orders.map((order) => (
                <div
                  key={order._id}
                  className="rounded-2xl border border-border bg-surface p-4 shadow-sm"
                >
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={order.image}
                      alt={order.batchTitle}
                      className="h-12 w-16 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{order.batchTitle}</p>
                      <p className="text-xs text-muted-foreground">{order.farmName}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span>{order.quantityKg} kg</span>
                    <span className="font-bold text-primary">৳{order.totalAmount}</span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(order.harvestDate).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <StatusBadge status={order.status} />
                      <StatusBadge status={order.paymentStatus} />
                    </div>
                    <div className="flex items-center gap-2">
                      {order.paymentStatus === "paid" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => downloadOrderInvoicePdf(order)}
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Invoice</span>
                        </Button>
                      )}
                      {order.status === "delivered" && !order.review && (
                        <Button
                          size="sm"
                          onClick={() => {
                            setRatingValue(5);
                            setReviewComment("");
                            setReviewOrder(order);
                          }}
                        >
                          <Star className="h-3.5 w-3.5" />
                          <span>Rate</span>
                        </Button>
                      )}
                      {order.review && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
                          ★ {order.review.rating}/5
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="mt-6 hidden overflow-x-auto rounded-2xl border border-border bg-surface shadow-sm md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-background text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Batch</th>
                    <th className="px-4 py-3">Farm</th>
                    <th className="px-4 py-3">Kg</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Harvest Date</th>
                    <th className="px-4 py-3">Order Status</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {orders.map((order) => (
                    <tr key={order._id}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={order.image}
                            alt={order.batchTitle}
                            className="h-10 w-14 rounded-lg object-cover"
                          />
                          <span className="font-semibold">{order.batchTitle}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{order.farmName}</td>
                      <td className="px-4 py-3 font-medium">{order.quantityKg} kg</td>
                      <td className="px-4 py-3 font-bold text-primary">৳{order.totalAmount}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {new Date(order.harvestDate).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={order.paymentStatus} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {order.paymentStatus === "paid" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => downloadOrderInvoicePdf(order)}
                            >
                              <Download className="h-3.5 w-3.5" />
                              <span>Invoice</span>
                            </Button>
                          )}
                          {order.status === "delivered" && !order.review && (
                            <Button
                              size="sm"
                              onClick={() => {
                                setRatingValue(5);
                                setReviewComment("");
                                setReviewOrder(order);
                              }}
                            >
                              <Star className="h-3.5 w-3.5" />
                              <span>Rate</span>
                            </Button>
                          )}
                          {order.review && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
                              ★ {order.review.rating}/5
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Rate & Review Modal */}
        {reviewOrder && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          >
            <form
              onSubmit={handleReviewSubmit}
              className="w-full max-w-md space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-xl"
            >
              <h2 className="text-lg font-bold">Rate Delivered Harvest</h2>
              <p className="text-sm text-muted-foreground">
                Share your feedback for <strong>{reviewOrder.batchTitle}</strong> from{" "}
                {reviewOrder.farmName}.
              </p>
              <div>
                <label className="block text-sm font-medium">Rating</label>
                <div className="mt-2 flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRatingValue(star)}
                      aria-label={`Rate ${star} stars`}
                      className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition ${
                        ratingValue >= star
                          ? "border-amber-400 bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200"
                          : "border-border bg-background text-muted-foreground"
                      }`}
                    >
                      ★ {star}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium">
                  Review Comment (optional)
                </label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="How was the freshness, packing, and delivery?"
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setReviewOrder(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={submittingReview}>
                  {submittingReview ? "Submitting..." : "Submit Review"}
                </Button>
              </div>
            </form>
          </div>
        )}
      </DashboardShell>
    </RoleGuard>
  );
}
