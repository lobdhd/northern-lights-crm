import { Link } from "react-router";
import { FiArrowLeft } from "react-icons/fi";
import type { NavigationItem } from "../config/navigation";
export default function ModulePlaceholder({ item }: { item: NavigationItem }) {
  const Icon = item.icon;
  return (
    <section className="nl-page">
      <div className="nl-page-title">
        <div>
          <h1>{item.label}</h1>
          <p>{item.description}</p>
        </div>
      </div>
      <div className="nl-panel nl-placeholder">
        <span className="nl-feature-icon">
          <Icon />
        </span>
        <h2>Раздел в разработке</h2>
        <p>
          Навигация уже подключена. Функционал появится на следующем этапе
          разработки.
        </p>
        <Link className="nl-back-link" to="/dashboard">
          <FiArrowLeft /> На главную
        </Link>
      </div>
    </section>
  );
}
