import { Outlet } from "react-router-dom";
import BottomNav from "./BottomNav";
import DesktopSidebar from "./DesktopSidebar";

export default function AppLayout() {
  return (
    <div className="min-h-screen bg-background">
      <DesktopSidebar />
      <div className="lg:ml-20 xl:ml-64">
        <Outlet />
      </div>
      <BottomNav />
    </div>
  );
}
