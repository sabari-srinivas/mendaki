import { supabase } from "./supabase";
import { Registration, RegistrationInput } from "./types";

/** Anonymous submit — routed through the SECURITY DEFINER function. */
export async function submitRegistration(
  input: RegistrationInput
): Promise<void> {
  const { error } = await supabase.rpc("submit_registration", {
    p_mentor_name: input.mentorName,
    p_table_group: input.tableGroup,
    p_session: input.session,
    p_students: input.students,
  });
  if (error) throw new Error(error.message);
}

interface RegRow {
  id: string;
  session: string | null;
  mentor_name: string;
  table_group: string;
  created_at: string;
  students: { id: string; name: string; school: string; email: string }[] | null;
}

/** Facilitator-only (RLS enforces auth) — fetch every registration + students. */
export async function fetchRegistrations(): Promise<Registration[]> {
  const { data, error } = await supabase
    .from("registrations")
    .select("id, session, mentor_name, table_group, created_at, students(id, name, school, email)")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data as RegRow[]).map((r) => ({
    id: r.id,
    session: r.session ?? "",
    mentorName: r.mentor_name,
    tableGroup: r.table_group,
    createdAt: r.created_at,
    students: r.students ?? [],
  }));
}

/** Facilitator-only — cascade deletes the registration's students too. */
export async function deleteRegistration(id: string): Promise<void> {
  const { error } = await supabase.from("registrations").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
