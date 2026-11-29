// Reference colour scales for cheap test strips (typical printed charts on the tube).
// The user taps the pad colour they see; the value comes from the chosen swatch.
export type StripScale = { key: "nitrate" | "hardness" | "ph"; unit: string; steps: { value: number; color: string }[] };

export const STRIPS: StripScale[] = [
  {
    key: "nitrate",
    unit: "мг/л NO₃",
    steps: [
      { value: 0, color: "#F4F1EC" },
      { value: 10, color: "#F2DDE6" },
      { value: 25, color: "#E9B6CC" },
      { value: 50, color: "#D97FA8" },
      { value: 100, color: "#B9447F" },
      { value: 250, color: "#8E1F5C" },
    ],
  },
  {
    key: "hardness",
    unit: "ммоль/л",
    steps: [
      { value: 1, color: "#3E8E5E" },
      { value: 3, color: "#6E8C4C" },
      { value: 5, color: "#93834A" },
      { value: 7, color: "#A96E52" },
      { value: 10, color: "#A4506A" },
      { value: 14, color: "#8A3B78" },
    ],
  },
  {
    key: "ph",
    unit: "pH",
    steps: [
      { value: 5.5, color: "#E3B23C" },
      { value: 6.2, color: "#C9BC3E" },
      { value: 6.8, color: "#97B548" },
      { value: 7.4, color: "#5FA35A" },
      { value: 8.0, color: "#3F8C7A" },
      { value: 8.6, color: "#33698E" },
    ],
  },
];
