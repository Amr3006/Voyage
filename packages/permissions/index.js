const reads = new Set(["expense.read", "trip.read", "summary", "members.list"]);
const ownerActions = new Set([
  "members.manage",
  "invitations.manage",
  "trip.archive",
  "trip.unarchive",
  "trip.delete",
]);

exports.can = (role, action) => {
  if (!["owner", "editor", "viewer"].includes(role)) return false;
  if (reads.has(action)) return true;
  if (
    action === "expense.write" ||
    action === "planner.write" ||
    action === "trip.update"
  )
    return role !== "viewer";
  return role === "owner" && ownerActions.has(action);
};
