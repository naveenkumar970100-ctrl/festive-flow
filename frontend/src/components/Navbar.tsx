import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "next-themes";
import { motion } from "framer-motion";
import { Calendar, Menu, X, User, Store, Shield, Sun, Moon, ChevronDown, Heart } from "lucide-react";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { dashboardPaths, roleLabels } from "@/lib/auth";
import NotificationBell from "@/components/NotificationBell";
import { usePlatformName } from "@/hooks/usePlatformName";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { apiListCategories, apiListServices, apiListEvents } from "@/lib/api";
import { clearSession } from "@/lib/session";

const Navbar = ({ hideDashboardLinks = false }: { hideDashboardLinks?: boolean }) => {
  const { role, isLoggedIn, setIsLoggedIn, setToken, setUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const dashboardPath = dashboardPaths[role];
  const platformName = usePlatformName();

  useEffect(() => {
    document.title = platformName;
  }, [platformName]);
  const [serviceCategories, setServiceCategories] = useState<any[]>([]);
  const [eventCategories, setEventCategories] = useState<any[]>([]);

  const isLoginPage = location.pathname === "/login";
  const isRegisterPage = location.pathname === "/register";
  const isAuthPage = isLoginPage || isRegisterPage;

  const handleLogout = () => {
    sessionStorage.setItem("forceLoginNoRedirect", "1");
    setIsLoggedIn(false);
    setToken(null);
    setUser(null);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("role");
    localStorage.removeItem("authReturnTo");
    clearSession();
    sessionStorage.removeItem("bookingReturnTo");
    setMobileOpen(false);
    navigate("/login", { replace: true });
  };

  useEffect(() => {
    // Fetch Services Categories
    Promise.all([
      apiListCategories("service").catch(() => ({ categories: [] })),
      apiListServices().catch(() => ({ services: [] }))
    ])
      .then(([catsRes, svcsRes]) => {
        const dbCats = catsRes.categories || [];
        const svcs = svcsRes.services || [];
        const allCategories = Array.from(new Set([
          ...dbCats.map((c: any) => c.name),
          ...svcs.map((s: any) => s.category || "General")
        ]));
        // Make into an array of objects to map over easily
        setServiceCategories(allCategories.map(name => ({ _id: name, name })));
      })
      .catch((err) => {
      });

    // Fetch Events Categories
    Promise.all([
      apiListCategories("event").catch(() => ({ categories: [] })),
      apiListEvents().catch(() => ({ events: [] }))
    ])
      .then(([catsRes, eventsRes]) => {
        const dbCats = catsRes.categories || [];
        const evts = eventsRes.events || [];
        const allCategories = Array.from(new Set([
          ...dbCats.map((c: any) => c.name),
          ...evts.map((e: any) => e.category || "General")
        ]));
        setEventCategories(allCategories.map(name => ({ _id: name, name })));
      })
      .catch((err) => {
      });
  }, []);

  // Customers see no nav links — they use the customer dashboard sidebar instead
  const isCustomer = isLoggedIn && role === "customer";

  let navLinks = isCustomer ? [] : [
    { to: "/", label: "Home" },
    { to: "/events", label: "Events" },
    { to: "/services", label: "Our Services" },
    { to: "/portfolio", label: "Our Portfolio" },
    { to: "/about", label: "About Us" },
    { to: "/contact", label: "Contact Us" },
    { to: "/blog", label: "Blog" },
    ...(isLoggedIn ? [{ to: dashboardPath, label: "Dashboard" }] : []),
  ];

  // Filter out dashboard links when in admin/merchant dashboards
  if (hideDashboardLinks) {
    navLinks = navLinks.filter(link => 
      !["Home", "Events", "Our Services", "Our Portfolio", "About Us", "Contact Us", "Blog", "Dashboard"].includes(link.label)
    );
  }

  const logoElement = hideDashboardLinks ? (
    <div className="flex items-center gap-2 cursor-default w-64 shrink-0">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-primary">
        <Calendar className="h-5 w-5 text-primary-foreground" />
      </div>
      <span className="font-display text-xl font-bold text-foreground">{platformName}</span>
    </div>
  ) : isCustomer ? (
    <Link to="/customer-dashboard" className="flex items-center gap-2">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-primary">
        <Calendar className="h-5 w-5 text-primary-foreground" />
      </div>
      <span className="font-display text-xl font-bold text-foreground">{platformName}</span>
    </Link>
  ) : (
    <Link to="/" className="flex items-center gap-2">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-primary">
        <Calendar className="h-5 w-5 text-primary-foreground" />
      </div>
      <span className="font-display text-xl font-bold text-foreground">{platformName}</span>
    </Link>
  );

  const roleIcons: Record<string, any> = { customer: User, merchant: Store, admin: Shield };
  const RoleIcon = roleIcons[role] || User;

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className="fixed left-0 right-0 top-0 z-50 w-full glass"
    >
      <div className="flex items-center justify-between px-4 py-3 w-full">
        {logoElement}

        <div className="hidden items-center gap-5 xl:flex">
          {navLinks.map((link) => {
            if (link.label === "Events") {
              return (
                <DropdownMenu key={link.to}>
                  <DropdownMenuTrigger
                    className={`flex items-center gap-1 text-sm font-medium transition-colors hover:text-primary ${location.pathname === link.to ? "text-primary" : "text-muted-foreground"
                      }`}
                  >
                    Events <ChevronDown className="h-4 w-4" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="center" className="w-48 bg-background/95 backdrop-blur-md border-border text-foreground">
                    <DropdownMenuItem asChild className="hover:bg-secondary cursor-pointer">
                      <Link to="/events">All Events</Link>
                    </DropdownMenuItem>
                    {eventCategories.length > 0 && <div className="h-px bg-border my-1" />}
                    {eventCategories.map((cat: any) => (
                      <DropdownMenuItem key={cat._id} asChild className="hover:bg-secondary cursor-pointer">
                        <Link to={`/events?category=${encodeURIComponent(cat.name)}`}>
                          {cat.name}
                        </Link>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              );
            }

            if (link.label === "Our Services") {
              return (
                <DropdownMenu key={link.to}>
                  <DropdownMenuTrigger
                    className={`flex items-center gap-1 text-sm font-medium transition-colors hover:text-primary ${location.pathname === link.to ? "text-primary" : "text-muted-foreground"
                      }`}
                  >
                    Services <ChevronDown className="h-4 w-4" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="center" className="w-48 bg-background/95 backdrop-blur-md border-border text-foreground">
                    <DropdownMenuItem asChild className="hover:bg-secondary cursor-pointer">
                      <Link to="/services">All Services</Link>
                    </DropdownMenuItem>
                    {serviceCategories.length > 0 && <div className="h-px bg-border my-1" />}
                    {serviceCategories.map((cat: any) => (
                      <DropdownMenuItem key={cat._id} asChild className="hover:bg-secondary cursor-pointer">
                        <Link to={`/services?category=${encodeURIComponent(cat.name)}`}>
                          {cat.name}
                        </Link>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              );
            }

            return (
              <Link
                key={link.to}
                to={link.to}
                className={`text-sm font-medium transition-colors hover:text-primary ${location.pathname === link.to ? "text-primary" : "text-muted-foreground"
                  }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        <div className="hidden items-center gap-3 xl:flex">
          {isLoggedIn && role === "customer" && (
            <Link to="/customer-dashboard/favorites" className="relative text-muted-foreground hover:text-primary transition-colors" title="Favorites">
              <Heart className="h-5 w-5" />
            </Link>
          )}
          {isLoggedIn && (
            <NotificationBell />
          )}

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="text-foreground hover:bg-secondary"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
          {isLoggedIn && (
            <div className="flex items-center gap-2 rounded-lg border border-border bg-secondary px-3 py-2 text-xs font-medium text-foreground">
              <RoleIcon className="h-3.5 w-3.5 text-primary" />
              {roleLabels[role]}
            </div>
          )}
          {!isAuthPage && (
            isLoggedIn ? (
              <Button variant="outline" size="sm" onClick={handleLogout}>
                Logout
              </Button>
            ) : (
              <>
                <Link to="/login">
                  <Button size="sm" variant="outline" className="text-foreground hover:bg-secondary">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm" className="bg-gradient-primary text-primary-foreground hover:opacity-90">
                    Register Now
                  </Button>
                </Link>
              </>
            )
          )}
          {isLoginPage && !isLoggedIn && (
            <Link to="/register">
              <Button size="sm" className="bg-gradient-primary text-primary-foreground hover:opacity-90">
                Register Now
              </Button>
            </Link>
          )}
          {isRegisterPage && !isLoggedIn && (
            <Link to="/login">
              <Button size="sm" variant="outline" className="text-foreground hover:bg-secondary">
                Sign In
              </Button>
            </Link>
          )}
        </div>

        <button className="text-foreground xl:hidden" onClick={() => setMobileOpen(!mobileOpen)}>
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="glass border-t border-border xl:hidden"
        >
          <div className="container mx-auto flex flex-col gap-3 px-4 py-4">
            {navLinks.map((link) => {
              if (link.label === "Events") {
                return (
                  <div key={link.to} className="flex flex-col gap-2 relative group">
                    <Link
                      to={link.to}
                      onClick={() => setMobileOpen(false)}
                      className="text-sm font-medium text-muted-foreground hover:text-primary flex items-center gap-2"
                    >
                      Events <ChevronDown className="h-4 w-4" />
                    </Link>
                    <div className="pl-4 flex flex-col gap-2 border-l border-border mt-1">
                      <Link
                        to="/events"
                        onClick={() => setMobileOpen(false)}
                        className="text-sm font-medium text-muted-foreground hover:text-primary"
                      >
                        All Events
                      </Link>
                      {eventCategories.map((cat: any) => (
                        <Link
                          key={cat._id}
                          to={`/events?category=${encodeURIComponent(cat.name)}`}
                          onClick={() => setMobileOpen(false)}
                          className="text-sm font-medium text-muted-foreground hover:text-primary"
                        >
                          {cat.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              }

              if (link.label === "Our Services") {
                return (
                  <div key={link.to} className="flex flex-col gap-2 relative group">
                    <Link
                      to={link.to}
                      onClick={() => setMobileOpen(false)}
                      className="text-sm font-medium text-muted-foreground hover:text-primary flex items-center gap-2"
                    >
                      Services <ChevronDown className="h-4 w-4" />
                    </Link>
                    <div className="pl-4 flex flex-col gap-2 border-l border-border mt-1">
                      <Link
                        to="/services"
                        onClick={() => setMobileOpen(false)}
                        className="text-sm font-medium text-muted-foreground hover:text-primary"
                      >
                        All Services
                      </Link>
                      {serviceCategories.map((cat: any) => (
                        <Link
                          key={cat._id}
                          to={`/services?category=${encodeURIComponent(cat.name)}`}
                          onClick={() => setMobileOpen(false)}
                          className="text-sm font-medium text-muted-foreground hover:text-primary"
                        >
                          {cat.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              }

              return (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setMobileOpen(false)}
                  className="text-sm font-medium text-muted-foreground hover:text-primary"
                >
                  {link.label}
                </Link>
              );
            })}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setTheme(theme === "dark" ? "light" : "dark");
                setMobileOpen(false);
              }}
              className="w-full justify-start text-foreground hover:bg-secondary"
            >
              {theme === "dark" ? <Sun className="h-4 w-4 mr-2" /> : <Moon className="h-4 w-4 mr-2" />}
              {theme === "dark" ? "Light Mode" : "Dark Mode"}
            </Button>
            {isLoggedIn && (
              <div className="flex items-center gap-2">
                <NotificationBell />
                <div className="flex items-center gap-2 rounded-lg border border-border bg-secondary px-3 py-2 text-xs font-medium text-foreground">
                  <RoleIcon className="h-3.5 w-3.5 text-primary" />
                  {roleLabels[role]}
                </div>
              </div>
            )}
            {!isAuthPage && (
              isLoggedIn ? (
                <Button variant="outline" size="sm" onClick={handleLogout}>
                  Logout
                </Button>
              ) : (
                <div className="flex flex-col gap-2">
                  <Link to="/login" onClick={() => setMobileOpen(false)}>
                    <Button size="sm" variant="outline" className="w-full text-foreground hover:bg-secondary">Sign In</Button>
                  </Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)}>
                    <Button size="sm" className="w-full bg-gradient-primary text-primary-foreground">Register Now</Button>
                  </Link>
                </div>
              )
            )}
            {isLoginPage && !isLoggedIn && (
              <Link to="/register" onClick={() => setMobileOpen(false)}>
                <Button size="sm" className="w-full bg-gradient-primary text-primary-foreground">Register Now</Button>
              </Link>
            )}
            {isRegisterPage && !isLoggedIn && (
              <Link to="/login" onClick={() => setMobileOpen(false)}>
                <Button size="sm" variant="outline" className="w-full text-foreground hover:bg-secondary">Sign In</Button>
              </Link>
            )}
          </div>
        </motion.div>
      )}
    </motion.nav>
  );
};

export default Navbar;
