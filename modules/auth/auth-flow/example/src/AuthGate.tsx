import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { PButton, colors, spacing, textPresets } from 'ui-components';

import {
  LoginScreen,
  PasswordRecoveryFlow,
  SignUpFlow,
  useAuth,
} from '../../src';
import {
  DEFAULT_MOCK_USERS,
  MOCK_CONFIRMATION_CODE,
} from '../../src/testing/MockAuthProvider';

type AuthScreen = 'login' | 'signUp' | 'recovery';

const [demoUser] = DEFAULT_MOCK_USERS;

export function AuthGate() {
  const auth = useAuth();
  const [screen, setScreen] = useState<AuthScreen>('login');
  const [confirmedEmail, setConfirmedEmail] = useState<string | null>(null);
  const [emailToConfirm, setEmailToConfirm] = useState<string | null>(null);
  const [passwordChanged, setPasswordChanged] = useState(false);

  // Leaving a flow is the host's call: back from any screen but login returns
  // to login, and on login the system default (leaving the app) applies.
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

  // This gate stays mounted while signed in, so the confirmation is dropped
  // here or it would show again after signing out.
  useEffect(() => {
    if (auth.status === 'signedIn') {
      setPasswordChanged(false);
    }
  }, [auth.status]);

  if (auth.status === 'restoring') {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.primaryText} />
      </View>
    );
  }

  if (auth.status === 'signedIn') {
    return (
      <View style={styles.centered}>
        <Text style={styles.title}>Hello, {auth.session.user.displayName}</Text>
        <Text style={styles.hint}>{auth.session.user.email}</Text>
        <PButton title="Sign out" variant="secondary" onPress={auth.signOut} />
      </View>
    );
  }

  if (screen === 'signUp') {
    return (
      <View style={styles.flex}>
        <SignUpFlow
          initialEmailToConfirm={emailToConfirm ?? undefined}
          onFinished={(email) => {
            setConfirmedEmail(email);
            setScreen('login');
          }}
          onSignInPress={() => setScreen('login')}
        />
        <View style={styles.footer}>
          <Text style={styles.hint}>
            Mock confirmation code: {MOCK_CONFIRMATION_CODE}
          </Text>
        </View>
      </View>
    );
  }

  if (screen === 'recovery') {
    return (
      <View style={styles.flex}>
        <PasswordRecoveryFlow
          onFinished={() => {
            setPasswordChanged(true);
            setScreen('login');
          }}
          onSignInPress={() => setScreen('login')}
        />
        <View style={styles.footer}>
          <Text style={styles.hint}>
            Mock recovery code: {MOCK_CONFIRMATION_CODE}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.flex}>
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
      <View style={styles.footer}>
        <Text style={styles.hint}>
          Mock credentials: {demoUser.email} / {demoUser.password}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xxl,
    gap: spacing.lg,
    backgroundColor: colors.background,
  },
  title: {
    ...textPresets.title,
  },
  hint: {
    ...textPresets.caption,
    textAlign: 'center',
  },
  footer: {
    padding: spacing.lg,
    gap: spacing.xs,
  },
});
