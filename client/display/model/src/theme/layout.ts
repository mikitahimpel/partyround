// Safe area of a 1920×1080 pt screen. The tvOS HIG asks for 60 pt top and bottom and 80 pt at
// the sides, where TVs may overscan; the sides keep 90 pt, a little more room for sets that crop
// further. The stages are laid out to the 960 pt height the HIG's 60 pt leaves.
export const tvSafeArea = {
  top: 60,
  bottom: 60,
  horizontal: 90,
} as const;
