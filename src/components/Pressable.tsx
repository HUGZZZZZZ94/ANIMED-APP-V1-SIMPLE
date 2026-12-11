// Pressable de l'app : même API que celui de React Native, avec un retour visuel au toucher
// (léger fondu) dès qu'il a une action. Les styles en fonction ({ pressed }) gardent leur propre effet.
import { Pressable as RNPressable, type PressableProps } from 'react-native';
import type { ComponentProps } from 'react';

export function Pressable({ style, ref, ...props }: PressableProps & { ref?: ComponentProps<typeof RNPressable>['ref'] }) {
  const interactive = !!(props.onPress || props.onLongPress) && !props.disabled;
  return (
    <RNPressable
      ref={ref}
      accessibilityRole={props.accessibilityRole ?? (interactive ? 'button' : undefined)}
      {...props}
      style={typeof style === 'function' ? style : ({ pressed }) => (pressed && interactive ? [style, { opacity: 0.6 }] : style)}
    />
  );
}
