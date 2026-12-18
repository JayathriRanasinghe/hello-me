import { useAuthStore, type AuthState } from './authStore'

export type { AuthState, AuthUser, GetTokenOptions } from './authStore'

/** Auth state from anywhere in the app (no provider needed). */
export function useAuth(): AuthState {
  return useAuthStore()
}
