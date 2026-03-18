import { createDarkTheme, type BrandVariants } from "@fluentui/react-components";

const vibeBrand: BrandVariants = {
  10: "#050214",
  20: "#1a0f3a",
  30: "#2b1560",
  40: "#3a1a80",
  50: "#4a209e",
  60: "#5b28bb",
  70: "#6d3fd0",
  80: "#7f56e0",
  90: "#926eee",
  100: "#a487f5",
  110: "#b6a0fa",
  120: "#c8b9fd",
  130: "#d9d2fe",
  140: "#eae5ff",
  150: "#f5f2ff",
  160: "#faf9ff",
};

export const vibeTheme = {
  ...createDarkTheme(vibeBrand),
  colorBrandBackground: "#7f56e0",
  colorBrandBackgroundHover: "#926eee",
  colorBrandBackgroundPressed: "#6d3fd0",
  colorNeutralBackground1: "#0a0a12",
  colorNeutralBackground2: "#12121e",
  colorNeutralBackground3: "#1a1a2e",
  colorNeutralForeground1: "#e8e8f0",
  colorNeutralForeground2: "#a0a0b8",
  fontFamilyBase: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
};
