"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useAuth } from "./AuthProvider";
import { ThemeToggle } from "./ThemeToggle";
import { signOutUser } from "@/lib/auth";

export interface NavItem {
  href: string;
  label: string;
}

export function AppShell({ navItems, children }: { navItems: NavItem[]; children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, role } = useAuth();
  const router = useRouter();

  return (
    <div className="shell">
      <motion.aside
        className="sidebar"
        initial={{ opacity: 0, x: -16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }}
      >
        <Link href="/" className="logo" style={{ padding: "8px 14px 22px" }}>
          <span className="logo-mark" />
          ROSTR
        </Link>
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={"sidebar-link" + (pathname === item.href ? " active" : "")}
          >
            {item.label}
          </Link>
        ))}
        <div style={{ marginTop: 24, paddingTop: 16, borderTop: "1px solid var(--line)" }}>
          <div className="mono" style={{ fontSize: 10.5, color: "var(--fg-muted)", padding: "0 14px 8px", textTransform: "uppercase" }}>
            {role}
          </div>
          <button
            className="sidebar-link"
            style={{ width: "100%", textAlign: "left", background: "none", border: "none", cursor: "pointer" }}
            onClick={async () => {
              await signOutUser();
              router.replace("/login");
            }}
          >
            ⎋ Sign out
          </button>
        </div>
      </motion.aside>
      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <div className="app-nav">
          <div className="nav-inner">
            <span className="mono" style={{ fontSize: 12, color: "var(--fg-muted)" }}>
              {user?.email}
            </span>
            <div className="nav-right">
              <ThemeToggle />
              {user?.photoURL ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.photoURL} alt="" className="avatar" />
              ) : null}
            </div>
          </div>
        </div>
        <motion.main
          key={pathname}
          className="main"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
        >
          {children}
        </motion.main>
      </div>
    </div>
  );
}
