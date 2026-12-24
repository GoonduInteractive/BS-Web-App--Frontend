export type AuthUser = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  handle: string;
  avatar: string;
};

export type SignUpConsent = {
  termsAcceptedAt: string;
  marketingOptIn: boolean;
};

export type SignUpInput = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  referralCode?: string;
} & SignUpConsent;

export type SignInInput = {
  email: string;
  password: string;
};

export type AuthErrorReason =
  | "invalid-credentials"
  | "email-taken"
  | "unverified"
  | "invalid-code"
  | "network"
  | "unknown";
