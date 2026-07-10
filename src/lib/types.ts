export interface Student {
  id: string;
  name: string;
  school: string;
  email: string;
}

export interface Registration {
  id: string;
  session: string;
  mentorName: string;
  tableGroup: string;
  students: Student[];
  createdAt: string; // ISO timestamp
}

/** What the registration form submits (ids/timestamps are assigned by the DB). */
export interface RegistrationInput {
  session: string;
  mentorName: string;
  tableGroup: string;
  students: { name: string; school: string; email: string }[];
}
