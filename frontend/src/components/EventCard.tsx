import { motion } from "framer-motion";
import { Calendar, MapPin, Image as ImageIcon, Video, Ticket, Heart, Users, Mail } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useState } from "react";
import ContactMerchantModal from "@/components/ContactMerchantModal";

const EventCard = ({ event, index = 0, onBookNow, onViewDetails, onImageClick, isFavorited, onToggleFavorite }: {
  event: any;
  index?: number;
  onBookNow?: (event: any) => void;
  onViewDetails?: (event: any) => void;
  onImageClick?: (index: number) => void;
  isFavorited?: boolean;
  onToggleFavorite?: (event: any) => void;
}) => {
  const [showContact, setShowContact] = useState(false);
  const allSoldOut = event.eventType === "ticketed" && event.tickets?.length > 0 &&
    event.tickets.every((t: any) => ((t.available || 0) - (t.sold || 0)) <= 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.1, duration: 0.5 }}
      className="h-full"
    >
      <div className="group h-full flex flex-col">
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm hover-lift flex flex-col flex-1">
          {/* Image */}
          <div className="relative h-48 overflow-hidden flex-shrink-0">
            <img
              src={event.image}
              alt={event.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
            <span className="absolute top-3 left-3 rounded-full bg-gradient-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
              {event.category}
            </span>
            {onToggleFavorite && (
              <button
                onClick={(e) => { e.stopPropagation(); onToggleFavorite(event); }}
                className="absolute top-3 right-3 z-10 rounded-full bg-black/50 p-1.5 hover:bg-black/70 transition-colors"
                title={isFavorited ? "Remove from favorites" : "Save to favorites"}
              >
                <Heart className={`h-4 w-4 transition-colors ${isFavorited ? "fill-red-500 text-red-500" : "text-muted-foreground"}`} />
              </button>
            )}
            {event.live && (
              <span className="absolute top-3 right-10 rounded-full bg-red-500 px-3 py-1 text-xs font-semibold text-white flex items-center gap-1">
                <Video className="h-3 w-3" /> LIVE
              </span>
            )}
            {allSoldOut ? (
              <span className="absolute top-3 right-3 rounded-full bg-red-500 px-3 py-1 text-xs font-semibold text-white">
                SOLD OUT
              </span>
            ) : (
              <span className="absolute top-3 right-3 rounded-full bg-secondary/80 backdrop-blur px-3 py-1 text-xs font-semibold text-foreground">
                {formatCurrency(event.price)}
              </span>
            )}
          </div>

          {/* Content */}
          <div className="p-4 flex flex-col flex-1">
            <h3 className="font-display text-lg font-semibold text-foreground group-hover:text-primary transition-colors line-clamp-1">
              {event.title}
            </h3>
            {event.createdBy?.name && (
              <p className="mt-0.5 text-xs text-muted-foreground flex items-center gap-1">
                <span className="text-primary">👤</span> {event.createdBy.name}
              </p>
            )}
            <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{event.description}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1 whitespace-nowrap">
                <Calendar className="h-3 w-3" />{new Date(event.datetime).toLocaleDateString()}
              </span>
              <span className="flex items-center gap-1 truncate">
                <MapPin className="h-3 w-3" />{event.location}
              </span>
            </div>

            {/* Ticket / Attendee status */}
            {event.eventType === "ticketed" ? (
              <div className="mt-3 space-y-2">
                {/* Attendee count for ticketed events */}
                <div className="p-2 rounded-lg bg-secondary border border-border flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1 text-xs text-muted-foreground font-medium">
                    <Users className="h-3 w-3" />
                    {event.attendeesCount || 0} attending
                  </span>
                  <span className="text-xs font-semibold text-primary">Ticketed Event</span>
                </div>
                {/* Ticket availability */}
                <div className="p-2 rounded-lg bg-secondary border border-border">
                  {event.hasMultipleSessions && event.sessions ? (
                    (() => {
                      const dayOut = event.sessions.day?.enabled && event.sessions.day?.tickets?.every((t: any) => ((t.available || 0) - (t.sold || 0)) <= 0);
                      const nightOut = event.sessions.night?.enabled && event.sessions.night?.tickets?.every((t: any) => ((t.available || 0) - (t.sold || 0)) <= 0);
                      return (dayOut && nightOut) ? (
                        <p className="text-xs font-semibold flex items-center gap-1 text-red-500"><Ticket className="h-3 w-3" />All Sessions Sold Out</p>
                      ) : (
                        <p className="text-xs font-semibold flex items-center gap-1 text-green-600"><Ticket className="h-3 w-3" />Sessions Available</p>
                      );
                    })()
                  ) : event.tickets?.length > 0 ? (
                    allSoldOut ? (
                      <p className="text-xs font-semibold flex items-center gap-1 text-red-500"><Ticket className="h-3 w-3" />All Tickets Sold Out</p>
                    ) : (
                      <p className="text-xs font-semibold flex items-center gap-1 text-green-600">
                        <Ticket className="h-3 w-3" />
                        {event.tickets.reduce((s: number, t: any) => s + Math.max(0, (t.available || 0) - (t.sold || 0)), 0)} Tickets Available
                      </p>
                    )
                  ) : null}
                </div>
              </div>
            ) : event.eventType === "fullService" ? (
              <div className="mt-3 p-2 rounded-lg bg-secondary border border-border flex items-center justify-between gap-2">
                <span className="flex items-center gap-1 text-xs text-muted-foreground font-medium">
                  <Users className="h-3 w-3" />
                  {event.attendeesCount || 0} attending
                </span>
                {event.maxAttendees > 0 ? (
                  (() => {
                    const remaining = event.maxAttendees - (event.attendeesCount || 0);
                    return remaining <= 0 ? (
                      <span className="text-xs font-semibold text-red-500">Full</span>
                    ) : (
                      <span className="text-xs font-semibold text-green-600">{remaining} seats left</span>
                    );
                  })()
                ) : (
                  <span className="text-xs font-semibold text-green-600">Open</span>
                )}
              </div>
            ) : null}

            {/* Sessions */}
            {event.eventType === "ticketed" && event.hasMultipleSessions && event.sessions && (
              <div className="mt-3 space-y-1 border-t border-border pt-3">
                {event.sessions.day?.enabled && (
                  <div className="flex items-center justify-between text-xs px-2 py-1 rounded bg-yellow-500/20 border border-yellow-500/30">
                    <span className="text-muted-foreground font-medium">☀️ Day ({event.sessions.day.time})</span>
                    <span className={`font-semibold ${event.sessions.day.tickets?.every((t: any) => ((t.available || 0) - (t.sold || 0)) <= 0) ? "text-red-500" : "text-green-500"}`}>
                      {event.sessions.day.tickets?.reduce((s: number, t: any) => s + Math.max(0, (t.available || 0) - (t.sold || 0)), 0) || 0} left
                    </span>
                  </div>
                )}
                {event.sessions.night?.enabled && (
                  <div className="flex items-center justify-between text-xs px-2 py-1 rounded bg-blue-500/20 border border-blue-500/30">
                    <span className="text-muted-foreground font-medium">🌙 Night ({event.sessions.night.time})</span>
                    <span className={`font-semibold ${event.sessions.night.tickets?.every((t: any) => ((t.available || 0) - (t.sold || 0)) <= 0) ? "text-red-500" : "text-green-500"}`}>
                      {event.sessions.night.tickets?.reduce((s: number, t: any) => s + Math.max(0, (t.available || 0) - (t.sold || 0)), 0) || 0} left
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Normal tickets */}
            {event.eventType === "ticketed" && event.tickets?.length > 0 && !event.hasMultipleSessions && !allSoldOut && (
              <div className="mt-3 space-y-1 border-t border-border pt-3">
                {event.tickets.map((ticket: any) => {
                  const remaining = (ticket.available || 0) - (ticket.sold || 0);
                  return (
                    <div key={ticket.type} className="flex items-center justify-between text-xs px-2 py-1 rounded bg-secondary border border-border">
                      <span className="capitalize text-muted-foreground font-medium">{ticket.type}</span>
                      <span className={`font-semibold ${remaining <= 0 ? "text-red-500" : "text-green-500"}`}>
                        {remaining <= 0 ? "Sold Out" : `${remaining} left`}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Promo badge */}
            {event.promoCode && (
              <div className="mt-2 p-2 rounded-lg bg-amber-500/20 border border-amber-500/30">
                <p className="text-xs font-semibold text-amber-600 flex items-center gap-1">
                  🎟️ Promo: <code className="font-mono">{event.promoCode}</code>
                </p>
              </div>
            )}

            {/* Gallery thumbnails */}
            {event.gallery?.length > 0 && (
              <div className="mt-3 grid grid-cols-4 gap-1.5">
                {event.gallery.slice(0, 4).map((img: string, idx: number) => (
                  <div
                    key={idx}
                    className="relative aspect-square overflow-hidden rounded-md cursor-pointer group/thumb"
                    onClick={(e) => { e.stopPropagation(); onImageClick?.(idx); }}
                  >
                    <img src={img} alt={`Gallery ${idx + 1}`} className="h-full w-full object-cover transition-transform duration-300 group-hover/thumb:scale-110" />
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/thumb:opacity-100 transition-opacity bg-black/20">
                      <div className="bg-white/90 rounded-full p-1"><ImageIcon className="h-3 w-3 text-primary" /></div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Spacer to push button to bottom */}
            <div className="flex-1" />
          </div>
        </div>

        {/* Action buttons outside card */}
        {(onBookNow || onViewDetails) && (
          <div className={`mt-3 flex gap-2 ${onBookNow && onViewDetails ? "flex-row" : ""}`}>
            {onViewDetails && (
              <button
                onClick={() => onViewDetails(event)}
                className="flex-1 rounded-lg py-2.5 text-sm font-semibold border border-border bg-card hover:bg-secondary transition-all text-foreground"
              >
                View Details
              </button>
            )}
            {onBookNow && (
              <button
                onClick={() => onBookNow(event)}
                disabled={event.live || allSoldOut}
                className={`flex-1 rounded-lg py-2.5 text-sm font-semibold transition-all ${
                  event.live || allSoldOut
                    ? "bg-muted text-muted-foreground cursor-not-allowed opacity-60"
                    : "bg-gradient-primary text-primary-foreground hover:opacity-90"
                }`}
              >
                {event.live ? (
                  <span className="flex items-center justify-center gap-2"><Video className="h-4 w-4" /> Live</span>
                ) : allSoldOut ? (
                  "Sold Out"
                ) : (
                  "Book Now"
                )}
              </button>
            )}
          </div>
        )}

        {/* Contact organiser */}
        {event.createdBy && (
          <button
            onClick={() => setShowContact(true)}
            className="mt-2 w-full rounded-lg py-2 text-xs font-medium border border-border bg-card hover:bg-secondary transition-all text-muted-foreground flex items-center justify-center gap-1.5"
          >
            <Mail className="h-3.5 w-3.5" /> Contact Organiser
          </button>
        )}

        {showContact && (
          <ContactMerchantModal
            itemTitle={event.title}
            eventId={event._id}
            onClose={() => setShowContact(false)}
          />
        )}
      </div>
    </motion.div>
  );
};

export default EventCard;
