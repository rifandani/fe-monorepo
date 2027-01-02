import { Column, Icon, Row, Text } from "@expo/ui";
import { useSyncExternalStore } from "react";
import { View } from "react-native";
import Animated, {
  FadeInUp,
  FadeOutUp,
  LinearTransition,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppHost } from "@/components/app-host";
import { useAnnounceToast } from "@/hooks/use-announce-toast";
import { useAppTheme } from "@/hooks/use-app-theme";
import { ICONS } from "@/shared/constants/icons";
import type { ToastItem, ToastPreset } from "@/utils/toast";
import { toast } from "@/utils/toast";

const GUTTER = 16;

const PRESET_ICONS = {
  default: null,
  error: ICONS.error,
  info: ICONS.info,
  success: ICONS.success,
  warning: ICONS.warning,
} satisfies Record<ToastPreset, (typeof ICONS)[keyof typeof ICONS] | null>;

const ToastCard = ({ item }: { item: ToastItem }) => {
  const { colors } = useAppTheme();
  const tone = colors.toast[item.preset];
  const icon = PRESET_ICONS[item.preset];

  useAnnounceToast(item);

  return (
    <Animated.View
      entering={FadeInUp.springify()}
      exiting={FadeOutUp}
      layout={LinearTransition}
    >
      <AppHost matchContents={{ vertical: true }} style={{ width: "100%" }}>
        <Row
          testID={`toast-${item.preset}`}
          alignment="center"
          spacing={12}
          onPress={() => {
            toast.dismiss(item.id);
          }}
          style={{
            backgroundColor: tone.background,
            borderRadius: 14,
            paddingHorizontal: 16,
            paddingVertical: 12,
            width: "100%",
          }}
        >
          {icon === null ? null : (
            <Icon name={icon} size={20} color={tone.foreground} />
          )}
          <Column spacing={2}>
            <Text
              textStyle={{
                color: tone.foreground,
                fontSize: 15,
                fontWeight: "600",
              }}
            >
              {item.title}
            </Text>
            {item.message === undefined || item.message === "" ? null : (
              <Text textStyle={{ color: tone.foreground, fontSize: 13 }}>
                {item.message}
              </Text>
            )}
          </Column>
        </Row>
      </AppHost>
    </Animated.View>
  );
};

export const ToastViewport = () => {
  const toasts = useSyncExternalStore(toast.subscribe, toast.getSnapshot);
  const { top, left, right } = useSafeAreaInsets();

  return (
    <View
      accessibilityLiveRegion="polite"
      pointerEvents="box-none"
      style={{
        gap: 8,
        left: left + GUTTER,
        position: "absolute",
        right: right + GUTTER,
        top: top + 8,
      }}
    >
      {toasts.map((item) => (
        <ToastCard key={item.id} item={item} />
      ))}
    </View>
  );
};
