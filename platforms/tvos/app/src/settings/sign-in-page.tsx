import { useAtom, useAtomValue } from "@effect/atom-react";
import { type DisplayCredentials, startDisplayLinkAtom } from "@partyround/client-session";
import type { LinkCode, LinkedOwner } from "@partyround/protocol-display";
import {
  clockLabel,
  materialShadow,
  nativeTokens,
  QrCode,
  secondsUntil,
  stageColors,
  StageText,
  TV_QR_SIZE,
} from "@partyround/tvos-ui";
import { AsyncResult } from "effect/reactivity";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";

import { nowAtom } from "@partyround/client-display";
import { useTvCopy } from "../i18n/use-tv-copy.ts";
import { tvLinks } from "../state/display-atoms.ts";

const CODE_FONT_SIZE = 96;
// Wide tracking keeps similar glyphs apart when read from the sofa, as on the pairing tile.
const CODE_TRACKING = 10;

const withoutScheme = (url: string) => url.replace(/^https?:\/\//, "");

function CodeToEnter({ link }: { readonly link: LinkCode }) {
  const copy = useTvCopy().signIn;
  const now = AsyncResult.getOrElse(useAtomValue(nowAtom), () => Date.now());
  return (
    <View style={styles.page}>
      <View style={styles.lines}>
        <StageText role="lead" color={stageColors.textMuted}>
          {copy.open}
        </StageText>
        <StageText role="title">{withoutScheme(tvLinks.linkPage)}</StageText>
        <StageText role="lead" color={stageColors.textMuted}>
          {copy.enterCode}
        </StageText>
      </View>
      <View style={styles.codeFace}>
        <StageText role="hero" mono color={stageColors.ink} numberOfLines={1} style={styles.code}>
          {link.code}
        </StageText>
      </View>
      <View style={styles.scan}>
        <QrCode value={tvLinks.linkUrlOf(link.code)} size={TV_QR_SIZE} />
        <StageText role="body" color={stageColors.textMuted} style={styles.scanNote}>
          {copy.scan}
        </StageText>
      </View>
      <StageText role="body" color={stageColors.textMuted}>
        {copy.expiresIn(clockLabel(secondsUntil(link.expiresAt, now)))}
      </StageText>
    </View>
  );
}

// A code that ran out is replaced by a fresh one, so the page never shows a dead code.
function useFreshCode(display: DisplayCredentials) {
  const [result, start] = useAtom(startDisplayLinkAtom);
  const now = AsyncResult.getOrElse(useAtomValue(nowAtom), () => Date.now());
  const expired = AsyncResult.isSuccess(result) && result.value.expiresAt <= now;
  useEffect(() => {
    start(display);
  }, [display, start]);
  useEffect(() => {
    if (expired) start(display);
  }, [display, expired, start]);
  return result;
}

type SignInPageProps = {
  readonly display: DisplayCredentials;
  /** Set as soon as a host confirms the code; the page then says who signed in. */
  readonly owner: LinkedOwner | null;
};

/**
 * Linking the TV to an account, the way TVs sign in: a code here, confirmed on a phone that is
 * already signed in at partyround.day.
 */
export function SignInPage({ display, owner }: SignInPageProps) {
  const copy = useTvCopy().signIn;
  const result = useFreshCode(display);
  if (owner !== null) {
    return <StageText role="title">{copy.done(owner.name)}</StageText>;
  }
  return AsyncResult.match(result, {
    onInitial: () => null,
    onFailure: () => (
      <StageText role="lead" color={stageColors.textMuted}>
        {copy.failed}
      </StageText>
    ),
    onSuccess: ({ value }) => <CodeToEnter link={value} />,
  });
}

const styles = StyleSheet.create({
  page: { gap: 24 },
  // The code to type stands on a cream face, as the pairing code stands on its tile.
  codeFace: {
    alignSelf: "flex-start",
    paddingHorizontal: 36,
    paddingVertical: 14,
    borderRadius: nativeTokens.radius.tile,
    backgroundColor: stageColors.cream,
    boxShadow: materialShadow("face"),
  },
  lines: { gap: 6 },
  code: {
    fontSize: CODE_FONT_SIZE,
    lineHeight: CODE_FONT_SIZE * 1.1,
    fontWeight: "700",
    letterSpacing: CODE_TRACKING,
  },
  scan: { flexDirection: "row", alignItems: "center", gap: 28 },
  scanNote: { flex: 1 },
});
