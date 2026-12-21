"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ImagePlus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function ProfilePage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    logo_url: "",
    description: "",
    phone: "",
    email: "",
    address: "",
    city: "",
    state: "",
    google_maps_url: "",
    opening_hours: "",
    instagram_url: "",
    website_url: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/owner/profile")
      .then((r) => r.json())
      .then((d) => {
        if (d.restaurant) {
          setForm({
            name: d.restaurant.name || "",
            logo_url: d.restaurant.logo_url || "",
            description: d.restaurant.description || "",
            phone: d.restaurant.phone || "",
            email: d.restaurant.email || "",
            address: d.restaurant.address || "",
            city: d.restaurant.city || "",
            state: d.restaurant.state || "",
            google_maps_url: d.restaurant.google_maps_url || "",
            opening_hours: d.restaurant.opening_hours || "",
            instagram_url: d.restaurant.instagram_url || "",
            website_url: d.restaurant.website_url || "",
          });
        }
        setLoading(false);
      });
  }, []);

  function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setForm((p) => ({ ...p, logo_url: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      const res = await fetch("/api/owner/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ restaurant: form }),
      });
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="py-12 text-sm text-zinc-500">Loading profile...</div>;
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          Restaurant Profile
        </h1>
        <p className="text-sm text-zinc-500 mt-0.5">
          Displayed to guests on your public digital menu header and footer.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Brand &amp; Contact Information</CardTitle>
          <CardDescription>
            Save changes to your draft, then click Publish Changes in the top bar to go live.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Restaurant Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full h-9 rounded-lg border border-zinc-200 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Opening Hours
                </label>
                <input
                  type="text"
                  value={form.opening_hours}
                  onChange={(e) =>
                    setForm({ ...form, opening_hours: e.target.value })
                  }
                  placeholder="9:00 AM – 11:00 PM"
                  className="w-full h-9 rounded-lg border border-zinc-200 px-3 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Restaurant Logo (URL or Upload)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={form.logo_url}
                  onChange={(e) => setForm({ ...form, logo_url: e.target.value })}
                  placeholder="https://..."
                  className="flex-1 h-9 rounded-lg border border-zinc-200 px-3 text-sm"
                />
                <label className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-xs font-medium cursor-pointer">
                  <ImagePlus className="w-3.5 h-3.5" />
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Short Description
              </label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                className="w-full rounded-lg border border-zinc-200 p-2.5 text-sm"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full h-9 rounded-lg border border-zinc-200 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Public Contact Email
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full h-9 rounded-lg border border-zinc-200 px-3 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Full Street Address
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full h-9 rounded-lg border border-zinc-200 px-3 text-sm"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  City
                </label>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="w-full h-9 rounded-lg border border-zinc-200 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  State
                </label>
                <input
                  type="text"
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className="w-full h-9 rounded-lg border border-zinc-200 px-3 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Google Maps Link
                </label>
                <input
                  type="text"
                  value={form.google_maps_url}
                  onChange={(e) =>
                    setForm({ ...form, google_maps_url: e.target.value })
                  }
                  className="w-full h-9 rounded-lg border border-zinc-200 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Instagram Link
                </label>
                <input
                  type="text"
                  value={form.instagram_url}
                  onChange={(e) =>
                    setForm({ ...form, instagram_url: e.target.value })
                  }
                  className="w-full h-9 rounded-lg border border-zinc-200 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Website Link
                </label>
                <input
                  type="text"
                  value={form.website_url}
                  onChange={(e) =>
                    setForm({ ...form, website_url: e.target.value })
                  }
                  className="w-full h-9 rounded-lg border border-zinc-200 px-3 text-sm"
                />
              </div>
            </div>

            <div className="pt-2 flex items-center gap-3">
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save Profile Draft"}
              </Button>
              {saved && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  Saved to draft
                </span>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
