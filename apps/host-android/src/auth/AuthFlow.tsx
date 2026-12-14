import React, { useEffect, useState } from 'react';
import { BackHandler } from 'react-native';
import { LoginScreen, PasswordRecoveryFlow, SignUpFlow } from 'auth-flow';

type AuthScreen = 'login' | 'signUp' | 'recovery';

export function AuthFlow() {
  const [screen, setScreen] = useState<AuthScreen>('login');
  const [confirmedEmail, setConfirmedEmail] = useState<string | null>(null);
  const [emailToConfirm, setEmailToConfirm] = useState<string | null>(null);
  const [passwordChanged, setPasswordChanged] = useState(false);

  // Leaving a flow is the host's call: back returns to login, and on login the
  // system default (leaving the screen) applies.
  useEffect(() => {
    if (screen === 'login') return;

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        setScreen('login');
        return true;
      }
    );
    return () => subscription.remove();
  }, [screen]);

  if (screen === 'signUp') {
    return (
      <SignUpFlow
        initialEmailToConfirm={emailToConfirm ?? undefined}
        onFinished={(email) => {
          setConfirmedEmail(email);
          setScreen('login');
        }}
        onSignInPress={() => setScreen('login')}
      />
    );
  }

  if (screen === 'recovery') {
    return (
      <PasswordRecoveryFlow
        onFinished={() => {
          setPasswordChanged(true);
          setScreen('login');
        }}
        onSignInPress={() => setScreen('login')}
      />
    );
  }

  return (
    <LoginScreen
      initialEmail={confirmedEmail ?? undefined}
      passwordChanged={passwordChanged}
      onForgotPasswordPress={() => {
        setPasswordChanged(false);
        setScreen('recovery');
      }}
      onConfirmationRequired={(email) => {
        setPasswordChanged(false);
        setEmailToConfirm(email);
        setScreen('signUp');
      }}
      onSignUpPress={() => {
        setPasswordChanged(false);
        setEmailToConfirm(null);
        setScreen('signUp');
      }}
    />
  );
}
