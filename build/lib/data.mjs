import fs from "node:fs";
import path from "node:path";
import { hostnameOf, sortKey, txt } from "./util.mjs";

export function readJsonFile(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function toRefList(value) {
  const list = Array.isArray(value) ? value : value == null ? [] : [value];
  return list.map(item => Number.parseInt(item, 10)).filter(item => Number.isInteger(item) && item > 0);
}

function mediaUrl(value) {
  const url = txt(value);
  try { return new URL(url).protocol === "https:" ? url : ""; }
  catch { return ""; }
}

function normalizeCorrection(entry) {
  if (entry == null) return null;
  if (typeof entry === "string") return { date: "", text: txt(entry) };
  return { date: txt(entry.date || entry.publishedAt), text: txt(entry.text || entry.note || entry.body || entry.summary), url: txt(entry.url) };
}

function normalizeFigure(raw) {
  if (!raw || typeof raw !== "object") return null;
  const src = mediaUrl(raw.src), sourceUrl = mediaUrl(raw.sourceUrl);
  if (!src || !sourceUrl || !raw.alt || !raw.credit) return null;
  return {
    src, sourceUrl, alt: txt(raw.alt), caption: txt(raw.caption), credit: txt(raw.credit),
    width: Number.isInteger(raw.width) && raw.width > 0 ? raw.width : 1200,
    height: Number.isInteger(raw.height) && raw.height > 0 ? raw.height : 675,
  };
}

function normalizeSection(raw) {
  const paragraphs = Array.isArray(raw.paragraphs) ? raw.paragraphs.map(txt).filter(Boolean) : [];
  return {
    title: txt(raw.title),
    body: typeof raw.body === "string" ? raw.body : "",
    paragraphs,
    table: raw.table && Array.isArray(raw.table.headers) && Array.isArray(raw.table.rows)
      ? { headers: raw.table.headers.map(txt), rows: raw.table.rows.map(row => Array.isArray(row) ? row.map(txt) : []), caption: txt(raw.table.caption) } : null,
    code: raw.code?.text ? { language: txt(raw.code.language), text: txt(raw.code.text), caption: txt(raw.code.caption) } : null,
    diagram: txt(raw.diagram),
    figures: (Array.isArray(raw.figures) ? raw.figures : []).map(normalizeFigure).filter(Boolean),
    links: (Array.isArray(raw.links) ? raw.links : []).map(link => ({ label: txt(link?.label), url: mediaUrl(link?.url) })).filter(link => link.label && link.url),
    video: raw.video?.verified === true && mediaUrl(raw.video.src) && mediaUrl(raw.video.sourceUrl)
      ? { src: mediaUrl(raw.video.src), poster: mediaUrl(raw.video.poster), sourceUrl: mediaUrl(raw.video.sourceUrl), caption: txt(raw.video.caption), credit: txt(raw.video.credit), verified: true } : null,
    stats: (Array.isArray(raw.stats) ? raw.stats : []).map(stat => ({ value: txt(stat?.value), label: txt(stat?.label), note: txt(stat?.note) })).filter(stat => stat.value && stat.label),
    embeds: (Array.isArray(raw.embeds) ? raw.embeds : []).map(normalizeEmbed).filter(Boolean),
    faq: (Array.isArray(raw.faq) ? raw.faq : []).map(item => ({ question: txt(item?.question), answer: txt(item?.answer) })).filter(item => item.question && item.answer),
    sourceRefs: toRefList(raw.sourceRefs),
  };
}

const X_STATUS = /^https:\/\/(?:x|twitter)\.com\/[A-Za-z0-9_]{1,15}\/status\/\d+$/;

// Only official X status URLs with the quoted text are embedded; anything else is dropped.
export function normalizeEmbed(raw) {
  if (!raw || typeof raw !== "object" || raw.type !== "x") return null;
  const url = txt(raw.url);
  if (!X_STATUS.test(url) || !raw.text || !raw.author || !raw.handle) return null;
  return { type: "x", url, text: txt(raw.text), author: txt(raw.author), handle: txt(raw.handle), lang: txt(raw.lang) || "en", postedAt: txt(raw.postedAt), dateLabel: txt(raw.dateLabel), caption: txt(raw.caption) };
}

function hasSectionContent(section) {
  return Boolean(section.title) || Boolean(section.body) || section.paragraphs.length > 0;
}

export function normalizePost(raw) {
  const sections = (Array.isArray(raw.sections) ? raw.sections : []).map(normalizeSection).filter(hasSectionContent);
  const sources = (Array.isArray(raw.sources) ? raw.sources : [])
    .map(source => ({ name: txt(source?.name) || hostnameOf(source?.url), url: txt(source?.url), description: txt(source?.description) })).filter(source => source.url);
  const resources = (Array.isArray(raw.resources) ? raw.resources : [])
    .map(resource => ({ name: txt(resource?.name), url: txt(resource?.url), description: txt(resource?.description), type: txt(resource?.type) })).filter(resource => resource.url && resource.name);
  const videos = (Array.isArray(raw.videos) ? raw.videos : [])
    .filter(video => video && video.verified === true && /^[\w-]{6,}$/.test(txt(video.youtubeId)))
    .map(video => ({ youtubeId: txt(video.youtubeId), title: txt(video.title), channel: txt(video.channel), sourceUrl: txt(video.sourceUrl), verified: true }));
  const corrections = (Array.isArray(raw.corrections) ? raw.corrections : []).map(normalizeCorrection).filter(entry => entry && entry.text);
  const publishedAt = txt(raw.publishedAt);
  // announcedAt is the original news announcement date. Legacy entries only
  // carry a date-only publishedAt, so mirror it there instead of losing it.
  const announcedAt = txt(raw.announcedAt) || (/^\d{4}-\d{2}-\d{2}$/.test(publishedAt) ? publishedAt : "");
  return {
    slug: txt(raw.slug), title: txt(raw.title), seoTitle: txt(raw.seoTitle), summary: txt(raw.summary), category: txt(raw.category) || "기타",
    announcedAt, publishedAt, verifiedAt: txt(raw.verifiedAt), status: txt(raw.status),
    tags: (Array.isArray(raw.tags) ? raw.tags : []).map(txt).filter(Boolean),
    image: mediaUrl(raw.image), imageAlt: txt(raw.imageAlt), imageCredit: txt(raw.imageCredit),
    imageWidth: Number.isInteger(raw.imageWidth) && raw.imageWidth > 0 ? raw.imageWidth : 0,
    imageHeight: Number.isInteger(raw.imageHeight) && raw.imageHeight > 0 ? raw.imageHeight : 0,
    imageSourceUrl: mediaUrl(raw.imageSourceUrl), imageCaption: txt(raw.imageCaption),
    // Raster share image (1200px+) when the cover itself is an SVG or smaller.
    ogImage: mediaUrl(raw.ogImage),
    ogImageWidth: Number.isInteger(raw.ogImageWidth) && raw.ogImageWidth > 0 ? raw.ogImageWidth : 0,
    ogImageHeight: Number.isInteger(raw.ogImageHeight) && raw.ogImageHeight > 0 ? raw.ogImageHeight : 0,
    editorNote: txt(raw.editorNote), keyPoints: (Array.isArray(raw.keyPoints) ? raw.keyPoints : []).map(txt).filter(Boolean),
    sections, sources, sourceRefs: toRefList(raw.sourceRefs), resources, videos, corrections,
    reviewStatus: txt(raw.reviewStatus), reviewed: raw._reviewed === true,
    // searchIndex:false keeps the page readable and linked but out of search results and the sitemap.
    searchIndex: raw.searchIndex !== false,
    summaryBox: raw.summaryBox !== false,
  };
}

// Overrides replace fields for a matching slug; unknown slugs are appended.
// The original arrays are never mutated.
export function mergePosts(basePosts, reviewedPosts) {
  const list = (Array.isArray(basePosts) ? basePosts : []).map(post => ({ ...post }));
  const indexBySlug = new Map();
  list.forEach((post, index) => { if (post?.slug) indexBySlug.set(post.slug, index); });
  for (const entry of Array.isArray(reviewedPosts) ? reviewedPosts : []) {
    if (!entry?.slug) continue;
    if (indexBySlug.has(entry.slug)) {
      const index = indexBySlug.get(entry.slug);
      list[index] = { ...list[index], ...entry, _reviewed: true };
    } else {
      indexBySlug.set(entry.slug, list.length);
      list.push({ ...entry, _reviewed: true });
    }
  }
  return list.map(normalizePost).filter(post => post.slug);
}

export function loadPosts({ contentPath, reviewedPath }) {
  if (!contentPath || !fs.existsSync(contentPath)) throw new Error(`posts data not found: ${contentPath}`);
  const base = readJsonFile(contentPath);
  if (!Array.isArray(base)) throw new Error(`posts data must be an array: ${contentPath}`);
  const reviewed = reviewedPath && fs.existsSync(reviewedPath) ? readJsonFile(reviewedPath) : [];
  if (!Array.isArray(reviewed)) throw new Error(`reviewed posts must be an array: ${reviewedPath}`);
  // New long-form articles live in individual files next to the legacy overrides.
  const articlesDir = reviewedPath ? path.join(path.dirname(reviewedPath), "articles") : "";
  const authored = articlesDir && fs.existsSync(articlesDir)
    ? fs.readdirSync(articlesDir).filter(name => name.endsWith(".json")).sort().map(name => readJsonFile(path.join(articlesDir, name))) : [];
  const slugs = new Set();
  for (const article of authored) {
    if (!article?.slug || slugs.has(article.slug)) throw new Error("Authored article slug is missing or duplicated");
    slugs.add(article.slug);
  }
  return mergePosts(base, [...reviewed, ...authored]);
}

export function sortPosts(posts) {
  return posts.map((post, index) => ({ post, index })).sort((a, b) => {
    const diff = sortKey(b.post.publishedAt) - sortKey(a.post.publishedAt);
    return diff !== 0 ? diff : a.index - b.index;
  }).map(({ post }) => post);
}

export function hasEvidence(post) {
  return post.sources.length > 0 || post.sourceRefs.length > 0;
}

// Preserve older links while excluding explicitly unverified articles from discovery.
export function isIndexable(post) {
  return post.reviewStatus !== "unverified" && hasEvidence(post);
}

// Command walkthroughs open straight into the steps; the summary box is only for
// explainer posts, and any post can switch it off with summaryBox:false.
export function showsKeyPoints(post) {
  if (!post.keyPoints?.length || post.summaryBox === false) return false;
  return (post.sections || []).filter((section) => section.code).length < 2;
}

// Pages that stay public but ask search engines not to index them.
export function isSearchIndexed(post) {
  return isIndexable(post) && post.searchIndex !== false;
}

// "개발 도구", "개발도구", "AI·개발도구" are the same shelf for related links.
export function categoryKey(category) {
  const key = String(category || "").replace(/[\s·,/]+/gu, "").toLowerCase();
  if (/개발도구/.test(key)) return "개발도구";
  if (/보안/.test(key)) return "보안";
  if (/요금제|ai서비스|업무도구/.test(key)) return "ai서비스";
  return key;
}

// Topic families let a Gemini how-to find other Gemini posts before unrelated ones in the same shelf.
const TOPICS = [
  ["chatgpt", /챗gpt|챗지피티|chatgpt|openai|코덱스|codex/u],
  ["claude", /클로드|claude|anthropic/u],
  ["gemini", /제미나이|gemini|구글|google/u],
  ["copilot", /코파일럿|copilot|github|깃허브/u],
  ["perplexity", /퍼플렉시티|perplexity/u],
  ["pickle", /피클|pickle/u],
  ["mcp", /mcp/u],
  ["browser", /브라우저|browser|크롬|chrome/u],
  ["localllm", /로컬 llm|llama|gguf|qwen|오픈웨이트/u],
  ["linux", /리눅스|linux|bash|wsl|우분투|ubuntu/u],
  ["windows", /윈도우|windows/u],
  ["cloudflare", /cloudflare/u],
  ["security", /보안|취약점|cve|백도어|공급망|유출/u],
  ["git", /(?:^|[\s,-])git(?:[\s,-]|$)|커밋/u],
];

export function topicKeys(post) {
  const text = [post.title, post.slug, ...(post.tags || [])].join(" ").toLowerCase();
  return new Set(TOPICS.filter(([, pattern]) => pattern.test(text)).map(([key]) => key));
}

export function relatedPosts(post, posts, limit = 3) {
  const own = categoryKey(post.category);
  const ownTopics = topicKeys(post);
  const ownTags = new Set(post.tags || []);
  return posts.filter(item => item.slug !== post.slug && isSearchIndexed(item)).map(item => {
    const sameCategory = categoryKey(item.category) === own ? 3 : 0;
    const sharedTopics = [...topicKeys(item)].filter(key => ownTopics.has(key)).length * 2;
    const sharedTags = (item.tags || []).filter(tag => ownTags.has(tag)).length * 2;
    return { item, score: sameCategory + sharedTopics + sharedTags };
  }).filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || sortKey(b.item.publishedAt) - sortKey(a.item.publishedAt)).slice(0, limit).map(({ item }) => item);
}

// Links to pages kept out of search (noindex) are not offered as related reading.
export function hiddenArticlePaths(posts) {
  return new Set(posts.filter(item => !isSearchIndexed(item)).map(item => `/articles/${item.slug}/`));
}

export function linksToHiddenArticle(url, hiddenPaths, baseUrl) {
  if (!url || !hiddenPaths.size) return false;
  try {
    const target = new URL(url, baseUrl);
    const site = new URL(baseUrl);
    if (target.hostname.replace(/^www\./, "") !== site.hostname.replace(/^www\./, "")) return false;
    const pathname = target.pathname.endsWith("/") ? target.pathname : `${target.pathname}/`;
    return hiddenPaths.has(pathname);
  } catch {
    return false;
  }
}
