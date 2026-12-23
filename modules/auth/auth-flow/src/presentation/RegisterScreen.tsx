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

import { AuthScreenLayout } from './AuthScreenLayout';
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
    isSubmitting,
    submit,
  } = useRegisterForm(onConfirmationRequired);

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
        placeholder={registerStrings.emailPlaceholder}
        accessibilityLabel={registerStrings.emailPlaceholder}
        error={fieldError(fieldErrors.email)}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
      />
      <PInput
        value={password}
        onChangeText={setPassword}
        placeholder={registerStrings.passwordPlaceholder}
        accessibilityLabel={registerStrings.passwordPlaceholder}
        error={fieldError(fieldErrors.password)}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="password-new"
      />
      <PInput
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        placeholder={registerStrings.confirmPasswordPlaceholder}
        accessibilityLabel={registerStrings.confirmPasswordPlaceholder}
        error={fieldError(fieldErrors.confirmPassword)}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="password-new"
      />
      <PInput
        value={displayName}
        onChangeText={setDisplayName}
        placeholder={registerStrings.displayNamePlaceholder}
        accessibilityLabel={registerStrings.displayNamePlaceholder}
        error={fieldError(fieldErrors.displayName)}
        autoCapitalize="words"
        autoComplete="name"
      />

      <View style={styles.submitError}>
        {submitErrorCode && (
          <Text style={styles.submitErrorText} accessibilityRole="alert">
            {registerStrings.submitErrors[submitErrorCode]}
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
