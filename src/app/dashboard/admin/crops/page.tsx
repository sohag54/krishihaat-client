"use client";

import * as React from "react";
import { Edit, Loader2, PlusCircle, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { RoleGuard } from "@/components/auth/role-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api-client";
import { uploadImageToImgBB } from "@/lib/imgbb";
import { CROP_CATEGORIES, type CropItem } from "@/types/krishihaat";

export default function AdminManageCropsPage() {
  const [crops, setCrops] = React.useState<CropItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [modalCrop, setModalCrop] = React.useState<Partial<CropItem> | null>(null);
  const [confirmDelete, setConfirmDelete] = React.useState<CropItem | null>(null);
  const [imageUrl, setImageUrl] = React.useState("");
  const [uploading, setUploading] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const loadCrops = React.useCallback(async () => {
    try {
      const baseUrl =
        process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000/api";
      const res = await fetch(`${baseUrl.replace(/\/$/, "")}/crops`);
      const data = await res.json();
      if (data?.crops) setCrops(data.crops);
    } catch {
      toast.error("Failed to load crops.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    const baseUrl =
      process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000/api";
    fetch(`${baseUrl.replace(/\/$/, "")}/crops`)
      .then((r) => r.json())
      .then((data) => {
        if (active && data?.crops) setCrops(data.crops);
      })
      .catch(() => {
        if (active) toast.error("Failed to load crops.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function openCreateModal() {
    setImageUrl("");
    setModalCrop({});
  }

  function openEditModal(crop: CropItem) {
    setImageUrl(crop.image);
    setModalCrop(crop);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImageToImgBB(file);
      setImageUrl(url);
      toast.success("Crop image uploaded!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSaveCrop(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!modalCrop) return;
    const fd = new FormData(e.currentTarget);
    const payload = {
      name: String(fd.get("name") || "").trim(),
      category: String(fd.get("category") || ""),
      season: String(fd.get("season") || "").trim(),
      description: String(fd.get("description") || "").trim(),
      image: imageUrl.trim(),
    };

    setBusy(true);
    try {
      if (modalCrop._id) {
        await apiFetch(`/crops/${modalCrop._id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        toast.success("Crop updated successfully!");
      } else {
        await apiFetch("/crops", {
          method: "POST",
          body: JSON.stringify({ ...payload, isActive: true }),
        });
        toast.success("Crop added successfully!");
      }
      setModalCrop(null);
      await loadCrops();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save crop.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(crop: CropItem) {
    setBusy(true);
    try {
      await apiFetch(`/crops/${crop._id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !crop.isActive }),
      });
      toast.success(`Crop marked ${!crop.isActive ? "Active" : "Inactive"}.`);
      await loadCrops();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update crop status.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!confirmDelete) return;
    setBusy(true);
    try {
      await apiFetch(`/crops/${confirmDelete._id}`, { method: "DELETE" });
      toast.success("Crop deleted successfully.");
      setConfirmDelete(null);
      await loadCrops();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete crop.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <RoleGuard allowedRoles={["admin"]}>
      <DashboardShell role="admin">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Manage Crops</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Master crop catalog used by verified operators to create batches.
            </p>
          </div>
          <Button onClick={openCreateModal}>
            <PlusCircle className="h-4 w-4" />
            Add Crop
          </Button>
        </div>

        {loading ? (
          <div className="mt-8 flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : (
          <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-surface shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-background text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Crop</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Season</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {crops.map((crop) => (
                  <tr key={crop._id}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={crop.image}
                          alt={crop.name}
                          className="h-10 w-14 rounded-lg object-cover"
                        />
                        <span className="font-semibold">{crop.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{crop.category}</td>
                    <td className="px-4 py-3 text-muted-foreground">{crop.season}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={crop.isActive ? "active" : "inactive"} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <Button size="sm" variant="outline" onClick={() => openEditModal(crop)}>
                          <Edit className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => toggleActive(crop)}
                          disabled={busy}
                        >
                          {crop.isActive ? "Deactivate" : "Activate"}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setConfirmDelete(crop)}
                          aria-label="Delete crop"
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Add/Edit Modal */}
        {modalCrop && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          >
            <form
              onSubmit={handleSaveCrop}
              className="w-full max-w-lg space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-xl"
            >
              <h2 className="text-lg font-bold">
                {modalCrop._id ? "Edit Crop" : "Add New Crop"}
              </h2>
              <div>
                <label className="block text-sm font-medium">Crop Name</label>
                <input
                  name="name"
                  required
                  defaultValue={modalCrop.name || ""}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium">Category</label>
                  <select
                    name="category"
                    required
                    defaultValue={modalCrop.category || ""}
                    className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  >
                    <option value="">Select category</option>
                    {CROP_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium">Season</label>
                  <input
                    name="season"
                    required
                    defaultValue={modalCrop.season || ""}
                    placeholder="e.g. May to July"
                    className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium">Image URL or Upload</label>
                <div className="mt-1 flex gap-2">
                  <input
                    type="url"
                    required
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://..."
                    className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm hover:bg-accent">
                    {uploading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleImageUpload}
                    />
                  </label>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium">Description</label>
                <textarea
                  name="description"
                  required
                  rows={2}
                  defaultValue={modalCrop.description || ""}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setModalCrop(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={busy}>
                  Save Crop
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
              <h2 className="text-lg font-bold">Delete Crop?</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Are you sure you want to delete &ldquo;{confirmDelete.name}&rdquo;? Crops used by existing batches cannot be deleted.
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
      </DashboardShell>
    </RoleGuard>
  );
}
