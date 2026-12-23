import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  PButton,
  PInput,
  PLink,
  colors,
  spacing,
  textPresets,
  typography,
} from 'ui-components';

import { AuthSubmitErrorDialog } from './AuthSubmitErrorDialog';
import { inlineErrorCode } from './submitErrorKind';
import { CONFIRMATION_CODE_LENGTH } from '../domain/validation';
import { AuthScreenLayout } from './AuthScreenLayout';
import { confirmationStrings } from './strings';
import { useConfirmationForm } from './useConfirmationForm';

import type { ImageSourcePropType } from 'react-native';

const FEEDBACK_MIN_HEIGHT = 48;

export type ConfirmationScreenProps = {
  logo?: ImageSourcePropType;
  /** Email the confirmation code was sent to. */
  email: string;
  onConfirmed: () => void;
  onBackPress: () => void;
};

export function ConfirmationScreen({
  logo = require('./assets/logo.png'),
  email,
  onConfirmed,
  onBackPress,
}: ConfirmationScreenProps) {
  const {
    code,
    setCode,
    fieldErrors,
    submitErrorCode,
    dismissSubmitError,
    retryFailedAction,
    isSubmitting,
    isCodeResent,
    resendSecondsLeft,
    canResend,
    submit,
    resend,
  } = useConfirmationForm(email, onConfirmed);
  const inlineError = inlineErrorCode(submitErrorCode);

  const fieldError = (code?: keyof typeof confirmationStrings.fieldErrors) =>
    code ? confirmationStrings.fieldErrors[code] : undefined;

  const resendLabel = canResend
    ? confirmationStrings.resend
    : `${confirmationStrings.resendIn} ${resendSecondsLeft}s`;

  return (
    <AuthScreenLayout
      logo={logo}
      logoLabel={confirmationStrings.logoLabel}
      title={confirmationStrings.title}
      hasDescription
    >
      <Text style={styles.description}>{confirmationStrings.description}</Text>
      <Text style={styles.email}>{email}</Text>

      <PInput
        value={code}
        onChangeText={setCode}
        label={confirmationStrings.codeLabel}
        accessibilityLabel={confirmationStrings.codeLabel}
        error={fieldError(fieldErrors.code)}
        keyboardType="number-pad"
        maxLength={CONFIRMATION_CODE_LENGTH}
        autoCapitalize="none"
        autoCorrect={false}
      />

      <View style={styles.feedback}>
        {inlineError && (
          <Text style={styles.errorText} accessibilityRole="alert">
            {confirmationStrings.submitErrors[inlineError]}
          </Text>
        )}
        {isCodeResent && (
          <Text style={styles.successText} accessibilityRole="alert">
            {confirmationStrings.resentMessage}
          </Text>
        )}
      </View>

      <PButton
        title={confirmationStrings.submit}
        onPress={submit}
        isLoading={isSubmitting}
      />

      <View style={styles.links}>
        <PLink
          link={resendLabel}
          variant={canResend ? 'primary' : 'secondary'}
          align="center"
          disabled={!canResend}
          onPress={resend}
        />
        <PLink
          link={confirmationStrings.backToSignIn}
          align="center"
          onPress={onBackPress}
        />
      </View>
      <AuthSubmitErrorDialog
        errorCode={submitErrorCode}
        onRetryPress={retryFailedAction}
        onCancelPress={dismissSubmitError}
      />
    </AuthScreenLayout>
  );
}

const styles = StyleSheet.create({
  description: {
    ...textPresets.caption,
    textAlign: 'center',
  },
  email: {
    ...textPresets.caption,
    fontWeight: typography.weights.bold,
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
  successText: {
    ...textPresets.caption,
    color: colors.secondaryPressed,
    textAlign: 'center',
  },
  links: {
    width: '100%',
    marginTop: spacing.lg,
  },
});
