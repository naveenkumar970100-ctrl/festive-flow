import { Router } from "express";
import Booking from "../models/Booking.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import { verifyToken, requireRole } from "../middleware/auth.js";

const router = Router();

// Helper function to create notifications
async function createNotification(userId, title, message, type, relatedId, actionUrl) {
  try {
    if (!userId) return null;
    const notification = await Notification.create({
      userId, title, message, type, relatedId, actionUrl, status: "unread"
    });
    return notification;
  } catch {
    return null;
  }
}

// Customer: create booking (service or event)
router.post("/", verifyToken, async (req, res) => {
  try {
    const {
      serviceName,
      eventName,
      eventId,
      price,
      date,
      time,
      ticketType,
      quantity,
      selectedTickets,
      isEvent,
      paymentMethod,
      paymentDetails,
      customerLocation,
      promoCode,
      originalPrice,
      discount
    } = req.body || {};


    // Validate required fields with clear error messages
    if (!eventName && !serviceName) {
      return res.status(400).json({ error: "Event name or service name is required" });
    }
    if (!price) {
      return res.status(400).json({ error: "Price is required" });
    }
    if (!date) {
      return res.status(400).json({ error: "Date is required" });
    }
    if (!time) {
      return res.status(400).json({ error: "Time is required" });
    }


    const dt = new Date(`${date}T${time}`);
    if (isNaN(dt.getTime())) {
      return res.status(400).json({ error: "Invalid date/time format" });
    }

    // Validate ticket availability for ticketed events
    if (eventId && (ticketType || selectedTickets)) {
      const Event = (await import("../models/Event.js")).default;
      const event = await Event.findById(eventId);
      if (!event) {
        return res.status(404).json({ error: "Event not found" });
      }

      const selectedSession = req.body.selectedSession;

      // Determine which tickets array to validate against
      const getTicketsArray = () => {
        if (event.hasMultipleSessions && selectedSession && event.sessions?.[selectedSession]?.tickets) {
          return event.sessions[selectedSession].tickets;
        }
        return event.tickets || [];
      };

      // Handle multiple tickets
      if (selectedTickets && Object.keys(selectedTickets).length > 0) {
        const ticketsArray = getTicketsArray();
        for (const [type, qty] of Object.entries(selectedTickets)) {
          if (qty > 0) {
            const ticket = ticketsArray.find(t => t.type === type);
            if (!ticket) {
              return res.status(400).json({ error: `Ticket type ${type} not found` });
            }

            const availableTickets = (ticket.available || 0) - (ticket.sold || 0);
            if (qty > availableTickets) {
              return res.status(400).json({ 
                error: `Not enough ${type} tickets available. Only ${availableTickets} remaining.` 
              });
            }
          }
        }
      } else if (ticketType) {
        // Handle single ticket type
        const ticketsArray = getTicketsArray();
        const ticket = ticketsArray.find(t => t.type === ticketType);
        if (!ticket) {
          return res.status(400).json({ error: "Ticket type not found" });
        }

        const availableTickets = (ticket.available || 0) - (ticket.sold || 0);
        const requestedQuantity = quantity || 1;

        if (requestedQuantity > availableTickets) {
          return res.status(400).json({ 
            error: `Not enough tickets available. Only ${availableTickets} ticket(s) remaining for ${ticketType} tier.` 
          });
        }
      }
    }

    // Validate fullService event capacity
    if (eventId && !ticketType && !selectedTickets) {
      const Event = (await import("../models/Event.js")).default;
      const event = await Event.findById(eventId);
      if (event?.eventType === "fullService" && event.maxAttendees > 0) {
        const remaining = event.maxAttendees - (event.attendeesCount || 0);
        const requestedQty = quantity || 1;
        if (requestedQty > remaining) {
          return res.status(400).json({ error: `Only ${remaining} spot(s) remaining for this event.` });
        }
      }
    }

    // Generate ticket ID only for events
    const ticketId = eventId ? `TKT-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}` : undefined;


    // Auto-assign to the merchant who created the event or service
    let merchantToNotify = null;
    if (eventId) {
      const Event = (await import("../models/Event.js")).default;
      const event = await Event.findById(eventId).populate("createdBy", "name email role");
      if (event && event.createdBy && event.createdBy.role === "merchant") {
        merchantToNotify = event.createdBy;
      }
    } else if (req.body.serviceId) {
      const Service = (await import("../models/Service.js")).default;
      const service = await Service.findById(req.body.serviceId).populate("createdBy", "name email role");
      if (service && service.createdBy && service.createdBy.role === "merchant") {
        merchantToNotify = service.createdBy;
      }
    }

    // Store the quantity for later use
    const bookingQuantity = quantity || 1;

    // Extract payment details based on method
    let upiId = "";
    let cardLast4 = "";
    let cardholderName = "";

    if (paymentDetails) {
      if (paymentMethod === "upi" && paymentDetails.upiId) {
        upiId = paymentDetails.upiId;
      } else if (paymentMethod === "card") {
        cardLast4 = paymentDetails.cardLast4 || "";
        cardholderName = paymentDetails.cardholderName || "";
      }
    }

    const booking = await Booking.create({
      customer: req.user._id,
      event: eventId || null,
      service: req.body.serviceId || null,
      serviceName: serviceName || eventName,
      eventName: eventName || "",
      eventId: eventId || "",
      price: Number(price),
      datetime: dt,
      status: "pending_approval", // Start with pending_approval status
      assignedTo: merchantToNotify ? merchantToNotify._id : null, // Auto-assign to event creator
      paymentStatus: "pending", // Start with pending payment status
      paymentId: "",
      ticketId,
      ticketType: ticketType || "",
      quantity: bookingQuantity,
      selectedTickets: selectedTickets || {},
      selectedSession: req.body.selectedSession || "",
      paymentMethod: paymentMethod || "card",
      upiId: upiId,
      cardLast4: cardLast4,
      cardholderName: cardholderName,
      customerLocation: customerLocation || null,
      // Promo code data
      promoCode: promoCode ? {
        code: promoCode.code || "",
        promoCodeId: promoCode._id || null,
        discountType: promoCode.discountType || "",
        discountValue: promoCode.discountValue || 0,
        discountAmount: Number(discount) || 0,
        originalPrice: Number(originalPrice) || Number(price),
        finalPrice: Number(price),
        appliedAt: new Date()
      } : {},
      // Add-ons selected by customer
      addOns: Array.isArray(req.body.addOns) ? req.body.addOns : []
    });

    // Increment ticket sold count for ticketed events
    if (eventId) {
      const Event = (await import("../models/Event.js")).default;
      const event = await Event.findById(eventId);
      
      
      if (event?.eventType === "ticketed") {
        let ticketsToUpdate = [];
        
        // Determine which tickets to update
        if (selectedTickets && typeof selectedTickets === 'object' && Object.keys(selectedTickets).length > 0) {
          for (const [type, qty] of Object.entries(selectedTickets)) {
            const numQty = Number(qty);
            if (numQty > 0) {
              ticketsToUpdate.push({ type, qty: numQty });
            }
          }
        } else if (ticketType) {
          ticketsToUpdate.push({ type: ticketType, qty: bookingQuantity });
        } else {
          if (event.tickets && event.tickets.length > 0) {
            ticketsToUpdate.push({ type: event.tickets[0].type, qty: 1 });
          }
        }
        
        // Handle day/night sessions
        if (event.hasMultipleSessions && event.sessions && req.body.selectedSession) {
          const session = req.body.selectedSession; // "day" or "night"
          
          // Update each ticket type in the selected session
          for (const { type, qty } of ticketsToUpdate) {
            const sessionData = event.sessions[session];
            if (sessionData && sessionData.tickets) {
              const ticketIndex = sessionData.tickets.findIndex(t => t.type === type);
              
              if (ticketIndex !== -1) {
                const updatePath = `sessions.${session}.tickets.${ticketIndex}.sold`;
                await Event.findByIdAndUpdate(
                  eventId,
                  { $inc: { [updatePath]: qty } },
                  { new: true }
                );
              }
            }
          }
        } else if (event.tickets && event.tickets.length > 0) {
          // Handle normal tickets (non-session)
          for (const { type, qty } of ticketsToUpdate) {
            const ticketIndex = event.tickets.findIndex(t => t.type === type);
            
            if (ticketIndex !== -1) {
              const updatePath = `tickets.${ticketIndex}.sold`;
              await Event.findByIdAndUpdate(
                eventId,
                { $inc: { [updatePath]: qty } },
                { new: true }
              );
            }
          }
        }

        // Also increment attendeesCount for ticketed events (total tickets sold across all types)
        const totalTicketsSold = ticketsToUpdate.reduce((sum, { qty }) => sum + qty, 0);
        if (totalTicketsSold > 0) {
          await Event.findByIdAndUpdate(eventId, { $inc: { attendeesCount: totalTicketsSold } });
        }
      } else if (event?.eventType === "fullService") {
        // fullService event - increment attendeesCount
        await Event.findByIdAndUpdate(eventId, { $inc: { attendeesCount: bookingQuantity } });
      }
    }

    // Create notification for customer about new booking
    await createNotification(
      req.user._id,
      "Booking Submitted",
      `Your booking request for ${serviceName || eventName} has been submitted for merchant approval.`,
      "booking",
      booking._id,
      "/my-requests"
    );

    // Create notification for merchant about new booking (if assigned)
    if (merchantToNotify) {
      await createNotification(
        merchantToNotify._id,
        "New Approval Request",
        `You have received a new booking request for ${serviceName || eventName} that requires your approval.`,
        "booking",
        booking._id,
        "/merchant-bookings"
      );
    }

    // Create notification for admin about new booking
    try {
      const Admin = (await import("../models/User.js")).default;
      const admins = await Admin.find({ role: "admin" });
      
      if (admins && admins.length > 0) {
        for (const admin of admins) {
          await createNotification(
            admin._id,
            "New Booking Submitted",
            `A new booking has been submitted for ${serviceName || eventName} by ${req.user.name || "a customer"}.`,
            "booking",
            booking._id,
            "/admin-dashboard/bookings"
          );
        }
      }
    } catch (err) {
    }

    // Track promo code usage if applied
    if (promoCode && (promoCode._id || promoCode.code)) {
      console.log(`🎟️ Tracking promo usage: ${promoCode.code} for user ${req.user._id} on booking ${booking._id}`);
      try {
        const PromoCode = (await import("../models/PromoCode.js")).default;
        
        // Find by ID or Code
        const query = promoCode._id ? { _id: promoCode._id } : { code: promoCode.code };
        
        const updatedPromo = await PromoCode.findOneAndUpdate(
          query,
          {
            $inc: { currentUses: 1 },
            $push: {
              usedBy: {
                customer: req.user._id,
                booking: booking._id,
                usedAt: new Date()
              }
            }
          },
          { new: true }
        );
        
        if (updatedPromo) {
          console.log(`✅ Promo tracked successfully! Current uses: ${updatedPromo.currentUses}, Used by count: ${updatedPromo.usedBy.length}`);
        } else {
          console.log(`⚠️ Promo code not found for tracking: ${promoCode.code}`);
        }
      } catch (err) {
        console.error('❌ Failed to track promo usage:', err.message);
        // Don't fail the booking if promo tracking fails
      }
    } else {
      console.log('ℹ️ No promo code applied to this booking');
    }

    res.status(201).json({ booking, ticketId });
  } catch (e) {
    res.status(500).json({ error: e.message || "Server error" });
  }
});

// Admin: list bookings (optional status filter)
router.get("/", verifyToken, requireRole("admin"), async (req, res) => {
  try {
    const { status } = req.query;
    const q = status ? { status } : {};
    const bookings = await Booking.find(q)
      .populate("customer", "name email role")
      .populate("assignedTo", "name email role")
      .populate("event", "title datetime location price category")
      .populate("service", "name price category image")
      .sort({ createdAt: -1 });
    res.json({ bookings });
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

// Admin: full booking history â€” all statuses with all populated fields
router.get("/history", verifyToken, requireRole("admin"), async (req, res) => {
  try {
    const bookings = await Booking.find({})
      .populate("customer", "name email role")
      .populate("assignedTo", "name email role")
      .populate("event", "title datetime location price category")
      .populate("service", "name price category image")
      .sort({ createdAt: -1 });
    res.json({ bookings });
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

// Customer: my bookings (all statuses, with assignedTo populated)
router.get("/my", verifyToken, async (req, res) => {
  try {
    const bookings = await Booking.find({ customer: req.user._id })
      .populate("assignedTo", "name email")
      .populate("service", "name price category image")
      .populate("event", "title datetime location price category tickets image eventType")
      .sort({ createdAt: -1 });

    const validBookings = bookings.filter((b) => {
      const isEventBooking = !!b.eventId;
      if (isEventBooking) return b.event != null;
      const isServiceBooking = !!b.service;
      if (isServiceBooking) return b.service != null;
      return false;
    });

    res.json({ bookings: validBookings });
  } catch {
    res.status(500).json({ error: "Server error" });
  }
});

// Merchant: assigned bookings (all statuses assigned to this merchant)
router.get("/assigned", verifyToken, requireRole("merchant"), async (req, res) => {
  try {
    const bookings = await Booking.find({ assignedTo: req.user._id })
      .populate("customer", "name email")
      .populate("event", "title datetime location image price category")
      .populate("service", "name price category image")
      .sort({ createdAt: -1 });
    res.json({ bookings });
  } catch (e) {
    res.status(500).json({ error: "Server error" });
  }
});

// Admin/Merchant: Fix orphaned service bookings (match by serviceName â†’ Service.name)
router.post("/fix-service-bookings", verifyToken, async (req, res) => {
  try {
    const isAdmin = req.user.role === "admin";
    const isMerchant = req.user.role === "merchant";
    if (!isAdmin && !isMerchant) return res.status(403).json({ error: "Forbidden" });

    const Service = (await import("../models/Service.js")).default;

    // Find bookings with no service ref and no event ref (orphaned service bookings)
    const query = {
      service: null,
      $or: [{ event: null }, { eventId: "" }, { eventId: { $exists: false } }]
    };

    const orphaned = await Booking.find(query);

    let fixed = 0;
    for (const booking of orphaned) {
      const name = booking.serviceName || booking.eventName;
      if (!name) continue;

      // Build query: if merchant, only match their own services
      const serviceQuery = { name: { $regex: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") } };
      if (isMerchant) serviceQuery.createdBy = req.user._id;

      const service = await Service.findOne(serviceQuery);
      if (!service) continue;

      await Booking.findByIdAndUpdate(booking._id, {
        service: service._id,
        assignedTo: service.createdBy || null
      });
      fixed++;
    }

    res.json({ success: true, fixed, total: orphaned.length });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// Admin: assign booking to a merchant
router.patch("/:id/assign", verifyToken, requireRole("admin"), async (req, res) => {
  try {
    const { merchantId, merchantEmail } = req.body || {};
    let merchant = null;
    if (merchantId) merchant = await User.findById(merchantId);
    if (!merchant && merchantEmail) merchant = await User.findOne({ email: merchantEmail.toLowerCase() });
    if (!merchant || !["merchant"].includes(merchant.role)) return res.status(400).json({ error: "Merchant not found" });
    const booking = await Booking.findByIdAndUpdate(
      req.params.id,
      { assignedTo: merchant._id, status: "assigned", assignedAt: new Date() },
      { new: true }
    )
      .populate("customer", "name email")
      .populate("assignedTo", "name email");
    if (!booking) return res.status(404).json({ error: "Booking not found" });

    // Create notification for merchant about new assignment
    await createNotification(
      merchant._id,
      "New Booking Assigned",
      `You have been assigned a new booking: ${booking.serviceName || booking.event}`,
      "booking",
      booking._id,
      "/merchant-bookings"
    );

    // Create notification for customer about assignment
    await createNotification(
      booking.customer._id,
      "Booking Assigned",
      `Your booking has been assigned to ${merchant.name}`,
      "booking",
      booking._id,
      "/my-requests"
    );

    res.json({ booking });
  } catch {
    res.status(500).json({ error: "Server error" });
  }
});

// Merchant: mark booking as completed
router.patch("/:id/complete", verifyToken, requireRole("merchant"), async (req, res) => {
  try {
    const booking = await Booking.findOneAndUpdate(
      { _id: req.params.id, assignedTo: req.user._id },
      { status: "completed", completedAt: new Date() },
      { new: true }
    ).populate("customer", "name email");

    if (!booking) return res.status(404).json({ error: "Booking not found or not assigned to you" });

    // Create notification for customer about completion
    await createNotification(
      booking.customer._id,
      "Booking Completed",
      `Your booking for ${booking.serviceName || booking.event} has been completed successfully.`,
      "booking",
      booking._id,
      "/my-requests"
    );

    // Create notification for admin about completion
    const admins = await User.find({ role: "admin" });
    for (const admin of admins) {
      await createNotification(
        admin._id,
        "Booking Completed",
        `A booking has been completed: ${booking.serviceName || booking.event}`,
        "booking",
        booking._id,
        "/admin-dashboard/bookings"
      );
    }

    res.json({ booking });
  } catch {
    res.status(500).json({ error: "Server error" });
  }
});

// Merchant: Update booking status
router.patch("/:id/status", verifyToken, requireRole("merchant"), async (req, res) => {
  try {
    const { status } = req.body;

    if (!["pending", "pending_approval", "approved", "awaiting_payment", "paid", "confirmed", "assigned", "accepted", "processing", "completed", "cancelled"].includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }

    const booking = await Booking.findOneAndUpdate(
      { _id: req.params.id, assignedTo: req.user._id },
      {
        status,
        ...(status === "completed" ? { completedAt: new Date() } : {}),
        ...(status === "accepted" ? { acceptedAt: new Date() } : {}),
        ...(status === "cancelled" ? { cancelledAt: new Date() } : {})
      },
      { new: true }
    ).populate("customer", "name email");

    if (!booking) return res.status(404).json({ error: "Booking not found or not assigned to you" });

    // Determine notification message based on status
    let title, message;
    switch (status) {
      case "paid":
        title = "Payment Received";
        message = `Your payment for ${booking.serviceName || booking.event} has been received and confirmed.`;
        break;
      case "accepted":
        title = "Booking Accepted";
        message = `Your booking for ${booking.serviceName || booking.event} has been accepted by the merchant.`;
        break;
      case "pending":
        title = "Booking Status Updated";
        message = `Your booking for ${booking.serviceName || booking.event} is now pending.`;
        break;
      case "processing":
        title = "Booking In Progress";
        message = `Your booking for ${booking.serviceName || booking.event} is now being processed.`;
        break;
      case "completed":
        title = "Booking Completed";
        message = `Your booking for ${booking.serviceName || booking.event} has been completed successfully.`;
        break;
      case "cancelled":
        title = "Booking Cancelled";
        message = `Your booking for ${booking.serviceName || booking.event} has been cancelled by the merchant.`;
        break;
      default:
        title = "Booking Status Updated";
        message = `Your booking status has been updated to ${status}.`;
    }

    // Create notification for customer
    await createNotification(
      booking.customer._id,
      title,
      message,
      "booking",
      booking._id,
      "/my-requests"
    );

    // Create notification for admin
    const admins = await User.find({ role: "admin" });
    for (const admin of admins) {
      await createNotification(
        admin._id,
        title,
        `A booking status has been updated to ${status}: ${booking.serviceName || booking.event}`,
        "booking",
        booking._id,
        "/admin-dashboard/bookings"
      );
    }

    res.json({ booking });
  } catch (err) {
    res.status(500).json({ error: "Failed to update booking status" });
  }
});

// Merchant: approve booking (requires payment from customer)
router.patch("/:id/approve", verifyToken, requireRole("merchant"), async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) return res.status(404).json({ error: "Booking not found" });

    // Check if assigned to this merchant
    if (booking.assignedTo?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: "Not authorized to approve this booking" });
    }

    // Update booking to awaiting_payment status
    const updatedBooking = await Booking.findByIdAndUpdate(
      req.params.id,
      {
        status: "awaiting_payment",
        approvedAt: new Date(),
        approvedBy: req.user._id
      },
      { new: true }
    )
      .populate("customer", "name email")
      .populate("event", "title datetime location image price category")
      .populate("assignedTo", "name email");

    // Create notification for customer about approval and payment request
    await createNotification(
      updatedBooking.customer._id,
      "Booking Approved - Payment Required",
      `Your booking for ${updatedBooking.serviceName || updatedBooking.event?.title} has been approved. Please proceed to payment to confirm.`,
      "booking",
      updatedBooking._id,
      "/my-requests"
    );

    res.json({ booking: updatedBooking });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// Customer: Pay for approved booking
router.patch("/:id/pay", verifyToken, async (req, res) => {
  try {
    const { paymentMethod, paymentDetails } = req.body;
    const booking = await Booking.findById(req.params.id).populate("customer assignedTo");

    if (!booking) return res.status(404).json({ error: "Booking not found" });
    if (booking.customer._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: "Not authorized to pay for this booking" });
    }
    if (booking.status !== "awaiting_payment") {
      return res.status(400).json({ error: "Booking is not in awaiting payment status" });
    }

    // Extract payment details
    let upiId = "";
    let cardLast4 = "";
    let cardholderName = "";

    if (paymentDetails) {
      if (paymentMethod === "upi" && paymentDetails.upiId) {
        upiId = paymentDetails.upiId;
      } else if (paymentMethod === "card") {
        cardLast4 = paymentDetails.cardLast4 || "";
        cardholderName = paymentDetails.cardholderName || "";
      }
    }

    // Update booking status and payment status
    const updatedBooking = await Booking.findByIdAndUpdate(
      req.params.id,
      {
        status: "paid", // Explicitly set status to paid
        paymentStatus: "paid",
        paymentId: `PAY-${Date.now()}`,
        paymentMethod: paymentMethod || "card",
        upiId,
        cardLast4,
        cardholderName,
        confirmedAt: new Date()
      },
      { new: true }
    ).populate("customer assignedTo event service");

    // Create notification for customer
    await createNotification(
      updatedBooking.customer._id,
      "Payment Successful",
      `Your payment for ${updatedBooking.serviceName || updatedBooking.event?.title} was successful. Your booking is now confirmed.`,
      "booking",
      updatedBooking._id,
      "/my-requests"
    );

    // Create notification for merchant
    if (updatedBooking.assignedTo) {
      await createNotification(
        updatedBooking.assignedTo._id,
        "Payment Received",
        `Payment has been received for the booking: ${updatedBooking.serviceName || updatedBooking.event?.title}. You can now start processing.`,
        "booking",
        updatedBooking._id,
        "/merchant-bookings"
      );
    }

    // Create notification for admin
    const admins = await User.find({ role: "admin" });
    for (const admin of admins) {
      await createNotification(
        admin._id,
        "New Payment Received",
        `A payment of ₹${updatedBooking.price} has been received for booking ${updatedBooking._id}.`,
        "booking",
        updatedBooking._id,
        "/admin-dashboard/bookings"
      );
    }

    res.json({ booking: updatedBooking });
  } catch (err) {
    res.status(500).json({ error: "Failed to process payment" });
  }
});

// Merchant: reject booking
router.patch("/:id/reject", verifyToken, requireRole("merchant"), async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) return res.status(404).json({ error: "Booking not found" });

    // Check if assigned to this merchant
    if (booking.assignedTo?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: "Not authorized to reject this booking" });
    }

    // Update booking to rejected status with refund
    const updatedBooking = await Booking.findByIdAndUpdate(
      req.params.id,
      {
        status: "cancelled",
        paymentStatus: "refunded",
        rejectedAt: new Date(),
        rejectedBy: req.user._id,
        rejectionReason: req.body.reason || ""
      },
      { new: true }
    )
      .populate("customer", "name email")
      .populate("assignedTo", "name email");

    // Decrement ticket sold count if this was a ticketed event booking
    if (booking.event && (booking.ticketType || booking.selectedTickets)) {
      const Event = (await import("../models/Event.js")).default;
      const event = await Event.findById(booking.event);
      
      if (event?.eventType === "ticketed" && event?.tickets && event.tickets.length > 0) {
        let ticketsToDecrement = [];
        
        // Determine which tickets to decrement
        if (booking.selectedTickets && typeof booking.selectedTickets === 'object' && Object.keys(booking.selectedTickets).length > 0) {
          for (const [type, qty] of Object.entries(booking.selectedTickets)) {
            const numQty = Number(qty);
            if (numQty > 0) {
              ticketsToDecrement.push({ type, qty: numQty });
            }
          }
        } else if (booking.ticketType) {
          const decrementAmount = booking.quantity || 1;
          ticketsToDecrement.push({ type: booking.ticketType, qty: decrementAmount });
        }
        
        // Decrement each ticket type
        for (const { type, qty } of ticketsToDecrement) {
          const ticketIndex = event.tickets.findIndex(t => t.type === type);
          
          if (ticketIndex !== -1) {
            const updatePath = `tickets.${ticketIndex}.sold`;
            await Event.findByIdAndUpdate(
              booking.event,
              { $inc: { [updatePath]: -qty } },
              { new: true }
            );
          }
        }
      }
    }


    // Create notification for customer about rejection
    await createNotification(
      updatedBooking.customer._id,
      "Booking Cancelled",
      `Your booking for ${updatedBooking.serviceName || updatedBooking.event?.title} has been cancelled. Reason: ${updatedBooking.rejectionReason || "Not specified"}`,
      "booking",
      updatedBooking._id,
      "/my-requests"
    );

    // Create notification for admin about rejection
    const admins = await User.find({ role: "admin" });
    for (const admin of admins) {
      await createNotification(
        admin._id,
        "Booking Cancelled",
        `A booking has been cancelled: ${updatedBooking.serviceName || updatedBooking.event?.title}`,
        "booking",
        updatedBooking._id,
        "/admin-dashboard/bookings"
      );
    }

    res.json({ booking: updatedBooking });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// Admin/Merchant: approve booking (generate ticket)
router.patch("/:id/approve", verifyToken, async (req, res) => {
  try {
    const isAdmin = req.user.role === "admin";
    const booking = await Booking.findById(req.params.id);

    if (!booking) return res.status(404).json({ error: "Booking not found" });

    // Check authorization
    if (!isAdmin && booking.assignedTo?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: "Not authorized to approve this booking" });
    }

    // Update booking to confirmed status
    const updatedBooking = await Booking.findByIdAndUpdate(
      req.params.id,
      {
        status: "confirmed",
        approvedAt: new Date(),
        approvedBy: req.user._id
      },
      { new: true }
    )
      .populate("customer", "name email")
      .populate("event", "title datetime location")
      .populate("assignedTo", "name email");

    res.json({ booking: updatedBooking });
  } catch {
    res.status(500).json({ error: "Server error" });
  }
});

// Admin/Merchant: reject booking
router.patch("/:id/reject", verifyToken, async (req, res) => {
  try {
    const isAdmin = req.user.role === "admin";
    const booking = await Booking.findById(req.params.id);

    if (!booking) return res.status(404).json({ error: "Booking not found" });

    // Check authorization
    if (!isAdmin && booking.assignedTo?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: "Not authorized to reject this booking" });
    }

    // Update booking to rejected status with refund
    const updatedBooking = await Booking.findByIdAndUpdate(
      req.params.id,
      {
        status: "cancelled",
        paymentStatus: "refunded",
        rejectedAt: new Date(),
        rejectedBy: req.user._id,
        rejectionReason: req.body.reason || ""
      },
      { new: true }
    )
      .populate("customer", "name email")
      .populate("assignedTo", "name email");

    res.json({ booking: updatedBooking });
  } catch {
    res.status(500).json({ error: "Server error" });
  }
});

// Admin: refund payment (simple status update)
router.patch("/:id/refund", verifyToken, requireRole("admin"), async (req, res) => {
  try {
    const { reason = "Admin refund" } = req.body;

    const booking = await Booking.findById(req.params.id).populate("customer", "name email");
    if (!booking) {
      return res.status(404).json({ error: "Booking not found" });
    }

    if (booking.paymentStatus === "refunded") {
      return res.status(400).json({ error: "Booking already refunded" });
    }

    if (booking.paymentStatus !== "paid") {
      return res.status(400).json({ error: "Can only refund paid bookings" });
    }

    // Update booking status
    booking.paymentStatus = "refunded";
    booking.status = "cancelled";
    booking.cancelledAt = new Date();
    booking.rejectionReason = reason;
    await booking.save();

    // Decrement ticket sold count if this was a ticketed event booking
    if (booking.event && (booking.ticketType || booking.selectedTickets)) {
      const Event = (await import("../models/Event.js")).default;
      const event = await Event.findById(booking.event);
      
      if (event?.eventType === "ticketed" && event?.tickets && event.tickets.length > 0) {
        let ticketsToDecrement = [];
        
        // Determine which tickets to decrement
        if (booking.selectedTickets && typeof booking.selectedTickets === 'object' && Object.keys(booking.selectedTickets).length > 0) {
          for (const [type, qty] of Object.entries(booking.selectedTickets)) {
            const numQty = Number(qty);
            if (numQty > 0) {
              ticketsToDecrement.push({ type, qty: numQty });
            }
          }
        } else if (booking.ticketType) {
          const decrementAmount = booking.quantity || 1;
          ticketsToDecrement.push({ type: booking.ticketType, qty: decrementAmount });
        }
        
        // Decrement each ticket type
        for (const { type, qty } of ticketsToDecrement) {
          const ticketIndex = event.tickets.findIndex(t => t.type === type);
          
          if (ticketIndex !== -1) {
            const updatePath = `tickets.${ticketIndex}.sold`;
            await Event.findByIdAndUpdate(
              booking.event,
              { $inc: { [updatePath]: -qty } },
              { new: true }
            );
          }
        }
      }
    }

    // Create notification for customer
    await createNotification(
      booking.customer._id,
      "Payment Refunded",
      `Your payment of â‚¹${booking.price} for ${booking.serviceName || booking.eventName} has been refunded. Reason: ${reason}`,
      "refund",
      booking._id,
      "/my-requests"
    );


    res.json({
      success: true,
      message: "Payment refunded successfully",
      booking: {
        id: booking._id,
        paymentStatus: booking.paymentStatus,
        status: booking.status,
        refundAmount: booking.price
      }
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to process refund" });
  }
});

// Customer: submit rating for a booking
router.patch("/:id/rate", verifyToken, async (req, res) => {
  try {
    const { score, comment } = req.body;
    
    
    // Validate rating score
    if (!score || score < 1 || score > 5) {
      return res.status(400).json({ error: "Rating score must be between 1 and 5" });
    }
    
    // Find booking
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ error: "Booking not found" });
    }
    
    // Check if customer is the one who made the booking
    if (booking.customer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: "Not authorized to rate this booking" });
    }
    
    // Check if booking is completed
    if (booking.status !== "completed") {
      return res.status(400).json({ error: "Can only rate completed bookings" });
    }
    
    // Update booking with rating
    booking.rating = {
      score: Number(score),
      comment: comment || "",
      ratedAt: new Date(),
      ratedBy: req.user._id
    };
    
    await booking.save();
    
    
    res.json({ 
      success: true, 
      message: "Rating submitted successfully",
      booking: booking
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to submit rating" });
  }
});

// Merchant: validate ticket by ticket ID
router.get("/validate/:ticketId", verifyToken, requireRole("merchant"), async (req, res) => {
  try {
    const { ticketId } = req.params;
    
    
    // Find booking by ticket ID
    const booking = await Booking.findOne({ ticketId })
      .populate("customer", "name email")
      .populate("event", "title datetime location price category createdBy")
      .populate("assignedTo", "name email")
      .populate("ticketValidatedBy", "name email");
    
    if (!booking) {
      return res.status(404).json({ error: "Ticket not found" });
    }
    
    // Check authorization:
    // 1. If booking is assigned to this merchant, allow
    // 2. If event was created by this merchant, allow
    // 3. If merchant has any events, allow (they can validate tickets for their events)
    
    const isAssignedToMerchant = booking.assignedTo?.toString() === req.user._id.toString();
    
    let isEventCreator = false;
    if (booking.event) {
      if (booking.event.createdBy) {
        isEventCreator = booking.event.createdBy.toString() === req.user._id.toString();
      }
    }
    
    // If not assigned and not event creator, check if merchant has any events
    let hasMerchantEvents = false;
    if (!isAssignedToMerchant && !isEventCreator) {
      const Event = (await import("../models/Event.js")).default;
      const merchantEvents = await Event.find({ createdBy: req.user._id }).limit(1);
      hasMerchantEvents = merchantEvents.length > 0;
    }
    
    if (!isAssignedToMerchant && !isEventCreator && !hasMerchantEvents) {
      return res.status(403).json({ error: "Not authorized to validate this ticket" });
    }

    // Check if ticket has already been validated
    if (booking.ticketValidated) {
      return res.status(400).json({ 
        error: "Ticket already used",
        alreadyValidated: true,
        booking,
        validatedAt: booking.ticketValidatedAt,
        validatedBy: booking.ticketValidatedBy
      });
    }
    
    res.json({ 
      booking,
      alreadyValidated: false,
      validatedAt: null,
      validatedBy: null
    });
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

// Merchant: Mark ticket as used/validated
router.post("/validate/:ticketId/mark-used", verifyToken, requireRole("merchant"), async (req, res) => {
  try {
    const { ticketId } = req.params;
    
    
    // First, find the booking to verify it exists
    const existingBooking = await Booking.findOne({ ticketId });
    
    // Find and update booking
    const booking = await Booking.findOneAndUpdate(
      { ticketId },
      {
        ticketValidated: true,
        ticketValidatedAt: new Date(),
        ticketValidatedBy: req.user._id
      },
      { new: true }
    )
      .populate("customer", "name email")
      .populate("event", "title datetime location price category createdBy")
      .populate("assignedTo", "name email")
      .populate("ticketValidatedBy", "name email");
    
    if (!booking) {
      return res.status(404).json({ error: "Ticket not found" });
    }
    
    res.json({ 
      success: true,
      booking,
      message: "Ticket marked as used successfully"
    });
  } catch (error) {
    res.status(500).json({ error: "Server error", details: error.message });
  }
});

// Admin: Process merchant payout
router.post("/:merchantId/process-payout", verifyToken, requireRole("admin"), async (req, res) => {
  try {
    const { merchantId } = req.params;
    const { totalAmount, bookingIds } = req.body;


    // Validate merchant exists
    const merchant = await User.findById(merchantId);
    if (!merchant) {
      return res.status(404).json({ error: "Merchant not found" });
    }

    // Update bookings to mark payout as processed
    if (bookingIds && bookingIds.length > 0) {
      await Booking.updateMany(
        { _id: { $in: bookingIds } },
        { payoutProcessed: true, payoutProcessedAt: new Date() }
      );
    }

    // Create notification for merchant
    await createNotification(
      merchantId,
      "Payout Processed",
      `Your payout of â‚¹${totalAmount.toLocaleString()} has been processed and will be transferred to your account within 2-3 business days.`,
      "payout",
      merchantId,
      "/merchant-dashboard/payouts"
    );

    res.json({ 
      success: true, 
      message: "Payout processed successfully",
      merchant: merchant.name,
      amount: totalAmount
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to process payout" });
  }
});


export default router;
