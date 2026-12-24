import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Dimensions,
  KeyboardAvoidingView,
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
  motion,
  opacity,
  spacing,
  textPresets,
} from '../theme';
import { PLink } from './PLink';

import type { ReactNode } from 'react';

export interface PBottomSheetProps {
  isVisible: boolean;
  title: string;
  closeLabel: string;
  /** The close link, a touch outside and the Android back. */
  onClose: () => void;
  /** The panel is gone: safe to move the screen reader behind it. */
  onClosed?: () => void;
  children: ReactNode;
}

// A panel that slides up to choose or edit one value without leaving the
// screen. It keeps nothing: closing applies no change, and the draft belongs to
// whoever uses it. Not for confirming actions (`PDialog`).
export function PBottomSheet({
  isVisible,
  title,
  closeLabel,
  onClose,
  onClosed,
  children,
}: PBottomSheetProps) {
  // Outlives `isVisible`, so the panel stays on screen while it leaves.
  const [isMounted, setIsMounted] = useState(isVisible);
  const [reducesMotion, setReducesMotion] = useState(false);
  const progress = useRef(new Animated.Value(motion.opacity.hidden)).current;
  const titleRef = useRef<Text>(null);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReducesMotion, () => {});
  }, []);

  useEffect(() => {
    if (isVisible) setIsMounted(true);
    const animation = Animated.timing(progress, {
      toValue: isVisible ? motion.opacity.visible : motion.opacity.hidden,
      duration: isVisible ? motion.duration.normal : motion.duration.fast,
      easing: motion.easing.decelerate,
      useNativeDriver: true,
    });
    animation.start(({ finished }) => {
      if (finished && !isVisible) setIsMounted(false);
    });
    return () => animation.stop();
  }, [isVisible, progress]);

  const wasMounted = useRef(isMounted);
  useEffect(() => {
    if (wasMounted.current && !isMounted) onClosed?.();
    wasMounted.current = isMounted;
  }, [isMounted, onClosed]);

  // The screen reader starts at the title (a heading), once the window is up.
  useEffect(() => {
    if (!isVisible) return;
    const timer = setTimeout(() => {
      const node = findNodeHandle(titleRef.current);
      if (node !== null) AccessibilityInfo.setAccessibilityFocus(node);
    }, motion.duration.normal);
    return () => clearTimeout(timer);
  }, [isVisible]);

  const slide = progress.interpolate({
    inputRange: [motion.opacity.hidden, motion.opacity.visible],
    outputRange: [Dimensions.get('window').height, 0],
  });

  return (
    <Modal
      transparent
      statusBarTranslucent
      animationType="none"
      visible={isMounted}
      onRequestClose={onClose}
    >
      {/* While it leaves it takes no touches: no second choice. */}
      <KeyboardAvoidingView
        behavior="padding"
        pointerEvents={isVisible ? 'auto' : 'none'}
        style={styles.root}
      >
        {/* Not an element for the screen reader: the link closes it. */}
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: progress }]}>
          <Pressable
            accessible={false}
            importantForAccessibility="no"
            style={styles.backdropTouch}
            onPress={onClose}
          >
            <View style={styles.backdrop} />
          </Pressable>
        </Animated.View>
        <Animated.View
          accessibilityViewIsModal
          style={[
            styles.panel,
            !reducesMotion && { transform: [{ translateY: slide }] },
          ]}
        >
          <View style={styles.header}>
            <Text
              ref={titleRef}
              accessibilityRole="header"
              style={styles.title}
            >
              {title}
            </Text>
            <PLink
              accessibilityRole="button"
              link={closeLabel}
              align="right"
              onPress={onClose}
            />
          </View>
          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdropTouch: {
    flex: 1,
  },
  backdrop: {
    flex: 1,
    backgroundColor: colors.shadow,
    opacity: opacity.muted,
  },
  panel: {
    maxHeight: '90%',
    paddingTop: spacing.lg,
    paddingHorizontal: spacing.lg,
    // Clear of the system navigation area.
    paddingBottom: spacing.xxl + spacing.lg,
    gap: spacing.md,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  title: {
    ...textPresets.title,
    flex: 1,
  },
  body: {
    flexGrow: 0,
  },
  bodyContent: {
    gap: spacing.md,
  },
});
