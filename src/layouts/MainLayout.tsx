import { useState } from "react";
import { Outlet, useLocation } from "react-router";
import { useAuth } from "../modules/auth/context/auth.context";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import { navigationFor } from "./config/navigation";
import "./main-layout.css";
export default function MainLayout() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  if (!user) return null;
  const title =
    navigationFor(user.role)
      .filter(
        (item) =>
          pathname === item.path || pathname.startsWith(`${item.path}/`),
      )
      .sort((a, b) => b.path.length - a.path.length)[0]?.label ??
    "Личный кабинет";
  return (
    <Sidebar
      user={user}
      mobileOpen={mobileOpen}
      onMobileOpenChange={setMobileOpen}
    >
      <a className="nl-skip" href="#nl-content">
        К содержанию
      </a>
      <Header
        user={user}
        title={title}
        mobileOpen={mobileOpen}
        onMenu={() => setMobileOpen((value) => !value)}
      />
      <main id="nl-content" className="nl-content" tabIndex={-1}>
        <Outlet />
      </main>
    </Sidebar>
  );
}
