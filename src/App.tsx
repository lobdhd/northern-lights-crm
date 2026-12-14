import AppProviders from "./app/providers/AppProviders";
import AppRouter from "./app/router/AppRouter";
import { AuthProvider } from "./modules/auth/context/AuthProvider";
import AuthGate from "./modules/auth/components/AuthGate";
export default function App() {
  return (
    <AppProviders>
      <AuthProvider>
        <AuthGate>
          <AppRouter />
        </AuthGate>
      </AuthProvider>
    </AppProviders>
  );
}
