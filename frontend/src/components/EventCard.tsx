import { motion } from "framer-motion";
import { Video, Heart, Mail } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import ContactMerchantModal from "@/components/ContactMerchantModal";
import { useAuth } from "@/contexts/AuthContext";

const PENDING_CONTACT_KEY = "pendingContactOrganiser";

const EventCard = ({ event, index = 0, onBookNow, onViewDetails, onImageClick, isFavorited, onToggleFavorite }: {
  event: any;
  index?: number;
  onBookNow?: (event: any) => void;
  onViewDetails?: (event: any) => void;
  onImageClick?: (index: number) => void;
  isFavorited?: boolean;
  onToggleFavorite?: (event: any) => void;
}) => {
  const { isLoggedIn } = useAuth() as any;
  const navigate = useNavigate();
  const [showContact, setShowContact] = useState(false);

  const allSoldOut = event.eventType === "ticketed" && event.tickets?.length > 0 &&
    event.tickets.every((t: any) => ((t.available || 0) - (t.sold || 0)) <= 0);

  // After login redirect back — auto-open modal if this event was pending
  useEffect(() => {
    if (!isLoggedIn) return;
    try {
      const pending = localStorage.getItem(PENDING_CONTACT_KEY);
      if (pending && pending === event._id) {
        localStorage.removeItem(PENDING_CONTACT_KEY);
        setShowContact(true);
      }
    } catch {}
  }, [isLoggedIn, event._id]);

  const handleContactClick = () => {
    if (!isLoggedIn) {
      // Save which event the user wanted to contact, then redirect to login
      localStorage.setItem(PENDING_CONTACT_KEY, event._id);
      localStorage.setItem("authReturnTo", `/events`);
      navigate(`/login?redirect=${encodeURIComponent("/events")}`);
      return;
    }
    setShowContact(true);
  };

  // Build 2–3 highlight bullets similar to services
  const highlights: string[] = [];
  if (event.category) highlights.push(`${event.category} event`);
  if (event.datetime) highlights.push(new Date(event.datetime).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }));
  if (event.location) highlights.push(event.location);

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.07, duration: 0.4 }}
      className="h-full"
    >
      <div className="group rounded-2xl border border-border bg-card overflow-hidden flex flex-col hover:border-primary/50 transition-colors h-full">

        {/* Image */}
        <div className="relative h-52 overflow-hidden bg-secondary flex-shrink-0">
          {event.image ? (
            <img
              src={event.image}
              alt={event.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground">
              <Calendar className="h-12 w-12 opacity-30" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />

          {/* Price badge */}
          <span className="absolute bottom-3 left-3 rounded-full bg-gradient-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
            {allSoldOut ? "Sold Out" : event.price > 0 ? `From ${formatCurrency(event.price)}` : "Free"}
          </span>

          {/* Live badge */}
          {event.live && (
            <span className="absolute top-3 left-3 rounded-full bg-red-500 px-2 py-1 text-xs font-semibold text-white flex items-center gap-1">
              <Video className="h-3 w-3" /> LIVE
            </span>
          )}

          {/* Favorite */}
          {onToggleFavorite && (
            <button
              onClick={(e) => { e.stopPropagation(); onToggleFavorite(event); }}
              className="absolute top-3 right-3 z-10 rounded-full bg-black/50 p-1.5 hover:bg-black/70 transition-colors"
            >
              <Heart className={`h-4 w-4 transition-colors ${isFavorited ? "fill-red-500 text-red-500" : "text-white"}`} />
            </button>
          )}
        </div>

        {/* Content */}
        <div className="p-5 flex flex-col flex-1">
          <h3 className="font-display text-lg font-semibold text-foreground group-hover:text-primary transition-colors line-clamp-1">
            {event.title}
          </h3>

          {/* Highlights — like services */}
          {highlights.length > 0 && (
            <ul className="mt-3 space-y-1">
              {highlights.slice(0, 2).map((h, i) => (
                <li key={i} className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                  {h}
                </li>
              ))}
              {highlights.length > 2 && (
                <li className="text-xs text-primary font-medium pl-3">
                  +{highlights.length - 2} more
                </li>
              )}
            </ul>
          )}

          <div className="flex-1" />

          {/* Buttons */}
          <div className="mt-5 flex flex-col gap-2">
            {onViewDetails && (
              <button
                onClick={() => onViewDetails(event)}
                className="w-full rounded-lg py-2 text-sm font-semibold border border-primary text-primary hover:bg-primary/10 transition-all"
              >
                View Details
              </button>
            )}
            {onBookNow && (
              <button
                onClick={() => onBookNow(event)}
                disabled={event.live || allSoldOut}
                className={`w-full rounded-lg py-2 text-sm font-semibold transition-all ${
                  event.live || allSoldOut
                    ? "bg-muted text-muted-foreground cursor-not-allowed opacity-60"
                    : "bg-gradient-primary text-primary-foreground hover:opacity-90"
                }`}
              >
                {event.live ? (
                  <span className="flex items-center justify-center gap-2"><Video className="h-4 w-4" /> Live — View Only</span>
                ) : allSoldOut ? "Sold Out" : "Book Now"}
              </button>
            )}
            {/* Contact organiser — inside card to avoid overlap */}
            {event.createdBy && (
              <button
                onClick={handleContactClick}
                className="w-full rounded-lg py-1.5 text-xs font-medium border border-border hover:bg-secondary transition-all text-muted-foreground flex items-center justify-center gap-1.5"
              >
                <Mail className="h-3.5 w-3.5" /> Contact Organiser
              </button>
            )}
          </div>
        </div>
      </div>

      {showContact && (
        <ContactMerchantModal
          itemTitle={event.title}
          eventId={event._id}
          onClose={() => setShowContact(false)}
        />
      )}
    </motion.div>
  );
};

export default EventCard;
