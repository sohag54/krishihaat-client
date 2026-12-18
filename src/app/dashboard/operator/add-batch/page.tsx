"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Loader2, Sparkles, Upload } from "lucide-react";
import { toast } from "sonner";
import { RoleGuard } from "@/components/auth/role-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Button } from "@/components/ui/button";
import { BANGLADESH_DISTRICTS } from "@/constants/districts";
import { apiFetch } from "@/lib/api-client";
import { useSession } from "@/lib/auth-client";
import { uploadImageToImgBB } from "@/lib/imgbb";
import { validateBatchFormNumbers } from "@/lib/dashboard-helpers";
import type { CropItem } from "@/types/krishihaat";

export default function AddBatchPage() {
  const router = useRouter();
  const { data: session } = useSession();

  const user = session?.user as
    | { name?: string; email?: string; farmName?: string; isVerified?: boolean }
    | undefined;
  const isVerified = Boolean(user?.isVerified);

  const [crops, setCrops] = React.useState<CropItem[]>([]);
  const [cropId, setCropId] = React.useState("");
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [image, setImage] = React.useState("");
  const [district, setDistrict] = React.useState("");
  const [harvestDate, setHarvestDate] = React.useState("");
  const [totalKg, setTotalKg] = React.useState("");
  const [pricePerKg, setPricePerKg] = React.useState("");
  const [minOrderKg, setMinOrderKg] = React.useState("");
  const [deliveryCharge, setDeliveryCharge] = React.useState("");
  const [uploading, setUploading] = React.useState(false);
  const [generatingAi, setGeneratingAi] = React.useState(false);
  const [aiKeywords, setAiKeywords] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    const baseUrl =
      process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000/api";
    fetch(`${baseUrl.replace(/\/$/, "")}/crops?activeOnly=true`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { crops?: CropItem[] } | null) => {
        if (data?.crops) setCrops(data.crops);
      })
      .catch(() => {
        toast.error("Failed to load active crops.");
      });
  }, []);

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImageToImgBB(file);
      setImage(url);
      toast.success("Batch image uploaded!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function handleGenerateDescription() {
    const selectedCrop = crops.find((c) => c._id === cropId);
    if (!selectedCrop || !district) {
      toast.error("Please select both a crop and a district before generating with AI.");
      return;
    }

    setGeneratingAi(true);
    try {
      const res = await apiFetch<{ description: string }>("/ai/batch-description", {
        method: "POST",
        body: JSON.stringify({
          cropName: selectedCrop.name,
          district,
          keywords: aiKeywords.trim(),
        }),
      });
      if (res?.description) {
        setDescription(res.description);
        toast.success("AI description generated!");
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to generate AI description."
      );
    } finally {
      setGeneratingAi(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isVerified) {
      toast.error("Only verified operators can create batches.");
      return;
    }

    const numErr = validateBatchFormNumbers({
      totalKg: Number(totalKg),
      pricePerKg: Number(pricePerKg),
      minOrderKg: Number(minOrderKg),
      deliveryCharge: Number(deliveryCharge),
    });
    if (numErr) {
      toast.error(numErr);
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch("/batches", {
        method: "POST",
        body: JSON.stringify({
          cropId,
          title: title.trim(),
          description: description.trim(),
          image: image.trim(),
          district,
          harvestDate,
          totalKg: Number(totalKg),
          pricePerKg: Number(pricePerKg),
          minOrderKg: Number(minOrderKg),
          deliveryCharge: Number(deliveryCharge),
        }),
      });
      toast.success("Harvest batch created successfully!");
      router.push("/dashboard/operator/my-batches");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create batch.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <RoleGuard allowedRoles={["operator"]}>
      <DashboardShell role="operator">
        <div className="mx-auto max-w-3xl">
          <h1 className="text-2xl font-bold tracking-tight">Add a Harvest Batch</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Publish an upcoming harvest from an active master crop.
          </p>

          {!isVerified ? (
            <div className="mt-6 flex items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <span>
                Your account is waiting for admin verification. You can create batches after you are verified.
              </span>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="mt-6 space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-sm"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground">
                    Operator Name
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={user?.name || ""}
                    className="mt-1 w-full rounded-lg border border-border bg-accent px-3 py-2 text-sm text-muted-foreground"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground">
                    Operator Email
                  </label>
                  <input
                    type="email"
                    readOnly
                    value={user?.email || ""}
                    className="mt-1 w-full rounded-lg border border-border bg-accent px-3 py-2 text-sm text-muted-foreground"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground">
                    Farm Name
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={user?.farmName || ""}
                    className="mt-1 w-full rounded-lg border border-border bg-accent px-3 py-2 text-sm text-muted-foreground"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium">Crop</label>
                  <select
                    required
                    value={cropId}
                    onChange={(e) => setCropId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="">Select active crop</option>
                    {crops.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name} ({c.category})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium">District</label>
                  <select
                    required
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="">Select district</option>
                    {BANGLADESH_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium">Batch Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Rajshahi Himsagar Mango, early harvest"
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-sm font-medium">Description</label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={aiKeywords}
                      onChange={(e) => setAiKeywords(e.target.value)}
                      placeholder="Keywords (e.g. handpicked, carbide-free)"
                      className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs outline-none focus:ring-2 focus:ring-ring"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={generatingAi}
                      onClick={handleGenerateDescription}
                    >
                      {generatingAi ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5 text-primary" />
                      )}
                      <span>Write with AI</span>
                    </Button>
                  </div>
                </div>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Farm quality, harvesting method, and packaging details..."
                  className="mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div>
                <label className="block text-sm font-medium">Batch Image URL or Upload</label>
                <div className="mt-1 flex flex-wrap gap-2">
                  <input
                    type="url"
                    required
                    value={image}
                    onChange={(e) => setImage(e.target.value)}
                    placeholder="https://..."
                    className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium hover:bg-accent">
                    {uploading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleImageUpload}
                      disabled={uploading}
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <div className="lg:col-span-2">
                  <label className="block text-sm font-medium">Harvest Date</label>
                  <input
                    type="date"
                    required
                    value={harvestDate}
                    onChange={(e) => setHarvestDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium">Total Kg</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={totalKg}
                    onChange={(e) => setTotalKg(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium">Price / Kg</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={pricePerKg}
                    onChange={(e) => setPricePerKg(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium">Min Order (kg)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    step={1}
                    value={minOrderKg}
                    onChange={(e) => setMinOrderKg(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              </div>

              <div className="max-w-xs">
                <label className="block text-sm font-medium">Delivery Charge (BDT)</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={deliveryCharge}
                  onChange={(e) => setDeliveryCharge(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <Button type="submit" disabled={submitting}>
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Create Harvest Batch
              </Button>
            </form>
          )}
        </div>
      </DashboardShell>
    </RoleGuard>
  );
}
