import { useMemo, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router";
import { FiUser } from "react-icons/fi";
import GlobalSidebar, {
  type GlobalSidebarGroup,
} from "../../shared/ui/sidebar/GlobalSidebar";
import { navigationFor, roleLabels } from "../config/navigation";
import type { AuthUser } from "../../modules/auth/types/auth.types";
interface Props {
  user: AuthUser;
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
  children: ReactNode;
}
function BrandIcon() {
  return (
    <svg
      width="36"
      height="36"
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="11" fill="#7465d8" />
      <path
        d="M8 25 15 10l6 14 7-13M9 25h19"
        stroke="white"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="27" cy="8" r="1.6" fill="#d9d1ff" />
    </svg>
  );
}
export default function Sidebar({
  user,
  mobileOpen,
  onMobileOpenChange,
  children,
}: Props) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const items = navigationFor(user.role);
  const activeId =
    items
      .filter(
        (item) =>
          pathname === item.path || pathname.startsWith(`${item.path}/`),
      )
      .sort((a, b) => b.path.length - a.path.length)[0]?.path ?? null;
  const groups = useMemo<GlobalSidebarGroup[]>(() => {
    const entries = navigationFor(user.role);
    return [...new Set(entries.map((item) => item.section))].map((section) => ({
      id: section,
      label: section,
      items: entries
        .filter((item) => item.section === section)
        .map(({ path, label, icon: Icon }) => ({
          id: path,
          label,
          icon: <Icon />,
          href: path,
          onClick: () => navigate(path),
        })),
    }));
  }, [navigate, user.role]);
  return (
    <GlobalSidebar
      className="nl-shell"
      contentClassName="nl-workspace"
      title="Northern Lights"
      subtitle="Пространство поддержки"
      headerIcon={<BrandIcon />}
      groups={groups}
      activeId={activeId}
      footerContent={
        <div className="nl-motion-role">
          <span className="nl-motion-role-icon">
            <FiUser aria-hidden="true" />
          </span>
          <span className="nl-motion-role-label">{roleLabels[user.role]}</span>
        </div>
      }
      expandedWidth={258}
      collapsedWidth={68}
      mobileWidth={286}
      collapsedStorageKey="northern-lights:sidebar:collapsed"
      mobileOpen={mobileOpen}
      onMobileOpenChange={onMobileOpenChange}
      showMobileTrigger={false}
      sidebarAriaLabel="Боковая панель"
    >
      {children}
    </GlobalSidebar>
  );
}
