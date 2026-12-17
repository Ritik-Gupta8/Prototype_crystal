import { LoginView, type LoginEmployeeOption } from "@/components/LoginView";
import { isSupabaseConfigured } from "@/lib/env";
import { getSupabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const FALLBACK_EMPLOYEES: LoginEmployeeOption[] = [
  { employee_code: "CG-001", name: "Rajesh Verma", role_title: "Shift Lead", department: "Cold Room A" },
  { employee_code: "CG-002", name: "Manoj Yadav", role_title: "Cold Room Operator", department: "Cold Room A" },
  { employee_code: "CG-003", name: "Suresh Nair", role_title: "Forklift Operator", department: "Cold Room A" },
  { employee_code: "CG-004", name: "Deepak Kumar", role_title: "Cold Room Operator", department: "Cold Room A" },
  { employee_code: "CG-005", name: "Vikram Singh", role_title: "Shift Lead", department: "Cold Room B" },
  { employee_code: "CG-006", name: "Arjun Patel", role_title: "Cold Room Operator", department: "Cold Room B" },
  { employee_code: "CG-007", name: "Ramesh Chauhan", role_title: "Forklift Operator", department: "Cold Room B" },
  { employee_code: "CG-008", name: "Karthik Reddy", role_title: "Cold Room Operator", department: "Cold Room B" },
  { employee_code: "CG-009", name: "Priya Sharma", role_title: "Dispatch Coordinator", department: "Dispatch" },
  { employee_code: "CG-010", name: "Amit Deshmukh", role_title: "Dispatch Coordinator", department: "Dispatch" },
  { employee_code: "CG-011", name: "Sanjay Gupta", role_title: "Forklift Operator", department: "Dispatch" },
  { employee_code: "CG-012", name: "Neha Kulkarni", role_title: "Dispatch Coordinator", department: "Dispatch" },
  { employee_code: "CG-013", name: "Ananya Iyer", role_title: "Inventory Clerk", department: "Inventory" },
  { employee_code: "CG-014", name: "Rohit Sharma", role_title: "Inventory Clerk", department: "Inventory" },
  { employee_code: "CG-015", name: "Pooja Joshi", role_title: "Inventory Clerk", department: "Inventory" },
  { employee_code: "CG-016", name: "Vivek Mishra", role_title: "Forklift Operator", department: "Inventory" },
  { employee_code: "CG-017", name: "Meera Krishnan", role_title: "QC Inspector", department: "Quality Control" },
  { employee_code: "CG-018", name: "Harish Chandra", role_title: "QC Inspector", department: "Quality Control" },
  { employee_code: "CG-019", name: "Sunita Devi", role_title: "QC Inspector", department: "Quality Control" },
  { employee_code: "CG-020", name: "Kunal Bansal", role_title: "QC Inspector", department: "Quality Control" },
];

export default async function LoginPage() {
  const supabaseReady = isSupabaseConfigured();
  let employees: LoginEmployeeOption[] = FALLBACK_EMPLOYEES;

  if (supabaseReady) {
    try {
      const supabase = getSupabaseAdmin();
      const { data } = await supabase
        .from("employees")
        .select("employee_code, name, role_title, department")
        .order("employee_code", { ascending: true });

      if (data && data.length > 0) {
        employees = data as LoginEmployeeOption[];
      }
    } catch {
      // Keep fallback options if DB tables are not yet created
    }
  }

  return <LoginView employees={employees} supabaseReady={supabaseReady} />;
}
