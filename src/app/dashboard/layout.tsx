import DashboardLayoutShell from "@/components/dashboard/DashboardLayoutShell";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <DashboardLayoutShell
      basePath="/dashboard"
      allowedRoles={["RH", "ADMIN", "EMPLOYEE"]}
    >
      {children}
    </DashboardLayoutShell>
  );
}
