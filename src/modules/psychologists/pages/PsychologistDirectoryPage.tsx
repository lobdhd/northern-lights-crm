import { Link } from "react-router";
import { useAuth } from "../../auth/context/auth.context";
import {
  PeopleHeading,
  PeopleToolbar,
  PeopleResults,
  PersonCell,
} from "../../../shared/ui/people/PeopleControls";
import { useAvailablePsychologists } from "../hooks/usePsychologists";
export default function PsychologistDirectoryPage() {
  const { user } = useAuth();
  const { params, change, query } = useAvailablePsychologists(user?.id ?? "");
  return (
    <section className="nl-page cat-page">
      <PeopleHeading
        title="Специалисты"
        subtitle="Психологи, доступные для записи на консультацию."
      >
        {user?.role === "PSYCHOLOGIST" && (
          <Link className="cat-secondary" to="/psychologists/me">
            Мой рабочий профиль
          </Link>
        )}
        {user?.role === "STUDENT" && (
          <Link className="cat-secondary" to="/students/me">
            Мой учебный профиль
          </Link>
        )}
      </PeopleHeading>
      <section className="nl-panel cat-panel">
        <PeopleToolbar
          params={params}
          change={change}
          busy={query.isFetching}
          refresh={() => void query.refetch()}
        />
        <PeopleResults query={query} change={change}>
          {(items) => (
            <div className="people-result-grid">
              {items.map((p) => (
                <article key={p.userId} className="nl-panel people-profile">
                  <PersonCell
                    person={p.user}
                    secondary={p.jobTitle || "Психолог"}
                  />
                  <p>{p.bio || "Описание пока не заполнено"}</p>
                  {p.office && <p>Кабинет: {p.office}</p>}
                  <span className="cat-available">Доступен для записи</span>
                </article>
              ))}
            </div>
          )}
        </PeopleResults>
      </section>
    </section>
  );
}
