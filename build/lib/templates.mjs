import {
  assetHref,
  escapeHtml,
  hostnameOf,
  jsonEmbed,
  joinUrl,
  laterDate,
  pageHref,
  readingMinutes,
  sectionParagraphs,
  sortKey,
  toIso,
  toRfc822,
  formatKoreanDate,
  unique,
} from "./util.mjs";
import { hiddenArticlePaths, isIndexable, isSearchIndexed, linksToHiddenArticle, relatedPosts, sortPosts, showsKeyPoints } from "./data.mjs";
import { articleCover, articleExtras, hasEmbeds } from "./rich.mjs";

export const X_WIDGETS_SRC = "https://platform.twitter.com/widgets.js";
import { journalHome, journalHeader } from "./home.mjs";

const esc = escapeHtml;

function searchDescription(value, maxLength = 160) {
  const text = String(value || "").replace(/\s+/gu, " ").trim();
  if (Array.from(text).length <= maxLength) return text;
  const sentences = text.match(/.+?[.!?](?=\s|$)/gu) || [];
  let short = "";
  for (const sentence of sentences) {
    const next = (short + " " + sentence.trim()).trim();
    if (Array.from(next).length > maxLength) break;
    short = next;
  }
  if (Array.from(short).length >= 65) return short;
  const cut = Array.from(text).slice(0, maxLength - 1).join("");
  const space = cut.lastIndexOf(" ");
  return (space >= 75 ? cut.slice(0, space) : cut).trim() + "…";
}


function svgMark() {
  return `<svg class="brand-mark" viewBox="0 0 40 34" role="img" aria-label="고양이 귀 로봇 마스코트" focusable="false"><path d="M8 13 5 3l9 6h12l9-6-3 10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><rect x="4" y="12" width="32" height="20" rx="7" fill="currentColor"/><circle cx="14" cy="21" r="3.1" fill="#79d2ff"/><circle cx="26" cy="21" r="3.1" fill="#79d2ff"/><path d="M15 27h10" stroke="#0b1224" stroke-width="2.4" stroke-linecap="round"/></svg>`;
}

function navToggleIcon() {
  return `<svg class="nav-toggle-icon" viewBox="0 0 20 14" aria-hidden="true" focusable="false"><path d="M1 1h18M1 7h18M1 13h18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
}

function searchIcon() {
  return `<svg class="search-icon" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="m12.8 12.8 5.2 5.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`;
}

function mascotFallbackSvg() {
  return `<svg class="mascot-fallback-svg" viewBox="0 0 220 260" role="img" aria-label="파란 눈의 고양이 귀 로봇"><ellipse cx="110" cy="248" rx="58" ry="9" fill="rgba(0,0,0,.35)"/><path d="M52 74 40 26l46 28h48l46-28-12 48" fill="#dbe2ef" stroke="#aab6cc" stroke-width="3" stroke-linejoin="round"/><rect x="40" y="66" width="140" height="128" rx="38" fill="#eef2f9" stroke="#aab6cc" stroke-width="3"/><rect x="66" y="104" width="88" height="52" rx="20" fill="#101c3d"/><circle cx="90" cy="130" r="11" fill="#79d2ff"/><circle cx="130" cy="130" r="11" fill="#79d2ff"/><circle cx="86" cy="126" r="3.4" fill="#eaf7ff"/><circle cx="126" cy="126" r="3.4" fill="#eaf7ff"/><path d="M84 176q26 16 52 0" fill="none" stroke="#101c3d" stroke-width="4" stroke-linecap="round"/><path d="M52 58q58 26 116 0" fill="none" stroke="#2f4f97" stroke-width="14" stroke-linecap="round"/><path d="M150 62l10-12 4 14 15 2-12 9 3 15-13-8-13 8 3-15-12-9 15-2z" fill="#7fb0ff"/></svg>`;
}

function head({
  config,
  base,
  title,
  description,
  canonicalPath,
  ogType = "website",
  ogImage = "",
  ogImageWidth = 0,
  ogImageHeight = 0,
  ogImageAlt = "",
  robots = "",
  jsonLd = [],
}) {
  const canonical = joinUrl(config.baseUrl, canonicalPath);
  const searchSummary = searchDescription(description || config.description);
  const cards = ogImage
    ? `<meta name="twitter:card" content="summary_large_image">
    <meta property="og:image" content="${esc(ogImage)}">${ogImageWidth && ogImageHeight ? `
    <meta property="og:image:width" content="${ogImageWidth}">
    <meta property="og:image:height" content="${ogImageHeight}">` : ""}${ogImageAlt ? `
    <meta property="og:image:alt" content="${esc(ogImageAlt)}">` : ""}
    <meta name="twitter:image" content="${esc(ogImage)}">`
    : `<meta name="twitter:card" content="summary">`;
  const ld = jsonLd
    .filter(Boolean)
    .map((entry) => `<script type="application/ld+json">${jsonEmbed(entry)}</script>`)
    .join("\n    ");
  return `<!doctype html>
<html lang="ko" data-base="${esc(base)}">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    ${config.adsensePublisherId ? `<meta name="google-adsense-account" content="ca-${esc(config.adsensePublisherId)}">` : ""}
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(searchSummary)}">
    <link rel="canonical" href="${esc(canonical)}">
    ${robots ? `<meta name="robots" content="${esc(robots)}">` : ""}
    <meta property="og:type" content="${esc(ogType)}">
    <meta property="og:site_name" content="${esc(config.siteName)}">
    <meta property="og:title" content="${esc(title)}">
    <meta property="og:description" content="${esc(searchSummary)}">
    <meta property="og:url" content="${esc(canonical)}">
    <meta property="og:locale" content="ko_KR">
    ${cards}
    <link rel="icon" href="${assetHref(base, "favicon.svg")}" type="image/svg+xml">
    <link rel="icon" href="${assetHref(base, "favicon-48.png")}" sizes="48x48" type="image/png">
    <link rel="apple-touch-icon" href="${assetHref(base, "apple-touch-icon.png")}">
    <link rel="alternate" type="application/rss+xml" title="${esc(config.rssTitle)}" href="${pageHref(base, "feed.xml")}">
    <link rel="stylesheet" href="${assetHref(base, "journal.css")}?v=edition7">
    ${ld}
  </head>`;
}

function header(options) {
  return journalHeader(options);
}

function footer({ config, base }) {
  return `<footer class="site-footer">
    <div class="wrap footer-inner">
      <div class="footer-brand">
        <strong>${esc(config.siteName)}</strong>
      </div>
      <nav class="footer-nav" aria-label="바닥글">
        <a href="${pageHref(base, "about.html")}">소개</a>
        <a href="${pageHref(base, "contact.html")}">문의</a>
        <a href="${pageHref(base, "privacy.html")}">개인정보처리방침</a>
        <a href="${pageHref(base, "terms.html")}">이용약관</a>
        <a href="${pageHref(base, "feed.xml")}">RSS</a>
        ${config.repoUrl ? `<a href="${esc(config.repoUrl)}" rel="noopener noreferrer" target="_blank">GitHub</a>` : ""}
      </nav>
    </div>
    <div class="journal-footer-bottom wrap"><p class="footer-byline">각 글에 공식 출처를 함께 적습니다.</p><button class="motion-toggle" id="motion-toggle" type="button" aria-pressed="false">동작 줄이기</button></div>
  </footer>`;
}

function layout({ config, base, active, ...page }) {
  return `${head({ config, base, ...page })}
  <body class="${esc(page.bodyClass || "")}">
  ${header({ config, base, active })}
  ${page.content}
  ${footer({ config, base })}
  <script src="${assetHref(base, "app.js")}?v=edition6" defer></script>
  <script src="${assetHref(base, "journal.js")}?v=edition6" defer></script>
  ${page.embedScript ? `<script async src="${X_WIDGETS_SRC}" charset="utf-8"></script>` : ""}
  </body>
</html>
`;
}

function orgJsonLd(config) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: config.shortName,
    url: joinUrl(config.baseUrl, "/"),
    description: config.description,
    sameAs: [config.repoUrl].filter(Boolean),
  };
}

function websiteJsonLd(config) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: config.siteName,
    url: joinUrl(config.baseUrl, "/"),
    description: config.description,
    inLanguage: "ko-KR",
    publisher: { "@type": "Organization", name: config.shortName },
  };
}

function breadcrumbJsonLd(config, items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: joinUrl(config.baseUrl, item.path),
    })),
  };
}

function sourceHost(post) {
  return post.sources[0] ? hostnameOf(post.sources[0].url) : "";
}

function mediaFigure(post, base, { className = "post-media", eager = false } = {}) {
  if (post.image) {
    const dimensions = post.imageWidth && post.imageHeight ? ` width="${post.imageWidth}" height="${post.imageHeight}"` : '';
    const image = `<img src="${esc(post.image)}" alt="${esc(post.imageAlt || post.title)}"${dimensions}${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async" referrerpolicy="no-referrer">`;
    // Cards already have an outer link. Only the article cover gets zoom/source links.
    const isCover = className === 'source-media';
    const credit = esc(post.imageCredit || sourceHost(post));
    const ownImage = /bluebworks/i.test(post.imageCredit || '') || (!post.imageCredit && /bluebworks/i.test(post.image || ''));
    const sourceLink = ownImage
      ? ''
      : isCover && post.imageSourceUrl
      ? `<a href="${esc(post.imageSourceUrl)}" target="_blank" rel="noopener noreferrer">${credit} · 원문</a>`
      : `<cite>${credit}</cite>`;
    return `<figure class="${className}">
        ${isCover ? `<a href="${esc(post.image)}" data-zoom-image target="_blank" rel="noopener noreferrer" aria-label="대표 이미지 크게 보기: ${esc(post.imageAlt || post.title)}">${image}</a>` : image}
        <figcaption><span>${esc(post.imageCaption || post.imageAlt || '')}</span>${sourceLink}${isCover && /CC BY 4\.0/i.test(post.imageCredit) ? '<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">이미지 이용 조건</a>' : ''}</figcaption>
      </figure>`;
  }
  const source = post.sources[0];
  const name = source ? source.name : "출처 없음";
  return `<div class="${className} media-source" role="img" aria-label="공식 출처 카드: ${esc(name)}">
      <p class="media-label">공식 출처</p>
      <strong>${esc(name)}</strong>
      ${source ? `<span>${esc(hostnameOf(source.url))}</span>` : ""}
    </div>`;
}

function metaRow(post) {
  return `<p class="meta-row">
      <span class="meta-cat">${esc(post.category)}</span>
      <span>게시 ${esc(formatKoreanDate(post.publishedAt))}</span>
      <span>${readingMinutes(post)}분</span>
      ${post.status ? `<span>${esc(post.status)}</span>` : ""}
    </p>`;
}

function searchText(post) {
  return unique([
    post.title,
    post.summary,
    post.category,
    post.status,
    post.editorNote,
    ...post.tags,
    ...post.keyPoints,
  ])
    .join(" ")
    .toLowerCase();
}

function postCard(post, base, { featured = false } = {}) {
  const href = pageHref(base, `articles/${post.slug}/`);
  return `<li class="post-item${featured ? " is-featured" : ""}" data-post-card data-category="${esc(post.category)}" data-search="${esc(searchText(post))}">
      <a class="post-link" href="${href}">
        ${mediaFigure(post, base, { className: "post-media", eager: featured })}
        <div class="post-body">
          ${metaRow(post)}
          <h3 class="post-title">${esc(post.title)}</h3>
          <p class="post-summary">${esc(post.summary)}</p>
          <p class="post-tags">${post.tags.map((tag) => `<span>${esc(tag)}</span>`).join("")}</p>
        </div>
      </a>
    </li>`;
}

function resourceCard(resource) {
  return `<li class="rail-item">
      <a class="rail-card" href="${esc(resource.url)}" target="_blank" rel="noopener noreferrer">
        ${resource.type ? `<span class="rail-type">${esc(resource.type)}</span>` : ""}
        <strong>${esc(resource.name)}</strong>
        ${resource.description ? `<span class="rail-desc">${esc(resource.description)}</span>` : ""}
        <span class="rail-host">${esc(hostnameOf(resource.url))}</span>
      </a>
    </li>`;
}

function mascotNotes(config, base) {
  return `<div class="mascot-notes" id="mascot-notes" hidden>
      <div class="mascot-notes-head">
        <strong>사이트 사용 팁</strong>
        <button type="button" class="notes-close" data-notes-close aria-label="팁 닫기">닫기</button>
      </div>
      <p class="notes-intro">이 로봇은 화면 안내를 맡습니다. 대화형 AI가 아니고, 질문에 답하지 않습니다.</p>
      <ul>
        <li>글 목록에서 카테고리 버튼과 검색창으로 글을 좁힐 수 있습니다.</li>
        <li>글의 <strong>확인</strong> 시각과 <strong>출처</strong>를 함께 보면 발표와 실제 사용 가능 상태를 구분하기 쉽습니다.</li>
        <li>페이지 아래 <strong>동작 줄이기</strong>로 애니메이션을 끌 수 있습니다. 브라우저 설정도 함께 반영합니다.</li>
        <li>각 글의 <strong>링크 복사</strong>로 주소를 공유할 수 있습니다.</li>
        <li>오류 제보는 <a href="${pageHref(base, "contact.html")}">문의</a> 페이지의 이메일로 받습니다.</li>
      </ul>
    </div>`;
}

export function renderHome({ config, base, posts, generatedAt, heroImageUrl = "" }) {
  return layout({ config, base, active: "home", title: config.homeTitle || config.siteName, description: config.description, canonicalPath: "/", ogType: "website", ogImage: heroImageUrl, bodyClass: "page-home", content: journalHome({ config, base, posts: posts.filter(isSearchIndexed), notes: mascotNotes(config, base) }), jsonLd: [websiteJsonLd(config), orgJsonLd(config)], generatedAt });
}

function citationMarks(refs, sources) {
  const valid = refs.filter((ref) => ref >= 1 && ref <= sources.length);
  if (!valid.length) return "";
  return `<sup class="fn-refs">${valid
    .map((ref) => `<a href="#source-${ref}" aria-label="출처 ${ref}">${ref}</a>`)
    .join(",")}</sup>`;
}

function citations(refs, sources) {
  const marks = citationMarks(refs, sources);
  return marks ? `<p class="source-refs fn-only">${marks}</p>` : "";
}

function renderSections(post, isHiddenLink = () => false) {
  return post.sections
    .map((raw, index) => {
      const section = raw.links?.length ? { ...raw, links: raw.links.filter((link) => !isHiddenLink(link.url)) } : raw;
      const id = `sec-${index + 1}`;
      const paragraphs = sectionParagraphs(section);
      const marks = citationMarks(section.sourceRefs, post.sources);
      const body = paragraphs.map((paragraph, pi) => `<p>${esc(paragraph)}${pi === paragraphs.length - 1 ? marks : ""}</p>`).join("\n        ");
      return `<section class="prose-section" id="${id}">
        <h2>${esc(section.title)}</h2>
        ${body}
        ${articleExtras(section)}
        ${paragraphs.length ? "" : citations(section.sourceRefs, post.sources)}
      </section>`;
    })
    .join("\n      ");
}

function renderToc(post) {
  if (!post.sections.length) return "";
  return `<details class="toc" open>
      <summary>목차</summary>
      <nav aria-label="글 목차">
        <ol>
          ${post.sections
            .map(
              (section, index) =>
                `<li><a href="#sec-${index + 1}">${esc(section.title)}</a></li>`,
            )
            .join("\n          ")}
        </ol>
      </nav>
    </details>`;
}

function renderSources(post) {
  if (!post.sources.length) return "";
  return `<section class="sources" id="sources" aria-labelledby="sources-title">
      <h2 id="sources-title">출처</h2>
      <ol>
        ${post.sources
          .map(
            (source, index) => `<li id="source-${index + 1}">
          <a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">
            <strong>${esc(source.name)}</strong>
            <span>${esc(hostnameOf(source.url))}</span>
          </a>
        </li>`,
          )
          .join("\n        ")}
      </ol>
    </section>`;
}

function authorOf(config) {
  return config.author || { name: config.byline, path: "/about.html", sameAs: [], bio: "" };
}

function authorJsonLd(config) {
  const author = authorOf(config);
  return { "@type": "Person", name: author.name, url: joinUrl(config.baseUrl, author.path || "/about.html"), ...(author.sameAs?.length ? { sameAs: author.sameAs } : {}) };
}

function renderAuthorBox(config, base) {
  const author = authorOf(config);
  if (!author.bio) return "";
  return `<section class="author-box" aria-label="글쓴이">
      <p class="author-name">글쓴이 <a href="${pageHref(base, "about.html")}" rel="author">${esc(author.name)}</a></p>
      <p>${esc(author.bio)}</p>
    </section>`;
}

export function renderRedirect({ config, to }) {
  const target = /^https?:/.test(to) ? to : joinUrl(config.baseUrl, to);
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<title>옮긴 글 | ${esc(config.siteName)}</title>
<link rel="canonical" href="${esc(target)}">
<meta http-equiv="refresh" content="0; url=${esc(target)}">
<script>location.replace(${JSON.stringify(target)});</script>
</head>
<body><p><a href="${esc(target)}">이 글은 옮겼습니다. 새 주소로 이동합니다.</a></p></body>
</html>
`;
}

function renderKeyPoints(post) {
  if (!showsKeyPoints(post)) return "";
  const label = "요약";
  return `<details class="key-points" open>
      <summary>${label}</summary>
      <ul>
        ${post.keyPoints.map((point) => `<li>${esc(point)}</li>`).join("\n        ")}
      </ul>
    </details>`;
}

function renderEditorNote(post) {
  if (!post.editorNote) return "";
  return `<details class="editor-note">
      <summary>덧붙임</summary>
      <p>${esc(post.editorNote)}</p>
    </details>`;
}

function renderCorrections(post) {
  if (!post.corrections.length) return "";
  return `<section class="corrections" aria-labelledby="corrections-title">
      <h2 id="corrections-title">정정 기록</h2>
      <ul>
        ${post.corrections
          .map(
            (entry) => `<li>
          ${entry.date ? `<time datetime="${esc(entry.date)}">${esc(formatKoreanDate(entry.date))}</time>` : ""}
          <p>${esc(entry.text)}</p>
          ${entry.url ? `<a href="${esc(entry.url)}" target="_blank" rel="noopener noreferrer">관련 링크</a>` : ""}
        </li>`,
          )
          .join("\n        ")}
      </ul>
    </section>`;
}

function renderVideos(post) {
  if (!post.videos.length) return "";
  return `<section class="videos" aria-labelledby="videos-title">
      <h2 id="videos-title">영상</h2>
      ${post.videos
        .map(
          (video) => `<div class="video" data-video data-youtube-id="${esc(video.youtubeId)}">
        <button class="video-load" type="button" data-video-load aria-label="영상 재생: ${esc(video.title || "공식 영상")}">
          <span class="video-play" aria-hidden="true">재생</span>
          <span class="video-text">
            <strong>${esc(video.title || "공식 영상")}</strong>
            <span>${esc(video.channel || "")}${video.sourceUrl ? ` (${esc(hostnameOf(video.sourceUrl))})` : ""}</span>
          </span>
        </button>
        <p class="video-note">재생하기 전까지는 YouTube에 요청을 보내지 않습니다. 누르면 개인정보 보호 모드로 불러옵니다.</p>
      </div>`,
        )
        .join("\n      ")}
    </section>`;
}

function renderRelated(post, posts, base) {
  const related = relatedPosts(post, posts, 3);
  if (!related.length) return "";
  return `<section class="related" aria-labelledby="related-title">
      <h2 id="related-title">관련 글</h2>
      <ul class="related-list">
        ${related
          .map(
            (item) => `<li>
          <a href="${pageHref(base, `articles/${item.slug}/`)}">
            <span class="related-cat">${esc(item.category)}</span>
            <strong>${esc(item.title)}</strong>
            <span>게시 ${esc(formatKoreanDate(item.publishedAt))}</span>
          </a>
        </li>`,
          )
          .join("\n        ")}
      </ul>
    </section>`;
}

function renderArticleRail(post, posts, base, config, canonical, isHiddenLink = () => false) {
  const own = post.resources.filter((resource) => !isHiddenLink(resource.url));
  const resources = own.length ? own : config.resources.slice(0, 5);
  if (!resources.length) return '';
  return `<aside class="article-aside aside-right" aria-labelledby="resources-title">
      <h2 class="rail-title" id="resources-title">참고 자료</h2>
      <ul class="rail-list">
        ${resources.map(resourceCard).join("\n        ")}
      </ul>
      <div class="article-tools">
        <button type="button" class="copy-link" data-copy-url="${esc(canonical)}">링크 복사</button>
        <span class="copy-status" role="status" aria-live="polite"></span>
      </div>
    </aside>`;
}

// FAQ items already visible in the article body are mirrored as FAQPage data.
function faqJsonLd(post) {
  const items = post.sections.flatMap((section) => section.faq || []);
  if (!items.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}

export function renderArticle({ config, base, post, posts, generatedAt, heroImageUrl = "" }) {
  const canonical = joinUrl(config.baseUrl, `/articles/${post.slug}/`);
  const indexable = isIndexable(post);
  const searchIndexed = isSearchIndexed(post);
  // Search titles stay near 60 characters: long headlines drop the site suffix or use seoTitle.
  const docTitle = post.seoTitle || post.title;
  const pageTitle = Array.from(docTitle).length + config.siteName.length + 3 <= 62 ? `${docTitle} | ${config.siteName}` : docTitle;
  const breadcrumb = breadcrumbJsonLd(config, [
    { name: "홈", path: "/" },
    { name: "글 목록", path: "/articles/" },
    { name: post.title, path: `/articles/${post.slug}/` },
  ]);
  // A missing product image must not become an unrelated site illustration in shares.
  const imageUrl = post.image || '';
  const hiddenPaths = hiddenArticlePaths(posts || []);
  const isHiddenLink = (url) => linksToHiddenArticle(url, hiddenPaths, config.baseUrl);
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.summary,
    url: canonical,
    mainEntityOfPage: canonical,
    datePublished: toIso(post.publishedAt),
    dateModified: toIso(laterDate(post.publishedAt, post.verifiedAt)),
    author: authorJsonLd(config),
    publisher: { "@type": "Organization", name: config.shortName },
    inLanguage: "ko-KR",
    articleSection: post.category,
    keywords: post.tags.join(", "),
    isAccessibleForFree: true,
    ...(imageUrl ? { image: imageUrl } : {}),
  };

  // email_off keeps Cloudflare from rewriting package@version strings in code and prose as e-mail links.
  const content = `<!--email_off--><main id="main">
    <div class="progress" id="reading-progress" aria-hidden="true"><span></span></div>
    ${articleCover(post, base)}
    <div class="wrap article-wrap">
      <nav class="breadcrumb" aria-label="현재 위치">
        <ol>
          <li><a href="${pageHref(base, "/")}">홈</a></li>
          <li><a href="${pageHref(base, "articles/")}">글 목록</a></li>
        </ol>
      </nav>
      <div class="article-layout">
        <aside class="article-aside aside-left" aria-label="목차">
          ${renderToc(post)}
        </aside>
        <article class="article" aria-labelledby="article-title" itemscope itemtype="https://schema.org/BlogPosting">
          <header class="article-head">
            <meta itemprop="headline" content="${esc(post.title)}">
            <meta itemprop="description" content="${esc(post.summary)}">
            <p class="article-byline">글 작성: <a href="${pageHref(base, "about.html")}" rel="author"><span>${esc(authorOf(config).name)}</span></a></p>
            ${indexable ? "" : `<p class="review-flag">검토 중인 글입니다. 근거와 표현을 다시 확인하고 있으며 검색 노출에서 제외했습니다.</p>`}
          </header>
          ${post.image && !/mshots|favicon|apple-touch-icon/.test(post.image) ? mediaFigure(post, base, { className: "source-media", eager: true }) : ''}
          ${renderKeyPoints(post)}
          ${renderEditorNote(post)}
          <div class="article-body" itemprop="articleBody">
            ${renderSections(post, isHiddenLink)}
          </div>
          ${post.sourceRefs.length ? `<p class="source-refs body-refs">전체 근거 ${post.sourceRefs
            .filter((ref) => ref >= 1 && ref <= post.sources.length)
            .map((ref) => `<a href="#source-${ref}">[${ref}]</a>`)
            .join(" ")}</p>` : ""}
          ${renderCorrections(post)}
          ${renderVideos(post)}
          ${renderSources(post)}
          ${renderAuthorBox(config, base)}
          ${renderRelated(post, posts, base)}
          <p class="article-back"><a href="${pageHref(base, "articles/")}">글 목록으로</a></p>
        </article>
        ${renderArticleRail(post, posts, base, config, canonical, isHiddenLink)}
      </div>
    </div>
  </main><!--email_on-->`;

  return layout({
    config,
    base,
    active: "articles",
    title: pageTitle,
    description: post.summary || config.description,
    canonicalPath: `/articles/${post.slug}/`,
    ogType: "article",
    ogImage: post.ogImage || imageUrl,
    ogImageWidth: post.ogImage ? post.ogImageWidth : imageUrl ? post.imageWidth : 0,
    ogImageHeight: post.ogImage ? post.ogImageHeight : imageUrl ? post.imageHeight : 0,
    ogImageAlt: imageUrl ? post.imageAlt || post.title : "",
    robots: searchIndexed ? "" : "noindex,follow",
    bodyClass: "page-article",
    content,
    embedScript: hasEmbeds(post),
    jsonLd: [articleJsonLd, breadcrumb, faqJsonLd(post)],
    generatedAt,
  });
}

export function renderArticlesIndex({ config, base, posts, generatedAt }) {
  const sorted = sortPosts(posts.filter(isSearchIndexed));
  const categories = unique(sorted.map((post) => post.category));
  const rows = sorted
    .map((post) => {
      const state = isIndexable(post) ? "" : `<span class="archive-flag">검토 중</span>`;
      const hasImage = Boolean(post.image) && !/mshots|favicon|apple-touch-icon/.test(post.image);
      const dimensions = post.imageWidth && post.imageHeight ? ` width="${post.imageWidth}" height="${post.imageHeight}"` : '';
      return `<li class="archive-entry${hasImage ? ' has-thumb' : ' text-only'}" data-post-card data-category="${esc(post.category)}" data-search="${esc(searchText(post))}">
        <a href="${pageHref(base, `articles/${post.slug}/`)}">
          ${hasImage ? `<span class="archive-thumb${post.imageWidth > post.imageHeight * 3 && post.imageHeight ? ' is-wide' : ''}"><img src="${esc(post.image)}" alt="${esc(post.imageAlt || post.title)}"${dimensions} loading="lazy" decoding="async" referrerpolicy="no-referrer"></span>` : ''}
          <div class="archive-copy">
            <span class="archive-cat">${esc(post.category)}</span>
            <strong>${esc(post.title)}</strong>
            <span class="archive-summary">${esc(post.summary)}</span>
            <span class="archive-date">게시 ${esc(formatKoreanDate(post.publishedAt))}</span>
            ${state}
          </div>
        </a>
      </li>`;
    })
    .join("\n        ");

  const content = `<main id="main">
    <div class="wrap simple-wrap" data-filter-scope>
      <header class="simple-head">
        <h1>글 목록</h1>
        <p>새로 게시한 글부터 보여줍니다.</p>
      </header>
      <section class="archive-search" id="archive-search" aria-label="글 검색과 분류">
        <div class="search-field">
          <label for="archive-search-input">글 검색</label>
          <input id="archive-search-input" type="search" data-search-input placeholder="검색어 입력" autocomplete="off">
        </div>
        <div class="filters" role="group" aria-label="카테고리 필터">
          <button class="filter is-active" type="button" data-filter="all" aria-pressed="true">전체</button>
          ${categories.map((category) => `<button class="filter" type="button" data-filter="${esc(category)}" aria-pressed="false">${esc(category)}</button>`).join("\n          ")}
        </div>
        <p class="list-status" data-list-status aria-live="polite">글 ${sorted.length}편</p>
      </section>
      <ol class="archive-list" data-post-list>
        ${rows}
      </ol>
      <p class="empty-state" data-empty-state hidden>검색 결과가 없습니다.</p>
    </div>
  </main>`;

  return layout({
    config,
    base,
    active: "articles",
    title: `AI 도구 사용법과 개발 명령어 글 모음 | ${config.siteName}`,
    description: "챗GPT, 클로드, 제미나이 사용법과 요금, 개발 도구 설치, 리눅스 명령어 실습 글을 주제별로 찾아보세요. 직접 써 본 화면과 공식 출처를 함께 정리했습니다.",
    canonicalPath: "/articles/",
    ogType: "website",
    bodyClass: "page-simple",
    content,
    jsonLd: [
      breadcrumbJsonLd(config, [
        { name: "홈", path: "/" },
        { name: "글 목록", path: "/articles/" },
      ]),
    ],
    generatedAt,
  });
}

function simplePage({ config, base, active, path, heading, lead, body, jsonLd = [] }) {
  const content = `<main id="main">
    <div class="wrap simple-wrap">
      <nav class="breadcrumb" aria-label="현재 위치">
        <ol>
          <li><a href="${pageHref(base, "/")}">홈</a></li>
          <li aria-current="page">${esc(heading)}</li>
        </ol>
      </nav>
      <article class="simple-body">
        <header class="simple-head">
          <h1>${esc(heading)}</h1>
          <p>${esc(lead)}</p>
        </header>
        ${body}
      </article>
    </div>
  </main>`;
  return layout({
    config,
    base,
    active,
    title: `${heading} | ${config.siteName}`,
    description: lead,
    canonicalPath: path,
    ogType: "website",
    bodyClass: "page-simple",
    content,
    jsonLd: [
      ...jsonLd,
      breadcrumbJsonLd(config, [
        { name: "홈", path: "/" },
        { name: heading, path },
      ]),
    ],
  });
}

export function renderAbout({ config, base, generatedAt }) {
  const body = `<section>
        <h2>다루는 내용</h2>
        <p>BlueBWorks는 AI 도구와 개발 도구를 실제로 써 보는 사이트입니다. 중심은 두 가지입니다.</p>
        <ul class="fact-list">
          <li>AI 사용법: 챗GPT, 클로드, 제미나이 같은 AI 서비스를 한국 계정으로 직접 써 보고, 설정 위치와 요금, 한도, 한국에서 안 되는 것을 화면과 함께 정리합니다.</li>
          <li>개발 도구와 리눅스 명령어: 설치부터 첫 실행까지 직접 돌려 본 명령과 출력, 자주 막히는 지점을 적습니다.</li>
        </ul>
        <p>AI 서비스 사용법은 <a href="${pageHref(base, "guides.html")}">AI 도구 사용법 모음</a>에 묶어 두었습니다. 새 소식은 직접 확인할 수 있는 것만 짧게 다루고, 기한이 지난 행사나 혜택 글은 검색 결과에서 내립니다.</p>
      </section>
      <section>
        <h2>운영자</h2>
        <p id="author">BlueBWorks는 1인 개발자 BSH가 운영하는 개인 사이트입니다. 모든 글의 글쓴이는 BSH (BlueBWorks 운영)입니다.</p>
        <p>직접 써 본 AI 도구와 개발 도구를 골라 설치하는 법, 설정 위치, 요금과 한도, 실제로 막혔던 지점을 정리합니다. 써 보지 않은 서비스는 사용 후기처럼 쓰지 않습니다.</p>
      </section>
      <section>
        <h2>테스트 환경</h2>
        <p>글에 실은 화면과 명령 출력은 아래 환경에서 확인했습니다.</p>
        <ul class="fact-list">
          <li>PC: Windows 11</li>
          <li>리눅스 명령어와 개발 도구: Windows 11의 WSL 우분투</li>
          <li>웹 서비스와 AI 도구 화면: 크롬 브라우저</li>
        </ul>
      </section>
      <section>
        <h2>글 쓰는 방식</h2>
        <p>초안 작성과 자료 정리에는 AI 도구의 도움을 받습니다. 글에 넣는 설치 결과, 설정 화면, 명령 출력은 운영자가 직접 실행하고 확인한 것만 씁니다.</p>
        <p>가격, 한도, 지원 범위 같은 사실은 회사 공식 문서와 대조하고, 각 글 끝에 출처를 남깁니다.</p>
      </section>
      <section>
        <h2>오류 제보</h2>
        <p>틀린 내용, 바뀐 가격, 깨진 링크를 보셨다면 글 주소와 잘못된 부분을 이메일${config.contactEmail ? `(<a href="mailto:${esc(config.contactEmail)}">${esc(config.contactEmail)}</a>)` : ""}로 보내 주세요. 확인할 수 있는 공식 링크를 함께 적어 주시면 더 빨리 고칠 수 있습니다. 자세한 방법은 <a href="${pageHref(base, "contact.html")}">문의</a> 페이지에 있습니다.</p>
        <p>확인되면 글을 고치고, 글 머리에 수정일을 함께 표시합니다.</p>
      </section>
      <section>
        <h2>운영 원칙</h2>
        <ul class="fact-list">
          <li>직접 써 보고 쓴다: 소개하는 도구와 서비스는 직접 설치하거나 실행해 보고, 그때 본 화면을 글에 싣습니다.</li>
          <li>공식 문서로 확인한다: 가격, 한도, 지원 범위 같은 사실은 기업 공식 발표와 문서, 원 저장소로 확인하고 각 글에 출처를 남깁니다.</li>
          <li>한계도 함께 적는다: 되지 않는 것, 조건이 붙는 것, 한국에서 쓸 수 없는 것을 함께 적습니다.</li>
          <li>바뀌면 고친다: 내용이 바뀌거나 오류가 확인되면 글을 고치고 정정 기록을 남깁니다.</li>
        </ul>
      </section>
      <section>
        <h2>사이트 상태</h2>
        <ul class="fact-list">
          <li>운영 형태: 1인 개발자 BSH의 개인 프로젝트</li>
          <li>호스팅: 정적 파일 호스팅</li>
          <li>구독자 수나 방문자 통계는 이 사이트가 수집하거나 공개하지 않습니다.</li>
          <li>문의와 오류 제보: ${config.contactEmail ? `<a href="mailto:${esc(config.contactEmail)}">${esc(config.contactEmail)}</a>` : ""}</li>
        </ul>
      </section>`;
  return simplePage({
    config,
    base,
    active: "about",
    path: "/about.html",
    heading: "소개",
    lead: "개발 도구와 AI 서비스를 직접 써 보고, 공식 문서로 확인한 사용법과 조건, 한계를 적는 사이트입니다.",
    body,
    jsonLd: [{ "@context": "https://schema.org", "@type": "ProfilePage", url: joinUrl(config.baseUrl, "/about.html"), mainEntity: authorJsonLd(config) }],
  });
}

export function renderContact({ config, base }) {
  const body = `<section>
        <h2>받는 것</h2>
        <ul class="fact-list">
          <li>사실 오류와 오래된 상태 정보 제보</li>
          <li>깨진 링크와 잘못된 출처 제보</li>
          <li>정정 요청과 근거 자료</li>
        </ul>
      </section>
      <section>
        <h2>보내는 곳</h2>
        ${config.contactEmail ? `<p>이메일: <a href="mailto:${esc(config.contactEmail)}">${esc(config.contactEmail)}</a></p>
        ` : `<p>이 사이트는 별도 이메일 주소를 운영하지 않습니다.</p>`}
        <p>메일에 글 주소, 잘못된 부분, 확인할 수 있는 공식 링크를 적어 주시면 확인이 빠릅니다.</p>
      </section>
      <section>
        <h2>응답 범위</h2>
        <p>모든 제보에 답을 보장하지는 않습니다. 근거가 확인되면 글을 고치고 정정 기록을 남깁니다. 개인적인 사용법 질문이나 제품 지원 요청은 받지 않습니다.</p>
      </section>`;
  return simplePage({
    config,
    base,
    active: "contact",
    path: "/contact.html",
    heading: "문의",
    lead: config.contactEmail ? "오류 제보, 정정 요청, 사이트 문의는 이메일로 받습니다." : "오류 제보와 정정 요청은 문의 페이지로 받습니다.",
    body,
  });
}

export function renderPrivacy({ config, base }) {
  const body = `<section>
        <h2>수집하는 것</h2>
        <p>이 사이트는 회원 가입, 댓글, 로그인 기능이 없습니다. 운영자는 이름, 이메일 주소 같은 개인정보를 직접 받거나 보관하지 않습니다. 자체 방문 분석 도구도 두지 않으며, 사이트 자체 코드는 쿠키를 설정하지 않습니다.</p>
      </section>
      <section>
        <h2>브라우저에 남는 값</h2>
        <p>동작 줄이기 설정을 기억하기 위해 브라우저 저장 공간(localStorage)에 값 하나를 남깁니다. 이 값은 서버로 전송되지 않고 브라우저에서 지우면 사라집니다.</p>
      </section>
      <section>
        <h2>외부 요청</h2>
        <ul class="fact-list">
          <li>호스팅: 정적 파일 호스팅 업체가 접속 기록을 처리합니다.</li>
          <li>영상: 검증된 공식 영상이 있는 글에서 재생을 누를 때만 YouTube no-cookie 도메인으로 요청을 보냅니다.</li>
          <li>X 게시물: 공식 X 게시물을 인용한 글을 열 때만 X(platform.twitter.com)의 임베드 스크립트를 불러옵니다. 추적 안 함(data-dnt) 설정을 켜 두며, X의 정책이 적용됩니다. 스크립트가 차단돼도 인용문과 원문 링크는 그대로 보입니다.</li>
          <li>출처 링크: 각 글의 출처와 자료 링크는 외부 사이트로 이동하며, 그 사이트의 정책이 적용됩니다.</li>
        </ul>
      </section>
      <section>
        <h2>광고와 쿠키</h2>
        <p>이 사이트는 Google 애드센스 광고를 게재할 수 있습니다. 광고가 게재되면 Google을 포함한 제3자 공급업체가 쿠키를 사용해 이 사이트나 다른 사이트 방문 기록을 바탕으로 광고를 보여 줄 수 있습니다. Google의 광고 쿠키 사용 방식은 <a href="https://policies.google.com/technologies/ads?hl=ko" target="_blank" rel="noopener noreferrer">Google 광고 정책</a>에 있고, 맞춤 광고는 <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer">Google 광고 설정</a>에서 끌 수 있습니다. 다른 제3자 공급업체의 맞춤 광고 쿠키는 <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer">aboutads.info</a>에서 끌 수 있습니다. 브라우저 설정에서 쿠키를 지우거나 막아도 됩니다.</p>
      </section>
      <section>
        <h2>문의</h2>
        <p>개인정보에 관한 문의, 정정 요청은 ${config.contactEmail ? `<a href="mailto:${esc(config.contactEmail)}">${esc(config.contactEmail)}</a>` : "문의 페이지"}로 보내 주세요. 자세한 방법은 <a href="${pageHref(base, "contact.html")}">문의</a> 페이지에 있습니다.</p>
      </section>
      <section>
        <h2>바뀌면</h2>
        <p>수집 항목이나 외부 요청이 바뀌면 이 페이지를 먼저 고치고, 고친 날짜를 아래에 적습니다.</p>
        <p>최종 수정: 2026년 12월 22일</p>
      </section>`;
  return simplePage({
    config,
    base,
    active: "privacy",
    path: "/privacy.html",
    heading: "개인정보 처리방침",
    lead: "계정과 자체 분석 도구는 두지 않습니다. 사이트를 읽을 때 실제로 일어나는 외부 요청을 적었습니다.",
    body,
  });
}

export function renderTerms({ config, base }) {
  const body = `<section>
        <h2>적용 범위</h2>
        <p>이 약관은 ${esc(config.siteName)}(${esc(config.baseUrl)})의 글과 페이지를 읽는 모든 방문자에게 적용됩니다. 사이트를 이용하면 이 약관에 동의한 것으로 봅니다.</p>
      </section>
      <section>
        <h2>글의 성격과 면책</h2>
        <ul class="fact-list">
          <li>글은 작성 시점에 확인한 공식 발표와 문서, 직접 써 본 결과를 바탕으로 한 일반 정보입니다. 제품의 가격, 한도, 지원 범위는 이후 바뀔 수 있으니 결정 전에 각 글의 공식 출처를 다시 확인해 주세요.</li>
          <li>설치 명령, 설정, 코드 예시는 각자의 환경에서 결과가 다를 수 있습니다. 중요한 시스템에 적용하기 전에 백업하고 시험 환경에서 먼저 확인해 주세요. 글을 따라 해서 생긴 손해에 대해 운영자는 법이 허용하는 범위에서 책임을 지지 않습니다.</li>
          <li>글은 법률, 투자, 보안 사고 대응에 대한 전문 자문이 아닙니다.</li>
          <li>외부 링크로 이동한 사이트의 내용과 정책은 그 사이트 운영자의 책임입니다.</li>
        </ul>
      </section>
      <section>
        <h2>저작권</h2>
        <p>글과 직접 만든 이미지의 저작권은 운영자에게 있습니다. 출처를 밝히고 링크하는 짧은 인용은 자유롭게 하셔도 됩니다. 글 전체를 옮기거나 고쳐서 다시 게시하려면 먼저 문의해 주세요. 공식 화면, 로고, 인용한 게시물의 권리는 각 회사와 작성자에게 있으며, 캡션에 출처를 적었습니다.</p>
      </section>
      <section>
        <h2>정정과 문의</h2>
        <p>사실 오류나 권리 침해가 있으면 <a href="${pageHref(base, "contact.html")}">문의</a> 페이지의 연락처로 알려 주세요. 확인되면 글을 고치거나 내립니다.</p>
      </section>
      <section>
        <h2>바뀌면</h2>
        <p>약관이 바뀌면 이 페이지를 고치고 날짜를 적습니다. 개인정보 처리는 <a href="${pageHref(base, "privacy.html")}">개인정보처리방침</a>을 따릅니다.</p>
        <p>최종 수정: 2026년 11월 12일</p>
      </section>`;
  return simplePage({
    config,
    base,
    active: "terms",
    path: "/terms.html",
    heading: "이용약관과 면책",
    lead: "이 사이트의 글을 읽고 활용할 때 알아 두실 조건과 책임 범위입니다.",
    body,
  });
}

export function render404({ config, base }) {
  const content = `<main id="main">
    <div class="wrap simple-wrap not-found">
      <p class="not-found-mark" aria-hidden="true">404</p>
      <h1>페이지를 찾지 못했습니다.</h1>
      <p>주소가 바뀌었거나 글이 내려갔을 수 있습니다. 글 목록에서 다시 찾아보세요.</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="${pageHref(base, "articles/")}">글 목록</a>
        <a class="btn btn-ghost" href="${pageHref(base, "/")}">홈으로 가기</a>
      </div>
    </div>
  </main>`;
  return layout({
    config,
    base,
    active: "",
    title: `페이지를 찾지 못했습니다 | ${config.siteName}`,
    description: "요청한 페이지를 찾지 못했습니다.",
    canonicalPath: "/404.html",
    ogType: "website",
    robots: "noindex",
    bodyClass: "page-simple",
    content,
    jsonLd: [],
  });
}

// Old post.html?slug= links keep working. The script redirects when it can,
// and the static list below stays readable when JavaScript is unavailable.
export function renderPostCompat({ config, base, posts }) {
  const map = {};
  for (const post of posts) map[post.slug] = pageHref(base, `articles/${post.slug}/`);
  const rows = posts
    .map(
      (post) => `<li>
        <a href="${pageHref(base, `articles/${post.slug}/`)}">
          <strong>${esc(post.title)}</strong>
          <span>${esc(post.category)}</span>
        </a>
      </li>`,
    )
    .join("\n        ");

  const content = `<main id="main">
    <div class="wrap simple-wrap">
      <article class="simple-body">
        <header class="simple-head">
          <h1>글 주소가 바뀌었습니다</h1>
          <p>예전 주소로 들어오셨습니다. 잠시 뒤 해당 글로 이동합니다. 이동하지 않으면 아래 목록에서 글을 고르세요.</p>
        </header>
        <p class="compat-status" id="compat-status" role="status" aria-live="polite"></p>
        <ol class="archive-list">
          ${rows}
        </ol>
      </article>
    </div>
  </main>
  <script>
    (function () {
      var map = ${jsonEmbed(map)};
      var slug = new URLSearchParams(location.search).get("slug");
      var target = slug && map[slug];
      var status = document.getElementById("compat-status");
      if (target) {
        if (status) status.textContent = "해당 글로 이동합니다: " + slug;
        location.replace(target);
      } else if (status) {
        status.textContent = "주소에서 글을 찾지 못했습니다. 아래 전체 목록을 확인하세요.";
      }
    })();
  </script>`;

  return layout({
    config,
    base,
    active: "",
    title: `글 주소 안내 | ${config.siteName}`,
    description: "예전 글 주소를 새 주소로 연결합니다.",
    canonicalPath: "/post.html",
    ogType: "website",
    robots: "noindex,follow",
    bodyClass: "page-simple",
    content,
    jsonLd: [],
  });
}

export function renderFeed({ config, posts }) {
  const indexable = sortPosts(posts.filter(isIndexable));
  const latest = indexable
    .map((post) => laterDate(post.publishedAt, post.verifiedAt))
    .reduce((best, value) => (sortKey(value) > sortKey(best) ? value : best), "");
  const items = indexable
    .map((post) => {
      const url = joinUrl(config.baseUrl, `/articles/${post.slug}/`);
      return `<item>
      <title>${esc(post.title)}</title>
      <link>${esc(url)}</link>
      <guid isPermaLink="true">${esc(url)}</guid>
      <pubDate>${esc(toRfc822(post.publishedAt))}</pubDate>
      <category>${esc(post.category)}</category>
      <description>${esc(post.summary)}</description>
    </item>`;
    })
    .join("\n    ");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${esc(config.rssTitle)}</title>
    <link>${esc(joinUrl(config.baseUrl, "/"))}</link>
    <description>${esc(config.description)}</description>
    <language>ko-KR</language>
    <lastBuildDate>${esc(toRfc822(latest))}</lastBuildDate>
    ${items}
  </channel>
</rss>
`;
}

export function renderSitemap({ config, paths }) {
  const urls = paths
    .map((entry) => {
      const lines = [`    <loc>${esc(joinUrl(config.baseUrl, entry.path))}</loc>`];
      if (entry.lastmod) lines.push(`    <lastmod>${esc(entry.lastmod)}</lastmod>`);
      return `  <url>\n${lines.join("\n")}\n  </url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}

// GUIDES1208: AI 도구 사용법 모음 허브. 검색 유입이 있는 글을 먼저 묶고, AI 사용법 글 전체를 최신순으로 잇는다.
const GUIDE_PICKS = [
  ["chatgpt-pro-business-api-credits-2026", "프로, 비즈니스 구독자가 받는 API 크레딧 조건과 받는 화면"],
  ["chatgpt-mobile-account-switching-subscription-2026", "휴대폰 앱에서 계정 두 개를 오가는 법과 구독 공유 제한"],
  ["pickle-ai-price-model-privacy-2026", "피클 AI 한국 무료 한도, 초기화 티켓 가격, 쓰는 모델"],
  ["gemini-4-carbon-ultra-korea-price-api-2026", "제미나이 4 카본을 한국에서 쓰는 요금제와 가격"],
  ["chatgpt-notion-plugin-connect-2026", "챗GPT 대화 옆에서 노션 페이지를 만들고 고치는 연결 방법"],
  ["perplexity-computer-free-turns-2026", "퍼플렉시티 컴퓨터 무료 체험 횟수와 크레딧"],
];
export function renderGuides({ config, base, posts }) {
  const bySlug = new Map(posts.map((p) => [p.slug, p]));
  const href = (slug) => pageHref(base, `articles/${slug}/`);
  const picks = GUIDE_PICKS.filter(([slug]) => bySlug.has(slug) && isSearchIndexed(bySlug.get(slug)))
    .map(([slug, line]) => `<li><a href="${href(slug)}">${esc(bySlug.get(slug).title)}</a><br>${esc(line)}</li>`).join("\n          ");
  const all = sortPosts(posts.filter((p) => p.category === "AI 사용법" && isSearchIndexed(p)))
    .map((p) => `<li><a href="${href(p.slug)}">${esc(p.title)}</a></li>`).join("\n          ");
  const body = `<section>
        <h2>많이 찾는 글</h2>
        <p>검색으로 가장 많이 들어오는 사용법 글입니다. 한국 계정으로 직접 써 본 화면과 요금, 안 되는 것을 함께 적었습니다.</p>
        <ul class="fact-list">
          ${picks}
        </ul>
      </section>
      <section>
        <h2>AI 사용법 전체</h2>
        <ul class="fact-list">
          ${all}
        </ul>
      </section>`;
  return simplePage({ config, base, active: "", path: "/guides.html", heading: "AI 도구 사용법 모음", lead: "챗GPT, 클로드, 제미나이, 피클 같은 AI 서비스를 한국에서 쓰는 법을 한곳에 모았습니다.", body });
}
