import { useAtomValue } from "@effect/atom-react";
import {
  Button,
  Column,
  FieldGroup,
  Icon,
  ListItem,
  RNHostView,
  Row,
} from "@expo/ui";
import { useMemoizedFn } from "@workspace/core/hooks/use-memoized-fn";
import {
  failureMessage,
  presentFailure,
  toFailure,
} from "@workspace/core/http/failure";
import {
  endSession,
  sessionActivityAtom,
} from "@workspace/core/session/session";
import { nativeApplicationVersion, nativeBuildVersion } from "expo-application";
import { Image } from "expo-image";
import { useFocusEffect } from "expo-router";
import {
  checkForUpdateAsync,
  fetchUpdateAsync,
  isEnabled as isUpdatesEnabled,
  reloadAsync,
  useUpdates,
} from "expo-updates";
import { useCallback } from "react";
import { ActivityIndicator, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppHost } from "@/components/app-host";
import { AppText } from "@/components/app-text";
import { ProfileLanguageChanger } from "@/features/user/components/profile-language-changer";
import { ProfileThemeChanger } from "@/features/user/components/profile-theme-changer";
import { useGetUser } from "@/features/user/hooks/use-get-user";
import { toProfileHeaderView } from "@/features/user/utils/profile-header";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useBaseSheet } from "@/hooks/use-base-sheet";
import { useFailurePresenter } from "@/hooks/use-failure-presenter";
import { useReportDefect } from "@/hooks/use-report-defect";
import { persistence } from "@/lib/layers/persistence";
import { appRuntime } from "@/lib/layers/runtime";
import { useTranslation } from "@/providers/i18n/context";
import { BLURHASH, TRACER_QUERY_ON_ERROR } from "@/shared/constants/global";
import { ICONS } from "@/shared/constants/icons";

const ICON_SIZE = 20;
const AVATAR_SIZE = 88;

const useUpdateCheck = () => {
  const { isUpdateAvailable, isUpdatePending } = useUpdates();
  const presenter = useFailurePresenter();

  const runTask = useMemoizedFn((task: () => Promise<void>) => {
    void (async () => {
      try {
        await task();
      } catch (error) {
        presentFailure(toFailure(error), presenter);
      }
    })();
  });

  useFocusEffect(
    useCallback(() => {
      if (__DEV__ || !isUpdatesEnabled) {
        return;
      }

      runTask(async () => {
        await checkForUpdateAsync();
      });
    }, [runTask])
  );
  useFocusEffect(
    useCallback(() => {
      if (isUpdatePending) {
        runTask(reloadAsync);
      }
    }, [isUpdatePending, runTask])
  );

  return {
    isUpdateAvailable,
    handleDownloadUpdate: () => {
      runTask(async () => {
        await fetchUpdateAsync();
      });
    },
  };
};

const SessionRefreshing = () => {
  const { t } = useTranslation();
  const isRefreshing = useAtomValue(sessionActivityAtom) === "refreshing";

  if (!isRefreshing) {
    return null;
  }

  return (
    <Row alignment="center" spacing={8}>
      <RNHostView matchContents>
        <ActivityIndicator size="small" />
      </RNHostView>
      <AppText variant="caption" tone="muted">
        {t("sessionRefreshing")}
      </AppText>
    </Row>
  );
};

const ProfileHeader = () => {
  const { t, locale } = useTranslation();
  const user = useAtomValue(persistence.sessionAtom);
  const { data, error } = useGetUser(user ? { id: user.id } : undefined);
  const header = toProfileHeaderView(data, locale);

  useReportDefect(TRACER_QUERY_ON_ERROR, error);

  return (
    <Row alignment="center" spacing={16}>
      <RNHostView matchContents>
        <Image
          testID="profile-image"
          source={header.image}
          placeholder={{ blurhash: BLURHASH }}
          transition={1000}
          contentFit="cover"
          style={{
            borderRadius: AVATAR_SIZE / 2,
            height: AVATAR_SIZE,
            width: AVATAR_SIZE,
          }}
        />
      </RNHostView>

      <Column spacing={4}>
        <AppText variant="heading">{header.username}</AppText>
        <AppText variant="caption">{header.email}</AppText>
        {header.birthDate === null ? null : (
          <AppText variant="caption" tone="muted">
            {header.birthDate}
          </AppText>
        )}
        {error === null ? null : (
          <AppText testID="profile-error" variant="caption" tone="danger">
            {failureMessage(toFailure(error), t)}
          </AppText>
        )}
        <SessionRefreshing />
        <Button variant="outlined" label={t("editProfile")} />
      </Column>
    </Row>
  );
};

export { BaseErrorBoundary as ErrorBoundary } from "@/components/base-error-boundary";

const TabsProfileScreen = () => {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const { top } = useSafeAreaInsets();
  const themeSheet = useBaseSheet();
  const languageSheet = useBaseSheet();
  const { isUpdateAvailable, handleDownloadUpdate } = useUpdateCheck();

  const chevron = (
    <Icon name={ICONS.chevronRight} size={14} color={colors.mutedText} />
  );

  return (
    <View
      style={{
        backgroundColor: colors.groupedBackground,
        flex: 1,
        paddingTop: top,
      }}
    >
      <AppHost style={{ flex: 1 }}>
        <FieldGroup>
          <FieldGroup.Section>
            <ProfileHeader />
          </FieldGroup.Section>

          <FieldGroup.Section>
            <ListItem
              testID="profile-theme"
              leading={
                <Icon
                  name={ICONS.dark}
                  size={ICON_SIZE}
                  color={colors.primary}
                />
              }
              trailing={chevron}
              onPress={themeSheet.handleOpen}
            >
              {t("theme")}
            </ListItem>
            <ListItem
              testID="profile-language"
              leading={
                <Icon
                  name={ICONS.language}
                  size={ICON_SIZE}
                  color={colors.primary}
                />
              }
              trailing={chevron}
              onPress={languageSheet.handleOpen}
            >
              {t("language")}
            </ListItem>
          </FieldGroup.Section>

          <FieldGroup.Section>
            {isUpdateAvailable ? (
              <ListItem
                testID="profile-update"
                leading={
                  <Icon
                    name={ICONS.download}
                    size={ICON_SIZE}
                    color={colors.primary}
                  />
                }
                trailing={chevron}
                onPress={handleDownloadUpdate}
              >
                {t("downloadAndInstallUpdate")}
              </ListItem>
            ) : null}
            <ListItem
              testID="profile-logout"
              leading={
                <Icon
                  name={ICONS.logout}
                  size={ICON_SIZE}
                  color={colors.danger}
                />
              }
              onPress={() => {
                void appRuntime.runPromise(endSession);
              }}
            >
              <AppText tone="danger">{t("logout")}</AppText>
            </ListItem>

            <FieldGroup.SectionFooter>
              <AppText variant="caption" tone="muted">
                {`Version ${nativeApplicationVersion ?? "-"} Build ${nativeBuildVersion ?? "-"}`}
              </AppText>
            </FieldGroup.SectionFooter>
          </FieldGroup.Section>
        </FieldGroup>
      </AppHost>

      <ProfileThemeChanger
        isPresented={themeSheet.isPresented}
        onDismiss={themeSheet.handleClose}
      />
      <ProfileLanguageChanger
        isPresented={languageSheet.isPresented}
        onDismiss={languageSheet.handleClose}
      />
    </View>
  );
};

export default TabsProfileScreen;
