import { Avatar } from "../components/ui/common";
import { full } from "../lib/format";
import { useView } from "../lib/navigation";

type Student = { studentId: string; firstName: string; lastName: string };

export function StudentName({
  student,
  prefix = "",
  suffix = "",
}: {
  student: Student;
  prefix?: string;
  suffix?: string;
}) {
  const { can } = useView();
  const name = full(student);
  return (
    <span className="inline-flex min-w-0 items-center gap-2.5 text-left align-middle">
      <Avatar
        key={student.studentId}
        name={name}
        image={can("students.get") ? "/files/photo/" + student.studentId : null}
      />
      <span className="min-w-0 whitespace-normal wrap-anywhere">
        {prefix}
        {name}
        {suffix}
      </span>
    </span>
  );
}
