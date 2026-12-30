/**
 * Upstream Zhihu access used by the Host half of @local/dsh-zhihu.
 *
 * Channels (all credential-free unless noted):
 * - Hot list (`api.zhihu.com/topstory/hot-list`): anonymous, no login and no
 *   request signature required as of 2026-12; served with a browser User-Agent.
 * - Recommend feed (`api.zhihu.com/topstory/recommend`): anonymous like the
 *   hot list, cursor-paginated.
 * - Internal API (`www.zhihu.com/api/v4/...`): signed with the local
 *   x-zse-96 port and the user's login cookie — answers with full content,
 *   full question content, and comments.
 *
 * The client throttles upstream calls (minimum interval) and caches hot-list
 * responses for a few minutes, so normal panel usage stays well inside the
 * anonymous risk-control tolerance.
 */

import { createHash } from 'node:crypto';

const HOT_LIST_URL = 'https://api.zhihu.com/topstory/hot-list';
const RECOMMEND_URL = 'https://api.zhihu.com/topstory/recommend';

/** Internal API daily soft cap; past it, answers fall back to official summaries. */
const INTERNAL_DAILY_CAP = 400;

/** Publicly documented x-zse-96 (v3) port: no browser needed, algorithm stable since 2022. */
function md5Hex(text) {
  return createHash('md5').update(text, 'utf8').digest('hex');
}

export function signPath(pathWithQuery, dC0) {
  const f = `101_3_3.0+${dC0}+${pathWithQuery}`;
  const t = md5Hex(f);
  let s = '';
  for (let i = 0; i < 16; i += 1) {
    s += (Number.parseInt(t[i], 16) ^ Number.parseInt(t[i + 16], 16)).toString(16);
  }
  return `96_${md5Hex(s)}`;
}

export function extractCookieValue(cookieString, name) {
  const match = new RegExp(`(?:^|;\\s*)${name}=([^;]+)`).exec(String(cookieString ?? ''));
  return match ? decodeURIComponent(match[1].trim()) : undefined;
}

/**
 * Sanitize upstream (untrusted) Zhihu HTML down to a small whitelisted tag set
 * before it ever reaches the browser. Rebuilds tag-by-tag; drops scripts,
 * styles, iframes, event handlers, inline styles, and non-http(s) URLs.
 */
export function sanitizeZhihuHtml(html) {
  const ALLOWED = new Set([
    'p', 'br', 'hr', 'b', 'strong', 'i', 'em', 'u', 's', 'blockquote',
    'ul', 'ol', 'li', 'a', 'img', 'figure', 'figcaption', 'pre', 'code',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'span', 'table', 'thead', 'tbody', 'tr', 'td', 'th',
  ]);
  let out = String(html ?? '')
    .replace(/<(script|style|iframe|noscript)[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '');
  out = out.replace(/<\/?([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^<>]*?)?)\/?>/g, (match, tag, attrs) => {
    const lower = tag.toLowerCase();
    if (!ALLOWED.has(lower)) return '';
    if (match.startsWith('</')) return `</${lower}>`;
    if (lower === 'br' || lower === 'hr' || lower === 'img') return `<${lower}${cleanAttrs(lower, attrs)}>`;
    return `<${lower}${cleanAttrs(lower, attrs)}>`;
  });
  return out;

  function cleanAttrs(tag, rawAttrs) {
    if (!rawAttrs || !rawAttrs.trim()) return '';
    const pairs = rawAttrs.match(/([a-zA-Z-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g) ?? [];
    const kept = [];
    for (const pair of pairs) {
      const eq = pair.indexOf('=');
      const name = pair.slice(0, eq).trim().toLowerCase();
      const value = pair.slice(eq + 1).replace(/^['"]|['"]$/g, '');
      // Zhihu serves most images as protocol-relative (//picx.zhimg.com/...)
      // — normalize to https so the img survives the URL whitelist.
      const safeUrl = v => /^https?:\/\//i.test(v) ? v
        : /^\/\//.test(v) ? `https:${v}` : null;
      if (tag === 'a' && name === 'href') {
        const u = safeUrl(value);
        if (u) kept.push(`href="${u.replace(/"/g, '&quot;')}"`);
      }
      if (tag === 'img' && (name === 'src' || name === 'data-actualsrc')) {
        const u = safeUrl(value);
        if (u) kept.push(`src="${u.replace(/"/g, '&quot;')}"`);
      }
      if (tag === 'img' && name === 'alt' && value) {
        kept.push(`alt="${value.replace(/"/g, '&quot;').replace(/</g, '&lt;')}"`);
      }
    }
    // Prefer the real image URL; Zhihu puts a placeholder in src and the true
    // source in data-actualsrc.
    const sources = kept.filter(attr => attr.startsWith('src='));
    const deduped = kept.filter(attr => !attr.startsWith('src=') || attr === sources[sources.length - 1]);
    // An img whose src got dropped must not survive as an empty tag.
    if (tag === 'img' && !deduped.some(attr => attr.startsWith('src='))) return '';
    return deduped.length ? ` ${deduped.join(' ')}` : '';
  }
}
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

export function fail(code, message, details) {
  return Object.assign(new Error(message), { code, details: details ?? {} });
}

export function clampInt(text, min, max, fallback) {
  const value = Number.parseInt(text ?? '', 10);
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

/** Accept a canonical question URL or a bare question id; return the canonical URL. */
export function normalizeQuestionUrl(raw) {
  const text = String(raw ?? '').trim();
  if (!text) return null;
  const match = /^(\d+)$/.exec(text) ?? /^https?:\/\/(?:www\.)?zhihu\.com\/question\/(\d+)/.exec(text);
  return match ? `https://www.zhihu.com/question/${match[1]}` : null;
}

export function createZhihuClient({ timeoutMs = 10_000, minIntervalMs = 800, hotListTtlMs = 5 * 60 * 1000 } = {}) {
  const cache = new Map();
  let lastUpstreamAt = 0;
  let cap = null;
  // Adaptive pacing: stretches on risk-control signals, relaxes on success.
  let backoffMs = 0;

  async function throttle() {
    const interval = minIntervalMs + backoffMs;
    const wait = lastUpstreamAt + interval - Date.now();
    if (wait > 0) await new Promise(resolve => setTimeout(resolve, wait));
    lastUpstreamAt = Date.now();
  }

  async function fetchJson(url, init = {}) {
    let response;
    try {
      response = await fetch(url, {
        ...init,
        headers: { Accept: 'application/json', 'User-Agent': USER_AGENT, ...(init.headers ?? {}) },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      throw fail('network', `知乎上游请求失败：${error && error.message ? error.message : String(error)}`);
    }
    const text = await response.text();
    // Zhihu ids are ~19-digit snowflakes; JSON.parse would silently lose
    // precision (> Number.MAX_SAFE_INTEGER) and corrupt question URLs.
    // Rewrite large numeric `id` literals to strings before parsing.
    const lossless = text.replace(/"id"\s*:\s*(\d{15,})/g, '"id":"$1"');
    let body = null;
    try {
      body = lossless ? JSON.parse(lossless) : null;
    } catch {
      body = null;
    }
    return { status: response.status, body };
  }

  function cacheGet(key) {
    const hit = cache.get(key);
    if (!hit) return undefined;
    if (Date.now() - hit.at > hotListTtlMs) {
      cache.delete(key);
      return undefined;
    }
    return hit.value;
  }

  function cacheSet(key, value) {
    cache.set(key, { at: Date.now(), value });
    if (cache.size > 64) cache.delete(cache.keys().next().value);
  }

  return {
    /** Anonymous hot list. Resolves { items: [...] }. Cookie optional: when
     *  the anonymous channel is risk-controlled, the login cookie backs it. */
    async hotList(limit = 30, cookie) {
      const key = `hot:${limit}`;
      const cached = cacheGet(key);
      if (cached) return cached;
      await throttle();
      const { status, body } = await fetchJson(`${HOT_LIST_URL}?limit=${limit}`, {
        headers: cookie ? { Cookie: cookie } : {},
      });
      const rows = body !== null && typeof body === 'object' && Array.isArray(body.data) ? body.data : null;
      if (!rows) throw fail('upstream', `知乎热榜请求失败（HTTP ${status}）`);
      const items = rows
        .map(row => {
          const target = row && typeof row.target === 'object' && row.target !== null ? row.target : {};
          const id = target.id === undefined || target.id === null ? '' : String(target.id);
          return {
            kind: 'question',
            questionId: id,
            title: typeof target.title === 'string' && target.title ? target.title : '(无标题)',
            excerpt: typeof target.excerpt === 'string' ? target.excerpt : '',
            answerCount: typeof target.answer_count === 'number' ? target.answer_count : 0,
            heat: typeof row.detail_text === 'string' ? row.detail_text : '',
            url: id ? `https://www.zhihu.com/question/${id}` : '',
          };
        })
        .filter(item => item.questionId !== '');
      const value = { items };
      cacheSet(key, value);
      return value;
    },

    /**
     * Anonymous homepage recommendation feed (verified 2026-12: no login or
     * request signature needed, same as the hot list). Cursor pagination via
     * the official paging.next URL, reduced to its query string.
     */
    async recommend(cursor, limit = 10, cookie) {
      await throttle();
      // The cursor (upstream paging.next query string) already carries its own
      // limit — rebuild the query with URLSearchParams so our limit REPLACES
      // it; appending a second limit= would lose to the original on most
      // servers (first value wins).
      const wanted = String(Math.min(20, Math.max(1, limit)));
      let url;
      if (cursor) {
        const qs = new URLSearchParams(cursor);
        qs.set('limit', wanted);
        url = `${RECOMMEND_URL}?${qs.toString()}`;
      } else {
        url = `${RECOMMEND_URL}?limit=${wanted}`;
      }
      const { status, body } = await fetchJson(url, {
        headers: cookie ? { Cookie: cookie } : {},
      });
      const rows = body !== null && typeof body === 'object' && Array.isArray(body.dataV1) ? body.dataV1
        : body !== null && typeof body === 'object' && Array.isArray(body.data) ? body.data : null;
      if (!rows) throw fail('upstream', `知乎推荐请求失败（HTTP ${status}）`);
      const items = rows
        .map(row => {
          const target = row && typeof row.target === 'object' && row.target !== null ? row.target : {};
          const question = typeof target.question === 'object' && target.question !== null ? target.question : {};
          const qid = question.id === undefined || question.id === null ? '' : String(question.id);
          const aid = target.id === undefined || target.id === null ? '' : String(target.id);
          const stats = target.reaction !== null && typeof target.reaction === 'object'
            && target.reaction.statistics !== null && typeof target.reaction.statistics === 'object'
            ? target.reaction.statistics : {};
          const author = typeof target.author === 'object' && target.author !== null
            && typeof target.author.name === 'string' ? target.author.name : '';
          return {
            kind: 'answer',
            questionId: qid,
            title: typeof question.title === 'string' && question.title ? question.title : '(无标题)',
            excerpt: typeof target.excerpt === 'string' ? target.excerpt : '',
            author,
            likes: typeof stats.like_count === 'number' ? stats.like_count : 0,
            // The recommend feed does not deliver question.answer_count (0 for
            // every card) — leave it out instead of showing a misleading 0.
            answerCount: typeof question.answer_count === 'number' && question.answer_count > 0
              ? question.answer_count
              : null,
            url: qid ? `https://www.zhihu.com/question/${qid}` : '',
            answerUrl: qid && aid ? `https://www.zhihu.com/question/${qid}/answer/${aid}` : '',
          };
        })
        .filter(item => item.questionId !== '');
      const paging = body !== null && typeof body === 'object' && body.paging !== null && typeof body.paging === 'object' ? body.paging : {};
      let nextCursor = null;
      if (paging.is_end !== true && typeof paging.next === 'string' && paging.next) {
        try {
          nextCursor = new URL(paging.next).searchParams.toString();
          if (nextCursor && nextCursor.length > 512) nextCursor = null;
        } catch {
          nextCursor = null;
        }
      }
      return { items, paging: { isEnd: paging.is_end === true || nextCursor === null, nextCursor } };
    },

    /**
     * Signed internal-API request with the full login cookie. The signature
     * covers exactly path+query, so the query string must be built once and
     * reused verbatim in the URL.
     */
    async internalRequest(pathWithQuery, cookieString, base = 'https://www.zhihu.com') {
      const dC0 = extractCookieValue(cookieString, 'd_c0');
      if (!dC0) throw fail('cookie-invalid', 'Cookie 中缺少 d_c0，无法计算请求签名。');
      await throttle();
      const { status, body } = await fetchJson(`${base}${pathWithQuery}`, {
        headers: {
          Cookie: String(cookieString ?? ''),
          'x-zse-93': '101_3_3.0',
          'x-zse-96': signPath(pathWithQuery, dC0),
        },
      });
      // Risk-control adaptive backoff: failures stretch the pacing window,
      // successes relax it — deep paging stays under the throttle radar.
      if (status === 200) {
        backoffMs = Math.max(0, backoffMs - 250);
      } else if (status === 403 || status === 429 || status >= 500) {
        backoffMs = Math.min(6000, backoffMs + 1000);
      }
      return { status, body };
    },

    /** Consume one unit of the internal-API daily budget. */
    consumeInternalQuota() {
      const today = new Date().toISOString().slice(0, 10);
      if (cap === null || cap.date !== today) cap = { date: today, count: 0 };
      if (cap.count >= INTERNAL_DAILY_CAP) {
        throw fail('daily-cap', `今日内部接口调用已达上限（${INTERNAL_DAILY_CAP}），回退摘要模式。`);
      }
      cap.count += 1;
    },

    /**
     * Full answers for one question via the internal answers API.
     * Ground truth (probed 2026-12): the /feeds endpoint IGNORES offset and
     * order (every page returns the same top answers), while
     * /api/v4/questions/{qid}/answers honors offset paging (disjoint pages)
     * and sort_by=default|updated — so this endpoint is the one to use.
     */
    async internalAnswers(cookieString, questionUrl, offset = 0, limit = 5, order = 'default') {
      const qid = /question\/(\d+)/.exec(questionUrl)?.[1];
      if (!qid) throw fail('bad-request', '无法从链接解析问题 id。');
      this.consumeInternalQuota();
      const sortBy = order === 'time' ? 'updated' : 'default';
      const path = `/api/v4/questions/${qid}/answers?include=content,excerpt,voteup_count,comment_count&limit=${Math.min(20, Math.max(1, limit))}&offset=${Math.max(0, offset)}&sort_by=${sortBy}`;
      const { status, body } = await this.internalRequest(path, cookieString);
      if (status !== 200 || body === null || typeof body !== 'object' || !Array.isArray(body.data)) {
        const code = body !== null && typeof body === 'object' && body.error !== null && typeof body.error === 'object'
          ? body.error.code : undefined;
        throw fail('internal-failed', `内部接口请求失败（HTTP ${status}${code !== undefined ? `，code=${code}` : ''}）`, { httpStatus: status, upstreamCode: code });
      }
      const items = body.data
        .map(row => {
          const answer = row !== null && typeof row === 'object' && row.target !== null && typeof row.target === 'object'
            ? row.target : row;
          const aid = answer.id === undefined || answer.id === null ? '' : String(answer.id);
          const author = answer.author !== null && typeof answer.author === 'object' ? answer.author : {};
          return {
            author: typeof author.name === 'string' ? author.name : '',
            headline: typeof author.headline === 'string' ? author.headline : '',
            votes: typeof answer.voteup_count === 'number' ? answer.voteup_count : 0,
            comments: typeof answer.comment_count === 'number' ? answer.comment_count : 0,
            excerpt: typeof answer.excerpt === 'string' ? answer.excerpt : '',
            content: typeof answer.content === 'string' && answer.content ? sanitizeZhihuHtml(answer.content) : '',
            url: aid ? `https://www.zhihu.com/question/${qid}/answer/${aid}` : '',
          };
        })
        .filter(item => item.url !== '');
      const paging = body.paging !== null && typeof body.paging === 'object' ? body.paging : {};
      let nextOffset = null;
      if (paging.is_end !== true && typeof paging.next === 'string' && paging.next) {
        try {
          const parsed = new URL(paging.next).searchParams.get('offset');
          nextOffset = parsed !== null && /^\d+$/.test(parsed) ? parsed : null;
        } catch {
          nextOffset = null;
        }
      }
      return { items, paging: { isEnd: paging.is_end === true || nextOffset === null, nextOffset } };
    },

    /** Full question content (the `detail` HTML) via the internal question endpoint. */
    async internalQuestion(cookieString, questionUrl) {
      const qid = /question\/(\d+)/.exec(questionUrl)?.[1];
      if (!qid) throw fail('bad-request', '无法从链接解析问题 id。');
      this.consumeInternalQuota();
      const path = `/api/v4/questions/${qid}?include=detail`;
      const { status, body } = await this.internalRequest(path, cookieString);
      if (status !== 200 || body === null || typeof body !== 'object') {
        const code = body !== null && typeof body === 'object' && body.error !== null && typeof body.error === 'object'
          ? body.error.code : undefined;
        throw fail('internal-failed', `内部接口请求失败（HTTP ${status}${code !== undefined ? `，code=${code}` : ''}）`, { httpStatus: status, upstreamCode: code });
      }
      return {
        title: typeof body.title === 'string' ? body.title : '',
        detail: typeof body.detail === 'string' && body.detail ? sanitizeZhihuHtml(body.detail) : '',
        detailLength: typeof body.detail === 'string' ? body.detail.length : 0,
      };
    },

    /**
     * Root comments of one answer, or child comments of one comment,
     * via the internal comment API (v5, signed + login).
     * kind: 'root' (targetId = answer id) | 'child' (targetId = comment id).
     */
    async comments(cookieString, kind, targetId, offset = '', limit = 10, orderBy = 'score') {
      this.consumeInternalQuota();
      const lim = Math.min(20, Math.max(1, limit));
      // comment_v5 sorter accepts score (default) and ts (time).
      const ob = orderBy === 'ts' ? 'ts' : 'score';
      const cursor = typeof offset === 'string' && offset.length > 0 && offset.length <= 256 && !/[\s\u0000-\u001f\u007f]/.test(offset)
        ? offset
        : typeof offset === 'number' && Number.isSafeInteger(offset) && offset >= 0 ? String(offset)
        : '';
      const legacyOff = /^\d+$/.test(cursor) ? cursor : '0';
      // Ground truth (probed 2026-12): comment_v5 root_comment with
      // offset=0 returns an EMPTY data array — the first page must send an
      // EMPTY offset (same as the web client), and later pages take the
      // opaque composite cursor from paging.next (e.g. 5_{cid}_0). Numeric
      // offsets beyond page 1 also return empty. So pass the cursor through
      // verbatim; never coerce '' to '0'.
      const v5Offset = encodeURIComponent(cursor);
      // Ground truth from live website traffic (2026-12): comments live under
      // comment_v5 — root = /api/v4/comment_v5/answers/{aid}/root_comment,
      // child = /api/v4/comment_v5/comments/{cid}/child_comment, ordered by
      // order_by=score, with an OPAQUE offset cursor (0 on the first page,
      // then the offset of paging.next). The legacy root_comments endpoint
      // stays as a fallback.
      const attempts = kind === 'child'
        ? [
          // Ground truth (captured from live web, 2026-12): comment_v5 uses
          // SINGULAR comment/{cid}/child_comment on www.
          { base: 'https://www.zhihu.com', path: `/api/v4/comment_v5/comment/${targetId}/child_comment?order_by=${ob}&limit=${lim}&offset=${encodeURIComponent(cursor)}` },
          { base: 'https://www.zhihu.com', path: `/api/v4/comment_v5/comment/${targetId}/child_comment?order_by=${ob}&limit=${lim}&offset=${encodeURIComponent(cursor || '0')}` },
          { base: 'https://api.zhihu.com', path: `/v4/comment_v5/comment/${targetId}/child_comment?order_by=${ob}&limit=${lim}&offset=${encodeURIComponent(cursor)}` },
          { base: 'https://www.zhihu.com', path: `/api/v4/comments/${targetId}/child_comments?order=normal&limit=${lim}&offset=${legacyOff}` },
        ]
        : [
          { base: 'https://www.zhihu.com', path: `/api/v4/comment_v5/answers/${targetId}/root_comment?order_by=${ob}&limit=${lim}&offset=${v5Offset}` },
          { base: 'https://api.zhihu.com', path: `/v4/comment_v5/answers/${targetId}/root_comment?order_by=${ob}&limit=${lim}&offset=${v5Offset}` },
          { base: 'https://www.zhihu.com', path: `/api/v4/answers/${targetId}/root_comments?order=normal&limit=${lim}&offset=${legacyOff}&status=open` },
        ];
      let lastStatus = 0;
      let lastBody = null;
      let emptyResult = null;
      const attemptLog = [];
      // comment_v5 root rows embed their first-page replies inline under
      // child_comments — surface them so expanding replies needs no extra call.
      const mapComment = c => {
        const author = c.author !== null && typeof c.author === 'object'
          ? (c.author.member !== null && typeof c.author.member === 'object' && typeof c.author.member.name === 'string'
            ? c.author.member.name
            : typeof c.author.name === 'string' ? c.author.name : '')
          : '';
        return {
          id: c.id === undefined || c.id === null ? '' : String(c.id),
          author: author || '知乎用户',
          content: typeof c.content === 'string' && c.content ? sanitizeZhihuHtml(c.content) : '',
          likes: typeof c.like_count === 'number' ? c.like_count : 0,
          time: typeof c.created_time === 'number' ? c.created_time : 0,
          childCount: typeof c.child_comment_count === 'number' ? c.child_comment_count : 0,
          childOffset: typeof c.child_comment_next_offset === 'string' ? c.child_comment_next_offset : '',
          replyTo: c.reply_to_author !== null && typeof c.reply_to_author === 'object' && typeof c.reply_to_author.name === 'string'
            ? c.reply_to_author.name : '',
          inlineChildren: Array.isArray(c.child_comments)
            ? c.child_comments.map(child => (child !== null && typeof child === 'object' ? mapComment(child) : null)).filter(Boolean)
            : [],
        };
      };
      for (const attempt of attempts) {
        const path = attempt.path;
        const { status, body } = await this.internalRequest(path, cookieString, attempt.base);
        if (status === 200 && body !== null && typeof body === 'object' && Array.isArray(body.data)) {
          const items = body.data
            .map(row => (row !== null && typeof row === 'object' ? mapComment(row) : null))
            .filter(item => item !== null && item.id !== '');
          // Inline the actual images for 查看图片 anchors (host-side redirect
          // resolution — the browser cannot fetch these with the cookie).
          for (const item of items) {
            item.content = await this.rewriteImageAnchors(item.content, cookieString);
            for (const child of item.inlineChildren) {
              child.content = await this.rewriteImageAnchors(child.content, cookieString);
            }
          }
          const paging = body.paging !== null && typeof body.paging === 'object' ? body.paging : {};
          let nextOffset = null;
          if (paging.is_end !== true && typeof paging.next === 'string' && paging.next) {
            try {
              const parsed = new URL(paging.next).searchParams.get('offset');
              // comment_v5 offsets are opaque cursor strings.
              nextOffset = parsed !== null && parsed.length > 0 && parsed.length <= 256 && !/[\s\u0000-\u001f\u007f]/.test(parsed) ? parsed : null;
            } catch {
              nextOffset = null;
            }
          }
          const result = {
            items,
            paging: { isEnd: paging.is_end === true || nextOffset === null, nextOffset },
            totals: typeof paging.totals === 'number' ? paging.totals : null,
            diag: {
              base: attempt.base,
              upstreamCount: body.data.length,
              mappedCount: items.length,
              rawKeys: Object.keys(body).join(','),
            },
          };
          attemptLog.push({ base: attempt.base.replace('https://', ''), path: attempt.path.split('?')[0], status, count: body.data.length });
          // Prefer an attempt that maps to content; some shapes answer 200
          // with an empty array for paths they do not really implement.
          if (result.items.length > 0) return { ...result, attempts: attemptLog };
          if (emptyResult === null) emptyResult = result;
          continue;
        }
        attemptLog.push({
          base: attempt.base.replace('https://', ''),
          path: attempt.path.split('?')[0],
          status,
          count: body !== null && typeof body === 'object' && Array.isArray(body.data) ? body.data.length : (body !== null && typeof body === 'object' && body.error !== null && typeof body.error === 'object' && body.error.code !== undefined ? `err${body.error.code}` : '-'),
        });
        lastStatus = status;
        lastBody = body;
      }
      if (emptyResult !== null) return { ...emptyResult, attempts: attemptLog };
      const code = lastBody !== null && typeof lastBody === 'object' && lastBody.error !== null && typeof lastBody.error === 'object'
        ? lastBody.error.code : undefined;
      throw fail('internal-failed', `评论请求失败（HTTP ${lastStatus}${code !== undefined ? `，code=${code}` : ''}）`, { httpStatus: lastStatus, upstreamCode: code });
    },

    /**
     * Comment images: comment_v5 does not embed <img> — an image comment's
     * content carries an anchor「查看图片」whose href IS the image resource
     * endpoint (api.zhihu.com/comments/{cid}/comment/{token}); with the login
     * cookie it redirects to the pic*.zhimg.com CDN URL. The browser cannot
     * fetch it (no zhihu cookie on <img> requests), so resolve it host-side.
     */
    async resolveCommentImage(href, cookieString) {
      const key = `img:${href}`;
      const cached = cacheGet(key);
      if (cached !== undefined) return cached;
      await throttle();
      let url = href;
      let finalUrl = null;
      try {
        for (let hop = 0; hop < 4 && finalUrl === null; hop += 1) {
          const res = await fetch(url, {
            headers: hop === 0
              ? { Cookie: String(cookieString ?? ''), 'User-Agent': USER_AGENT }
              : { 'User-Agent': USER_AGENT },
            redirect: 'manual',
            signal: AbortSignal.timeout(timeoutMs),
          });
          const contentType = res.headers.get('content-type') ?? '';
          if (res.status >= 300 && res.status < 400) {
            const loc = res.headers.get('location');
            if (loc) {
              url = loc;
              continue;
            }
            break;
          }
          if (res.ok && contentType.startsWith('image/')) finalUrl = url;
          break;
        }
      } catch {
        finalUrl = null;
      }
      cacheSet(key, finalUrl);
      return finalUrl;
    },

    /**
     * Rewrite「查看图片」anchors into resolved inline <img> tags. Two
     * upstream shapes (both observed live 2026-12):
     * - anchor href IS the pic*.zhimg.com CDN URL (often with
     *   percent-encoded query, e.g. %3F %3D %2F) — inline directly;
     * - anchor href is the api.zhihu.com/comments resource — resolve the
     *   redirect chain with the cookie, then inline the final CDN URL.
     * Resolution failures keep the original anchor (current behavior).
     */
    async rewriteImageAnchors(content, cookieString) {
      if (!content || !content.includes('查看图片')) return content;
      let out = content;
      let changed = false;
      // Case 1: zhimg CDN href — decode and inline directly.
      const cdnRe = /<a[^>]*href="((?:https:)?\/\/[^"]*zhimg\.com\/[^"]+)"[^>]*>[^<]*查看图片[^<]*<\/a>/g;
      for (const match of [...out.matchAll(cdnRe)]) {
        let decoded = match[1];
        try { decoded = decodeURIComponent(decoded); } catch { /* keep as-is */ }
        out = out.replace(match[0], `<img src="${decoded.replace(/"/g, '&quot;')}" alt="图片">`);
        changed = true;
      }
      // Case 2: api resource href — resolve redirects with the cookie.
      const apiRe = /<a[^>]*href="(https:\/\/api\.zhihu\.com\/comments\/[^"]+)"[^>]*>[^<]*查看图片[^<]*<\/a>/g;
      for (const match of [...out.matchAll(apiRe)]) {
        const finalUrl = await this.resolveCommentImage(match[1], cookieString);
        if (finalUrl) {
          out = out.replace(match[0], `<img src="${finalUrl.replace(/"/g, '&quot;')}" alt="图片">`);
          changed = true;
        }
      }
      if (changed) {
        // The [图片] placeholder text is redundant once the image is inline.
        out = out.replace(/\[图片\]/g, '').trim();
      }
      return out;
    },

    /**
     * Login verification via /api/v4/me — proves the cookie identity directly
     * without depending on the anonymous hot-list channel (which is subject
     * to risk control). Returns the account name for display.
     */
    async loginProbe(cookieString) {
      try {
        const { status, body } = await this.internalRequest('/api/v4/me', cookieString);
        if (status === 200 && body !== null && typeof body === 'object'
          && (typeof body.name === 'string' || typeof body.url_token === 'string')) {
          return { ok: true, httpStatus: status, name: typeof body.name === 'string' ? body.name : '' };
        }
        const code = body !== null && typeof body === 'object' && body.error !== null && typeof body.error === 'object'
          ? body.error.code : undefined;
        return { ok: false, httpStatus: status, upstreamCode: code };
      } catch (error) {
        return { ok: false, reason: error.message };
      }
    },
  };
}
