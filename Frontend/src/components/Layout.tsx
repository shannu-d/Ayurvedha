import { Outlet } from "react-router-dom";
import { Leaf } from "lucide-react";
import Navbar from "./Navbar";
import Footer from "./Footer";
import ChatWidget from "./ChatWidget";

const Layout = () => (
  <div className="flex flex-col min-h-screen relative">
    {/* Global Leaf Background */}
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      <Leaf className="absolute -top-10 -left-20 h-[500px] w-[500px] text-[rgba(244,228,216,0.2)] rotate-[30deg]" strokeWidth={0.5} />
      <Leaf className="absolute top-[40%] -right-32 h-[600px] w-[600px] text-[rgba(227,236,217,0.3)] -rotate-[30deg]" strokeWidth={0.5} />
    </div>

    <div className="relative z-10 flex flex-col min-h-screen">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <ChatWidget />
    </div>
  </div>

);

export default Layout;
