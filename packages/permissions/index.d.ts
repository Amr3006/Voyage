export type Role = "viewer" | "editor" | "owner";
export type Action =
  | "expense.read"
  | "expense.write"
  | "trip.read"
  | "summary"
  | "members.list"
  | "planner.write"
  | "trip.update"
  | "members.manage"
  | "invitations.manage"
  | "trip.archive"
  | "trip.unarchive"
  | "trip.delete";
export function can(role: Role, action: Action): boolean;
