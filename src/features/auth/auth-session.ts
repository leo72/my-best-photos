export interface AuthUser {
  id: string;
  email: string | null;
  emailVerified: boolean;
  /** False for accounts that only sign in with Google. */
  hasPassword: boolean;
}

export interface AuthService {
  register(email: string, password: string): Promise<AuthUser>;
  login(email: string, password: string): Promise<AuthUser>;
  /** Resolves to null when the user closes the Google window. */
  signInWithGoogle(): Promise<AuthUser | null>;
  logout(): Promise<void>;
  changePassword(
    currentPassword: string,
    newPassword: string,
  ): Promise<void>;
  reloadCurrentUser(): Promise<AuthUser | null>;
  resendEmailVerification(): Promise<void>;
  getCurrentUser(): AuthUser | null;
  subscribe(
    callback: (user: AuthUser | null) => void,
  ): () => void;
}
