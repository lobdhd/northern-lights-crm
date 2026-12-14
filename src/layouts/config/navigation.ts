import {
  FiGrid,
  FiMessageSquare,
  FiInbox,
  FiCalendar,
  FiUsers,
  FiUser,
  FiBookOpen,
  FiLayers,
  FiTag,
  FiBarChart2,
  FiShield,
  FiSettings,
  FiClock,
  FiClipboard,
} from "react-icons/fi";
import type { IconType } from "react-icons";
import type { UserRole } from "../../modules/auth/types/auth.types";
export interface NavigationItem {
  path: string;
  label: string;
  description: string;
  icon: IconType;
  roles: readonly UserRole[];
  section: string;
}
const all = ["STUDENT", "PSYCHOLOGIST", "ADMIN"] as const;
const staff = ["PSYCHOLOGIST"] as const;
const admin = ["ADMIN"] as const;
export const roleLabels: Record<UserRole, string> = {
  STUDENT: "Студент",
  PSYCHOLOGIST: "Психолог",
  ADMIN: "Администратор",
};
export const navigation: NavigationItem[] = [
  {
    path: "/dashboard",
    label: "Главная",
    description: "Обзор личного кабинета",
    icon: FiGrid,
    roles: all,
    section: "Обзор",
  },
  {
    path: "/tickets/queue",
    label: "Общая очередь",
    description: "Доступные обращения для принятия в работу",
    icon: FiInbox,
    roles: staff,
    section: "Рабочее пространство",
  },
  {
    path: "/tickets/assigned",
    label: "В работе",
    description: "Обращения, назначенные вам",
    icon: FiClipboard,
    roles: staff,
    section: "Рабочее пространство",
  },
  {
    path: "/tickets/history",
    label: "История работы",
    description: "История ваших назначений",
    icon: FiClock,
    roles: staff,
    section: "Рабочее пространство",
  },
  {
    path: "/appointments/schedule",
    label: "Моё расписание",
    description: "Управление временем консультаций",
    icon: FiCalendar,
    roles: staff,
    section: "Рабочее пространство",
  },
  {
    path: "/tickets/admin",
    label: "Обращения",
    description: "Управление очередью без доступа к содержанию обращений",
    icon: FiInbox,
    roles: admin,
    section: "Управление",
  },
  {
    path: "/users",
    label: "Пользователи",
    description: "Управление учётными записями",
    icon: FiUsers,
    roles: admin,
    section: "Управление",
  },
  {
    path: "/students",
    label: "Студенты",
    description: "Профили и принадлежность к учебным группам",
    icon: FiUser,
    roles: admin,
    section: "Управление",
  },
  {
    path: "/psychologists/manage",
    label: "Психологи",
    description: "Управление профилями специалистов",
    icon: FiUsers,
    roles: admin,
    section: "Управление",
  },
  {
    path: "/specialties",
    label: "Специальности",
    description: "Справочник специальностей колледжа",
    icon: FiBookOpen,
    roles: admin,
    section: "Управление",
  },
  {
    path: "/groups",
    label: "Учебные группы",
    description: "Управление учебными группами",
    icon: FiLayers,
    roles: admin,
    section: "Управление",
  },
  {
    path: "/categories",
    label: "Категории",
    description: "Справочник категорий обращений",
    icon: FiTag,
    roles: admin,
    section: "Управление",
  },
  {
    path: "/appointments/admin",
    label: "Расписание",
    description: "Управление расписанием консультаций",
    icon: FiCalendar,
    roles: admin,
    section: "Управление",
  },
  {
    path: "/tickets/mine",
    label: "Мои обращения",
    description: "Личные обращения за поддержкой и переписка",
    icon: FiMessageSquare,
    roles: all,
    section: "Личное",
  },
  {
    path: "/appointments/mine",
    label: "Консультации",
    description: "Запись на консультацию и ваши записи",
    icon: FiCalendar,
    roles: all,
    section: "Личное",
  },
  {
    path: "/psychologists",
    label: "Специалисты",
    description: "Психологи, доступные для консультаций",
    icon: FiUsers,
    roles: all,
    section: "Личное",
  },
  {
    path: "/analytics",
    label: "Аналитика",
    description: "Статистика работы платформы",
    icon: FiBarChart2,
    roles: admin,
    section: "Система",
  },
  {
    path: "/analytics/psychologist",
    label: "Моя статистика",
    description: "Личная нагрузка и результаты работы",
    icon: FiBarChart2,
    roles: staff,
    section: "Система",
  },
  {
    path: "/audit",
    label: "Журнал действий",
    description: "Аудит административных операций",
    icon: FiShield,
    roles: admin,
    section: "Система",
  },
  {
    path: "/settings",
    label: "Настройки",
    description: "Профиль и безопасность аккаунта",
    icon: FiSettings,
    roles: all,
    section: "Система",
  },
];
export function navigationFor(role: UserRole) {
  return navigation.filter((item) => item.roles.includes(role));
}
