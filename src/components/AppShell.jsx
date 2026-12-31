import { Outlet } from "react-router-dom";
import { useApp } from "../context/AppContext";
import DashRightSidebar from "./DashRightSidebar";
import DashSidebar from "./DashSidebar";
import DashTopbar from "./DashTopbar";

export default function AppShell() {
  const { currentView } = useApp();
  const hasRightSidebar = currentView === "dashboard";

  return (
    <section className="view-section active-view" id="app-shell">
      <div className={`dash-shell${hasRightSidebar ? " has-right-sidebar" : ""}`} id="dash-shell">
        <DashSidebar />
        <div className="dash-main-wrap">
          <DashTopbar />
          <div className="dash-body-wrap">
            <div className="dash-panels-col">
              <Outlet />
            </div>
            {hasRightSidebar && <DashRightSidebar />}
          </div>
        </div>
      </div>
    </section>
  );
}
