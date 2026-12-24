export type Registration = {
  firstName: string;
  lastName: string;
  whatsapp: string;
  email: string;
  locale: string;
  page: string;
};

export type RegistrationResult = {
  ok: true;
  duplicate: boolean;
  read: boolean;
};
