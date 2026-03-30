import { Link, useLocation } from "react-router-dom";
import { LayoutDashboard, Calendar, Briefcase, CheckCircle2, Settings, Video, User, Ticket, DollarSign, Megaphone, BarChart3, Inbox, QrCode } from "lucide-react";

const links = [
  { to: "/merchant-dashboard/profile", label: "My Profile",  icon: User },
  { to: "/merchant-dashboard",         label: "Overview",    icon: LayoutDashboard },
  { to: "/merchant-dashboard/events",  label: "My Events",   icon: Calendar },
  { to: "/merchant-dashboard/live-events",  label: "Live Events",   icon: Video },
  { to: "/merchant-dashboard/services", label: "My Services",  icon: Briefcase },
  { to: "/merchant-dashboard/bookings", label: "Bookings",    icon: CheckCircle2 },
  { to: "/merchant-dashboard/earnings", label: "Earnings",    icon: DollarSign },
  { to: "/merchant-dashboard/marketing", label: "Marketing Tools", icon: Megaphone },
  { to: "/merchant-dashboard/qr-codes", label: "QR Codes",    icon: QrCode },
  { to: "/merchant-dashboard/inbox",   label: "Inbox",       icon: Inbox },
  { to: "/merchant-dashboard/ticket-validation",  label: "Ticket Validation",  icon: Ticket },
  { to: "/merchant-dashboard/analytics",  label: "Event Analytics",  icon: BarChart3 },
  { to: "/merchant-dashboard/settings", label: "Settings",    icon: Settings },
];

const MerchantSidebar = () => {
  const location = useLocation();

  return (
    <aside className="w-64 shrink-0 border-r border-border bg-card min-h-[calc(100vh-4rem)]">
      <div className="p-4">
        <nav className="space-y-1">
          {links.map(({ to, label, icon: Icon }) => {
            const isActive = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? "bg-gradient-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
};

export default MerchantSidebar;
