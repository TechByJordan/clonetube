// Sample feed for M1. M5 replaces this with the published-videos query.
const still = (sky: string, glow: string, ground: string, x: number) =>
  `linear-gradient(to top, ${ground} 0 26%, transparent 26.4%), radial-gradient(circle at ${x}% 70%, ${glow} 0 11%, transparent 48%), ${sky}`;

export const placeholderVideos = [
  { id: "1", title: "Restoring a 1968 reel-to-reel deck, start to finish", channelName: "Slow Repair", published: "3 hours ago", durationSeconds: 2538, isMembersOnly: false, still: still("#3a2230", "#d98a5b", "#1c1118", 68) },
  { id: "2", title: "Night train across the Karst plateau", channelName: "Window Seat", published: "8 hours ago", durationSeconds: 4325, isMembersOnly: false, still: still("#152a42", "#6fa3bd", "#0b1520", 24) },
  { id: "3", title: "Full studio session: tracking drums with two microphones", channelName: "Room Tone", published: "Yesterday", durationSeconds: 3127, isMembersOnly: true, still: still("#3b1f4a", "#b277bd", "#1a0e22", 50) },
  { id: "4", title: "Why sourdough stalls in winter", channelName: "Proof Box", published: "Yesterday", durationSeconds: 754, isMembersOnly: false, still: still("#4a3a26", "#dfc08a", "#211910", 38) },
  { id: "5", title: "Hand-cutting dovetails without a jig", channelName: "Bench Notes", published: "2 days ago", durationSeconds: 1112, isMembersOnly: false, still: still("#26382f", "#93b58c", "#111b16", 74) },
  { id: "6", title: "Reading the tide: a week with the harbour pilots", channelName: "Window Seat", published: "3 days ago", durationSeconds: 1986, isMembersOnly: false, still: still("#17383d", "#7cc0b6", "#0a1c1f", 58) },
  { id: "7", title: "Members Q&A: pricing repair work, tools I regret buying, and what comes next", channelName: "Slow Repair", published: "4 days ago", durationSeconds: 3661, isMembersOnly: true, still: still("#40201f", "#cf6f5c", "#1d0e0e", 30) },
  { id: "8", title: "Mixing a quiet record for loud rooms", channelName: "Room Tone", published: "5 days ago", durationSeconds: 1429, isMembersOnly: false, still: still("#23254a", "#8088cf", "#0f1024", 80) },
  { id: "9", title: "Three doughs, one oven, ninety minutes", channelName: "Proof Box", published: "6 days ago", durationSeconds: 5402, isMembersOnly: false, still: still("#4b2c1f", "#e0a06c", "#22130d", 46) },
  { id: "10", title: "Sharpening from scratch", channelName: "Bench Notes", published: "1 week ago", durationSeconds: 48, isMembersOnly: false, still: still("#2d3138", "#a3adb8", "#14171b", 64) },
  { id: "11", title: "The last lighthouse keeper on the northern route", channelName: "Window Seat", published: "1 week ago", durationSeconds: 2204, isMembersOnly: false, still: still("#1d2f4d", "#d9b27c", "#0c1523", 20) },
  { id: "12", title: "Workshop tour, with every drawer opened", channelName: "Bench Notes", published: "2 weeks ago", durationSeconds: 1575, isMembersOnly: true, still: still("#333a22", "#b9bd70", "#181b0f", 54) },
];
