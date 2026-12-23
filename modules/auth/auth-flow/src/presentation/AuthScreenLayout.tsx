import React from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
} from 'react-native';
import {
  colors,
  logoSize,
  spacing,
  textPresets,
  typography,
} from 'ui-components';

import type { ImageSourcePropType } from 'react-native';

export type AuthScreenLayoutProps = {
  logo: ImageSourcePropType;
  logoLabel: string;
  title: string;
  /** The screen shows a description right under the title. */
  hasDescription?: boolean;
  children: React.ReactNode;
};

/**
 * What the five auth screens share: the keyboard-aware scrolling container,
 * the logo and the title. Each screen renders its own form as children.
 */
export function AuthScreenLayout({
  logo,
  logoLabel,
  title,
  hasDescription = false,
  children,
}: AuthScreenLayoutProps) {
  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Image
          source={logo}
          style={styles.logo}
          resizeMode="contain"
          accessibilityLabel={logoLabel}
        />
        <Text
          style={[styles.title, hasDescription && styles.titleWithDescription]}
          accessibilityRole="header"
        >
          {title}
        </Text>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.xxl,
  },
  logo: {
    width: logoSize,
    height: logoSize,
  },
  title: {
    ...textPresets.screenTitle,
    // 24 keeps the longest title ("Crea una nueva contraseña") on one line.
    fontSize: typography.sizes.xxl,
    fontWeight: typography.weights.regular,
    textAlign: 'center',
    marginTop: spacing.lg,
    marginBottom: spacing.xxl,
  },
  titleWithDescription: {
    marginBottom: spacing.md,
  },
});
