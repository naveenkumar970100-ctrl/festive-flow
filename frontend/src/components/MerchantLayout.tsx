import { ReactNode } from "react";
import Navbar from "./Navbar";
import Footer from "./Footer";
import MerchantSidebar from "./MerchantSidebar";

const MerchantLayout = ({ children }: { children: ReactNode }) => (
  <div className="min-h-screen w-full flex flex-col">
    <Navbar hideDashboardLinks={true} />
    <div className="flex flex-1 w-full pt-16">
      <MerchantSidebar />
      <main className="flex-1 w-full overflow-auto min-w-0">{children}</main>
    </div>
    <Footer />
  </div>
);

export default MerchantLayout;
