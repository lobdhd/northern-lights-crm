// One-time display only. Never store secrets in localStorage, URL, or query cache.
let codes: string[] | null = null;
export function setRecovery(value: string[]) { codes = [...value]; }
export function getRecovery() { return codes; }
export function clearRecovery() { codes = null; }
