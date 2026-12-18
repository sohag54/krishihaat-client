"use client";

import * as React from "react";
import Link from "next/link";
import { Loader2, Package, Trash2, Edit, Eye } from "lucide-react";
import { toast } from "sonner";
import { RoleGuard } from "@/components/auth/role-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api-client";

interface OperatorBatch {
  _id: string;
  title: string;
  cropName: string;
  image: string;
  description: string;
  district: string;
  harvestDate: string;
  totalKg: number;
  availableKg: number;
  soldKg: number;
  pricePerKg: number;
  minOrderKg: number;
  deliveryCharge: number;
  status: "open" | "dispatched" | "delivered" | "cancelled";
}

export default function OperatorMyBatchesPage() {
  const [batches, setBatches] = React.useState<OperatorBatch[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [editing, setEditing] = React.useState<OperatorBatch | null>(null);
  const [confirmDelete, setConfirmDelete] = React.useState<OperatorBatch | null>(null);
  const [confirmCancel, setConfirmCancel] = React.useState<OperatorBatch | null>(null);
  const [busy, setBusy] = React.useState(false);

  const loadBatches = React.useCallback(async () => {
    try {
      const res = await apiFetch<{ batches: OperatorBatch[] }>("/batches/operator/my");
      if (res?.batches) setBatches(res.batches);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load batches.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    apiFetch<{ batches: OperatorBatch[] }>("/batches/operator/my")
      .then((res) => {
        if (active && res?.batches) setBatches(res.batches);
      })
      .catch((err) => {
        if (active) toast.error(err instanceof Error ? err.message : "Failed to load batches.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleStatusChange(batchId: string, status: string) {
    setBusy(true);
    try {
      await apiFetch(`/batches/${batchId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      toast.success(`Batch marked as ${status}.`);
      setConfirmCancel(null);
      await loadBatches();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update batch status.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!confirmDelete) return;
    setBusy(true);
    try {
      await apiFetch(`/batches/${confirmDelete._id}`, { method: "DELETE" });
      toast.success("Batch deleted successfully.");
      setConfirmDelete(null);
      await loadBatches();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete batch.");
    } finally {
      setBusy(false);
    }
  }

  async function handleEditSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing) return;
    const fd = new FormData(e.currentTarget);
    setBusy(true);
    try {
      await apiFetch(`/batches/${editing._id}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: String(fd.get("title") || "").trim(),
          description: String(fd.get("description") || "").trim(),
          totalKg: Number(fd.get("totalKg")),
          pricePerKg: Number(fd.get("pricePerKg")),
          minOrderKg: Number(fd.get("minOrderKg")),
          deliveryCharge: Number(fd.get("deliveryCharge")),
        }),
      });
      toast.success("Batch updated successfully!");
      setEditing(null);
      await loadBatches();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update batch.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <RoleGuard allowedRoles={["operator"]}>
      <DashboardShell role="operator">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">My Batches</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage harvest stock, fulfilment status, and buyer orders.
            </p>
          </div>
          <Link href="/dashboard/operator/add-batch">
            <Button>Add a Batch</Button>
          </Link>
        </div>

        {loading ? (
          <div className="mt-8 flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : batches.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-border bg-surface p-12 text-center">
            <Package className="mx-auto h-10 w-10 text-muted-foreground" />
            <p className="mt-3 font-semibold">No batches created yet</p>
          </div>
        ) : (
          <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-surface shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-background text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Batch</th>
                  <th className="px-4 py-3">Crop</th>
                  <th className="px-4 py-3">Harvest Date</th>
                  <th className="px-4 py-3">Sold / Total</th>
                  <th className="px-4 py-3">Price/Kg</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {batches.map((b) => (
                  <tr key={b._id}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={b.image}
                          alt={b.title}
                          className="h-10 w-14 rounded-lg object-cover"
                        />
                        <span className="font-semibold">{b.title}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{b.cropName}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {new Date(b.harvestDate).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 font-medium">
                      {b.soldKg} / {b.totalKg} kg
                    </td>
                    <td className="px-4 py-3 font-bold text-primary">৳{b.pricePerKg}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={b.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Link href={`/dashboard/operator/my-batches/${b._id}`}>
                          <Button size="sm" variant="outline">
                            <Eye className="h-3.5 w-3.5" />
                            Orders
                          </Button>
                        </Link>
                        {b.status === "open" && (
                          <>
                            <Button size="sm" variant="outline" onClick={() => setEditing(b)}>
                              <Edit className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handleStatusChange(b._id, "dispatched")}
                              disabled={busy}
                            >
                              Mark Dispatched
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => setConfirmCancel(b)}
                              disabled={busy}
                            >
                              Cancel
                            </Button>
                            {b.soldKg === 0 && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setConfirmDelete(b)}
                                aria-label="Delete batch"
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            )}
                          </>
                        )}
                        {b.status === "dispatched" && (
                          <Button
                            size="sm"
                            onClick={() => handleStatusChange(b._id, "delivered")}
                            disabled={busy}
                          >
                            Mark Delivered
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Edit Batch Modal */}
        {editing && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          >
            <form
              onSubmit={handleEditSubmit}
              className="w-full max-w-lg space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-xl"
            >
              <h2 className="text-lg font-bold">Edit Open Batch</h2>
              <div>
                <label className="block text-sm font-medium">Title</label>
                <input
                  name="title"
                  required
                  defaultValue={editing.title}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium">Description</label>
                <textarea
                  name="description"
                  required
                  rows={3}
                  defaultValue={editing.description}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium">
                    Total Kg (min {editing.soldKg})
                  </label>
                  <input
                    name="totalKg"
                    type="number"
                    required
                    min={Math.max(1, editing.soldKg)}
                    defaultValue={editing.totalKg}
                    className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium">Price / Kg</label>
                  <input
                    name="pricePerKg"
                    type="number"
                    required
                    min={1}
                    defaultValue={editing.pricePerKg}
                    className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium">Min Order Kg</label>
                  <input
                    name="minOrderKg"
                    type="number"
                    required
                    min={1}
                    step={1}
                    defaultValue={editing.minOrderKg}
                    className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium">Delivery Charge</label>
                  <input
                    name="deliveryCharge"
                    type="number"
                    required
                    min={0}
                    defaultValue={editing.deliveryCharge}
                    className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={busy}>
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {confirmDelete && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          >
            <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-xl">
              <h2 className="text-lg font-bold">Delete Batch?</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Are you sure you want to permanently delete &ldquo;{confirmDelete.title}&rdquo;?
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <Button variant="outline" onClick={() => setConfirmDelete(null)}>
                  Cancel
                </Button>
                <Button variant="destructive" onClick={handleDelete} disabled={busy}>
                  Delete
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Cancel Batch Confirmation Modal */}
        {confirmCancel && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          >
            <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-xl">
              <h2 className="text-lg font-bold text-destructive">Cancel Harvest Batch?</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Cancelling &ldquo;{confirmCancel.title}&rdquo; is final. All paid confirmed orders for this batch will automatically become{" "}
                <strong>Refund Pending</strong>.
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <Button variant="outline" onClick={() => setConfirmCancel(null)}>
                  Keep Open
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => handleStatusChange(confirmCancel._id, "cancelled")}
                  disabled={busy}
                >
                  Confirm Cancel
                </Button>
              </div>
            </div>
          </div>
        )}
      </DashboardShell>
    </RoleGuard>
  );
}
