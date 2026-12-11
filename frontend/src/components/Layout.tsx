import { Building2, ChartColumn, DollarSign, LayoutDashboard, SquareKanban, User } from "lucide-react";
import { NavLink, Outlet } from "react-router";

const SECTIONS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/organizations", label: "Organizations", icon: Building2 },
  { to: "/contacts", label: "Contacts", icon: User },
  { to: "/deals", label: "Deals", icon: DollarSign },
  { to: "/pipeline", label: "Pipeline", icon: SquareKanban },
];

export default function Layout() {
  return (
    <div className="flex min-h-screen">
      <aside className="bg-midnight text-mist w-54 flex-none">
        <div className="sticky top-0 px-3 py-5">
          <p className="flex items-center gap-2 px-2.5 pb-5 text-[19px] font-bold text-white">
            <ChartColumn className="text-sea size-5" aria-hidden />
            Accountable
          </p>
          <nav className="flex flex-col gap-1">
            {SECTIONS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg p-2.5 ${isActive ? "bg-sea text-midnight font-semibold" : "hover:bg-white/10"}`
                }
              >
                <Icon className="size-[18px]" aria-hidden />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-7 py-6">
        <Outlet />
      </main>
    </div>
  );
}
