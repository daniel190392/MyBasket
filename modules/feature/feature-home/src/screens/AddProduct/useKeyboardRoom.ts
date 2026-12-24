import { useEffect, useRef, useState } from 'react';
import { Keyboard } from 'react-native';

import type { View } from 'react-native';

// The window does not resize for the keyboard when it draws edge to edge, so
// the form makes room itself, for a `KeyboardAvoidingView` inside a `View`.
export function useKeyboardRoom() {
  const screenRef = useRef<View>(null);
  // What sits above the form (status bar and header).
  const [top, setTop] = useState(0);
  // Only while the keyboard is up: on hiding, Android reports a position that
  // would leave a gap under the button.
  const [isKeyboardUp, setIsKeyboardUp] = useState(false);

  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', () =>
      setIsKeyboardUp(true)
    );
    const hidden = Keyboard.addListener('keyboardDidHide', () =>
      setIsKeyboardUp(false)
    );
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);

  // Not `measureInWindow`: on Android it leaves the status bar out.
  const measureTop = () => {
    screenRef.current?.measure((_x, _y, _width, _height, _pageX, pageY) =>
      setTop(pageY)
    );
  };

  const keyboardProps = {
    behavior: 'padding' as const,
    enabled: isKeyboardUp,
    keyboardVerticalOffset: top,
  };

  return { screenRef, measureTop, keyboardProps };
}
