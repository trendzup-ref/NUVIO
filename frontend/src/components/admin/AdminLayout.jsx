import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router";
import { useAuth, useToast } from "../../context/contextObjects";
import {
  IconBoxes,
  IconDashboard,
  IconLayers,
  IconLogout,
  IconMenu,
  IconPackage,
  IconShoppingBag,
  IconTag,
} from "./Icons";

const NAV_ITEMS = [
  { to: "/admin", label: "Dashboard", icon: IconDashboard, end: true },
  { to: "/admin/products", label: "Products", icon: IconPackage },
  { to: "/admin/categories", label: "Categories", icon: IconTag },
  { to: "/admin/collections", label: "Collections", icon: IconLayers },
  { to: "/admin/inventory", label: "Inventory", icon: IconBoxes },
  { to: "/admin/orders", label: "Orders", icon: IconShoppingBag },
];

export const AdminLayout = () => {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    toast.info("Signed out of NUVIO Admin");
    navigate("/admin/login", { replace: true });
  };

  const renderNavLinks = (onItemClick) => (
    <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto nuvio-scrollbar">
      {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onItemClick}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
              isActive
                ? "bg-nuvio-gold/15 text-nuvio-gold border border-nuvio-gold/30"
                : "text-stone-300 hover:bg-white/5 hover:text-white border border-transparent"
            }`
          }
        >
          <Icon className="w-4 h-4 shrink-0" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-nuvio-ivory text-nuvio-obsidian">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-nuvio-obsidian text-nuvio-ivory border-r border-nuvio-charcoal">
        <div className="px-6 py-5 border-b border-white/10">
          <div className="flex items-center justify-between">
            <span className="font-serif text-2xl tracking-[0.18em] font-semibold text-nuvio-ivory">
              NUVIO
            </span>
            <span className="text-[10px] uppercase tracking-widest px-2 py-0.5 rounded-full bg-nuvio-gold/20 text-nuvio-gold border border-nuvio-gold/30">
              Admin
            </span>
          </div>
          <p className="mt-1 text-xs text-stone-400">Luxury Gifting Atelier</p>
        </div>

        {renderNavLinks(undefined)}

        <div className="p-4 border-t border-white/10">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-stone-300 hover:bg-white/5 hover:text-white transition-colors cursor-pointer"
          >
            <IconLogout className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-50 w-64 max-w-[80vw] flex flex-col bg-nuvio-obsidian text-nuvio-ivory shadow-2xl">
            <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between">
              <div>
                <span className="font-serif text-2xl tracking-[0.18em] font-semibold">
                  NUVIO
                </span>
                <p className="text-xs text-stone-400">Admin Console</p>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="text-stone-400 hover:text-white cursor-pointer"
                aria-label="Close menu"
              >
                ✕
              </button>
            </div>
            {renderNavLinks(() => setSidebarOpen(false))}
            <div className="p-4 border-t border-white/10">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-stone-300 hover:bg-white/5 hover:text-white transition-colors cursor-pointer"
              >
                <IconLogout className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-nuvio-border px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-nuvio-border text-nuvio-obsidian hover:bg-nuvio-alabaster cursor-pointer"
              aria-label="Open navigation"
            >
              <IconMenu className="w-5 h-5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs uppercase tracking-widest text-nuvio-taupe">
                Store Management
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-medium text-nuvio-obsidian leading-tight">
                {user?.name || "Administrator"}
              </p>
              <p className="text-xs text-nuvio-taupe">{user?.email || ""}</p>
            </div>
            <div className="h-9 w-9 rounded-full bg-nuvio-obsidian text-nuvio-gold flex items-center justify-center font-serif font-semibold text-sm border border-nuvio-gold/40">
              {(user?.name?.[0] || "A").toUpperCase()}
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-nuvio-border text-xs font-medium text-nuvio-charcoal hover:bg-nuvio-alabaster transition-colors cursor-pointer"
            >
              <IconLogout className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
