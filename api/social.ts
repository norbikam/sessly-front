import { isAxiosError } from 'axios';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { TERMS_VERSION } from '../constants/legalVersions';
import {
  interpretSocialResponse,
  type SocialLoginBody,
  type SocialProvider,
  type SocialSuccess,
  type SocialTermsRequired,
} from '../utils/socialAuth';
import apiClient from './client';
import { formatApiError } from './errors';

export type SocialLoginResult = SocialSuccess | SocialTermsRequired;

type SocialLoginInput = {
  idToken: string;
  nonce?: string;
  acceptTerms?: boolean;
  firstName?: string;
  lastName?: string;
};

export async function postSocialLogin(
  provider: SocialProvider,
  input: SocialLoginInput,
): Promise<SocialLoginResult> {
  const body: SocialLoginBody = {
    id_token: input.idToken,
    consent_platform: Platform.OS === 'web' ? 'web' : Platform.OS,
    consent_app_version: Constants.expoConfig?.version || '1.0.0',
  };
  if (input.nonce) body.nonce = input.nonce;
  if (input.acceptTerms) {
    body.accept_terms = true;
    body.terms_version = TERMS_VERSION;
  }
  if (input.firstName) body.first_name = input.firstName;
  if (input.lastName) body.last_name = input.lastName;

  try {
    const response = await apiClient.post(`/users/${provider}/`, body);
    return interpretSocialResponse(response.status, response.data);
  } catch (error) {
    if (isAxiosError(error) && error.response) {
      return interpretSocialResponse(error.response.status, error.response.data);
    }
    throw new Error(formatApiError(error, 'Brak połączenia z serwerem. Spróbuj ponownie.'));
  }
}
