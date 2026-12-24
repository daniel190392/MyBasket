import { useRef, useState } from 'react';
import { AccessibilityInfo, Keyboard, findNodeHandle } from 'react-native';

import type { View } from 'react-native';

type Sheet = 'category' | 'packaging' | 'content';

// Which panel of the form is open and what opened it.
export function useFormSheets() {
  const [openSheet, setOpenSheet] = useState<Sheet | null>(null);
  const openers = {
    category: useRef<View>(null),
    packaging: useRef<View>(null),
    content: useRef<View>(null),
  };
  const closedSheet = useRef<Sheet | null>(null);

  const showSheet = (sheet: Sheet) => {
    Keyboard.dismiss();
    setOpenSheet(sheet);
  };

  const closeSheet = () => {
    closedSheet.current = openSheet;
    setOpenSheet(null);
  };

  // The screen reader goes back to what opened the panel, which by then reads
  // the new value. Not before the panel is gone: its window keeps the focus.
  const focusOpener = () => {
    const sheet = closedSheet.current;
    closedSheet.current = null;
    const node = sheet && findNodeHandle(openers[sheet].current);
    if (node) AccessibilityInfo.setAccessibilityFocus(node);
  };

  return { openSheet, openers, showSheet, closeSheet, focusOpener };
}
