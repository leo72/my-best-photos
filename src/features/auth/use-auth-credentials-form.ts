import { useState, type SubmitEvent } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAppServices } from '../../app/providers';
import {
  getUserErrorMessage,
  logClientError,
} from '../../infrastructure/firebase/client-errors';
import { getSignedInPath } from './signed-in-path';

type AuthSubmitAction = 'login' | 'register';

interface UseAuthCredentialsFormOptions {
  action: AuthSubmitAction;
  errorFallback: string;
  logMessage: string;
}

export function useAuthCredentialsForm({
  action,
  errorFallback,
  logMessage,
}: UseAuthCredentialsFormOptions) {
  const { authService } = useAppServices();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  async function handleSubmit(
    event: SubmitEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();

    if (isBusy) {
      return;
    }

    setIsBusy(true);
    setMessage('');

    try {
      const nextUser =
        action === 'register'
          ? await authService.register(email.trim(), password)
          : await authService.login(email.trim(), password);

      void navigate(getSignedInPath(nextUser));
    } catch (error) {
      logClientError(logMessage, error);
      setMessage(getUserErrorMessage(error, errorFallback));
    } finally {
      setIsBusy(false);
    }
  }

  async function handleGoogleContinue(): Promise<void> {
    if (isBusy) {
      return;
    }

    setIsBusy(true);
    setMessage('');

    try {
      const nextUser = await authService.signInWithGoogle();

      if (nextUser) {
        void navigate(getSignedInPath(nextUser));
      }
    } catch (error) {
      logClientError('Google sign-in failed', error);
      setMessage(
        getUserErrorMessage(
          error,
          'Could not continue with Google',
        ),
      );
    } finally {
      setIsBusy(false);
    }
  }

  return {
    email,
    setEmail,
    password,
    setPassword,
    message,
    setMessage,
    isBusy,
    handleSubmit,
    handleGoogleContinue,
  };
}
