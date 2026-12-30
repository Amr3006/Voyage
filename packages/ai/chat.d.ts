export const hint: string, edits: string;
type Operation = {
  opId: string;
  command: string;
  rationale: string;
  args: { title?: string; dayDate?: string; startTime?: string };
};
export type Draft = {
  prompt: string;
  dates: string;
  pace: string;
  budgetLevel: string;
  mode: string;
  places: string[];
};
export const defaults: Draft,
  options: Record<"pace" | "budgetLevel" | "mode", string[]>,
  planHint: string;
export type State = {
  places?: { id: string; name: string }[];
  id?: string;
  ready: boolean;
  paused: string;
  busy: boolean;
  notice: string;
  partial: string;
  cursor?: string;
  threads: { id: string; updatedAt: string }[];
  messages: {
    id: string;
    role: string;
    proposalId?: string;
    content: { type: string; text?: string; label?: string; id?: string }[];
  }[];
  selected: string[];
  proposal?: {
    id: string;
    status: string;
    expiresAt: string;
    operations: Operation[];
  };
};
export const initial: State;
type Task = () => Promise<boolean>;
export function client(
  trip: string,
  transport: (path: string, options: RequestInit) => Promise<Response>,
  uuid: () => string,
  publish: (s: State) => void,
  changed: () => void,
): {
  close(): void;
  open(id?: string): Promise<boolean>;
  older: Task;
  newChat: Task;
  clear: Task;
  plan: Task;
  generate(draft: Draft): Promise<boolean>;
  review(id: string): Promise<boolean>;
  toggle(id: string): void;
  send(content: string): Promise<boolean>;
  decide(reject: boolean): Promise<boolean>;
};
