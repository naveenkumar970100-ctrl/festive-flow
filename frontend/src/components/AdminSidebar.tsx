import { Link, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, Users, Calendar, Settings, Briefcase, DollarSign,
  BarChart3, Activity, User, CreditCard, Calculator, RefreshCcw,
  Wallet, BookOpen, ChevronDown, Menu, X, Sparkles, Globe
} from "lucide-react";

const links: any[] = [
  { to: "/admin-dashboard/profile", label: "My Profile", icon: User },
  { to: "/admin-dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/admin-dashboard/users", label: "Users", icon: Users },
  { to: "/admin-dashboard/events", label: "Events", icon: Calendar },
  { to: "/admin-dashboard/event-monitoring", label: "Event Monitoring", icon: Activity },
  { to: "/admin-dashboard/services", label: "Services", icon: Briefcase },
  { to: "/admin-dashboard/bookings", label: "Bookings", icon: BookOpen },
  {
    label: "Payments", icon: DollarSign,
    submenu: [
      { to: "/admin-dashboard/payments", label: "Transactions", icon: CreditCard },
      { to: "/admin-dashboard/commissions", label: "Commissions", icon: Calculator },
      { to: "/admin-dashboard/refunds", label: "Refunds", icon: RefreshCcw },
      { to: "/admin-dashboard/payouts", label: "Payouts", icon: Wallet },
    ]
  },
  { to: "/admin-dashboard/reports", label: "Reports & Analytics", icon: BarChart3 },
  { to: "/admin-dashboard/ai-recommendations", label: "AI Recommendations", icon: Sparkles },
  { to: "/admin-dashboard/language", label: "Languages", icon: Globe },
  { to: "/admin-dashboard/settings", label: "Settings", icon: Settings },
];

const NavLinks = ({ onClose }: { onClose?: () => void }) => {
  const location = useLocation();
  const [expandedSection, setExpandedSection] = useState<string | null>(null);

  useEffect(() => {
    const active = links.find(l => l.submenu?.some((s: any) => s.to === location.pathname));
    if (active) setExpandedSection(active.label);
  }, [location.pathname]);

  return (
    <nav className="space-y-1 p-3">
      {links.map((link) => {
        if (link.submenu) {
          const isExpanded = expandedSection === link.label;
          const isActive = link.submenu.some((s: any) => s.to === location.pathname);
          return (
            <div key={link.label}>
              <button
                onClick={() => setExpandedSection(isExpanded ? null : link.label)}
                className={`w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${isActive || isExpanded ? "bg-secondary text-foreground border border-border" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}
              >
                <div className="flex items-center gap-3">
                  <link.icon className="h-4 w-4" />
                  {link.label}
                </div>
                <ChevronDown className={`h-4 w-4 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
              </button>
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden ml-3 mt-1 border-l border-border pl-3"
                  >
                    {link.submenu.map((sub: any) => {
                      const isSubActive = location.pathname === sub.to;
                      return (
                        <Link key={sub.to} to={sub.to} onClick={onClose}
                          className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all ${isSubActive ? "bg-gradient-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}>
                          <sub.icon className="h-3.5 w-3.5" />
                          {sub.label}
                        </Link>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        }
        const isActive = location.pathname === link.to;
        return (
          <Link key={link.to} to={link.to} onClick={onClose}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${isActive ? "bg-gradient-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}>
            <link.icon className="h-4 w-4" />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
};

const AdminSidebar = () => {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-border bg-card min-h-[calc(100vh-4rem)] sticky top-16 overflow-y-auto">
        <NavLinks />
      </aside>

      {/* Mobile hamburger FAB */}
      <button
        onClick={() => setOpen(true)}
        className="lg:hidden fixed bottom-5 left-5 z-40 flex items-center justify-center w-12 h-12 rounded-full bg-gradient-primary text-primary-foreground shadow-lg shadow-primary/30"
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Overlay */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
            onClick={() => setOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Mobile drawer */}
      <motion.aside
        initial={{ x: "-100%" }}
        animate={{ x: open ? 0 : "-100%" }}
        transition={{ type: "spring", damping: 25, stiffness: 200 }}
        className="fixed top-0 left-0 bottom-0 w-72 bg-card border-r border-border z-50 lg:hidden flex flex-col shadow-2xl"
      >
        <div className="flex items-center justify-between px-4 py-4 border-b border-border">
          <span className="font-display text-base font-bold text-gradient">Admin Menu</span>
          <button onClick={() => setOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-secondary transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          <NavLinks onClose={() => setOpen(false)} />
        </div>
      </motion.aside>
    </>
  );
};

export default AdminSidebar;
