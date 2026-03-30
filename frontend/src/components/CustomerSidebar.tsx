import { Link, useLocation } from "react-router-dom";
import { LayoutDashboard, Ticket, History, Calendar, Settings, User, CalendarDays, Briefcase, Heart, MessageSquare } from "lucide-react";

const customerLinks = [
  { to: "/customer-dashboard/profile", label: "My Profile", icon: User },
  { to: "/customer-dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { to: "/customer-dashboard/browse-events", label: "Browse Events", icon: CalendarDays },
  { to: "/customer-dashboard/browse-services", label: "Browse Services", icon: Briefcase },
  { to: "/customer-dashboard/bookings", label: "My Bookings", icon: Ticket },
  { to: "/customer-dashboard/history", label: "History", icon: History },
  { to: "/customer-dashboard/upcoming", label: "Upcoming", icon: Calendar },
  { to: "/customer-dashboard/favorites", label: "Favorites", icon: Heart },
  { to: "/customer-dashboard/messages", label: "Messages", icon: MessageSquare },
  { to: "/customer-dashboard/settings", label: "Settings", icon: Settings },
];

const CustomerSidebar = () => {
  const location = useLocation();

  return (
    <aside className="w-64 shrink-0 border-r border-border bg-secondary/30 flex flex-col h-[calc(100vh-4rem)] sticky top-16">
      {/* Nav */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {customerLinks.map((link) => {
          const Icon = link.icon;
          const isActive = link.exact
            ? location.pathname === link.to
            : location.pathname === link.to || location.pathname.startsWith(link.to + "/");

          return (
            <Link
              key={link.to}
              to={link.to}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {link.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
};

export default CustomerSidebar;
