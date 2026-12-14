import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Link } from "react-router";
import { FiMenu, FiLogOut, FiX } from "react-icons/fi";
import { useAuth } from "../../modules/auth/context/auth.context";
import { apiError } from "../../shared/api/http";
import { roleLabels } from "../config/navigation";
import type { AuthUser } from "../../modules/auth/types/auth.types";
export default function Header({
  user,
  title,
  onMenu,
  mobileOpen,
}: {
  user: AuthUser;
  title: string;
  onMenu: () => void;
  mobileOpen: boolean;
}) {
  const { logout } = useAuth();
  const reduceMotion = useReducedMotion();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function signOut() {
    setBusy(true);
    setError("");
    try {
      await logout();
    } catch (cause) {
      setError(apiError(cause).message);
    } finally {
      setBusy(false);
    }
  }
  const initials =
    `${user.firstName[0] ?? ""}${user.lastName[0] ?? ""}`.toUpperCase();
  return (
    <header className="nl-header">
      <div className="nl-header-main">
        <motion.button
          type="button"
          className="nl-icon-btn nl-mobile-menu"
          onClick={onMenu}
          aria-label={mobileOpen ? "Закрыть меню" : "Открыть меню"}
          aria-expanded={mobileOpen}
          aria-controls={mobileOpen ? "nl-sidebar" : undefined}
          whileTap={reduceMotion ? {} : { scale: 0.95 }}
        >
          <AnimatePresence initial={false} mode="wait">
            <motion.span
              key={mobileOpen ? "close" : "menu"}
              initial={
                reduceMotion ? false : { opacity: 0, rotate: -24, scale: 0.75 }
              }
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, rotate: 24, scale: 0.75 }
              }
              transition={{
                duration: reduceMotion ? 0 : 0.17,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              {mobileOpen ? <FiX /> : <FiMenu />}
            </motion.span>
          </AnimatePresence>
        </motion.button>
        <div className="nl-crumb">
          <span>Рабочее пространство</span>
          <span aria-hidden="true">/</span>
          <strong>{title}</strong>
        </div>
      </div>
      <div className="nl-header-user">
        <Link
          to="/settings"
          className="nl-profile"
          aria-label="Настройки профиля"
        >
          <span className="nl-avatar">{initials}</span>
          <span className="nl-profile-meta">
            <strong>
              {user.firstName} {user.lastName}
            </strong>
            <small>{roleLabels[user.role]}</small>
          </span>
        </Link>
        <button
          className="nl-icon-btn"
          disabled={busy}
          onClick={() => void signOut()}
          title="Выйти"
          aria-label="Выйти"
        >
          <FiLogOut />
        </button>
      </div>
      {error && (
        <div className="nl-header-error" role="alert">
          {error}
        </div>
      )}
    </header>
  );
}
