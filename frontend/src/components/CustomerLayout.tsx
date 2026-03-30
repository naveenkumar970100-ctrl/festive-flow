import { ReactNode } from "react";
import Navbar from "./Navbar";
import CustomerSidebar from "./CustomerSidebar";

const CustomerLayout = ({ children }: { children: ReactNode }) => (
  <div className="min-h-screen w-full flex flex-col">
    <Navbar />
    <div className="flex flex-1 w-full pt-16">
      <CustomerSidebar />
      <main className="flex-1 w-full overflow-auto min-w-0">{children}</main>
    </div>
  </div>
);

export default CustomerLayout;
