import React, { useState } from 'react';
import { PIconButton, PInput } from 'ui-components';

import { passwordInputStrings } from './strings';

import type { PInputProps } from 'ui-components';

type PasswordInputProps = Omit<PInputProps, 'secureTextEntry' | 'rightIcon'>;

/**
 * A password field with its own show/hide button. The state is local, so each
 * field has its own and it goes back to hidden when the screen is left.
 */
export function PasswordInput(props: PasswordInputProps) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <PInput
      {...props}
      secureTextEntry={!isVisible}
      // A visible password must not be learned or corrected by the keyboard.
      autoCorrect={isVisible ? false : props.autoCorrect}
      rightIcon={
        <PIconButton
          icon={isVisible ? 'eyeOff' : 'eye'}
          variant="plain"
          accessibilityLabel={
            isVisible ? passwordInputStrings.hide : passwordInputStrings.show
          }
          onPress={() => setIsVisible((current) => !current)}
        />
      }
    />
  );
}
