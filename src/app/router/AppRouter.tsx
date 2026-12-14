import { Navigate, Outlet, Route, Routes } from "react-router";
import AuthLayout from "../../layouts/AuthLayout";
import MainLayout from "../../layouts/MainLayout";
import ModulePlaceholder from "../../layouts/components/ModulePlaceholder";
import { navigation } from "../../layouts/config/navigation";
import LoginPage from "../../modules/auth/pages/LoginPage";
import RegisterPage from "../../modules/auth/pages/RegisterPage";
import ResetPasswordPage from "../../modules/auth/pages/ResetPasswordPage";
import SpecialtiesPage from "../../modules/specialties/pages/SpecialtiesPage";
import GroupsPage from "../../modules/groups/pages/GroupsPage";
import UsersPage from "../../modules/users/pages/UsersPage";
import StudentsPage from "../../modules/students/pages/StudentsPage";
import MyStudentPage from "../../modules/students/pages/MyStudentPage";
import PsychologistsPage from "../../modules/psychologists/pages/PsychologistsPage";
import PsychologistDirectoryPage from "../../modules/psychologists/pages/PsychologistDirectoryPage";
import MyPsychologistPage from "../../modules/psychologists/pages/MyPsychologistPage";
import CategoriesPage from "../../modules/categories/pages/CategoriesPage";
import TicketsPage from "../../modules/tickets/pages/TicketsPage";
import TicketAssignmentsPage from "../../modules/tickets/pages/TicketAssignmentsPage";
import DashboardPage from "../../modules/dashboard/pages/DashboardPage";
import { useAuth } from "../../modules/auth/context/auth.context";
import type { UserRole } from "../../modules/auth/types/auth.types";
import AnonymousPage from "../../modules/anonymous/pages/AnonymousPage";
import AppointmentsPage from "../../modules/appointments/pages/AppointmentsPage";
import AnalyticsPage from "../../modules/analytics/pages/AnalyticsPage";
import AuditPage from "../../modules/audit/pages/AuditPage";
import SettingsPage from "../../modules/settings/pages/SettingsPage";
import SecurityRecoveryPage from "../../modules/settings/pages/SecurityRecoveryPage";
function GuestOnly() {
  const { user } = useAuth();
  return user ? <Navigate to="/dashboard" replace /> : <Outlet />;
}
function Protected() {
  const { user } = useAuth();
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
function RoleGuard({ roles }: {
  roles: readonly UserRole[];
}) {
  const { user } = useAuth();
  return user && roles.includes(user.role) ? <Outlet /> : <Navigate to="/dashboard" replace />;
}
const pages = {
  "/specialties": <SpecialtiesPage />,
  "/groups": <GroupsPage />,
  "/users": <UsersPage />,
  "/students": <StudentsPage />,
  "/psychologists/manage": <PsychologistsPage />,
  "/psychologists": <PsychologistDirectoryPage />,
  "/categories": <CategoriesPage />,
  "/tickets/mine": <TicketsPage key="mine" view="mine" />,
  "/tickets/queue": <TicketsPage key="queue" view="queue" />,
  "/tickets/assigned": <TicketsPage key="assigned" view="assigned" />,
  "/tickets/admin": <TicketsPage key="admin" view="admin" />,
  "/tickets/history": <TicketAssignmentsPage />,
  "/appointments/mine": <AppointmentsPage key="mine" view="mine" />,
  "/appointments/schedule": <AppointmentsPage key="schedule" view="schedule" />,
  "/appointments/admin": <AppointmentsPage key="admin" view="admin" />,
  "/analytics": <AnalyticsPage key="admin" view="admin" />,
  "/analytics/psychologist": <AnalyticsPage key="psychologist" view="psychologist" />,
  "/audit": <AuditPage />,
  "/settings": <SettingsPage />,
};
export default function AppRouter() {
  return (<Routes>
    <Route path="/anonymous" element={<AnonymousPage />} />
    <Route element={<AuthLayout />}>
      <Route path="/security/recovery" element={<SecurityRecoveryPage />} />
    </Route>
    <Route element={<GuestOnly />}>
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Route>
    </Route>
    <Route element={<Protected />}>
      <Route element={<MainLayout />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route element={<RoleGuard roles={["STUDENT"]} />}>
          <Route path="/students/me" element={<MyStudentPage />} />
        </Route>
        <Route element={<RoleGuard roles={["PSYCHOLOGIST"]} />}>
          <Route path="/psychologists/me" element={<MyPsychologistPage />} />
        </Route>
        {navigation.filter(item => item.path !== "/dashboard").map(item => (<Route key={item.path} element={<RoleGuard roles={item.roles} />}>
          <Route
            path={item.path}
            element={pages[item.path as keyof typeof pages] ?? <ModulePlaceholder item={item} />}
          />
        </Route>))}
      </Route>
    </Route>
    <Route path="*" element={<Navigate to="/dashboard" replace />} />
  </Routes>);
}
