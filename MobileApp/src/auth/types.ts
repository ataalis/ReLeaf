export type AuthUser = {
  userId: number;
  name: string;
  surname: string;
  email: string;
  profileImageUrl?: string | null;
};

export type LoginResponse = {
  token: string;
  user: AuthUser;
};

export type RegisterResponse = {
  userId: number;
  name: string;
  surname: string;
  email: string;
};
