import { redirect } from "next/navigation";
import { ManagerDashboardView } from "@/components/manager/ManagerDashboardView";
import { getServerSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function ManagerPage() {
  const session = await getServerSession();

  if (!session) {
    redirect("/login");
  }

  if (session.role !== "manager") {
    redirect("/employee");
  }

  return <ManagerDashboardView userName={session.name} />;
}
