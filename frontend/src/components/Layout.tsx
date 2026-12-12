import { Building2, DollarSign, Kanban, LayoutDashboard, User } from "lucide-react";
import { NavLink, Outlet } from "react-router";
import ThemeToggle from "./ThemeToggle";

const SECTIONS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/organizations", label: "Organizations", icon: Building2 },
  { to: "/contacts", label: "Contacts", icon: User },
  { to: "/deals", label: "Deals", icon: DollarSign },
  { to: "/pipeline", label: "Pipeline", icon: Kanban },
];

export default function Layout() {
  return (
    <div className="flex min-h-screen">
      <aside className="bg-midnight text-mist w-54 flex-none">
        <div className="sticky top-0 flex h-screen flex-col px-3 py-5.5">
          <p className="px-2.5 pb-6.5 text-[19px] font-bold text-white">Accountable</p>
          <nav className="flex flex-col gap-1">
            {SECTIONS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                className={({ isActive }) =>
                  `flex items-center gap-[11px] rounded-[10px] p-2.5 ${isActive ? "bg-sea text-midnight font-semibold" : "hover:bg-white/10"}`
                }
              >
                <Icon className="size-[18px]" strokeWidth={1.8} aria-hidden />
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-auto">
            <ThemeToggle />
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-7 py-6.5">
        <Outlet />
      </main>
    </div>
  );
}
