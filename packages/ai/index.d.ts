export const disclosure: string;
export type Settings = { enabled: boolean; ready: boolean; message: string };
export function settings(
  send: (
    path: string,
    data: object | undefined,
    method: string,
  ) => Promise<unknown>,
  action?: boolean | "check",
): Promise<Settings>;
