import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  PButton,
  PInput,
  PLink,
  colors,
  spacing,
  textPresets,
} from 'ui-components';

import { AuthSubmitErrorDialog } from './AuthSubmitErrorDialog';
import { inlineErrorCode } from './submitErrorKind';
import { AuthScreenLayout } from './AuthScreenLayout';
import { PasswordInput } from './PasswordInput';
import { registerStrings } from './strings';
import { useRegisterForm } from './useRegisterForm';

import type { ImageSourcePropType } from 'react-native';

const SUBMIT_ERROR_MIN_HEIGHT = 48;

export type RegisterScreenProps = {
  logo?: ImageSourcePropType;
  onSignInPress: () => void;
  /** The account exists but must be confirmed before the first sign in. */
  onConfirmationRequired: (email: string) => void;
};

export function RegisterScreen({
  logo = require('./assets/logo.png'),
  onSignInPress,
  onConfirmationRequired,
}: RegisterScreenProps) {
  const {
    email,
    setEmail,
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    displayName,
    setDisplayName,
    fieldErrors,
    submitErrorCode,
    dismissSubmitError,
    isSubmitting,
    submit,
  } = useRegisterForm(onConfirmationRequired);
  const inlineError = inlineErrorCode(submitErrorCode);

  const fieldError = (code?: keyof typeof registerStrings.fieldErrors) =>
    code ? registerStrings.fieldErrors[code] : undefined;

  return (
    <AuthScreenLayout
      logo={logo}
      logoLabel={registerStrings.logoLabel}
      title={registerStrings.title}
    >
      <PInput
        value={email}
        onChangeText={setEmail}
        label={registerStrings.emailLabel}
        accessibilityLabel={registerStrings.emailLabel}
        error={fieldError(fieldErrors.email)}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
      />
      <PasswordInput
        value={password}
        onChangeText={setPassword}
        label={registerStrings.passwordLabel}
        accessibilityLabel={registerStrings.passwordLabel}
        error={fieldError(fieldErrors.password)}
        autoCapitalize="none"
        autoComplete="password-new"
      />
      <PasswordInput
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        label={registerStrings.confirmPasswordLabel}
        accessibilityLabel={registerStrings.confirmPasswordLabel}
        error={fieldError(fieldErrors.confirmPassword)}
        autoCapitalize="none"
        autoComplete="password-new"
      />
      <PInput
        value={displayName}
        onChangeText={setDisplayName}
        label={registerStrings.displayNameLabel}
        accessibilityLabel={registerStrings.displayNameLabel}
        error={fieldError(fieldErrors.displayName)}
        autoCapitalize="words"
        autoComplete="name"
      />

      <View style={styles.submitError}>
        {inlineError && (
          <Text style={styles.submitErrorText} accessibilityRole="alert">
            {registerStrings.submitErrors[inlineError]}
          </Text>
        )}
      </View>

      <PButton
        title={registerStrings.submit}
        onPress={submit}
        isLoading={isSubmitting}
      />

      <View style={styles.links}>
        <PLink
          text={registerStrings.signInPrompt}
          link={registerStrings.signIn}
          align="center"
          onPress={onSignInPress}
        />
      </View>
      <AuthSubmitErrorDialog
        errorCode={submitErrorCode}
        onRetryPress={submit}
        onCancelPress={dismissSubmitError}
      />
    </AuthScreenLayout>
  );
}

const styles = StyleSheet.create({
  submitError: {
    width: '100%',
    minHeight: SUBMIT_ERROR_MIN_HEIGHT,
    justifyContent: 'center',
  },
  submitErrorText: {
    ...textPresets.caption,
    color: colors.error,
    textAlign: 'center',
  },
  links: {
    width: '100%',
    marginTop: spacing.lg,
    gap: spacing.lg,
  },
});
