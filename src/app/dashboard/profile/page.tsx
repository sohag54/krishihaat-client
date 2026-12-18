"use client";

import * as React from "react";
import { Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { RoleGuard } from "@/components/auth/role-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Button } from "@/components/ui/button";
import { BANGLADESH_DISTRICTS } from "@/constants/districts";
import { apiFetch } from "@/lib/api-client";
import { authClient, useSession } from "@/lib/auth-client";
import { uploadImageToImgBB } from "@/lib/imgbb";

interface ProfileUser {
  name: string;
  email: string;
  role: "user" | "operator" | "admin";
  image?: string;
  phone?: string;
  district?: string;
  address?: string;
  farmName?: string;
}

function ProfileContent() {
  const { data: session, refetch } = useSession();
  const role = ((session?.user as { role?: string } | undefined)?.role || "user") as
    | "user"
    | "operator"
    | "admin";

  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);

  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [image, setImage] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [district, setDistrict] = React.useState("");
  const [address, setAddress] = React.useState("");
  const [farmName, setFarmName] = React.useState("");

  React.useEffect(() => {
    let active = true;
    apiFetch<{ user: ProfileUser }>("/users/me")
      .then((res) => {
        if (!active || !res?.user) return;
        setName(res.user.name || "");
        setEmail(res.user.email || "");
        setImage(res.user.image || "");
        setPhone(res.user.phone || "");
        setDistrict(res.user.district || "");
        setAddress(res.user.address || "");
        setFarmName(res.user.farmName || "");
      })
      .catch((err) => {
        if (active) toast.error(err instanceof Error ? err.message : "Failed to load profile.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImageToImgBB(file);
      setImage(url);
      toast.success("Photo uploaded!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Photo upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Name is required.");
      return;
    }

    setSaving(true);
    try {
      await apiFetch("/users/profile", {
        method: "PATCH",
        body: JSON.stringify({
          name: name.trim(),
          image: image.trim(),
          phone: phone.trim(),
          district,
          address: address.trim(),
          ...(role === "operator" ? { farmName: farmName.trim() } : {}),
        }),
      });
      await authClient.getSession({ query: { disableCookieCache: true } });
      await refetch();
      toast.success("Profile updated successfully!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <DashboardShell role={role}>
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-bold tracking-tight">My Profile</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Update your contact details and profile photo.
        </p>

        {loading ? (
          <div className="mt-8 flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="mt-6 space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-sm"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium">Email (read-only)</label>
                <input
                  type="email"
                  readOnly
                  value={email}
                  className="mt-1 w-full rounded-lg border border-border bg-accent px-3 py-2 text-sm text-muted-foreground"
                />
              </div>

              <div>
                <label className="block text-sm font-medium">Role (read-only)</label>
                <input
                  type="text"
                  readOnly
                  value={role}
                  className="mt-1 w-full rounded-lg border border-border bg-accent px-3 py-2 text-sm capitalize text-muted-foreground"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div>
              <label className="block text-sm font-medium">Photo URL or Upload</label>
              <div className="mt-1 flex flex-wrap gap-2">
                <input
                  type="url"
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
                    onChange={handlePhotoUpload}
                    disabled={uploading}
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium">Phone</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div>
                <label className="block text-sm font-medium">District</label>
                <select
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

            {role === "operator" && (
              <div>
                <label className="block text-sm font-medium">Farm / Group Name</label>
                <input
                  type="text"
                  required
                  value={farmName}
                  onChange={(e) => setFarmName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium">
                {role === "operator" ? "Farm Address" : "Delivery Address"}
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Profile
            </Button>
          </form>
        )}
      </div>
    </DashboardShell>
  );
}

export default function ProfilePage() {
  return (
    <RoleGuard allowedRoles={["user", "operator", "admin"]}>
      <ProfileContent />
    </RoleGuard>
  );
}
