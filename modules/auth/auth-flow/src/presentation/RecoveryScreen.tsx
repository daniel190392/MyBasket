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
import { recoveryStrings } from './strings';
import { useRecoveryForm } from './useRecoveryForm';

import type { ImageSourcePropType } from 'react-native';

const FEEDBACK_MIN_HEIGHT = 48;

export type RecoveryScreenProps = {
  logo?: ImageSourcePropType;
  onSignInPress: () => void;
  /** The recovery code was requested; the user must enter it next. */
  onCodeSent: (email: string) => void;
};

export function RecoveryScreen({
  logo = require('./assets/logo.png'),
  onSignInPress,
  onCodeSent,
}: RecoveryScreenProps) {
  const {
    email,
    setEmail,
    fieldErrors,
    submitErrorCode,
    isSubmitting,
    submit,
  } = useRecoveryForm(onCodeSent);

  const fieldError = (code?: keyof typeof recoveryStrings.fieldErrors) =>
    code ? recoveryStrings.fieldErrors[code] : undefined;

  return (
    <AuthScreenLayout
      logo={logo}
      logoLabel={recoveryStrings.logoLabel}
      title={recoveryStrings.title}
      hasDescription
    >
      <Text style={styles.description}>{recoveryStrings.description}</Text>

      <PInput
        value={email}
        onChangeText={setEmail}
        placeholder={recoveryStrings.emailPlaceholder}
        accessibilityLabel={recoveryStrings.emailPlaceholder}
        error={fieldError(fieldErrors.email)}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
      />

      <View style={styles.feedback}>
        {submitErrorCode && (
          <Text style={styles.errorText} accessibilityRole="alert">
            {recoveryStrings.submitErrors[submitErrorCode]}
          </Text>
        )}
      </View>

      <PButton
        title={recoveryStrings.submit}
        onPress={submit}
        isLoading={isSubmitting}
      />

      <View style={styles.links}>
        <PLink
          link={recoveryStrings.backToSignIn}
          align="center"
          onPress={onSignInPress}
        />
      </View>
    </AuthScreenLayout>
  );
}

const styles = StyleSheet.create({
  description: {
    ...textPresets.caption,
    textAlign: 'center',
    marginBottom: spacing.xxl,
  },
  feedback: {
    width: '100%',
    minHeight: FEEDBACK_MIN_HEIGHT,
    justifyContent: 'center',
  },
  errorText: {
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
