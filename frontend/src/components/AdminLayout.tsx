import { ReactNode, useState } from "react";
import Navbar from "./Navbar";
import Footer from "./Footer";
import AdminSidebar from "./AdminSidebar";

const AdminLayout = ({ children }: { children: ReactNode }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen w-full flex flex-col">
      <Navbar hideDashboardLinks={true} />
      <div className="flex flex-1 w-full pt-16">
        <AdminSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} onToggle={() => setSidebarOpen(o => !o)} />
        <main className="flex-1 w-full overflow-auto min-w-0 pl-14 sm:pl-8 pr-6 sm:pr-8 lg:px-12">{children}</main>
      </div>
      <Footer />
    </div>
  );
};

export default AdminLayout;
