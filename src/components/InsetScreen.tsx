import type { ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Props = {
  children: ReactNode;
  top?: boolean;
  bottom?: boolean;
};

/**
 * Applies only the requested safe-area padding. Unlike wrapping every route in
 * SafeAreaView, this leaves the navigator and the rest of the screen untouched.
 */
export function InsetScreen({
  children,
  top = false,
  bottom = true,
}: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-1 bg-canvas"
      style={{
        paddingTop: top ? insets.top : 0,
        paddingBottom: bottom ? insets.bottom : 0,
      }}
    >
      {children}
    </View>
  );
}
