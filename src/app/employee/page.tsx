import { redirect } from "next/navigation";
import { EmployeeDashboardView } from "@/components/employee/EmployeeDashboardView";
import { getServerSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function EmployeePage() {
  const session = await getServerSession();

  if (!session) {
    redirect("/login");
  }

  if (session.role !== "employee") {
    redirect("/manager");
  }

  return <EmployeeDashboardView initialName={session.name} />;
}
