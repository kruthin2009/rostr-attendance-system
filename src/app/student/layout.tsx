import { RoleGate } from "@/components/RoleGate";
import { AppShell } from "@/components/AppShell";

const NAV = [{ href: "/student", label: "My Attendance" }];

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGate allow={["student"]}>
      <AppShell navItems={NAV}>{children}</AppShell>
    </RoleGate>
  );
}
