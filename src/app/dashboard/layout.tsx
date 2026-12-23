import React from "react";
import { redirect } from "next/navigation";
import { getOwnerSession, getRegisteredAccountsFromCookie } from "@/lib/auth";
import {
  getDb,
  ensureDbLoaded,
  getRestaurantPlanCode,
  ensureOwnerRestaurantInDb,
} from "@/lib/repository";
import { OwnerShell } from "@/components/dashboard/OwnerShell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await ensureDbLoaded();
  const session = await getOwnerSession();
  if (!session) {
    redirect("/login");
  }

  const regAccounts = await getRegisteredAccountsFromCookie();
  const restaurant = ensureOwnerRestaurantInDb(session, regAccounts);
  if (!restaurant) {
    redirect("/login");
  }

  const db = getDb();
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
