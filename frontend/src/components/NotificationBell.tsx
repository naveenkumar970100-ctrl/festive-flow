import { useState, useEffect } from "react";
import { Bell, Check, Trash2, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { apiGetNotifications, apiMarkNotificationAsRead, apiMarkAllNotificationsAsRead, apiDeleteNotification } from "@/lib/api";
import { formatDistanceToNow } from "date-fns";

const NotificationBell = () => {
 const { token} = useAuth();
 const [notifications, setNotifications] = useState<any[]>([]);
 const [unreadCount, setUnreadCount] = useState(0);
 const [isOpen, setIsOpen] = useState(false);
 const [loading, setLoading] = useState(false);

  // Fetch notifications when dropdown opens
  useEffect(() => {
    if (isOpen && token) {
      loadNotifications();
    }
  }, [isOpen, token]);

 const loadNotifications = async () => {
    if (!token) return;
    
    try {
      setLoading(true);
      const data = await apiGetNotifications(token, { limit: 10 });
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

 const handleMarkAsRead = async (id: string) => {
    if (!token) return;
    
    try {
      await apiMarkNotificationAsRead(id, token);
      setNotifications(prev => 
        prev.map(n => n._id === id ? { ...n, status: "read" as const } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
    }
  };

 const handleMarkAllAsRead = async () => {
    if (!token) return;
    
    try {
      await apiMarkAllNotificationsAsRead(token);
      setNotifications(prev => prev.map(n => ({ ...n, status: "read" as const })));
      setUnreadCount(0);
    } catch (error) {
    }
  };

 const handleDelete = async (id: string) => {
    if (!token) return;
    
    try {
      await apiDeleteNotification(id, token);
      setNotifications(prev => prev.filter(n => n._id !== id));
    } catch (error) {
    }
  };

 const getNotificationIcon = (type: string) => {
    switch (type) {
      case "booking":
        return <Check className="h-4 w-4 text-blue-500" />;
      case "event":
        return <Check className="h-4 w-4 text-green-500" />;
      case "service":
        return <Check className="h-4 w-4 text-purple-500" />;
      default:
        return <Check className="h-4 w-4 text-gray-500" />;
    }
  };

 return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="relative text-foreground hover:bg-secondary"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent align="end" className="w-80 max-h-[500px] overflow-y-auto">
        <div className="flex items-center justify-between p-2 border-b">
          <h3 className="font-semibold text-sm">Notifications</h3>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleMarkAllAsRead}
              className="h-7 text-xs"
            >
              Mark all read
            </Button>
          )}
        </div>

        <AnimatePresence>
          {loading ? (
            <div className="p-4 text-center text-sm text-muted-foreground">
              Loading...
            </div>
          ) : notifications.length === 0 ? (
            <div className="p-4 text-center text-sm text-muted-foreground">
              No notifications
            </div>
          ) : (
            notifications.map((notification) => (
              <motion.div
                key={notification._id}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className={`p-3 border-b last:border-0 hover:bg-secondary/50 ${
                  notification.status === "unread" ? "bg-blue-50 dark:bg-blue-950/20" : ""
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="mt-1">{getNotificationIcon(notification.type)}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className={`text-sm ${
                        notification.status === "unread" ? "font-semibold" : ""
                      }`}>
                        {notification.title}
                      </p>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(notification._id)}
                        className="h-6 w-6 p-0 shrink-0"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {notification.message}
                    </p>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                      </span>
                      {notification.status === "unread" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleMarkAsRead(notification._id)}
                          className="h-6 text-xs px-2"
                        >
                          <X className="h-3 w-3 mr-1" />
                          Dismiss
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default NotificationBell;
