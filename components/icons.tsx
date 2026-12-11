export const Icon = ({ d, size = 18, stroke = 1.6 }: { d: string; size?: number; stroke?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);
export const I = {
  box: "M3 8.5 12 4l9 4.5v7L12 20l-9-4.5v-7Zm0 0 9 4.5m0 0 9-4.5M12 13v7",
  grid: "M4 4h6v6H4V4Zm10 0h6v6h-6V4ZM4 14h6v6H4v-6Zm10 0h6v6h-6v-6Z",
  cal: "M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7Zm0 4h16M8 3v4m8-4v4",
  bolt: "M13 2 4 14h6l-1 8 9-12h-6l1-8Z",
  gauge: "M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm0 0 4-4M4 19a9 9 0 1 1 16 0",
  doc: "M7 3h7l4 4v14H7V3Zm7 0v5h4M9 13h6M9 17h6",
  box2: "M4 9h16v10H4V9Zm2 0V6h12v3M9 13h6",
  gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8-3-2-.5-.6-1.5 1-1.8-1.6-1.6-1.8 1-1.5-.6L13 4h-2l-.5 2-1.5.6-1.8-1L5.6 7l1 1.8L6 10.3 4 11v2l2 .5.6 1.5-1 1.8 1.6 1.6 1.8-1 1.5.6.5 2h2l.5-2 1.5-.6 1.8 1 1.6-1.6-1-1.8.6-1.5 2-.5v-2Z",
  out: "M15 4h5v5M20 4l-9 9M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5",
  bell: "M6 9a6 6 0 1 1 12 0c0 4 2 5 2 5H4s2-1 2-5Zm4 9a2 2 0 0 0 4 0",
  moon: "M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z",
  sun: "M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0-14v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4M5.6 18.4 7 17m10-10 1.4-1.4",
  chat: "M4 5h16v11H9l-5 4V5Z",
  mic: "M12 4a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V7a3 3 0 0 1 3-3Zm-7 8a7 7 0 0 0 14 0M12 19v3",
  pin: "M12 21s7-6.3 7-11a7 7 0 1 0-14 0c0 4.7 7 11 7 11Zm0-8a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  temp: "M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm0 0V6a2 2 0 1 0-4 0v8a4 4 0 1 0 4 0Z",
  drop: "M12 3s6 6.5 6 10.5A6 6 0 0 1 6 13.5C6 9.5 12 3 12 3Z",
  cube: "M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Zm0 0v9m0 0 8-4.5M12 12 4 7.5",
  flatcar: "M3 14h18M5 14v3m14-3v3M7 17a2 2 0 1 0 0-.1M17 17a2 2 0 1 0 0-.1",
  weight: "M7 8h10l3 12H4L7 8Zm3 0a2 2 0 1 1 4 0",
  status: "M4 12h4l2-5 3 10 2-5h5",
  chev: "m9 6 6 6-6 6",
  dots: "M12 6h.01M12 12h.01M12 18h.01",
  reset: "M4 12a8 8 0 1 0 3-6.2M4 4v4h4",
  minus: "M5 12h14",
  plus: "M12 5v14M5 12h14",
};
