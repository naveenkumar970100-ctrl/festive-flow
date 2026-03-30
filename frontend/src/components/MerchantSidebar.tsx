import { Link, useLocation } from "react-router-dom";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LayoutDashboard, Calendar, Briefcase, CheckCircle2, Settings, Video, User, Ticket, DollarSign, Megaphone, BarChart3, Inbox, QrCode, Menu, X, Sparkles, Globe } from "lucide-react";

const links = [
  { to: "/merchant-dashboard/profile", label: "My Profile",  icon: User },
  { to: "/merchant-dashboard",         label: "Overview",    icon: LayoutDashboard },
  { to: "/merchant-dashboard/events",  label: "My Events",   icon: Calendar },
  { to: "/merchant-dashboard/live-events",  label: "Live Events",   icon: Video },
  { to: "/merchant-dashboard/services", label: "My Services",  icon: Briefcase },
  { to: "/merchant-dashboard/bookings", label: "Bookings",    icon: CheckCircle2 },
  { to: "/merchant-dashboard/earnings", label: "Earnings",    icon: DollarSign },
  { to: "/merchant-dashboard/marketing", label: "Marketing Tools", icon: Megaphone },
  { to: "/merchant-dashboard/ai-recommendations", label: "AI Reach Stats", icon: Sparkles },
  { to: "/merchant-dashboard/language", label: "Languages", icon: Globe },
  { to: "/merchant-dashboard/qr-codes", label: "QR Codes",    icon: QrCode },
  { to: "/merchant-dashboard/inbox",   label: "Inbox",       icon: Inbox },
  { to: "/merchant-dashboard/ticket-validation",  label: "Ticket Validation",  icon: Ticket },
  { to: "/merchant-dashboard/analytics",  label: "Event Analytics",  icon: BarChart3 },
  { to: "/merchant-dashboard/settings", label: "Settings",    icon: Settings },
];

const NavLinks = ({ onClose }: { onClose?: () => void }) => {
  const location = useLocation();
  return (
    <nav className="space-y-1 p-3">
      {links.map(({ to, label, icon: Icon, ...rest }) => {
        const isActive = location.pathname === to;
        const isHighlight = (rest as any).highlight || label.includes("AI");
        return (
          <Link
            key={to}
            to={to}
            onClick={onClose}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
              isActive
                ? "bg-gradient-primary text-primary-foreground"
                : isHighlight
                ? "text-primary bg-primary/10 hover:bg-primary/20 border border-primary/20"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
            {isHighlight && !isActive && (
              <span className="ml-auto text-[9px] font-bold bg-primary text-primary-foreground px-1.5 py-0.5 rounded-full">AI</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
};

const MerchantSidebar = () => {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-border bg-card min-h-[calc(100vh-4rem)] sticky top-16 overflow-y-auto">
        <NavLinks />
      </aside>

      {/* Mobile hamburger button */}
      <button
        onClick={() => setOpen(true)}
        className="lg:hidden fixed bottom-5 left-5 z-40 flex items-center justify-center w-12 h-12 rounded-full bg-gradient-primary text-primary-foreground shadow-lg shadow-primary/30"
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Mobile overlay */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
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
          <span className="font-display text-base font-bold text-gradient">Merchant Menu</span>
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

export default MerchantSidebar;
