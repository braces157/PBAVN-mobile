export async function requestPermission() { return false; }
export async function syncAlerts() {}
export const serialize = (work:()=>Promise<void>) => work();
