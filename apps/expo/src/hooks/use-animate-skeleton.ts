// fallow-ignore-file unused-file -- template hook kept for apps built from this template
// fallow-ignore-file unused-export -- template hook kept for apps built from this template
import { useEffect } from "react";
import {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

interface IUseSkeletonAnimationProps {
  speed?: number;
  targetOpacityValue?: number;
}

export const useSkeletonAnimation = ({
  speed = 1000,
  targetOpacityValue = 0.2,
}: IUseSkeletonAnimationProps) => {
  const shared = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(shared.value, [0, 1], [targetOpacityValue, 1]),
  }));

  useEffect(() => {
    // oxlint-disable-next-line react/immutability -- a Reanimated shared value is mutable by design; writing .value starts the animation
    shared.value = withRepeat(
      withTiming(1, { duration: speed }),
      Infinity,
      true
    );
    // oxlint-disable-next-line react-hooks/exhaustive-deps, react/exhaustive-effect-dependencies -- the animation starts once, on mount
  }, []);

  return animatedStyle;
};
