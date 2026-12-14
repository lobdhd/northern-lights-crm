import { useAuth } from "../../auth/context/auth.context";
import { useMyStudent } from "../hooks/useStudents";
import { PeopleHeading } from "../../../shared/ui/people/PeopleControls";
import { CatalogError } from "../../../shared/ui/catalog/CatalogControls";
import { apiError } from "../../../shared/api/http";
import StudentDetails from "../components/StudentDetails";
export default function MyStudentPage() {
  const { user } = useAuth();
  const q = useMyStudent(user?.id ?? "");
  return (
    <section className="nl-page cat-page">
      <PeopleHeading
        title="Мой учебный профиль"
        subtitle="Ваша группа и статус подтверждения"
      />
      {q.isPending && <p>Загрузка…</p>}
      {q.isError && (
        <CatalogError
          message={apiError(q.error).message}
          retry={() => void q.refetch()}
        />
      )}
      {q.data && (
        <div className="nl-panel people-profile">
          <StudentDetails student={q.data} />
          <p>Если данные неверны, обратитесь к администратору.</p>
        </div>
      )}
    </section>
  );
}
