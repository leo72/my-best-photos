import {
  EmailAuthProvider,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onIdTokenChanged,
  reauthenticateWithCredential,
  reload,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  type User,
} from 'firebase/auth';

import { firebaseAuth } from './client';
import { getErrorCode } from './client-errors';

import type {
  AuthService,
  AuthUser,
} from '../../features/auth/auth-session';

function toAuthUser(user: User): AuthUser {
  return {
    id: user.uid,
    email: user.email,
    emailVerified: user.emailVerified,
    hasPassword: user.providerData.some(
      (provider) =>
        provider.providerId === EmailAuthProvider.PROVIDER_ID,
    ),
  };
}

const DISMISSED_POPUP_ERROR_CODES: ReadonlySet<string> = new Set([
  'auth/popup-closed-by-user',
  'auth/cancelled-popup-request',
  'auth/user-cancelled',
]);

function isDismissedPopup(error: unknown): boolean {
  const code = getErrorCode(error);

  return code !== null && DISMISSED_POPUP_ERROR_CODES.has(code);
}

function requireCurrentUser(): User {
  const user = firebaseAuth.currentUser;

  if (!user || !user.email) {
    throw new Error('authentication-required');
  }

  return user;
}

function emailActionSettings() {
  return {
    url: `${window.location.origin}/photos`,
    handleCodeInApp: false,
  };
}

export function createFirebaseAuthService(): AuthService {
  return {
    async register(email, password): Promise<AuthUser> {
      const credential =
        await createUserWithEmailAndPassword(
          firebaseAuth,
          email,
          password,
        );

      await sendEmailVerification(
        credential.user,
        emailActionSettings(),
      );

      return toAuthUser(credential.user);
    },

    async login(email, password): Promise<AuthUser> {
      const credential = await signInWithEmailAndPassword(
        firebaseAuth,
        email,
        password,
      );

      return toAuthUser(credential.user);
    },

    async signInWithGoogle(): Promise<AuthUser | null> {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });

      try {
        const credential = await signInWithPopup(
          firebaseAuth,
          provider,
        );

        return toAuthUser(credential.user);
      } catch (error) {
        if (isDismissedPopup(error)) {
          return null;
        }

        throw error;
      }
    },

    async logout(): Promise<void> {
      await signOut(firebaseAuth);
    },

    async changePassword(
      currentPassword,
      newPassword,
    ): Promise<void> {
      const user = requireCurrentUser();
      const credential = EmailAuthProvider.credential(
        user.email ?? '',
        currentPassword,
      );

      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, newPassword);
    },

    async reloadCurrentUser(): Promise<AuthUser | null> {
      await firebaseAuth.authStateReady();
      const user = firebaseAuth.currentUser;

      if (!user) {
        return null;
      }

      await reload(user);
      await user.getIdToken(true);

      return firebaseAuth.currentUser
        ? toAuthUser(firebaseAuth.currentUser)
        : null;
    },

    async resendEmailVerification(): Promise<void> {
      const user = requireCurrentUser();
      await sendEmailVerification(user, emailActionSettings());
    },

    getCurrentUser(): AuthUser | null {
      return firebaseAuth.currentUser
        ? toAuthUser(firebaseAuth.currentUser)
        : null;
    },

    subscribe(callback): () => void {
      return onIdTokenChanged(
        firebaseAuth,
        (user) => callback(user ? toAuthUser(user) : null),
      );
    },
  };
}
