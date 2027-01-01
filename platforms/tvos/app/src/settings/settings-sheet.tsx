import { useAtom, useAtomValue } from "@effect/atom-react";
import {
  Material,
  nativeTokens,
  QrCode,
  stageColors,
  StageText,
  tvSafeArea,
  TV_QR_SIZE,
} from "@partyround/tvos-ui";
import { uiLocales } from "@partyround/schema";
import Constants from "expo-constants";
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  BackHandler,
  ScrollView,
  StyleSheet,
  TVEventControl,
  TVFocusGuideView,
  View,
} from "react-native";
import Animated, { ReduceMotion, SlideInRight, SlideOutRight } from "react-native-reanimated";

import { hostOf } from "@partyround/client-display";
import type { DisplayCredentials } from "@partyround/client-session";
import type { LinkedOwner } from "@partyround/protocol-display";
import { languageNames, type TvCopy } from "../i18n/tv-copy.ts";
import { useTvCopy } from "../i18n/use-tv-copy.ts";
import { systemLanguages, tvSettingsAtom } from "./settings-atoms.ts";
import { SettingsRow, SettingsSection } from "./settings-list.tsx";
import { SignInPage } from "./sign-in-page.tsx";
import { type LanguageChoice, systemLocaleOf } from "./tv-settings.ts";

const WEBSITE_URL = "https://partyround.day";
// Wide enough for the longest Russian row; the game stays in view to its left.
const PANEL_WIDTH = 860;
// The panel stands on the stage as a hero card, inside the safe area, not as an edge-to-edge
// slab: the same raised material and corner as the room's main card.
const PANEL_INSET = 40;
const PANEL_PADDING = 40;
const SLIDE_MS = 260;
// Long enough to read who signed in before the list comes back.
const SIGNED_IN_NOTICE_MS = 2_500;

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

type Page = "settings" | "language" | "signIn";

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

/** This TV's link to an account: who it is, and whether a sign-in is possible at all. */
export interface TvAccount {
  /** The TV's own credentials, once it has registered; the demo has none. */
  readonly display: DisplayCredentials | null;
  readonly owner: LinkedOwner | null;
}

type AccountSectionProps = {
  readonly account: TvAccount;
  readonly onSignIn: () => void;
  readonly onSignOut: () => void;
};

function AccountSection({ account, onSignIn, onSignOut }: AccountSectionProps) {
  const copy = useTvCopy().settings;
  if (account.display === null) return null;
  if (account.owner === null) {
    return (
      <SettingsSection title={copy.account} footer={copy.signInFooter}>
        <SettingsRow label={copy.signIn} opensPage onPress={onSignIn} />
      </SettingsSection>
    );
  }
  const confirmSignOut = () =>
    Alert.alert(copy.signOutConfirmTitle, copy.signOutConfirmMessage, [
      { text: copy.cancel, style: "cancel" },
      { text: copy.signOut, style: "destructive", onPress: onSignOut },
    ]);
  return (
    <SettingsSection title={copy.account} footer={copy.signedInFooter}>
      <SettingsRow label={copy.signedInAs(account.owner.name)} />
      <SettingsRow label={copy.signOut} destructive onPress={confirmSignOut} />
    </SettingsSection>
  );
}

type MainPageProps = {
  readonly pairedRoom: string | null;
  readonly account: TvAccount;
  readonly onLanguage: () => void;
  readonly onSignIn: () => void;
  readonly onSignOut: () => void;
  readonly onPairAgain: () => void;
};

function MainPage(props: MainPageProps) {
  const { pairedRoom, account, onLanguage, onPairAgain } = props;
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
      <AccountSection account={account} onSignIn={props.onSignIn} onSignOut={props.onSignOut} />
      {/* A linked TV follows its host's rooms; pairing it by hand would fight that. */}
      {pairedRoom === null || account.owner !== null ? null : (
        <SettingsSection title={copy.pairing} footer={copy.pairAgainFooter(pairedRoom)}>
          <SettingsRow label={copy.pairAgain} destructive onPress={confirmPairAgain} />
        </SettingsSection>
      )}
      <SettingsSection title={copy.about}>
        <SettingsRow label={copy.version} value={versionLabel()} />
        <SettingsRow label={copy.website} value={hostOf(WEBSITE_URL)} />
      </SettingsSection>
      <View style={styles.website}>
        <QrCode value={WEBSITE_URL} size={TV_QR_SIZE} />
        <StageText role="lead" color={stageColors.textMuted} style={styles.websiteNote}>
          {copy.websiteFooter}
        </StageText>
      </View>
    </>
  );
}

type SettingsSheetProps = {
  readonly visible: boolean;
  /** The code of the room this TV shows; null while it is not paired. */
  readonly pairedRoom: string | null;
  readonly account: TvAccount;
  readonly onClose: () => void;
  readonly onPairAgain: () => void;
  readonly onSignOut: () => void;
};

type OpenSheetProps = Omit<SettingsSheetProps, "visible">;

const titleOf = (page: Page, copy: TvCopy) => {
  if (page === "language") return copy.settings.language;
  if (page === "signIn") return copy.signIn.title;
  return copy.settings.title;
};

// Once a host confirms the code, the page says who signed in, then returns to the list.
function useReturnAfterSignIn(
  page: Page,
  owner: LinkedOwner | null,
  setPage: (page: Page) => void,
) {
  const signedIn = page === "signIn" && owner !== null;
  useEffect(() => {
    if (!signedIn) return;
    const timer = setTimeout(() => setPage("settings"), SIGNED_IN_NOTICE_MS);
    return () => clearTimeout(timer);
  }, [signedIn, setPage]);
}

function OpenSheet({ pairedRoom, account, onClose, onPairAgain, onSignOut }: OpenSheetProps) {
  const tvCopy = useTvCopy();
  const [page, setPage] = useState<Page>("settings");
  useReturnAfterSignIn(page, account.owner, setPage);
  const back = useCallback(
    () => (page === "settings" ? onClose() : setPage("settings")),
    [page, onClose],
  );
  useMenuKey(back);
  const pairAgain = () => {
    onClose();
    onPairAgain();
  };
  const signOut = () => {
    onClose();
    onSignOut();
  };
  return (
    <View style={styles.backdrop} pointerEvents="box-none">
      <Animated.View entering={panelEnter} exiting={panelExit} style={styles.panel}>
        <Material
          name="raised"
          radius={nativeTokens.radius.hero}
          fill={stageColors.card}
          style={styles.card}
          contentStyle={styles.cardContent}
        >
          <TVFocusGuideView
            autoFocus
            trapFocusUp
            trapFocusDown
            trapFocusLeft
            trapFocusRight
            style={styles.fill}
          >
            <StageText role="title" style={styles.title}>
              {titleOf(page, tvCopy)}
            </StageText>
            <ScrollView style={styles.fill} contentContainerStyle={styles.list}>
              {page === "settings" ? (
                <MainPage
                  pairedRoom={pairedRoom}
                  account={account}
                  onLanguage={() => setPage("language")}
                  onSignIn={() => setPage("signIn")}
                  onSignOut={signOut}
                  onPairAgain={pairAgain}
                />
              ) : null}
              {page === "language" ? <LanguagePage /> : null}
              {page === "signIn" && account.display !== null ? (
                <SignInPage display={account.display} owner={account.owner} />
              ) : null}
            </ScrollView>
          </TVFocusGuideView>
        </Material>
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
  // The card keeps the safe area on every side, so all four corners show; a list longer than
  // the card scrolls inside it.
  panel: {
    position: "absolute",
    top: tvSafeArea.top,
    bottom: tvSafeArea.bottom,
    right: tvSafeArea.horizontal,
    width: PANEL_WIDTH - tvSafeArea.horizontal - PANEL_INSET,
  },
  // A flex item's minimum height is its content's by default; zero lets the card stay the
  // panel's height and hand the rest to the scroll view.
  card: { flex: 1, minHeight: 0 },
  cardContent: { padding: PANEL_PADDING, minHeight: 0 },
  fill: { flex: 1, minHeight: 0 },
  title: { marginBottom: 20 },
  // Room at the ends for a focused row's lift, so it is never clipped by the scroll view.
  list: { gap: 28, paddingVertical: 8, paddingHorizontal: 8 },
  website: { flexDirection: "row", alignItems: "center", gap: 32 },
  websiteNote: { flex: 1 },
});
