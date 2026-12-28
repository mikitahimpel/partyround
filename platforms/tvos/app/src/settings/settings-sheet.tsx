import { useAtom, useAtomValue } from "@effect/atom-react";
import { QrCode, stageColors, stageType, tvSafeArea } from "@partyround/tvos-ui";
import { uiLocales } from "@partyround/schema";
import Constants from "expo-constants";
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  BackHandler,
  ScrollView,
  StyleSheet,
  Text,
  TVEventControl,
  TVFocusGuideView,
  View,
} from "react-native";
import Animated, { ReduceMotion, SlideInRight, SlideOutRight } from "react-native-reanimated";

import { hostOf } from "@partyround/client-display";
import { languageNames, type TvCopy } from "../i18n/tv-copy.ts";
import { useTvCopy } from "../i18n/use-tv-copy.ts";
import { systemLanguages, tvSettingsAtom } from "./settings-atoms.ts";
import { SettingsRow, SettingsSection } from "./settings-list.tsx";
import { type LanguageChoice, systemLocaleOf } from "./tv-settings.ts";

const WEBSITE_URL = "https://partyround.day";
// Wide enough for the longest Russian row; the game stays in view to its left.
const PANEL_WIDTH = 860;
const WEBSITE_QR_SIZE = 200;
const SLIDE_MS = 260;

const panelEnter = SlideInRight.duration(SLIDE_MS).reduceMotion(ReduceMotion.System);
const panelExit = SlideOutRight.duration(SLIDE_MS).reduceMotion(ReduceMotion.System);

/**
 * While settings are open, Menu belongs to them: it steps back a page, then closes them.
 * Closed, the app gives Menu back to tvOS, which leaves the app as usual.
 */
function useMenuKey(onMenu: () => void) {
  useEffect(() => {
    TVEventControl.enableTVMenuKey();
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      onMenu();
      return true;
    });
    return () => {
      subscription.remove();
      TVEventControl.disableTVMenuKey();
    };
  }, [onMenu]);
}

type Page = "settings" | "language";

const versionLabel = (): string => {
  const version = Constants.expoConfig?.version ?? "";
  const build = Constants.expoConfig?.ios?.buildNumber;
  return build === undefined ? version : `${version} (${build})`;
};

const languageLabel = (choice: LanguageChoice, copy: TvCopy): string =>
  choice === "system"
    ? copy.settings.systemLanguage(languageNames[systemLocaleOf(systemLanguages)])
    : languageNames[choice];

const LANGUAGE_CHOICES: ReadonlyArray<LanguageChoice> = ["system", ...uiLocales];

function LanguagePage() {
  const copy = useTvCopy();
  const [settings, setSettings] = useAtom(tvSettingsAtom);
  return (
    <SettingsSection footer={copy.settings.languageFooter}>
      {LANGUAGE_CHOICES.map((choice) => (
        <SettingsRow
          key={choice}
          label={languageLabel(choice, copy)}
          checked={settings.language === choice}
          preferredFocus={settings.language === choice}
          onPress={() => setSettings({ ...settings, language: choice })}
        />
      ))}
    </SettingsSection>
  );
}

type MainPageProps = {
  readonly pairedRoom: string | null;
  readonly onLanguage: () => void;
  readonly onPairAgain: () => void;
};

function MainPage({ pairedRoom, onLanguage, onPairAgain }: MainPageProps) {
  const tvCopy = useTvCopy();
  const copy = tvCopy.settings;
  const settings = useAtomValue(tvSettingsAtom);
  const confirmPairAgain = () =>
    Alert.alert(copy.pairAgainConfirmTitle, copy.pairAgainConfirmMessage, [
      { text: copy.cancel, style: "cancel" },
      { text: copy.pairAgainConfirm, style: "destructive", onPress: onPairAgain },
    ]);
  return (
    <>
      <SettingsSection>
        <SettingsRow
          label={copy.language}
          value={languageLabel(settings.language, tvCopy)}
          opensPage
          preferredFocus
          onPress={onLanguage}
        />
      </SettingsSection>
      {pairedRoom === null ? null : (
        <SettingsSection title={copy.pairing} footer={copy.pairAgainFooter(pairedRoom)}>
          <SettingsRow label={copy.pairAgain} destructive onPress={confirmPairAgain} />
        </SettingsSection>
      )}
      <SettingsSection title={copy.about}>
        <SettingsRow label={copy.version} value={versionLabel()} />
        <SettingsRow label={copy.website} value={hostOf(WEBSITE_URL)} />
      </SettingsSection>
      <View style={styles.website}>
        <QrCode value={WEBSITE_URL} size={WEBSITE_QR_SIZE} />
        <Text style={styles.websiteNote}>{copy.websiteFooter}</Text>
      </View>
    </>
  );
}

type SettingsSheetProps = {
  readonly visible: boolean;
  /** The code of the room this TV shows; null while it is not paired. */
  readonly pairedRoom: string | null;
  readonly onClose: () => void;
  readonly onPairAgain: () => void;
};

type OpenSheetProps = Omit<SettingsSheetProps, "visible">;

function OpenSheet({ pairedRoom, onClose, onPairAgain }: OpenSheetProps) {
  const copy = useTvCopy().settings;
  const [page, setPage] = useState<Page>("settings");
  const back = useCallback(
    () => (page === "settings" ? onClose() : setPage("settings")),
    [page, onClose],
  );
  useMenuKey(back);
  const pairAgain = () => {
    onClose();
    onPairAgain();
  };
  return (
    <View style={styles.backdrop} pointerEvents="box-none">
      <Animated.View entering={panelEnter} exiting={panelExit} style={styles.panel}>
        <TVFocusGuideView autoFocus trapFocusUp trapFocusDown trapFocusLeft trapFocusRight>
          <Text style={styles.title}>{page === "settings" ? copy.title : copy.language}</Text>
          <ScrollView contentContainerStyle={styles.list}>
            {page === "settings" ? (
              <MainPage
                pairedRoom={pairedRoom}
                onLanguage={() => setPage("language")}
                onPairAgain={pairAgain}
              />
            ) : (
              <LanguagePage />
            )}
          </ScrollView>
        </TVFocusGuideView>
      </Animated.View>
    </View>
  );
}

/**
 * Settings slide over the right of the screen, drawn in the same tree as the room, which keeps
 * playing, undimmed, to the left. Each opening starts on the main list.
 */
export function SettingsSheet({ visible, ...sheet }: SettingsSheetProps) {
  return visible ? <OpenSheet {...sheet} /> : null;
}

const styles = StyleSheet.create({
  // Transparent on purpose: the room stays as bright as it was, only the panel covers it.
  backdrop: { ...StyleSheet.absoluteFill, flexDirection: "row", justifyContent: "flex-end" },
  panel: {
    width: PANEL_WIDTH,
    backgroundColor: stageColors.card,
    borderLeftWidth: 2,
    borderLeftColor: stageColors.cardBorder,
    paddingTop: tvSafeArea.top,
    paddingBottom: tvSafeArea.bottom,
    paddingLeft: 56,
    paddingRight: tvSafeArea.horizontal,
  },
  title: {
    ...stageType.title,
    color: stageColors.text,
    paddingHorizontal: 28,
    marginBottom: 36,
  },
  list: { gap: 40, paddingVertical: 12 },
  website: { flexDirection: "row", alignItems: "center", gap: 32, paddingHorizontal: 28 },
  websiteNote: {
    flex: 1,
    fontSize: 26,
    lineHeight: 35,
    color: stageColors.textMuted,
  },
});
