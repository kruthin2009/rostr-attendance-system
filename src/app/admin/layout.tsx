import { RoleGate } from "@/components/RoleGate";
import { AppShell } from "@/components/AppShell";

const NAV = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/search", label: "Search" },
  { href: "/admin/students", label: "Students" },
  { href: "/admin/teachers", label: "Teachers" },
  { href: "/admin/classes", label: "Classes" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/settings", label: "Settings" }
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGate allow={["admin"]}>
      <AppShell navItems={NAV}>{children}</AppShell>
    </RoleGate>
  );
}
