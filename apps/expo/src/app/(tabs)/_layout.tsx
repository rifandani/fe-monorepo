import Feather from "@expo/vector-icons/Feather";
import { Predicate } from "effect";
import { Tabs } from "expo-router";
import type { ColorValue } from "react-native";

import { useTranslation } from "@/providers/i18n/context";

export const unstable_settings = {
  anchor: "index",
};

const toIconColor = (color: ColorValue) =>
  Predicate.isString(color) ? color : undefined;

const HomeTabIcon = ({ color }: { color: ColorValue }) => (
  <Feather
    testID="home-tab-icon"
    name="home"
    size={24}
    color={toIconColor(color)}
  />
);

const ProfileTabIcon = ({ color }: { color: ColorValue }) => (
  <Feather
    testID="profile-tab-icon"
    name="user"
    size={24}
    color={toIconColor(color)}
  />
);

const TabsLayout = () => {
  const { t } = useTranslation();

  return (
    <Tabs backBehavior="initialRoute" screenOptions={{ headerShown: false }}>
      <Tabs.Screen
        name="index"
        options={{
          title: t("title"),
          tabBarIcon: HomeTabIcon,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          tabBarIcon: ProfileTabIcon,
          title: t("profile"),
        }}
      />
    </Tabs>
  );
};

export default TabsLayout;
