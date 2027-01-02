import { apiRequest } from "@/api/client";
import { LoginResponse, RegisterResponse } from "@/auth/types";

export function loginRequest(email: string, password: string): Promise<LoginResponse> {
  return apiRequest<LoginResponse>("/api/auth/login", {
    method: "POST",
    auth: false,
    body: { email, password },
  });
}

export function registerRequest(
  name: string,
  surname: string,
  email: string,
  password: string,
): Promise<RegisterResponse> {
  return apiRequest<RegisterResponse>("/api/auth/register", {
    method: "POST",
    auth: false,
    body: { name, surname, email, password },
  });
}

export function forgotPasswordRequest(email: string): Promise<void> {
  return apiRequest<void>("/api/auth/forgot-password", { method: "POST", auth: false, body: { email } });
}

export function resetPasswordRequest(email: string, code: string, newPassword: string): Promise<void> {
  return apiRequest<void>("/api/auth/reset-password", { method: "POST", auth: false, body: { email, code, newPassword } });
}

export function verifyEmail(code: string): Promise<void> {
  return apiRequest<void>("/api/auth/verify-email", { method: "POST", body: { code } });
}

export function resendVerification(): Promise<void> {
  return apiRequest<void>("/api/auth/resend-verification", { method: "POST" });
}
