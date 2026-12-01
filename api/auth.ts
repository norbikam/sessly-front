import {
    LoginRequest,
    LoginResponse,
    RegisterRequest,
    User,
} from "../types/api";
import { getRefreshToken, getToken, removeToken } from "../utils/storage";
import apiClient from "./client";
import { formatApiError } from "./errors";
import { buildRegisterPayload, type RegisterPayloadInput } from "../utils/registerPayload";

interface RegisterBusinessPayload {
  name: string;
  category: "hairdresser" | "doctor" | "beauty" | "spa" | "fitness" | "other";
  description?: string;
  phone_number: string;
  address_line1: string;
  city: string;
  postal_code: string;
  country: string;
  nip?: string;
}

type RegisterWithRoleRequest = RegisterPayloadInput & {
  business?: RegisterBusinessPayload;
};

// ============ PODSTAWOWA AUTORYZACJA ============

export const login = async (
  credentials: LoginRequest,
): Promise<LoginResponse> => {
  try {
    const response = await apiClient.post<LoginResponse>(
      "/users/login/",
      {
        username: credentials.username.trim(),
        password: credentials.password,
      },
    );
    return response.data;
  } catch (error) {
    const err = error as Error & { response?: unknown };
    err.message = formatApiError(error, "Nieprawidłowy login lub hasło");
    throw err;
  }
};

export const register = async (
  data: RegisterWithRoleRequest,
): Promise<LoginResponse> => {
  const payload = buildRegisterPayload(data);

  try {
    const response = await apiClient.post<LoginResponse>(
      "/users/register/",
      payload,
    );

    return response.data;
  } catch (error: any) {
    throw new Error(formatApiError(error, "Wystąpił błąd podczas rejestracji"));
  }
};

export const logout = async (): Promise<void> => {
  try {
    const token = await getToken();
    if (token) {
      const refresh = await getRefreshToken();
      await apiClient.post("/users/logout/", { refresh });
    }
  } catch {
    // Continue with local logout even if the API call fails.
  } finally {
    await removeToken();
  }
};

export const getCurrentUser = async (): Promise<User> => {
  const response = await apiClient.get<User>("/users/me/");
  return response.data;
};

export type UpdateCurrentUserData = {
  preferred_language?: 'pl' | 'en' | 'de';
  preferred_currency?: 'PLN' | 'EUR';
  first_name?: string;
  last_name?: string;
  phone_number?: string;
  notify_email_reminders?: boolean;
  notify_push_reminders?: boolean;
  notify_promotions?: boolean;
  notify_promotions_push?: boolean;
  notify_promotions_email?: boolean;
  promo_push_version?: string;
  promo_email_version?: string;
  consent_platform?: string;
  consent_app_version?: string;
  avatar?: { uri: string; fileName?: string | null; mimeType?: string | null };
};

export const updateCurrentUser = async (data: UpdateCurrentUserData): Promise<User> => {
  if (data.avatar) {
    const form = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (key === 'avatar' || value === undefined || value === null) return;
      form.append(key, String(value));
    });
    const asset = data.avatar;
    const rawName = asset.fileName || `avatar-${Date.now()}.jpg`;
    const type = (asset.mimeType || 'image/jpeg').toLowerCase();
    const name = /\.(jpe?g|png|webp)$/i.test(rawName)
      ? rawName
      : `${rawName.replace(/\.[^.]+$/, '') || 'avatar'}.jpg`;
    if (typeof window !== 'undefined' && asset.uri.startsWith('blob:')) {
      const blobRes = await fetch(asset.uri);
      const blob = await blobRes.blob();
      const file = typeof File !== 'undefined' ? new File([blob], name, { type: blob.type || type }) : blob;
      form.append('avatar', file as Blob, name);
    } else if (typeof window !== 'undefined' && asset.uri.startsWith('http')) {
      const blobRes = await fetch(asset.uri);
      const blob = await blobRes.blob();
      form.append('avatar', blob, name);
    } else {
      form.append('avatar', { uri: asset.uri, name, type } as any);
    }
    const response = await apiClient.patch<User>('/users/me/', form, {
      headers: { 'Content-Type': undefined as unknown as string },
    });
    return response.data;
  }
  const response = await apiClient.patch<User>('/users/me/', data);
  return response.data;
};

export const changePassword = async (
  oldPassword: string,
  newPassword: string,
  newPassword2 = newPassword,
): Promise<void> => {
  await apiClient.post("/users/change-password/", {
    old_password: oldPassword,
    new_password: newPassword,
    new_password2: newPassword2,
  });
};

// ============ REJESTRACJA BIZNESU ============

export interface RegisterBusinessData {
  // Dane użytkownika
  username: string;
  email: string;
  password: string;
  password2: string;
  first_name?: string;
  last_name?: string;

  // Dane biznesu
  business_name: string;
  business_category:
    | "hairdresser"
    | "doctor"
    | "beauty"
    | "spa"
    | "fitness"
    | "other";
  business_phone: string;
  business_address_line1: string;
  business_city: string;
  business_postal_code: string;
  business_description?: string;
  business_nip?: string;
}

// Alias dla jasności
export const registerAsCustomer = register;

export const registerAsBusinessOwner = async (
  data: RegisterBusinessData,
): Promise<LoginResponse> => {
  // Rejestracja atomowa: user + business w jednym requestcie.
  const ownerRegistrationData: RegisterWithRoleRequest = {
    username: data.username,
    email: data.email,
    password: data.password,
    password2: data.password2,
    first_name: data.first_name,
    last_name: data.last_name,
    role: "business_owner",
    business: {
      name: data.business_name,
      category: data.business_category,
      description: data.business_description || undefined,
      phone_number: data.business_phone,
      address_line1: data.business_address_line1,
      city: data.business_city,
      postal_code: data.business_postal_code,
      country: "Polska",
      nip: data.business_nip || undefined,
    },
  };

  return register(ownerRegistrationData);
};
