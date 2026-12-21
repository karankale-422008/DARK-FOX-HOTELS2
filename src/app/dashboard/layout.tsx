import React from "react";
import { redirect } from "next/navigation";
import { getOwnerSession } from "@/lib/auth";
import { getDb, getRestaurantPlanCode } from "@/lib/repository";
import { OwnerShell } from "@/components/dashboard/OwnerShell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getOwnerSession();
  if (!session) {
    redirect("/login");
  }

  const db = getDb();
  const restaurant = db.restaurants.find((r) => r.id === session.restaurantId);
  if (!restaurant) {
    redirect("/login");
  }

  const planCode = getRestaurantPlanCode(db, restaurant.id);

  return (
    <OwnerShell
      restaurantName={restaurant.name}
      slug={restaurant.slug}
      isPublished={restaurant.is_published}
      hasUnpublishedChanges={restaurant.has_unpublished_changes}
      planCode={planCode}
    >
      {children}
    </OwnerShell>
  );
}
