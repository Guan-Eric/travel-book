import { forwardRef, type ReactNode } from "react";
import {
  Pressable,
  type PressableProps,
  type StyleProp,
  type View,
  type ViewStyle,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

const SPRING = { damping: 18, stiffness: 320, mass: 0.4 };

type Props = Omit<PressableProps, "style" | "children"> & {
  children: ReactNode;
  scaleTo?: number;
  className?: string;
  style?: StyleProp<ViewStyle>;
};

/** Pressable with a subtle spring scale on press. */
export const AnimatedPressable = forwardRef<View, Props>(
  function AnimatedPressable(
    {
      children,
      scaleTo = 0.97,
      onPressIn,
      onPressOut,
      disabled,
      style,
      className,
      ...props
    },
    ref
  ) {
    const scale = useSharedValue(1);

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [{ scale: scale.value }],
    }));

    return (
      <Pressable
        ref={ref}
        accessibilityRole="button"
        disabled={disabled}
        onPressIn={(e) => {
          if (!disabled) {
            scale.value = withSpring(scaleTo, SPRING);
          }
          onPressIn?.(e);
        }}
        onPressOut={(e) => {
          scale.value = withSpring(1, SPRING);
          onPressOut?.(e);
        }}
        {...props}
      >
        <Animated.View style={[animatedStyle, style]} className={className}>
          {children}
        </Animated.View>
      </Pressable>
    );
  }
);
