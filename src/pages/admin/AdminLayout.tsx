import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  FileCog2,
  Home,
  LogOut,
  ScrollText,
  Settings2,
} from "lucide-react";
import { useAdminAuth } from "./AdminAuth";

const NAV = [
  { to: "/admin/tributes", label: "Tributes", icon: ScrollText },
  { to: "/admin/programme", label: "Programme export", icon: FileCog2 },
  { to: "/admin/settings", label: "Settings", icon: Settings2 },
];

export default function AdminLayout() {
  const { user, signOut } = useAdminAuth();
  const navigate = useNavigate();

  async function handleSignOut() {
    await signOut();
    navigate("/admin/login", { replace: true });
  }

  return (
    <div className="admin-root min-h-screen bg-canvas">
      <div className="lg:flex">
        {/* Sidebar */}
        <aside className="bg-side text-white lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:flex lg:flex-col">
          <div className="flex items-center gap-3 px-5 py-5 lg:px-5">
            <span
              aria-hidden
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-sm font-semibold text-white"
            >
              A
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-semibold text-white">
                Family administration
              </p>
              <p className="truncate text-[0.6875rem] text-side-text">
                Mama Aderonke Lydia Abike Ojo
              </p>
            </div>
          </div>

          <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:mt-2 lg:flex-col lg:overflow-visible lg:px-3">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `admin-nav-link shrink-0 whitespace-nowrap ${isActive ? "active" : ""}`
                }
              >
                <item.icon size={16} aria-hidden />
                {item.label}
                <span className="nav-dot" aria-hidden />
              </NavLink>
            ))}
          </nav>

          <div className="mt-auto hidden border-t border-side-line px-5 py-4 lg:block">
            {user && (
              <p className="truncate text-[0.6875rem] text-side-text" title={user.email}>
                {user.email}
              </p>
            )}
            <div className="mt-3 flex items-center gap-2">
              <NavLink to="/" className="admin-nav-link flex-1 px-2.5 py-1.5 text-xs">
                <Home size={14} aria-hidden /> Public site
              </NavLink>
              <button
                onClick={handleSignOut}
                className="admin-nav-link px-2.5 py-1.5 text-xs"
              >
                <LogOut size={14} aria-hidden /> Sign out
              </button>
            </div>
          </div>
        </aside>

        {/* Content */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-3 border-b border-line bg-canvas px-5 py-3 lg:hidden">
            <p className="text-sm font-semibold text-ink-strong">Administration</p>
            <div className="flex items-center gap-1">
              <NavLink to="/" className="admin-btn admin-btn-ghost admin-btn-sm">
                <Home size={14} aria-hidden /> Site
              </NavLink>
              <button
                onClick={handleSignOut}
                className="admin-btn admin-btn-outline admin-btn-sm"
              >
                <LogOut size={14} aria-hidden /> Sign out
              </button>
            </div>
          </div>

          <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 lg:py-10">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
