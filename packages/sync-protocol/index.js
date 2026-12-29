const groups = [
  ["startDate", "endDate"],
  ["savedPlaceId", "locationName", "lat", "lng"],
  ["dayDate", "position"],
  ["amount", "currency", "fxRate", "paidByMemberId", "splitMethod", "splits"],
];
const manual = new Set([
  "notes",
  "body",
  "note",
  "description",
  "baseCurrency",
  "costEstimate",
  "role",
  ...groups[3],
]);
exports.mergeFields = (base, clocks, fields) => {
  const expanded = new Set(fields);
  for (const group of groups)
    if (group.some((f) => expanded.has(f)))
      for (const f of group) expanded.add(f);
  const concurrent = [...expanded].filter((f) => clocks[f] > base);
  return {
    conflicts: concurrent.filter((f) => manual.has(f)),
    merged: concurrent.filter((f) => !manual.has(f)),
  };
};
