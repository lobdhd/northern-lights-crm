import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router";
import RecoveryCodes from "../../auth/components/RecoveryCodes";
import { getRecovery, clearRecovery } from "../store/recovery";
export default function SecurityRecoveryPage() {
  const navigate = useNavigate();
  const [codes] = useState(getRecovery);
  // Remove the global reference once captured. StrictMode runs effects twice,
  // but the mounted component retains its state.
  useEffect(() => { clearRecovery(); }, []);
  if (!codes?.length)
    return <Navigate to="/login" replace />;
  return (<RecoveryCodes
    codes={codes}
    title="Сохраните коды восстановления"
    description="Сервер завершил прежние сессии. Сохраните новые коды перед повторным входом."
    onContinue={() => {
      clearRecovery();
      navigate("/login", { replace: true });
    }}
  />);
}
