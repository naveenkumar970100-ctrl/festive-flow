import { Calendar, Mail, MapPin, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import { usePlatformName, useSupportEmail } from "@/hooks/usePlatformName";

const Footer = () => {
  const platformName = usePlatformName();
  const supportEmail = useSupportEmail();
  return (
  <footer className="border-t border-border bg-secondary/50 py-12 w-full">
    <div className="w-full px-6 lg:px-10">
      <div className="grid gap-8 md:grid-cols-4">
        <div>
          <div className="mb-4 flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-primary">
              <Calendar className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="font-display text-lg font-bold">{platformName}</span>
          </div>
          <p className="text-sm text-muted-foreground">
            Your premier destination for discovering and managing extraordinary events.
          </p>
        </div>
        <div>
          <h4 className="mb-3 font-display text-sm font-semibold">Quick Links</h4>
          <div className="flex flex-col gap-2">
            <Link to="/about" className="text-sm text-muted-foreground transition-colors hover:text-primary">About Us</Link>
            <Link to="/services" className="text-sm text-muted-foreground transition-colors hover:text-primary">Our Services</Link>
            <Link to="/portfolio" className="text-sm text-muted-foreground transition-colors hover:text-primary">Our Portfolio</Link>
            <Link to="/contact" className="text-sm text-muted-foreground transition-colors hover:text-primary">Contact Us</Link>
          </div>
        </div>
        <div>
          <h4 className="mb-3 font-display text-sm font-semibold">Explore</h4>
          <div className="flex flex-col gap-2">
            <Link to="/events" className="text-sm text-muted-foreground transition-colors hover:text-primary">Browse Events</Link>
            <Link to="/blog" className="text-sm text-muted-foreground transition-colors hover:text-primary">Blog</Link>
            <Link to="/login" className="text-sm text-muted-foreground transition-colors hover:text-primary">Sign In</Link>
            <Link to="/merchant-dashboard" className="text-sm text-muted-foreground transition-colors hover:text-primary">Merchant Dashboard</Link>
          </div>
        </div>
        <div>
          <h4 className="mb-3 font-display text-sm font-semibold">Contact</h4>
          <div className="flex flex-col gap-2 text-sm text-muted-foreground">
            <span className="flex items-center gap-2"><Mail className="h-3 w-3" /> {supportEmail}</span>
            <span className="flex items-center gap-2"><Phone className="h-3 w-3" /> +1 (555) 123-4567</span>
            <span className="flex items-center gap-2"><MapPin className="h-3 w-3" /> San Francisco, CA</span>
          </div>
        </div>
      </div>
      <div className="mt-8 border-t border-border pt-6 text-center text-sm text-muted-foreground">
        © 2026 {platformName}. All rights reserved.
      </div>
    </div>
  </footer>
  );
};

export default Footer;
