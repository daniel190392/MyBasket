import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  findNodeHandle,
} from 'react-native';

import {
  borderRadius,
  colors,
  iconSize,
  motion,
  shadows,
  spacing,
  textPresets,
} from '../../theme';
import { PButton } from '../PButton';
import { PIcon } from '../PIcon';
import { dialogButtons, dismissAction } from './dialogButtons';

import type { IconName } from '../iconShapes';
import type { DialogActions } from './dialogButtons';

interface PDialogContent {
  isVisible: boolean;
  /** A short question, or what happened. */
  title: string;
  /** What happens if the user goes ahead, or what went wrong. */
  message: string;
  /** What it means for what the user was doing. Smaller, under the message. */
  detail?: string;
  /** Above the title, for a notice about an error. It never carries the meaning alone. */
  icon?: IconName;
}

// `variant` decides colors and order, not behavior. `destructive` and `confirm`
// ask for a safe action (it changes nothing, and tapping outside or going back
// runs it); `notify` has a single action and ignores both.
export type PDialogProps = PDialogContent & DialogActions;

const MAX_WIDTH = 360;
const ICON_CIRCLE_SIZE = 46;

// Blocks the screen until the user answers. It does not close by itself: the
// owner changes `isVisible`. Tapping outside or going back never runs the
// action, only the safe one.
export function PDialog(props: PDialogProps) {
  const { isVisible, title, message, detail, icon } = props;
  // Outlives `isVisible`, so the dialog stays on screen while it fades out.
  const [isMounted, setIsMounted] = useState(isVisible);
  const fade = useRef(new Animated.Value(motion.opacity.hidden)).current;
  const titleRef = useRef<Text>(null);

  useEffect(() => {
    if (isVisible) {
      setIsMounted(true);
      const enter = Animated.timing(fade, {
        toValue: motion.opacity.visible,
        duration: motion.duration.normal,
        easing: motion.easing.decelerate,
        useNativeDriver: true,
      });
      enter.start();
      return () => enter.stop();
    }
    const exit = Animated.timing(fade, {
      toValue: motion.opacity.hidden,
      duration: motion.duration.fast,
      useNativeDriver: true,
    });
    exit.start(({ finished }) => {
      if (finished) setIsMounted(false);
    });
    return () => exit.stop();
  }, [isVisible, fade]);

  // The screen reader starts at the title (a heading), once the window is up.
  useEffect(() => {
    if (!isVisible) return;
    const timer = setTimeout(() => {
      const node = findNodeHandle(titleRef.current);
      if (node !== null) AccessibilityInfo.setAccessibilityFocus(node);
    }, motion.duration.normal);
    return () => clearTimeout(timer);
  }, [isVisible]);

  const buttons = dialogButtons(props);
  const handleDismiss = dismissAction(props);

  return (
    <Modal
      transparent
      statusBarTranslucent
      animationType="none"
      visible={isMounted}
      onRequestClose={handleDismiss}
    >
      {/* While it fades out it takes no touches: a second tap must not repeat an action. */}
      <Animated.View
        pointerEvents={isVisible ? 'auto' : 'none'}
        style={[styles.root, { opacity: fade }]}
      >
        {/* Not an element for the screen reader: the buttons close it. */}
        <Pressable
          accessible={false}
          importantForAccessibility="no"
          style={styles.backdropTouch}
          onPress={handleDismiss}
        >
          <View style={styles.backdrop} />
        </Pressable>
        <View accessibilityViewIsModal style={styles.card}>
          {icon && (
            // The title says the same, so the icon is hidden from the reader.
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={styles.iconCircle}
            >
              <PIcon name={icon} size={iconSize.lg} color={colors.error} />
            </View>
          )}
          <Text ref={titleRef} accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
          <ScrollView style={styles.messageScroll}>
            <Text style={styles.message}>{message}</Text>
            {detail ? <Text style={styles.detail}>{detail}</Text> : null}
          </ScrollView>
          <View style={styles.buttons}>
            {buttons.map(
              ({
                key,
                title: buttonTitle,
                onPress,
                variant: buttonVariant,
              }) => (
                <PButton
                  key={key}
                  accessibilityRole="button"
                  title={buttonTitle}
                  variant={buttonVariant}
                  onPress={onPress}
                />
              )
            )}
          </View>
        </View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.xxl,
  },
  backdropTouch: {
    ...StyleSheet.absoluteFillObject,
  },
  backdrop: {
    flex: 1,
    backgroundColor: colors.scrim,
  },
  card: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    maxHeight: '100%',
    padding: spacing.xl,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.background,
    ...shadows.md,
  },
  iconCircle: {
    width: ICON_CIRCLE_SIZE,
    height: ICON_CIRCLE_SIZE,
    borderRadius: ICON_CIRCLE_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    backgroundColor: colors.dangerSurface,
  },
  title: {
    ...textPresets.title,
  },
  messageScroll: {
    flexGrow: 0,
    marginTop: spacing.sm,
  },
  message: {
    ...textPresets.body,
  },
  detail: {
    ...textPresets.caption,
    marginTop: spacing.sm,
  },
  buttons: {
    gap: spacing.sm,
    marginTop: spacing.xl,
  },
});
