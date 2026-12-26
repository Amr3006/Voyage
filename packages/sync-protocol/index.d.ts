export function mergeFields(
  base: number,
  clocks: Record<string, number>,
  fields: string[],
): { conflicts: string[]; merged: string[] };
