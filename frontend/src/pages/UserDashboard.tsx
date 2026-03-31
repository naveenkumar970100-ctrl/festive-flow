import { motion } from "framer-motion";
import { Calendar, DollarSign, Ticket, Clock, CheckCircle2, AlertCircle, Loader2, BarChart3, Video, Search, MapPin } from "lucide-react";
import CustomerLayout from "@/components/CustomerLayout";
import StatCard from "@/components/StatCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "react-i18next";
import { apiMyBookings, apiListEvents, apiListServices } from "@/lib/api";
import { API_URL } from "@/lib/config";
import EventCard from "@/components/EventCard";
import { toast } from "sonner";

const STATUS_BADGE: Record<string, string> = {
  pending: "bg-yellow-500/15 text-yellow-400 border border-yellow-500/30",
  assigned: "bg-blue-500/15 text-blue-400 border border-blue-500/30",
  confirmed: "bg-green-500/15 text-green-400 border border-green-500/30", // Approved by merchant - ticket generated
  completed: "bg-purple-500/15 text-purple-400 border border-purple-500/30",
  cancelled: "bg-red-500/15 text-red-400 border border-red-500/30",
};

const UserDashboard = () => {
  const { token, user } = useAuth() as any;
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"all" | "upcoming" | "completed">("all");
  const [liveEvents, setLiveEvents] = useState<any[]>([]);
  const [liveLoading, setLiveLoading] = useState(true);
  const [services, setServices] = useState<any[]>([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [locationQuery, setLocationQuery] = useState("");
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [filteredEvents, setFilteredEvents] = useState<any[]>([]);
  const [filteredServices, setFilteredServices] = useState<any[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim() && !locationQuery.trim()) {
      toast.error("Please enter a search term or location");
      return;
    }
    
    setShowSearchResults(true);
    setSearchLoading(true);
    
    try {
      // Fetch all events and services
      const [eventsRes, servicesRes] = await Promise.all([
        apiListEvents(),
        apiListServices()
      ]);
      
      let allEvents = eventsRes.events || [];
      let allServices = servicesRes.services || [];
      
      // Filter by search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        allEvents = allEvents.filter((event: any) => 
          event.title?.toLowerCase().includes(query) ||
          event.description?.toLowerCase().includes(query) ||
          event.category?.toLowerCase().includes(query)
        );
        
        allServices = allServices.filter((service: any) => 
          service.name?.toLowerCase().includes(query) ||
          service.description?.toLowerCase().includes(query) ||
          service.category?.toLowerCase().includes(query)
        );
      }
      
      // Filter by location
      if (locationQuery.trim()) {
        const location = locationQuery.toLowerCase();
        allEvents = allEvents.filter((event: any) => 
          event.location?.toLowerCase().includes(location)
        );
        
        allServices = allServices.filter((service: any) => 
          service.location?.toLowerCase().includes(location)
        );
      }
      
      setFilteredEvents(allEvents);
      setFilteredServices(allServices);
      
    } catch (error) {
      toast.error("Failed to search");
    } finally {
      setSearchLoading(false);
    }
  };

  const clearSearch = () => {
    setShowSearchResults(false);
    setSearchQuery("");
    setLocationQuery("");
    setFilteredEvents([]);
    setFilteredServices([]);
  };

  const loadBookings = async () => {
    if (!token) return;
    try {
      const res = await apiMyBookings(token);
      setBookings(res.bookings || []);
    } catch {
      /* silent */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadBookings(); }, [token]);

  // Load live events
  useEffect(() => {
    apiListEvents()
      .then((res) => {
        const allEvents = res.events || [];
        const live = allEvents.filter((e: any) => e.live === true);
        setLiveEvents(live);
      })
      .catch(() => {/* silent */ })
      .finally(() => setLiveLoading(false));
  }, [token]);

  // Load real services
  useEffect(() => {
    apiListServices()
      .then((res) => setServices((res.services || []).slice(0, 6)))
      .catch(() => {/* silent */})
      .finally(() => setServicesLoading(false));
  }, []);

  // Derived stats
  const completedBookings = bookings.filter((b) => b.status === "completed");
  const upcomingBookings = bookings.filter((b) => ["pending", "assigned", "confirmed"].includes(b.status));
  const totalSpent = completedBookings.reduce((s: number, b: any) => s + (b.price || 0), 0);

  const displayBookings = tab === "all" ? bookings : tab === "upcoming" ? upcomingBookings : completedBookings;


  return (
    <CustomerLayout>
      <section className="p-4 sm:p-6 lg:p-8">
        <div className="container mx-auto">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="mb-1">
                <span className="text-muted-foreground text-base sm:text-lg">{t("welcome_back")},</span>
                <span className="font-display text-xl sm:text-2xl font-bold text-gradient ml-2">
                  {user?.name || 'Customer'}
                </span>
              </div>
              <p className="text-sm text-muted-foreground">{t("track_bookings")}</p>
            </div>
            
            {/* Search Section */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 md:flex-shrink-0"
            >
              {/* Location Search */}
              <div className="relative sm:w-[200px]">
                <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder={t("location_placeholder")}
                  value={locationQuery}
                  onChange={(e) => setLocationQuery(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSearch(e); } }}
                  className="border-border bg-secondary pl-10 w-full"
                />
              </div>
              
              {/* Main Search */}
              <form onSubmit={handleSearch} className="relative sm:w-[300px]">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder={t("search_events_services")}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="border-border bg-secondary pl-10 w-full pr-20"
                />
                <Button 
                  type="submit" 
                  size="sm" 
                  variant="ghost" 
                  className="absolute right-1 top-1/2 -translate-y-1/2 h-7 px-3 hover:bg-primary hover:text-primary-foreground"
                >
                  {t("search")}
                </Button>
              </form>
            </motion.div>
          </motion.div>

          {/* Search Results Section */}
          {showSearchResults && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-8"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-display text-2xl font-bold flex items-center gap-2">
                  <Search className="h-5 w-5 text-primary" /> 
                  {t("search_results")}
                  <span className="text-muted-foreground text-lg font-normal">
                    ({filteredEvents.length} {t("events_count")}, {filteredServices.length} {t("services_count")})
                  </span>
                </h2>
                <Button onClick={clearSearch} variant="outline" size="sm">
                  {t("clear_search")} ✕
                </Button>
              </div>

              {searchLoading ? (
                <div className="rounded-xl border border-border bg-card p-12 text-center text-muted-foreground">
                  <Loader2 className="h-8 w-8 mx-auto mb-3 animate-spin" />
                  <p>{t("searching")}</p>
                </div>
              ) : filteredEvents.length === 0 && filteredServices.length === 0 ? (
                <div className="rounded-xl border border-border bg-card p-12 text-center text-muted-foreground">
                  <AlertCircle className="h-12 w-12 mx-auto mb-4 opacity-40" />
                  <p className="text-lg font-semibold">{t("no_results")}</p>
                  <p className="text-sm mt-2">{t("no_results_hint")}</p>
                </div>
              ) : (
                <>
                  {/* Filtered Events */}
                  {filteredEvents.length > 0 && (
                    <div className="mb-8">
                      <h3 className="font-display text-xl font-bold mb-4 flex items-center gap-2">
                        <Ticket className="h-5 w-5 text-primary" /> {t("events_count")} ({filteredEvents.length})
                      </h3>
                      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {filteredEvents.map((event, idx) => (
                          <motion.div
                            key={event._id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.05 }}
                          >
                            <EventCard event={event} index={idx} />
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Filtered Services */}
                  {filteredServices.length > 0 && (
                    <div>
                      <h3 className="font-display text-xl font-bold mb-4 flex items-center gap-2">
                        <Clock className="h-5 w-5 text-primary" /> {t("services_count")} ({filteredServices.length})
                      </h3>
                      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {filteredServices.map((service, idx) => (
                          <motion.div
                            key={service._id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.05 }}
                            className="rounded-xl border border-border bg-card overflow-hidden hover-lift group"
                          >
                            {service.image && (
                              <Link to={`/customer-dashboard/services/${service._id}`}>
                                <div className="relative h-36 overflow-hidden bg-secondary">
                                  <img
                                    src={service.image.startsWith("http") ? service.image : `${API_URL}${service.image}`}
                                    alt={service.name}
                                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                  />
                                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                                  {service.category && (
                                    <span className="absolute top-2 left-2 rounded-full bg-gradient-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
                                      {service.category}
                                    </span>
                                  )}
                                </div>
                              </Link>
                            )}
                            <div className="p-4">
                              {!service.image && service.category && (
                                <p className="text-xs text-muted-foreground mb-1">{service.category}</p>
                              )}
                              <Link to={`/customer-dashboard/services/${service._id}`}>
                                <p className="font-display font-semibold line-clamp-1 hover:text-primary transition-colors">{service.name}</p>
                              </Link>
                              {service.description && (
                                <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{service.description}</p>
                              )}
                              <p className="text-sm font-semibold text-primary mt-2">{t("from_price")} ₹{service.price}</p>
                              <Link to={`/customer-dashboard/services/${service._id}`}>
                                <Button className="mt-3 w-full bg-gradient-primary text-primary-foreground hover:opacity-90">
                                  {t("book_now")}
                                </Button>
                              </Link>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </motion.div>
          )}

          {/* Recent Bookings Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mt-8"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-bold flex items-center gap-2">
                <Ticket className="h-5 w-5 text-primary" /> {t("recent_bookings")}
              </h2>
              <Link to="/my-requests">
                <Button size="sm" variant="outline">{t("view_all")}</Button>
              </Link>
            </div>

            {loading ? (
              <div className="rounded-xl border border-border bg-card p-6 text-center text-muted-foreground">
                <Loader2 className="h-6 w-6 mx-auto mb-2 animate-spin" />
              <p>{t("loading_bookings")}</p>
              </div>
            ) : bookings.length === 0 ? (
              <div className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">
                <AlertCircle className="h-10 w-10 mx-auto mb-3 opacity-40" />
                <p>{t("no_bookings")}</p>
                <Link to="/customer-dashboard/browse-events" className="mt-3 inline-block">
                  <Button size="sm" variant="outline">{t("browse_events")}</Button>
                </Link>
              </div>
            ) : (
              <div className="rounded-xl border border-border bg-card overflow-hidden">
                <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[500px]">
                  <thead>
                    <tr className="border-b border-border bg-secondary/50">
                      <th className="text-left px-3 py-3 font-medium text-muted-foreground">#</th>
                      <th className="text-left px-3 py-3 font-medium text-muted-foreground">{t("service_event")}</th>
                      <th className="text-left px-3 py-3 font-medium text-muted-foreground">{t("price")}</th>
                      <th className="text-left px-3 py-3 font-medium text-muted-foreground">{t("date")}</th>
                      <th className="text-left px-3 py-3 font-medium text-muted-foreground">{t("status")}</th>
                      <th className="text-left px-3 py-3 font-medium text-muted-foreground">{t("actions")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.slice(0, 5).map((b, idx) => (
                      <tr key={b._id} className="border-b border-border last:border-0 hover:bg-secondary/20 transition-colors">
                        <td className="px-3 py-3 text-muted-foreground">{idx + 1}</td>
                        <td className="px-3 py-3 font-medium max-w-[140px]">
                          <div className="truncate">{b.event?.title || b.serviceName}</div>
                          {b.event && <span className="block text-xs text-primary mt-0.5">🎫 {t("event_label")}</span>}
                        </td>
                        <td className="px-3 py-3 font-semibold whitespace-nowrap">₹{b.price}</td>
                        <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">
                          <div className="text-xs">{new Date(b.datetime).toLocaleDateString()}</div>
                          <div className="text-xs">{new Date(b.datetime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                        </td>
                        <td className="px-3 py-3">
                          <span className={`rounded-full px-2 py-1 text-xs font-semibold capitalize whitespace-nowrap ${STATUS_BADGE[b.status] || "bg-secondary text-muted-foreground"}`}>
                            {b.status}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex gap-1.5 flex-wrap">
                            {/* Download Ticket for confirmed event bookings */}
                            {(b.status === "confirmed" || b.status === "completed") && b.ticketId && b.event && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={async () => {
                                  try {
                                    const eventImage = b.event?.image ?
                                      (b.event.image.startsWith('http') ? b.event.image : `${API_URL}${b.event.image}`) :
                                      '';

                                    const ticketHTML = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Arial', sans-serif; background: #f5f5f5; padding: 20px; }
    .ticket {
      max-width: 600px;
      margin: 0 auto;
      background: white;
      border-radius: 15px;
      overflow: hidden;
      box-shadow: 0 10px 30px rgba(0,0,0,0.2);
    }
    .ticket-header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 30px;
      text-align: center;
    }
    .ticket-header h1 { font-size: 28px; margin-bottom: 10px; }
    .ticket-header p { font-size: 14px; opacity: 0.9; }
    .event-image {
      width: 100%;
      height: 250px;
      object-fit: cover;
      background: #f0f0f0;
    }
    .ticket-body { padding: 30px; }
    .event-name {
      font-size: 24px;
      font-weight: bold;
      color: #333;
      margin-bottom: 20px;
      border-bottom: 3px solid #667eea;
      padding-bottom: 10px;
    }
    .detail-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 15px;
      padding: 10px;
      background: #f8f9fa;
      border-radius: 8px;
    }
    .detail-label { font-weight: bold; color: #667eea; font-size: 14px; }
    .detail-value { color: #333; font-size: 14px; font-weight: 500; }
    .ticket-footer {
      background: #f8f9fa;
      padding: 20px 30px;
      text-align: center;
      border-top: 2px dashed #ddd;
    }
    .ticket-id {
      font-family: 'Courier New', monospace;
      font-size: 18px;
      font-weight: bold;
      color: #764ba2;
      letter-spacing: 2px;
      margin-bottom: 20px;
    }
    .status-badge {
      display: inline-block;
      padding: 5px 15px;
      background: #10b981;
      color: white;
      border-radius: 20px;
      font-size: 12px;
      font-weight: bold;
      margin-top: 10px;
      text-transform: uppercase;
    }
    .qr-section {
      margin-top: 20px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }
    .qr-section img {
      width: 160px;
      height: 160px;
      border: 3px solid #667eea;
      border-radius: 12px;
      padding: 6px;
      background: white;
    }
    .qr-label {
      font-size: 12px;
      color: #666;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="ticket">
    <div class="ticket-header">
      <h1>🎫 EVENT TICKET</h1>
      <p>TilluEvents</p>
    </div>
    ${eventImage ? `<img src="${eventImage}" alt="Event" class="event-image" onerror="this.style.display='none'">` : ''}
    <div class="ticket-body">
      <div class="event-name">${b.event?.title || b.serviceName}</div>
      <div class="detail-row">
        <span class="detail-label">📅 Date</span>
        <span class="detail-value">${new Date(b.datetime).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">🕐 Time</span>
        <span class="detail-value">${new Date(b.datetime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
      </div>
      ${b.event?.location ? `
      <div class="detail-row">
        <span class="detail-label">📍 Location</span>
        <span class="detail-value">${b.event.location}</span>
      </div>` : ''}
      <div class="detail-row">
        <span class="detail-label">💰 Price Paid</span>
        <span class="detail-value">₹${b.price}</span>
      </div>
      ${b.assignedTo?.name ? `
      <div class="detail-row">
        <span class="detail-label">👤 Merchant</span>
        <span class="detail-value">${b.assignedTo.name}</span>
      </div>` : ''}
      <div style="text-align: center; margin-top: 20px;">
        <span class="status-badge">✓ ${b.status.toUpperCase()}</span>
      </div>
      ${b.event?.category ? `
      <div style="margin-top: 15px; padding: 10px; background: #eef2ff; border-radius: 8px; text-align: center;">
        <span style="color: #667eea; font-size: 12px; font-weight: bold;">🎭 ${b.event.category}</span>
      </div>` : ''}
    </div>
    <div class="ticket-footer">
      <div style="font-size: 12px; color: #666; margin-bottom: 8px;">Ticket ID</div>
      <div class="ticket-id">${b.ticketId}</div>
      <div class="qr-section">
        <img
          src="https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(b.ticketId + '|' + (b.event?.title || b.serviceName) + '|' + b.price)}"
          alt="QR Code"
          onerror="this.outerHTML='<div style=\'padding:20px;border:2px dashed #667eea;border-radius:8px;color:#999;font-size:12px;\'>QR Code (requires internet)</div>'"
        />
        <div class="qr-label">📱 Scan to verify ticket at entrance</div>
      </div>
      <div style="margin-top: 15px; font-size: 11px; color: #999;">
        This is a digitally generated ticket. No signature required.
      </div>
    </div>
  </div>
</body>
</html>
                                    `;

                                    const blob = new Blob([ticketHTML], { type: 'text/html' });
                                    const url = URL.createObjectURL(blob);
                                    const a = document.createElement('a');
                                    a.href = url;
                                    a.download = `ticket-${b.ticketId}.html`;
                                    document.body.appendChild(a);
                                    a.click();
                                    document.body.removeChild(a);
                                    URL.revokeObjectURL(url);
                                    toast.success("Ticket downloaded!");
                                  } catch (error) {
                                    toast.error("Failed to generate ticket");
                                  }
                                }}
                              >
                                📥 {t("ticket")}
                              </Button>
                            )}
                            
                            {/* View Location for events */}
                            {b.event?.location && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.event.location)}`;
                                  window.open(mapsUrl, '_blank');
                                }}
                              >
                                📍 {t("map")}
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </div>
            )}
          </motion.div>

          {/* Stats */}
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard title={t("total_bookings")} value={loading ? "…" : bookings.length} icon={<Ticket className="h-5 w-5" />} index={0} />
            <StatCard title={t("upcoming")} value={loading ? "…" : upcomingBookings.length} icon={<Calendar className="h-5 w-5" />} index={1} />
            <StatCard title={t("completed")} value={loading ? "…" : completedBookings.length} icon={<CheckCircle2 className="h-5 w-5" />} index={2} />
            <StatCard title={t("total_spent")} value={loading ? "…" : `₹${totalSpent.toLocaleString()}`} icon={<DollarSign className="h-5 w-5" />} index={3} />
          </div>

          {/* Live Events Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mt-8"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-2xl font-bold flex items-center gap-2">
                <Video className="h-5 w-5 text-red-500" />
                🔴 {t("live_events")}
              </h2>
              <Link to="/customer-dashboard/browse-events">
                <Button size="sm" variant="outline">{t("view_all_events")}</Button>
              </Link>
            </div>

            {liveLoading ? (
              <div className="flex items-center justify-center py-12 text-muted-foreground gap-2">
                <Loader2 className="h-5 w-5 animate-spin" /> {t("searching")}
              </div>
            ) : liveEvents.length === 0 ? (
              <div className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">
                <Video className="h-12 w-12 mx-auto mb-4 opacity-30" />
                <p>{t("no_results")}</p>
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 items-stretch">
                {liveEvents.map((event, idx) => (
                  <motion.div
                    key={event._id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                  >
                    <EventCard event={event} index={idx} />
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>

          {/* Booking History with tabs */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="mt-8 sm:mt-12">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-3">
              <h2 className="font-display text-xl sm:text-2xl font-bold flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-primary" /> My Bookings
              </h2>
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  onClick={() => setTab("all")}
                  className={`px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all ${tab === "all" ? "bg-gradient-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"}`}
                >
                  All ({bookings.length})
                </button>
                <button
                  onClick={() => setTab("upcoming")}
                  className={`px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all ${tab === "upcoming" ? "bg-gradient-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"}`}
                >
                  Upcoming ({upcomingBookings.length})
                </button>
                <button
                  onClick={() => setTab("completed")}
                  className={`px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all ${tab === "completed" ? "bg-gradient-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"}`}
                >
                  Done ({completedBookings.length})
                </button>
                <Link to="/my-requests">
                  <Button size="sm" variant="outline" className="text-xs">Full List</Button>
                </Link>
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-16 text-muted-foreground gap-2">
                <Loader2 className="h-5 w-5 animate-spin" /> Loading…
              </div>
            ) : displayBookings.length === 0 ? (
              <div className="rounded-xl border border-border bg-card p-10 text-center text-muted-foreground">
                <AlertCircle className="mx-auto mb-3 h-8 w-8 opacity-40" />
                {tab === "all" ? t("no_bookings") : tab === "upcoming" ? t("no_bookings") : t("no_bookings")}
              </div>
            ) : (
              <div className="rounded-xl border border-border bg-card overflow-hidden">
                <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[480px]">
                  <thead>
                    <tr className="border-b border-border bg-secondary/50">
                      <th className="text-left px-4 py-3 font-medium text-muted-foreground">#</th>
                      <th className="text-left px-4 py-3 font-medium text-muted-foreground">{t("service_event")}</th>
                      <th className="text-left px-4 py-3 font-medium text-muted-foreground">{t("price")}</th>
                      <th className="text-left px-4 py-3 font-medium text-muted-foreground">{t("date")} & {t("time")}</th>
                      <th className="text-left px-4 py-3 font-medium text-muted-foreground">{t("location")}</th>
                      <th className="text-left px-4 py-3 font-medium text-muted-foreground">{t("date")}</th>
                      <th className="text-left px-4 py-3 font-medium text-muted-foreground">{t("assigned")}</th>
                      <th className="text-left px-4 py-3 font-medium text-muted-foreground">{t("status")}</th>
                      <th className="text-left px-4 py-3 font-medium text-muted-foreground">{t("actions")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayBookings.map((b, idx) => (
                      <tr key={b._id} className="border-b border-border last:border-0 hover:bg-secondary/20 transition-colors">
                        <td className="px-4 py-3 text-muted-foreground">{idx + 1}</td>
                        <td className="px-4 py-3 font-medium">
                          {b.event?.title || b.serviceName}
                          {b.event && (
                            <span className="block text-xs text-primary mt-1">🎫 {t("event_label")}</span>
                          )}
                        </td>
                        <td className="px-4 py-3">₹{b.price}</td>
                        <td className="px-4 py-3 text-muted-foreground">
                          <div>
                            <div>{new Date(b.datetime).toLocaleDateString()}</div>
                            <div className="text-xs">{new Date(b.datetime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {b.event?.location ? (
                            <div>
                              <div className="font-medium text-foreground text-sm">{b.event.location}</div>
                              <button
                                onClick={() => {
                                  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.event.location)}`;
                                  window.open(mapsUrl, '_blank');
                                }}
                                className="text-xs text-primary hover:underline mt-1 flex items-center gap-1"
                              >
                                📍 Get Directions
                              </button>
                            </div>
                          ) : (
                            <span className="text-muted-foreground text-xs italic">Location TBA</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{new Date(b.createdAt).toLocaleDateString()}</td>
                        <td className="px-4 py-3">
                          {b.assignedTo ? (
                            <span>
                              <span className="font-medium text-foreground">{b.assignedTo.name}</span>
                              <span className="block text-xs text-muted-foreground">{b.assignedTo.email}</span>
                            </span>
                          ) : (
                            <span className="text-muted-foreground text-xs italic">Not assigned yet</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${STATUS_BADGE[b.status] || "bg-secondary text-muted-foreground"}`}>
                            {b.status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex gap-2 flex-wrap">
                            {/* Download Ticket Button - Only for confirmed/approved bookings for Events */}
                            {(b.status === "confirmed" || b.status === "completed") && b.ticketId && b.event && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={async () => {
                                  try {
                                    // Generate HTML ticket with event image
                                    const eventImage = b.event?.image ?
                                      (b.event.image.startsWith('http') ? b.event.image : `${API_URL}${b.event.image}`) :
                                      '';

                                    const ticketHTML = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Arial', sans-serif; background: #f5f5f5; padding: 20px; }
    .ticket {
      max-width: 600px;
      margin: 0 auto;
      background: white;
      border-radius: 15px;
      overflow: hidden;
      box-shadow: 0 10px 30px rgba(0,0,0,0.2);
    }
    .ticket-header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 30px;
      text-align: center;
    }
    .ticket-header h1 { font-size: 28px; margin-bottom: 10px; }
    .ticket-header p { font-size: 14px; opacity: 0.9; }
    .event-image { width: 100%; height: 250px; object-fit: cover; background: #f0f0f0; }
    .ticket-body { padding: 30px; }
    .event-name {
      font-size: 24px;
      font-weight: bold;
      color: #333;
      margin-bottom: 20px;
      border-bottom: 3px solid #667eea;
      padding-bottom: 10px;
    }
    .detail-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 15px;
      padding: 10px;
      background: #f8f9fa;
      border-radius: 8px;
    }
    .detail-label { font-weight: bold; color: #667eea; font-size: 14px; }
    .detail-value { color: #333; font-size: 14px; font-weight: 500; }
    .ticket-footer {
      background: #f8f9fa;
      padding: 20px 30px;
      text-align: center;
      border-top: 2px dashed #ddd;
    }
    .ticket-id {
      font-family: 'Courier New', monospace;
      font-size: 18px;
      font-weight: bold;
      color: #764ba2;
      letter-spacing: 2px;
      margin-bottom: 20px;
    }
    .status-badge {
      display: inline-block;
      padding: 5px 15px;
      background: #10b981;
      color: white;
      border-radius: 20px;
      font-size: 12px;
      font-weight: bold;
      margin-top: 10px;
      text-transform: uppercase;
    }
    .qr-section {
      margin-top: 20px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }
    .qr-section img {
      width: 160px;
      height: 160px;
      border: 3px solid #667eea;
      border-radius: 12px;
      padding: 6px;
      background: white;
    }
    .qr-label { font-size: 12px; color: #666; text-align: center; }
  </style>
</head>
<body>
  <div class="ticket">
    <div class="ticket-header">
      <h1>🎫 EVENT TICKET</h1>
      <p>TilluEvents</p>
    </div>
    ${eventImage ? `<img src="${eventImage}" alt="Event" class="event-image" onerror="this.style.display='none'">` : ''}
    <div class="ticket-body">
      <div class="event-name">${b.event?.title || b.serviceName}</div>
      <div class="detail-row">
        <span class="detail-label">📅 Date</span>
        <span class="detail-value">${new Date(b.datetime).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">🕐 Time</span>
        <span class="detail-value">${new Date(b.datetime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
      </div>
      ${b.event?.location ? `
      <div class="detail-row">
        <span class="detail-label">📍 Location</span>
        <span class="detail-value">${b.event.location}</span>
      </div>` : ''}
      <div class="detail-row">
        <span class="detail-label">💰 Price Paid</span>
        <span class="detail-value">₹${b.price}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">👤 Merchant</span>
        <span class="detail-value">${b.assignedTo?.name || 'TBA'}</span>
      </div>
      <div style="text-align: center; margin-top: 20px;">
        <span class="status-badge">✓ ${b.status.toUpperCase()}</span>
      </div>
      ${b.event?.category ? `
      <div style="margin-top: 15px; padding: 10px; background: #eef2ff; border-radius: 8px; text-align: center;">
        <span style="color: #667eea; font-size: 12px; font-weight: bold;">🎭 ${b.event.category}</span>
      </div>` : ''}
    </div>
    <div class="ticket-footer">
      <div style="font-size: 12px; color: #666; margin-bottom: 8px;">Ticket ID</div>
      <div class="ticket-id">${b.ticketId}</div>
      <div class="qr-section">
        <img
          src="https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(b.ticketId + '|' + (b.event?.title || b.serviceName) + '|' + b.price)}"
          alt="QR Code"
          onerror="this.outerHTML='<div style=\'padding:20px;border:2px dashed #667eea;border-radius:8px;color:#999;font-size:12px;\'>QR Code (requires internet)</div>'"
        />
        <div class="qr-label">📱 Scan to verify ticket at entrance</div>
      </div>
      <div style="margin-top: 15px; font-size: 11px; color: #999;">
        This is a digitally generated ticket. No signature required.
      </div>
    </div>
  </div>
</body>
</html>
                                    `;

                                    // Create blob and download
                                    const blob = new Blob([ticketHTML], { type: 'text/html' });
                                    const url = URL.createObjectURL(blob);
                                    const a = document.createElement('a');
                                    a.href = url;
                                    a.download = `ticket-${b.ticketId}.html`;
                                    document.body.appendChild(a);
                                    a.click();
                                    document.body.removeChild(a);
                                    URL.revokeObjectURL(url);
                                    toast.success("Ticket downloaded! Open the HTML file to view your beautiful ticket.");
                                  } catch (error) {
                                    toast.error("Failed to generate ticket");
                                  }
                                }}
                              >
                                📥 {t("ticket")}
                              </Button>
                            )}

                            {/* View Location Button - For event bookings */}
                            {b.event?.location && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.event.location)}`;
                                  window.open(mapsUrl, '_blank');
                                }}
                              >
                                📍 {t("map")}
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </div>
            )}
          </motion.div>

          {/* Book a Service */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="mt-8 sm:mt-12">
            <div className="flex items-center justify-between mb-4 sm:mb-6">
              <h2 className="font-display flex items-center gap-2 text-2xl font-bold">
                <Clock className="h-5 w-5 text-primary" /> Book a Service
              </h2>
              <Link to="/customer-dashboard/browse-services">
                <Button size="sm" variant="outline">View All Services</Button>
              </Link>
            </div>
            {servicesLoading ? (
              <div className="flex items-center justify-center py-12 text-muted-foreground gap-2">
                <Loader2 className="h-5 w-5 animate-spin" /> Loading services...
              </div>
            ) : services.length === 0 ? (
              <div className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">
                <Clock className="h-12 w-12 mx-auto mb-4 opacity-30" />
                <p>No services available at the moment.</p>
                <Link to="/customer-dashboard/browse-services" className="mt-3 inline-block">
                  <Button size="sm" variant="outline">Browse Services</Button>
                </Link>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {services.map((svc) => (
                  <div key={svc._id} className="rounded-xl border border-border bg-card overflow-hidden hover-lift group">
                    {svc.image && (
                      <div className="relative h-36 overflow-hidden bg-secondary">
                        <img
                          src={svc.image.startsWith("http") ? svc.image : `${API_URL}${svc.image}`}
                          alt={svc.name}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                        {svc.category && (
                          <span className="absolute top-2 left-2 rounded-full bg-gradient-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
                            {svc.category}
                          </span>
                        )}
                      </div>
                    )}
                    <div className="p-4">
                      {!svc.image && svc.category && (
                        <p className="text-xs text-muted-foreground mb-1">{svc.category}</p>
                      )}
                      <p className="font-display font-semibold line-clamp-1">{svc.name}</p>
                      {svc.description && (
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{svc.description}</p>
                      )}
                      <p className="text-sm font-semibold text-primary mt-2">From ₹{svc.price}</p>
                      <Link to={`/customer-dashboard/services/${svc._id}`}>
                        <Button className="mt-3 w-full bg-gradient-primary text-primary-foreground hover:opacity-90">
                          Book Now
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>

        </div>
      </section>
    </CustomerLayout>
  );
};

export default UserDashboard;


