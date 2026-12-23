import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  StyleSheet,
  Text,
  ViewProps,
} from 'react-native';

import {
  borderRadius,
  colors,
  iconSize,
  motion,
  shadows,
  spacing,
  textPresets,
} from '../theme';
import { IconName } from './iconShapes';
import { PIcon } from './PIcon';

// `success` confirms what the user did. `info` says something that is neither
// a failure nor a request (a product that was already deleted elsewhere) and
// takes its own icon.
type PToastVariantProps =
  { variant?: 'success'; icon?: never } | { variant: 'info'; icon?: IconName };

type PToastOwnProps = Omit<ViewProps, 'children'> & {
  /** Text to show; `null` hides the toast. */
  message: string | null;
  /**
   * Change it to show the same text again: without it, a repeated message is
   * indistinguishable from a re-render and does not restart the time.
   */
  messageId?: string | number;
  /** Called when the time is up, so the owner clears `message`. */
  onHide: () => void;
};

export type PToastProps = PToastOwnProps & PToastVariantProps;

const SUCCESS_ICON: IconName = 'checkCircle';
const INFO_ICON: IconName = 'info';

// Success confirmation that hides itself. It never takes touches or focus, and
// placing it is left to the consumer through `style`.
export function PToast({
  message,
  messageId,
  onHide,
  variant = 'success',
  icon,
  style,
  ...rest
}: PToastProps) {
  // Outlives `message`, so the text stays on screen while it fades out.
  const [shownMessage, setShownMessage] = useState(message);
  const opacity = useRef(new Animated.Value(motion.opacity.hidden)).current;
  const offset = useRef(new Animated.Value(motion.distance.enter)).current;
  const reduceMotion = useReduceMotion();

  // Kept in a ref so a new callback on each render does not restart the time.
  const onHideRef = useRef(onHide);
  useEffect(() => {
    onHideRef.current = onHide;
  }, [onHide]);

  useEffect(() => {
    if (message === null) {
      const exit = Animated.timing(opacity, {
        toValue: motion.opacity.hidden,
        duration: motion.duration.fast,
        useNativeDriver: true,
      });
      exit.start(({ finished }) => {
        if (finished) {
          setShownMessage(null);
        }
      });
      return () => exit.stop();
    }

    setShownMessage(message);
    AccessibilityInfo.announceForAccessibility(message);

    opacity.setValue(motion.opacity.hidden);
    offset.setValue(reduceMotion.current ? 0 : motion.distance.enter);
    const timing = {
      toValue: 0,
      duration: motion.duration.normal,
      easing: motion.easing.decelerate,
      useNativeDriver: true,
    };
    const enter = Animated.parallel([
      Animated.timing(opacity, {
        ...timing,
        toValue: motion.opacity.visible,
      }),
      Animated.timing(offset, timing),
    ]);
    enter.start();

    let isStale = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const scheduleHide = (delay: number) => {
      if (!isStale) {
        timer = setTimeout(() => onHideRef.current(), delay);
      }
    };
    // Android users can ask for more time to read; iOS returns the same value.
    AccessibilityInfo.getRecommendedTimeoutMillis(motion.duration.toast).then(
      scheduleHide,
      () => scheduleHide(motion.duration.toast)
    );

    return () => {
      isStale = true;
      if (timer !== undefined) clearTimeout(timer);
      enter.stop();
    };
  }, [message, messageId, opacity, offset, reduceMotion]);

  if (shownMessage === null) {
    return null;
  }

  return (
    <Animated.View
      {...rest}
      pointerEvents="none"
      // Announced once above; hidden so it is not read or focused again.
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.container,
        style,
        { opacity, transform: [{ translateY: offset }] },
      ]}
    >
      <PIcon
        name={variant === 'info' ? (icon ?? INFO_ICON) : SUCCESS_ICON}
        size={iconSize.md}
        color={colors.toastText}
      />
      <Text style={styles.text}>{shownMessage}</Text>
    </Animated.View>
  );
}

// A ref, not state: changing the setting must not replay a visible toast.
function useReduceMotion() {
  // Assumed on until the system answers, so a toast that mounts with a
  // message never slides for someone who turned motion off.
  const reduceMotion = useRef(true);

  useEffect(() => {
    const update = (isEnabled: boolean) => {
      reduceMotion.current = isEnabled;
    };
    AccessibilityInfo.isReduceMotionEnabled().then(update);
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      update
    );
    return () => subscription.remove();
  }, []);

  return reduceMotion;
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.md,
    backgroundColor: colors.toastSurface,
    ...shadows.md,
  },
  text: {
    ...textPresets.body,
    flexShrink: 1,
    color: colors.toastText,
  },
});
