import { RoleGate } from "@/components/RoleGate";
import { AppShell } from "@/components/AppShell";

const NAV = [
  { href: "/teacher", label: "My Classes" },
  { href: "/teacher/history", label: "Attendance History" }
];

export default function TeacherLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGate allow={["teacher"]}>
      <AppShell navItems={NAV}>{children}</AppShell>
    </RoleGate>
  );
}
