export type GwApp = "BillingCenter" | "ClaimCenter" | "ContactManager" | "PolicyCenter" | "BillingCenterUAT" | "ClaimCenterUAT" | "ContactManagerUAT" | "PolicyCenterUAT";

export const environments: Record<GwApp, string> = {
  BillingCenter:  "https://bc-qa-gwcpdev.fmne.beta1-needle.guidewire.net",
  ClaimCenter:    "https://cc-qa-gwcpdev.fmne.beta1-needle.guidewire.net",
  ContactManager: "https://cm-qa-gwcpdev.fmne.beta1-needle.guidewire.net",
  PolicyCenter: "https://pc-qa-gwcpdev.fmne.beta1-needle.guidewire.net",
  BillingCenterUAT: "https://bc-uat-gwcppre.fmne.epsilon1-needle.guidewire.net",
  ClaimCenterUAT: "https://cc-uat-gwcppre.fmne.epsilon1-needle.guidewire.net",
  ContactManagerUAT: "https://cm-uat-gwcppre.fmne.epsilon1-needle.guidewire.net",
  PolicyCenterUAT: "https://pc-uat-gwcppre.fmne.epsilon1-needle.guidewire.net"
};

const ALIASES: Record<string, GwApp> = {
  bc: "BillingCenter",
  cc: "ClaimCenter",
  cm: "ContactManager",
  pc: "PolicyCenter",
  Billingcenter: "BillingCenter",
  Claimcenter: "ClaimCenter",
  Contactmanager: "ContactManager",
  Policycenter: "PolicyCenter",
  bcu: "BillingCenterUAT",
  ccu: "ClaimCenterUAT",
  cmu: "ContactManagerUAT",
  pcu: "PolicyCenterUAT",
  BillingCenterUAT: "BillingCenterUAT",
  ClaimCenterUAT: "ClaimCenterUAT",
  ContactManagerUAT: "ContactManagerUAT",
  PolicyCenterUAT: "PolicyCenterUAT"
};

const normalize = (s: string) => s.toLowerCase().replace(/[\s_-]/g, "");

function resolve(appOrAlias?: string): GwApp {
  const raw = appOrAlias ?? process.env.GW_APP ?? process.env.APP ?? process.env.ENV ?? "";
  const key = normalize(String(raw));
  const fromAlias = ALIASES[key];
  if (fromAlias) return fromAlias;
  if ((Object.keys(environments) as GwApp[]).includes(raw as GwApp)) return raw as GwApp;
  throw new Error(`Unknown app "${raw}". Use one of: ${Object.keys(environments).join(", ")} or aliases: bc, cc, cm, pc.`);
}

export function getBaseURL(appOrAlias?: string, opts?: { trailingSlash?: boolean }): string {
  const app = resolve(appOrAlias);
  let url = environments[app];
  const wantSlash = opts?.trailingSlash ?? false;
  if (wantSlash && !url.endsWith("/")) url += "/";
  if (!wantSlash && url.endsWith("/")) url = url.slice(0, -1);
  return url;
}
