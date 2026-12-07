export const PODCAST_COVERS = [
  { label: "IT News", path: "/covers/it-news.jpg", keywords: ["it news", "новости"] },
  { label: "DevTalk", path: "/covers/dev-talk.jpg", keywords: ["devtalk", "dev talk", "разработ"] },
  { label: "Tech Podcast", path: "/covers/tech0-podcast.jpg", keywords: ["tech", "тех"] },
  { label: "IT Hub", path: "/covers/it-hub.jpg", keywords: ["it hub", "ithub", "хаб"] },
  { label: "English", path: "/covers/english.jpg", keywords: ["english", "англ"] },
  { label: "Global", path: "/covers/global.jpg", keywords: ["global", "мир", "глобал"] },
  { label: "Техно Утро", path: "/covers/techno-utro.jpg", keywords: ["techno", "техно", "утро"] },
];

export function resolvePodcastCover(podcast) {
  const rawCover = (podcast?.coverUrl || "").trim();
  if (rawCover && !rawCover.includes("via.placeholder.com")) {
    return rawCover;
  }

  const title = (podcast?.title || "").toLowerCase();
  const matched = PODCAST_COVERS.find((item) =>
    item.keywords.some((kw) => title.includes(kw))
  );

  return matched ? matched.path : "/covers/tech0-podcast.jpg";
}