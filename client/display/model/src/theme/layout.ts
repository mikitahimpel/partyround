// tvOS HIG safe area for a 1920×1080 pt screen: TVs overscan up to 60 pt top and bottom and
// 80 pt at the sides, so nothing important is drawn there.
export const tvSafeArea = {
  top: 60,
  bottom: 60,
  horizontal: 80,
} as const;
