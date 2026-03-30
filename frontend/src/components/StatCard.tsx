import { motion } from "framer-motion";
import { ReactNode } from "react";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  trend?: string;
  index?: number;
}

const StatCard = ({ title, value, icon, trend, index = 0 }: StatCardProps) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: index * 0.1 }}
    className="rounded-lg border border-border bg-card p-5 hover-lift"
  >
    <div className="flex items-center justify-between gap-2">
      <div className="flex-1 min-w-0">
        <p className="text-xs text-muted-foreground line-clamp-1">{title}</p>
        <p className="mt-1 font-display text-2xl font-bold text-foreground break-words">{value}</p>
        {trend && <p className="mt-0.5 text-xs text-success">{trend}</p>}
      </div>
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-primary text-primary-foreground shrink-0">
        {icon}
      </div>
    </div>
  </motion.div>
);

export default StatCard;
