import { Link, useLocation } from "react-router-dom";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import { LayoutDashboard, Ticket, History, Calendar, Settings, User, CalendarDays, Briefcase, Heart, MessageSquare, Menu, X, Sparkles, Globe } from "lucide-react";

const NavLinks = ({ onClose }: { onClose?: () => void }) => {
  const location = useLocation();
  const { t } = useTranslation();

  const customerLinks = [
    { to: "/customer-dashboard/profile",          label: t("my_profile"),        icon: User },
    { to: "/customer-dashboard",                  label: t("overview"),           icon: LayoutDashboard, exact: true },
    { to: "/customer-dashboard/browse-events",    label: t("browse_events"),      icon: CalendarDays },
    { to: "/customer-dashboard/browse-services",  label: t("browse_services"),    icon: Briefcase },
    { to: "/customer-dashboard/bookings",         label: t("my_bookings"),        icon: Ticket },
    { to: "/customer-dashboard/history",          label: t("history"),            icon: History },
    { to: "/customer-dashboard/upcoming",         label: t("upcoming"),           icon: Calendar },
    { to: "/customer-dashboard/favorites",        label: t("favorites"),          icon: Heart },
    { to: "/customer-dashboard/ai-recommendations", label: t("ai_picks"),         icon: Sparkles, highlight: true },
    { to: "/customer-dashboard/language",         label: t("language"),           icon: Globe },
    { to: "/customer-dashboard/messages",         label: t("messages"),           icon: MessageSquare },
    { to: "/customer-dashboard/settings",         label: t("settings"),           icon: Settings },
  ];

  return (
    <nav className="p-3 space-y-1">
      {customerLinks.map((link) => {
        const Icon = link.icon;
        const isActive = (link as any).exact
          ? location.pathname === link.to
          : location.pathname === link.to || location.pathname.startsWith(link.to + "/");
        const isHighlight = (link as any).highlight;
        return (
          <Link
            key={link.to}
            to={link.to}
            onClick={onClose}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              isActive
                ? "bg-primary text-primary-foreground"
                : isHighlight
                ? "text-primary bg-primary/10 hover:bg-primary/20 border border-primary/20"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {link.label}
            {isHighlight && !isActive && (
              <span className="ml-auto text-[9px] font-bold bg-primary text-primary-foreground px-1.5 py-0.5 rounded-full">AI</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
};

const CustomerSidebar = () => {
  const [open, setOpen] = useState(false);
  const { t } = useTranslation();

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 border-r border-border bg-secondary/30 flex-col h-[calc(100vh-4rem)] sticky top-16">
        <div className="flex-1 overflow-y-auto">
          <NavLinks />
        </div>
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
          <span className="font-display text-base font-bold text-gradient">{t("my_profile")}</span>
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

export default CustomerSidebar;
