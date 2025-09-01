export interface LoginConfig {
  username: string;
  password: string;
  loginUrl: string;
  usernameSelector: string;
  passwordSelector: string;
  submitSelector: string;
}

export const loginConfigs: Record<string, LoginConfig> = {
  claimCenter: {
    username: process.env.CC_USERNAME || "su",
    password: process.env.CC_PASSWORD || "gw",
    loginUrl: "https://cc-qa2-gwcpdev.fmne.beta1-needle.guidewire.net/ClaimCenter.do",
    usernameSelector: 'input[name="Login-LoginScreen-LoginDV-username"]',
    passwordSelector: 'input[name="Login-LoginScreen-LoginDV-password"]',
    submitSelector: 'div[role="button"][aria-label="Log In"]',
  },
  policyCenter: {
    username: process.env.PC_USERNAME || "su",
    password: process.env.PC_PASSWORD || "gw",
    loginUrl: "https://pc-qa2-gwcpdev.fmne.beta1-needle.guidewire.net/PolicyCenter.do",
    usernameSelector: 'input[name="Login-LoginScreen-LoginDV-username"]',
    passwordSelector: 'input[name="Login-LoginScreen-LoginDV-password"]',
    submitSelector: 'div[role="button"]:has-text("Log In")',
  },
  billingCenter: {
    username: process.env.BC_USERNAME || "su",
    password: process.env.BC_PASSWORD || "gw",
    loginUrl: "https://pc-qa2-gwcpdev.fmne.beta1-needle.guidewire.net/BillingCenter.do",
    usernameSelector: 'input[name="Login-LoginScreen-LoginDV-username"]',
    passwordSelector: 'input[name="Login-LoginScreen-LoginDV-password"]',
    submitSelector: 'div[role="button"][aria-label="Log In"]',
  },
};
