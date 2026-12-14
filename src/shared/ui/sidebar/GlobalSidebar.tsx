"use client";
import {
  type CSSProperties,
  type HTMLAttributeAnchorTarget,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { RiArrowLeftSLine, RiCloseLine, RiMenuLine } from "react-icons/ri";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
} from "motion/react";
import "./GlobalSidebar.css";
export type GlobalSidebarItemTone =
  "default" | "danger" | "success" | "warning";
export type GlobalSidebarItem<TId extends string = string> = {
  id: TId;
  label: string;
  icon?: ReactNode;
  tooltip?: string;
  badge?: ReactNode;
  href?: string;
  target?: HTMLAttributeAnchorTarget;
  rel?: string;
  onClick?: () => void;
  active?: boolean;
  disabled?: boolean;
  hidden?: boolean;
  tone?: GlobalSidebarItemTone;
  className?: string;
  /** Сохраняет шаги существующего UI-тура на пунктах меню. */
  dataTourStep?: string;
};
export type GlobalSidebarGroup<TId extends string = string> = {
  id?: string;
  label?: string;
  items: GlobalSidebarItem<TId>[];
  hidden?: boolean;
  separatorBefore?: boolean;
  className?: string;
};
type SidebarCssProperties = CSSProperties & {
  "--nl-sidebar-expanded-width"?: string;
  "--nl-sidebar-collapsed-width"?: string;
  "--nl-sidebar-mobile-width"?: string;
  "--nl-sidebar-top-offset"?: string;
  "--nl-sidebar-bottom-offset"?: string;
};
export type GlobalSidebarProps<TId extends string = string> = {
  title?: string | undefined;
  subtitle?: string | undefined;
  headerIcon?: ReactNode;
  headerContent?: ReactNode;
  groups: GlobalSidebarGroup<TId>[];
  activeId?: TId | null | undefined;
  onItemSelect?: ((item: GlobalSidebarItem<TId>) => void) | undefined;
  footerItems?: GlobalSidebarItem<TId>[];
  footerContent?: ReactNode;
  children: ReactNode;
  className?: string;
  sidebarClassName?: string;
  contentClassName?: string;
  style?: CSSProperties;
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  collapsedStorageKey?: string | false;
  mobileOpen?: boolean;
  defaultMobileOpen?: boolean;
  onMobileOpenChange?: (open: boolean) => void;
  expandedWidth?: number;
  collapsedWidth?: number;
  mobileWidth?: number;
  topOffset?: number | string;
  bottomOffset?: number | string;
  side?: "left" | "right";
  showCollapseButton?: boolean;
  showRail?: boolean;
  showMobileTrigger?: boolean;
  closeMobileOnSelect?: boolean;
  mobileTitle?: string;
  sidebarAriaLabel?: string;
};
const SOFT_SPRING = {
  type: "spring" as const,
  stiffness: 360,
  damping: 34,
  mass: 0.72,
};
const FADE_TRANSITION = {
  duration: 0.17,
  ease: [0.22, 1, 0.36, 1] as const,
};
const MOBILE_FADE_TRANSITION = {
  duration: 0.38,
  ease: [0.2, 0.75, 0.2, 1] as const,
};
const SIDEBAR_WIDTH_TRANSITION = {
  duration: 0.28,
  ease: [0.22, 1, 0.36, 1] as const,
};
const joinClassNames = (...classes: Array<string | false | null | undefined>) =>
  classes.filter(Boolean).join(" ");
const toCssSize = (value: number | string) =>
  typeof value === "number" ? `${value}px` : value;
const readStoredCollapsed = (
  storageKey: string | false | undefined,
  fallback: boolean,
) => {
  if (!storageKey || typeof window === "undefined") return fallback;
  try {
    const stored = window.localStorage.getItem(storageKey);
    if (stored === "1" || stored === "true") return true;
    if (stored === "0" || stored === "false") return false;
  } catch {
    // localStorage может быть запрещён политикой браузера.
  }
  return fallback;
};
const writeStoredCollapsed = (
  storageKey: string | false | undefined,
  collapsed: boolean,
) => {
  if (!storageKey || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey, collapsed ? "1" : "0");
  } catch {
    // Состояние продолжит работать до перезагрузки страницы.
  }
};
const useMediaQuery = (query: string) => {
  const [matches, setMatches] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia(query).matches;
  });
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    if (typeof media.addEventListener === "function") {
      media.addEventListener("change", update);
      return () => media.removeEventListener("change", update);
    }
    media.addListener(update);
    return () => media.removeListener(update);
  }, [query]);
  return matches;
};
type AnimatedCopyProps = {
  visible: boolean;
  className: string;
  children: ReactNode;
};
const AnimatedCopy = ({ visible, className, children }: AnimatedCopyProps) => {
  const reduceMotion = useReducedMotion();
  return (
    <motion.span
      className={className}
      aria-hidden={!visible}
      initial={false}
      animate={
        visible
          ? { opacity: 1, filter: "blur(0px)" }
          : { opacity: 0, filter: "blur(2px)" }
      }
      transition={reduceMotion ? { duration: 0 } : FADE_TRANSITION}
    >
      {children}
    </motion.span>
  );
};
type SidebarTooltipPlacement = "left" | "right";
type SidebarTooltipState = {
  key: string;
  text: string;
  top: number;
  left: number;
  placement: SidebarTooltipPlacement;
};
const SIDEBAR_TOOLTIP_GAP = 10;
const SIDEBAR_TOOLTIP_DELAY_MS = 120;
const SIDEBAR_TOOLTIP_EXIT_GRACE_MS = 160;
const SIDEBAR_TOOLTIP_FOLLOW_SPRING = {
  type: "spring" as const,
  stiffness: 520,
  damping: 38,
  mass: 0.62,
};
const SIDEBAR_TOOLTIP_LAYOUT_SPRING = {
  type: "spring" as const,
  stiffness: 460,
  damping: 34,
  mass: 0.58,
};
type SidebarPanelProps<TId extends string> = {
  title?: string | undefined;
  subtitle?: string | undefined;
  headerIcon?: ReactNode;
  headerContent?: ReactNode;
  groups: GlobalSidebarGroup<TId>[];
  activeId?: TId | null | undefined;
  onItemSelect?: ((item: GlobalSidebarItem<TId>) => void) | undefined;
  footerItems: GlobalSidebarItem<TId>[];
  footerContent?: ReactNode;
  collapsed: boolean;
  mobile: boolean;
  closeMobileOnSelect: boolean;
  onRequestCloseMobile: () => void;
  onToggleCollapsed: () => void;
  showCollapseButton: boolean;
};
const SidebarPanel = <TId extends string>({
  title,
  subtitle,
  headerIcon,
  headerContent,
  groups,
  activeId,
  onItemSelect,
  footerItems,
  footerContent,
  collapsed,
  mobile,
  closeMobileOnSelect,
  onRequestCloseMobile,
  onToggleCollapsed,
  showCollapseButton,
}: SidebarPanelProps<TId>) => {
  const reduceMotion = useReducedMotion();
  const showCopy = mobile || !collapsed;
  const tooltipShowTimerRef = useRef<number | null>(null);
  const tooltipHideTimerRef = useRef<number | null>(null);
  const [tooltipState, setTooltipState] = useState<SidebarTooltipState | null>(
    null,
  );
  const clearTooltipShowTimer = useCallback(() => {
    if (tooltipShowTimerRef.current === null || typeof window === "undefined")
      return;
    window.clearTimeout(tooltipShowTimerRef.current);
    tooltipShowTimerRef.current = null;
  }, []);
  const clearTooltipHideTimer = useCallback(() => {
    if (tooltipHideTimerRef.current === null || typeof window === "undefined")
      return;
    window.clearTimeout(tooltipHideTimerRef.current);
    tooltipHideTimerRef.current = null;
  }, []);
  const dismissTooltipNow = useCallback(() => {
    clearTooltipShowTimer();
    clearTooltipHideTimer();
    setTooltipState(null);
  }, [clearTooltipHideTimer, clearTooltipShowTimer]);
  const scheduleHideTooltip = useCallback(() => {
    clearTooltipShowTimer();
    clearTooltipHideTimer();
    if (typeof window === "undefined") {
      setTooltipState(null);
      return;
    }
    tooltipHideTimerRef.current = window.setTimeout(
      () => {
        tooltipHideTimerRef.current = null;
        setTooltipState(null);
      },
      reduceMotion ? 0 : SIDEBAR_TOOLTIP_EXIT_GRACE_MS,
    );
  }, [clearTooltipHideTimer, clearTooltipShowTimer, reduceMotion]);
  const showTooltip = useCallback(
    (target: HTMLElement, text: string, key: string) => {
      if (mobile || !collapsed || typeof window === "undefined") return;
      clearTooltipShowTimer();
      clearTooltipHideTimer();
      const rect = target.getBoundingClientRect();
      const targetCenter = rect.left + rect.width / 2;
      const placement: SidebarTooltipPlacement =
        targetCenter <= window.innerWidth / 2 ? "right" : "left";
      const nextTooltip: SidebarTooltipState = {
        key,
        text,
        top: rect.top + rect.height / 2,
        left:
          placement === "right"
            ? rect.right + SIDEBAR_TOOLTIP_GAP
            : rect.left - SIDEBAR_TOOLTIP_GAP,
        placement,
      };
      /*
       * Если tooltip уже открыт, не закрываем и не запускаем задержку заново.
       * Один и тот же блок просто переезжает к следующей кнопке.
       */
      if (tooltipState) {
        setTooltipState(nextTooltip);
        return;
      }
      tooltipShowTimerRef.current = window.setTimeout(
        () => {
          tooltipShowTimerRef.current = null;
          setTooltipState(nextTooltip);
        },
        reduceMotion ? 0 : SIDEBAR_TOOLTIP_DELAY_MS,
      );
    },
    [
      clearTooltipHideTimer,
      clearTooltipShowTimer,
      collapsed,
      mobile,
      reduceMotion,
      tooltipState,
    ],
  );
  useEffect(() => {
    return () => {
      clearTooltipShowTimer();
      clearTooltipHideTimer();
    };
  }, [clearTooltipHideTimer, clearTooltipShowTimer]);
  useEffect(() => {
    if (!collapsed || mobile) {
      dismissTooltipNow();
    }
  }, [collapsed, dismissTooltipNow, mobile]);
  useEffect(() => {
    if (!tooltipState || typeof window === "undefined") return undefined;
    const dismissTooltip = () => dismissTooltipNow();
    window.addEventListener("resize", dismissTooltip);
    window.addEventListener("scroll", dismissTooltip, true);
    return () => {
      window.removeEventListener("resize", dismissTooltip);
      window.removeEventListener("scroll", dismissTooltip, true);
    };
  }, [dismissTooltipNow, tooltipState]);
  const selectItem = useCallback(
    (item: GlobalSidebarItem<TId>) => {
      if (item.disabled) return;
      dismissTooltipNow();
      item.onClick?.();
      onItemSelect?.(item);
      if (mobile && closeMobileOnSelect) {
        onRequestCloseMobile();
      }
    },
    [
      closeMobileOnSelect,
      dismissTooltipNow,
      mobile,
      onItemSelect,
      onRequestCloseMobile,
    ],
  );
  const renderItem = (item: GlobalSidebarItem<TId>) => {
    if (item.hidden) return null;
    const isActive = item.active ?? activeId === item.id;
    const tone = item.tone ?? "default";
    const tooltipText = item.tooltip?.trim() || item.label;
    const className = joinClassNames(
      "nl-motion-sidebar__item",
      `nl-motion-sidebar__item--${tone}`,
      isActive && "is-active",
      item.className,
    );
    const itemContent = (
      <>
        {isActive ? (
          <span className="nl-motion-sidebar__active-indicator" />
        ) : null}
        <span className="nl-motion-sidebar__item-icon" aria-hidden="true">
          {item.icon}
        </span>
        <AnimatedCopy
          visible={showCopy}
          className="nl-motion-sidebar__item-label"
        >
          {item.label}
        </AnimatedCopy>
        {item.badge !== undefined && item.badge !== null ? (
          <motion.span
            className="nl-motion-sidebar__item-badge"
            aria-hidden={!showCopy}
            initial={false}
            animate={
              showCopy ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.9 }
            }
            transition={reduceMotion ? { duration: 0 } : FADE_TRANSITION}
          >
            {item.badge}
          </motion.span>
        ) : null}
      </>
    );
    return (
      <li
        key={item.id}
        className="nl-motion-sidebar__menu-item"
        onMouseEnter={(event) =>
          showTooltip(event.currentTarget, tooltipText, `item:${item.id}`)
        }
        onMouseLeave={scheduleHideTooltip}
        onFocusCapture={(event) =>
          showTooltip(event.currentTarget, tooltipText, `item:${item.id}`)
        }
        onBlurCapture={scheduleHideTooltip}
      >
        {item.href ? (
          <motion.a
            href={item.href}
            target={item.target}
            rel={item.rel}
            aria-label={!showCopy ? item.label : undefined}
            aria-current={isActive ? "page" : undefined}
            aria-disabled={item.disabled || undefined}
            tabIndex={item.disabled ? -1 : undefined}
            className={className}
            data-tour-step={item.dataTourStep}
            onClick={(event: ReactMouseEvent<HTMLAnchorElement>) => {
              if (item.disabled) {
                event.preventDefault();
                return;
              }
              if (
                event.defaultPrevented ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey ||
                event.button !== 0 ||
                (item.target && item.target !== "_self")
              )
                return;
              if (item.onClick) event.preventDefault();
              selectItem(item);
            }}
          >
            {itemContent}
          </motion.a>
        ) : (
          <motion.button
            type="button"
            disabled={item.disabled}
            aria-label={!showCopy ? item.label : undefined}
            aria-current={isActive ? "page" : undefined}
            className={className}
            data-tour-step={item.dataTourStep}
            onClick={() => selectItem(item)}
          >
            {itemContent}
          </motion.button>
        )}
      </li>
    );
  };
  const visibleGroups = groups.filter(
    (group) => !group.hidden && group.items.some((item) => !item.hidden),
  );
  const visibleFooterItems = footerItems.filter((item) => !item.hidden);
  return (
    <div className="nl-motion-sidebar__panel-inner">
      <header className="nl-motion-sidebar__header">
        {headerContent ? (
          <div className="nl-motion-sidebar__custom-header">
            {headerContent}
          </div>
        ) : title || headerIcon ? (
          <motion.div
            className="nl-motion-sidebar__brand"
            transition={reduceMotion ? { duration: 0 } : SOFT_SPRING}
          >
            {headerIcon ? (
              <span
                className="nl-motion-sidebar__brand-icon"
                aria-hidden="true"
              >
                {headerIcon}
              </span>
            ) : null}
            <AnimatedCopy
              visible={showCopy}
              className="nl-motion-sidebar__brand-copy"
            >
              {title ? (
                <strong className="nl-motion-sidebar__brand-title">
                  {title}
                </strong>
              ) : null}
              {subtitle ? (
                <small className="nl-motion-sidebar__brand-subtitle">
                  {subtitle}
                </small>
              ) : null}
            </AnimatedCopy>
          </motion.div>
        ) : null}
        {!mobile && showCollapseButton ? (
          <motion.button
            type="button"
            className="nl-motion-sidebar__collapse"
            aria-label={collapsed ? "Развернуть сайдбар" : "Свернуть сайдбар"}
            aria-expanded={!collapsed}
            onMouseEnter={(event) =>
              showTooltip(event.currentTarget, "Развернуть сайдбар", "collapse")
            }
            onMouseLeave={scheduleHideTooltip}
            onFocus={(event) =>
              showTooltip(event.currentTarget, "Развернуть сайдбар", "collapse")
            }
            onBlur={scheduleHideTooltip}
            onClick={() => {
              dismissTooltipNow();
              onToggleCollapsed();
            }}
            whileHover={reduceMotion ? {} : { y: -1 }}
            whileTap={reduceMotion ? {} : { scale: 0.975 }}
          >
            <span className="nl-motion-sidebar__item-icon" aria-hidden="true">
              <motion.span
                className="nl-motion-sidebar__collapse-arrow"
                initial={false}
                animate={{ rotate: collapsed ? 180 : 0 }}
                transition={reduceMotion ? { duration: 0 } : SOFT_SPRING}
              >
                <RiArrowLeftSLine />
              </motion.span>
            </span>
            <AnimatedCopy
              visible={showCopy}
              className="nl-motion-sidebar__item-label"
            >
              Свернуть
            </AnimatedCopy>
          </motion.button>
        ) : null}
        {mobile && (
          <motion.button
            type="button"
            className="nl-motion-sidebar__mobile-close"
            aria-label="Закрыть меню"
            onClick={onRequestCloseMobile}
            whileTap={reduceMotion ? {} : { scale: 0.95 }}
          >
            <RiCloseLine />
          </motion.button>
        )}
      </header>
      <nav className="nl-motion-sidebar__content" aria-label="Навигация">
        {visibleGroups.map((group, groupIndex) => {
          const visibleItems = group.items.filter((item) => !item.hidden);
          return (
            <motion.section
              key={group.id ?? `${group.label ?? "group"}-${groupIndex}`}
              className={joinClassNames(
                "nl-motion-sidebar__group",
                (group.separatorBefore || groupIndex > 0) &&
                  "nl-motion-sidebar__group--separated",
                group.className,
              )}
              transition={reduceMotion ? { duration: 0 } : SOFT_SPRING}
            >
              {group.label ? (
                <motion.h3
                  className="nl-motion-sidebar__group-label"
                  aria-hidden={!showCopy}
                  initial={false}
                  animate={
                    showCopy ? { opacity: 1, x: 0 } : { opacity: 0, x: -7 }
                  }
                  transition={reduceMotion ? { duration: 0 } : FADE_TRANSITION}
                >
                  {group.label}
                </motion.h3>
              ) : null}
              <ul className="nl-motion-sidebar__menu">
                {visibleItems.map((item) => renderItem(item))}
              </ul>
            </motion.section>
          );
        })}
      </nav>
      {visibleFooterItems.length > 0 || footerContent ? (
        <footer className="nl-motion-sidebar__footer">
          {visibleFooterItems.length > 0 ? (
            <ul className="nl-motion-sidebar__menu">
              {visibleFooterItems.map((item) => renderItem(item))}
            </ul>
          ) : null}
          {footerContent ? (
            <div className="nl-motion-sidebar__custom-footer">
              {footerContent}
            </div>
          ) : null}
        </footer>
      ) : null}
      {!mobile && collapsed && typeof document !== "undefined"
        ? createPortal(
            <AnimatePresence initial={false}>
              {tooltipState ? (
                <motion.div
                  className={joinClassNames(
                    "nl-motion-sidebar-tooltip-anchor",
                    `nl-motion-sidebar-tooltip-anchor--${tooltipState.placement}`,
                  )}
                  initial={
                    reduceMotion
                      ? false
                      : {
                          opacity: 0,
                          top: tooltipState.top,
                          left: tooltipState.left,
                        }
                  }
                  animate={{
                    opacity: 1,
                    top: tooltipState.top,
                    left: tooltipState.left,
                  }}
                  exit={{ opacity: 0 }}
                  transition={
                    reduceMotion
                      ? { duration: 0 }
                      : {
                          opacity: {
                            duration: 0.1,
                            ease: [0.22, 1, 0.36, 1],
                          },
                          top: SIDEBAR_TOOLTIP_FOLLOW_SPRING,
                          left: SIDEBAR_TOOLTIP_FOLLOW_SPRING,
                        }
                  }
                >
                  <motion.div
                    layout
                    role="tooltip"
                    className="nl-motion-sidebar-tooltip"
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { layout: SIDEBAR_TOOLTIP_LAYOUT_SPRING }
                    }
                  >
                    <AnimatePresence initial={false} mode="popLayout">
                      <motion.span
                        key={tooltipState.key}
                        className="nl-motion-sidebar-tooltip__text"
                        initial={reduceMotion ? false : { opacity: 0, y: 3 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={
                          reduceMotion ? { opacity: 0 } : { opacity: 0, y: -3 }
                        }
                        transition={
                          reduceMotion
                            ? { duration: 0 }
                            : {
                                duration: 0.1,
                                ease: [0.22, 1, 0.36, 1],
                              }
                        }
                      >
                        {tooltipState.text}
                      </motion.span>
                    </AnimatePresence>
                  </motion.div>
                  <span
                    className="nl-motion-sidebar-tooltip__arrow"
                    aria-hidden="true"
                  />
                </motion.div>
              ) : null}
            </AnimatePresence>,
            document.body,
          )
        : null}
    </div>
  );
};
/**
 * Глобальный сайдбар Northern Lights, построенный напрямую на Motion.
 *
 * Установка:
 *   npm install motion
 *
 * Компонент не зависит от shadcn, Radix Sidebar или react-router-dom.
 * Для SPA-навигации передавайте onClick={() => navigate(...)} в пункт меню.
 */
export function GlobalSidebar<TId extends string = string>({
  title,
  subtitle,
  headerIcon,
  headerContent,
  groups,
  activeId,
  onItemSelect,
  footerItems = [],
  footerContent,
  children,
  className,
  sidebarClassName,
  contentClassName,
  style,
  collapsed: controlledCollapsed,
  defaultCollapsed = false,
  onCollapsedChange,
  collapsedStorageKey = "northern-lights:sidebar:collapsed",
  mobileOpen: controlledMobileOpen,
  defaultMobileOpen = false,
  onMobileOpenChange,
  expandedWidth = 250,
  collapsedWidth = 72,
  mobileWidth = 286,
  topOffset = 0,
  bottomOffset = 0,
  side = "left",
  showCollapseButton = false,
  showRail = true,
  showMobileTrigger = true,
  closeMobileOnSelect = true,
  mobileTitle,
  sidebarAriaLabel,
}: GlobalSidebarProps<TId>) {
  const reduceMotion = useReducedMotion();
  const isMobile = useMediaQuery("(max-width: 760px)");
  const [internalCollapsed, setInternalCollapsed] = useState(() =>
    readStoredCollapsed(collapsedStorageKey, defaultCollapsed),
  );
  const [internalMobileOpen, setInternalMobileOpen] =
    useState(defaultMobileOpen);
  const collapsed = controlledCollapsed ?? internalCollapsed;
  const mobileOpen = controlledMobileOpen ?? internalMobileOpen;
  const setCollapsed = useCallback(
    (nextCollapsed: boolean) => {
      if (controlledCollapsed === undefined) {
        setInternalCollapsed(nextCollapsed);
      }
      writeStoredCollapsed(collapsedStorageKey, nextCollapsed);
      onCollapsedChange?.(nextCollapsed);
    },
    [collapsedStorageKey, controlledCollapsed, onCollapsedChange],
  );
  const setMobileOpen = useCallback(
    (nextOpen: boolean) => {
      if (controlledMobileOpen === undefined) {
        setInternalMobileOpen(nextOpen);
      }
      onMobileOpenChange?.(nextOpen);
    },
    [controlledMobileOpen, onMobileOpenChange],
  );
  useEffect(() => {
    if (!isMobile && mobileOpen) {
      setMobileOpen(false);
    }
  }, [isMobile, mobileOpen, setMobileOpen]);
  useEffect(() => {
    if (!isMobile || !mobileOpen || typeof document === "undefined") {
      return undefined;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const previousFocus =
      document.activeElement instanceof HTMLElement &&
      document.activeElement !== document.body
        ? document.activeElement
        : document.querySelector<HTMLElement>(".nl-mobile-menu");
    const frame = window.requestAnimationFrame(() => {
      document
        .querySelector<HTMLElement>(
          "#nl-sidebar .nl-motion-sidebar__mobile-close",
        )
        ?.focus();
    });
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMobileOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const panel = document.getElementById("nl-sidebar");
      if (!panel) return;
      const items = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'button:not(:disabled), a[href]:not([tabindex="-1"]), [tabindex="0"]',
        ),
      );
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) {
        event.preventDefault();
        panel.focus();
        return;
      }
      if (
        !panel.contains(document.activeElement) ||
        (event.shiftKey && document.activeElement === first) ||
        (!event.shiftKey && document.activeElement === last)
      ) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [isMobile, mobileOpen, setMobileOpen]);
  const rootStyle = useMemo<SidebarCssProperties>(
    () => ({
      ...style,
      "--nl-sidebar-expanded-width": `${expandedWidth}px`,
      "--nl-sidebar-collapsed-width": `${collapsedWidth}px`,
      "--nl-sidebar-mobile-width": `${mobileWidth}px`,
      "--nl-sidebar-top-offset": toCssSize(topOffset),
      "--nl-sidebar-bottom-offset": toCssSize(bottomOffset),
    }),
    [
      bottomOffset,
      collapsedWidth,
      expandedWidth,
      mobileWidth,
      style,
      topOffset,
    ],
  );
  const resolvedMobileTitle = mobileTitle ?? title ?? "Меню";
  const desktopWidth = collapsed ? collapsedWidth : expandedWidth;
  const panelProps: Omit<SidebarPanelProps<TId>, "mobile" | "collapsed"> = {
    title,
    subtitle,
    headerIcon,
    headerContent,
    groups,
    activeId,
    onItemSelect,
    footerItems,
    footerContent,
    closeMobileOnSelect,
    onRequestCloseMobile: () => setMobileOpen(false),
    onToggleCollapsed: () => setCollapsed(!collapsed),
    showCollapseButton,
  };
  const mobileLayer =
    isMobile && typeof document !== "undefined"
      ? createPortal(
          <AnimatePresence initial={false}>
            {mobileOpen ? (
              <motion.div
                key="mobile-layer"
                className="nl-motion-sidebar__mobile-layer"
                style={
                  {
                    "--nl-sidebar-mobile-width": `${mobileWidth}px`,
                  } as SidebarCssProperties
                }
                initial={reduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={
                  reduceMotion ? { duration: 0 } : MOBILE_FADE_TRANSITION
                }
              >
                <button
                  type="button"
                  className="nl-motion-sidebar__backdrop"
                  aria-label="Закрыть боковое меню"
                  onClick={() => setMobileOpen(false)}
                />
                <aside
                  id="nl-sidebar"
                  tabIndex={-1}
                  role="dialog"
                  aria-modal="true"
                  aria-label={sidebarAriaLabel ?? title ?? "Основная навигация"}
                  className={joinClassNames(
                    "nl-motion-sidebar",
                    "nl-motion-sidebar--mobile",
                    `nl-motion-sidebar--${side}`,
                    sidebarClassName,
                  )}
                >
                  <SidebarPanel {...panelProps} mobile collapsed={false} />
                </aside>
              </motion.div>
            ) : null}
          </AnimatePresence>,
          document.body,
        )
      : null;
  return (
    <MotionConfig reducedMotion="user">
      <div
        className={joinClassNames("nl-motion-sidebar-layout", className)}
        style={rootStyle}
        data-sidebar-collapsed={collapsed ? "true" : "false"}
        data-sidebar-side={side}
      >
        {!isMobile ? (
          <motion.aside
            id="nl-sidebar"
            aria-label={sidebarAriaLabel ?? title ?? "Основная навигация"}
            className={joinClassNames(
              "nl-motion-sidebar",
              "nl-motion-sidebar--desktop",
              `nl-motion-sidebar--${side}`,
              sidebarClassName,
            )}
            initial={false}
            // Анимируется только оболочка. Внутренние иконки не участвуют
            // в layout/FLIP-анимации и сохраняют постоянную левую координату.
            animate={{ width: desktopWidth }}
            transition={
              reduceMotion ? { duration: 0 } : SIDEBAR_WIDTH_TRANSITION
            }
          >
            <SidebarPanel
              {...panelProps}
              mobile={false}
              collapsed={collapsed}
            />
            {showRail ? (
              <motion.button
                type="button"
                className="nl-motion-sidebar__rail"
                title={collapsed ? "Развернуть сайдбар" : "Свернуть сайдбар"}
                aria-label={
                  collapsed ? "Развернуть сайдбар" : "Свернуть сайдбар"
                }
                aria-expanded={!collapsed}
                onClick={() => setCollapsed(!collapsed)}
              />
            ) : null}
          </motion.aside>
        ) : null}
        <div
          inert={isMobile && mobileOpen}
          className={joinClassNames(
            "nl-motion-sidebar__inset",
            contentClassName,
          )}
        >
          {isMobile && showMobileTrigger ? (
            <div className="nl-motion-sidebar__mobile-bar">
              <motion.button
                type="button"
                className="nl-motion-sidebar__mobile-trigger"
                aria-label={mobileOpen ? "Закрыть меню" : "Открыть меню"}
                aria-expanded={mobileOpen}
                onClick={() => setMobileOpen(!mobileOpen)}
                whileHover={reduceMotion ? {} : { y: -1, scale: 1.02 }}
                whileTap={reduceMotion ? {} : { scale: 0.95 }}
              >
                <AnimatePresence initial={false} mode="wait">
                  <motion.span
                    key={mobileOpen ? "close" : "menu"}
                    initial={
                      reduceMotion
                        ? false
                        : { opacity: 0, rotate: -24, scale: 0.75 }
                    }
                    animate={{ opacity: 1, rotate: 0, scale: 1 }}
                    exit={{ opacity: 0, rotate: 24, scale: 0.75 }}
                    transition={
                      reduceMotion ? { duration: 0 } : FADE_TRANSITION
                    }
                  >
                    {mobileOpen ? <RiCloseLine /> : <RiMenuLine />}
                  </motion.span>
                </AnimatePresence>
              </motion.button>
              <span className="nl-motion-sidebar__mobile-title">
                {resolvedMobileTitle}
              </span>
            </div>
          ) : null}
          {children}
        </div>
        {mobileLayer}
      </div>
    </MotionConfig>
  );
}
export default GlobalSidebar;
