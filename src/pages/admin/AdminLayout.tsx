import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  FileCog2,
  LogOut,
  ScrollText,
  Settings2,
} from "lucide-react";
import { useAdminAuth } from "./AdminAuth";

const NAV = [
  { to: "/admin/tributes", label: "Tributes", icon: ScrollText },
  { to: "/admin/programme", label: "Programme export", icon: FileCog2 },
  { to: "/admin/settings", label: "Announcement", icon: Settings2 },
];

export default function AdminLayout() {
  const { user, signOut } = useAdminAuth();
  const navigate = useNavigate();

  async function handleSignOut() {
    await signOut();
    navigate("/admin/login", { replace: true });
  }

  return (
    <div className="min-h-screen bg-ivory">
      <header className="border-b border-cream-deep bg-cream/80">
        <div className="shell flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="flex items-center gap-3">
            <span
              aria-hidden
              className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/50 bg-ivory font-display text-base font-semibold text-burgundy"
            >
              A
            </span>
            <div className="leading-tight">
              <p className="font-display text-base font-semibold text-burgundy-deep">
                Family administration
              </p>
              <p className="eyebrow text-[0.55rem]">
                Mama Aderonke Lydia Abike Ojo
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user && (
              <span className="hidden text-xs text-ink-faint sm:inline">
                {user.email}
              </span>
            )}
            <button onClick={handleSignOut} className="btn btn-outline px-3 py-2 text-xs">
              <LogOut size={14} aria-hidden /> Sign out
            </button>
          </div>
        </div>

        <div className="shell">
          <nav className="flex gap-1 overflow-x-auto pb-0">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition ${
                    isActive
                      ? "border-burgundy text-burgundy"
                      : "border-transparent text-ink-soft hover:border-gold/40 hover:text-burgundy"
                  }`
                }
              >
                <item.icon size={15} aria-hidden />
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="shell py-8 md:py-10">
        <Outlet />
      </main>
    </div>
  );
}
