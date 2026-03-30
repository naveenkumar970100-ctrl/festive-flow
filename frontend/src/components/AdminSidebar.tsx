import { Link, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import { LayoutDashboard, Users, TrendingUp, Calendar, Settings, Shield, Briefcase, DollarSign, BarChart3, Activity, Wrench, User, CreditCard, Calculator, RefreshCcw, Wallet, BookOpen, ChevronDown } from "lucide-react";

const links = [
  { to: "/admin-dashboard/profile", label: "My Profile", icon: User },
  { to: "/admin-dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/admin-dashboard/users", label: "Users", icon: Users },
  { to: "/admin-dashboard/events", label: "Events", icon: Calendar },
  { to: "/admin-dashboard/event-monitoring", label: "Event Monitoring", icon: Activity },
  { to: "/admin-dashboard/services", label: "Services", icon: Briefcase },
  { to: "/admin-dashboard/bookings", label: "Bookings", icon: BookOpen },
  {
    label: "Payments",
    icon: DollarSign,
    submenu: [
      { to: "/admin-dashboard/payments", label: "Transactions", icon: CreditCard },
      { to: "/admin-dashboard/commissions", label: "Commissions", icon: Calculator },
      { to: "/admin-dashboard/refunds", label: "Refunds", icon: RefreshCcw },
      { to: "/admin-dashboard/payouts", label: "Payouts", icon: Wallet },
    ]
  },
  { to: "/admin-dashboard/reports", label: "Reports & Analytics", icon: BarChart3 },
  // { to: "/admin-dashboard/utilities", label: "System Utilities", icon: Wrench },
  { to: "/admin-dashboard/settings", label: "Settings", icon: Settings },
];

const AdminSidebar = () => {
  const location = useLocation();
  const [expandedSection, setExpandedSection] = useState<string | null>(null);

  // Expand Admin Manages section if any submenu item is active
  useEffect(() => {
    const activeSubmenu = links.find(link => link.submenu?.some(sub => sub.to === location.pathname));
    if (activeSubmenu) {
      setExpandedSection(activeSubmenu.label);
    }
  }, [location.pathname]);

  return (
    <aside className="w-64 shrink-0 border-r border-border bg-card min-h-[calc(100vh-4rem)]">
      <div className="p-4">
        <nav className="space-y-1">
          {links.map((link) => {
            if (link.submenu) {
              const isExpanded = expandedSection === link.label;
              const isActive = link.submenu.some(sub => sub.to === location.pathname);
              
              return (
                <div key={link.label}>
                  <button
                    onClick={() => setExpandedSection(isExpanded ? null : link.label)}
                    className={`w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                      isActive || isExpanded
                        ? "bg-secondary text-foreground border border-border"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <link.icon className="h-4 w-4" />
                      {link.label}
                    </div>
                    <ChevronDown className={`h-4 w-4 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                  </button>
                  {isExpanded && (
                    <div className="ml-3 mt-1 space-y-1 border-l border-border pl-3">
                      {link.submenu.map((subLink) => {
                        const isSubActive = location.pathname === subLink.to;
                        return (
                          <Link
                            key={subLink.to}
                            to={subLink.to}
                            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all ${
                              isSubActive
                                ? "bg-gradient-primary text-primary-foreground"
                                : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                            }`}
                          >
                            <subLink.icon className="h-3.5 w-3.5" />
                            {subLink.label}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }
            
            // Regular link without submenu
            const isActive = location.pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? "bg-gradient-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
              >
                <link.icon className="h-4 w-4" />
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
};

export default AdminSidebar;
