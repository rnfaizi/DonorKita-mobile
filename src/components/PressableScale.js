// Umpan balik sentuh: merespons saat jari menekan (bukan saat dilepas) dengan pegas tanpa pantulan.
// apple-design §1 dan §4: respons instan, pegas critically damped (damping = 2·√stiffness).
// ui-ux-pro-max: transform tidak menggeser tata letak di sekitarnya; saat "Kurangi gerakan" aktif
// diganti perubahan opasitas.
import { useRef } from 'react';
import { Animated, Pressable } from 'react-native';

import { useReducedMotion } from '../lib/useReducedMotion';

const SPRING = { stiffness: 500, damping: 45, mass: 1, useNativeDriver: true };

// `outerStyle` untuk ukuran/posisi di tata letak induk (mis. lebar kolom grid), `style` untuk tampilan.
export default function PressableScale({ children, style, outerStyle, onPress, disabled, pressedScale = 0.97, ...rest }) {
  const scale = useRef(new Animated.Value(1)).current;
  const reduce = useReducedMotion();
  const to = (v) => Animated.spring(scale, { ...SPRING, toValue: v }).start();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => !reduce && to(pressedScale)}
      onPressOut={() => !reduce && to(1)}
      hitSlop={4}
      style={outerStyle}
      {...rest}
    >
      {({ pressed }) => (
        <Animated.View style={[style, { transform: [{ scale }] }, reduce && pressed && { opacity: 0.7 }]}>
          {typeof children === 'function' ? children({ pressed }) : children}
        </Animated.View>
      )}
    </Pressable>
  );
}
