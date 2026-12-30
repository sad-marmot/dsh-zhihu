/**
 * Host half of @local/dsh-zhihu.
 *
 * Serves a small JSON API on the local web GUI origin under `/zhihu/api/*`
 * (GET for reading, POST for settings), so the client panels read Zhihu
 * without tripping CORS:
 *   GET  /zhihu/api/status                       -> login info + entry toggles
 *   GET  /zhihu/api/hot-list?limit=30
 *   GET  /zhihu/api/recommend?cursor=&limit=10
 *   GET  /zhihu/api/answers?url=...&offset=&limit=
 *   GET  /zhihu/api/question?url=...             -> full question content
 *   GET  /zhihu/api/comments?id=...&offset=&limit=
 *   GET  /zhihu/api/child-comments?id=...&offset=&limit=
 *   POST /zhihu/api/cookie   {cookie}|{clear}    -> login credential
 *   POST /zhihu/api/settings {showLeftSidebar?, showRightSidebar?}
 *
 * The login cookie persists through the credentials service (never
 * configuration); the entry toggles persist through the config editor.
 */

import {
  clampInt,
  createZhihuClient,
  fail,
  normalizeQuestionUrl,
} from './zhihu.js';

import Schema from '@deepseek-ai/schemastery';

const API_PREFIX = '/zhihu/api';
const ENTRY_ID = 'zhihu';
const COOKIE_NAME = 'ZHIHU_COOKIE';

/** Cursor strings are appended to the fixed recommend base URL only. */
function sanitizeCursor(raw) {
  const text = String(raw ?? '');
  if (!text) return null;
  if (text.length > 512 || !/^[A-Za-z0-9\-._~=&%]+$/.test(text)) {
    throw fail('bad-request', '非法的分页游标。');
  }
  return text;
}

export const inject = ['webServer', 'configEditor'];

/**
 * Volatile entry fields: edited through the config editor without restarting
 * the plugin, and pushed live to the browser half for the settings toggles.
 */
export const Config = Schema.object({
  showLeftSidebar: Schema.boolean().default(true)
    .description('在左侧边栏展示知乎入口')
    .volatile(),
  showRightSidebar: Schema.boolean().default(true)
    .description('在右侧边栏展示知乎页签')
    .volatile(),
});

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

function readBody(req, limit = 65536) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > limit) reject(fail('bad-request', '请求体过大'));
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(fail('bad-request', '请求体不是合法 JSON'));
      }
    });
    req.on('error', () => reject(fail('network', '读取请求体失败')));
  });
}

export async function apply(ctx, config) {
  const webServer = ctx.get('webServer');
  if (!webServer || typeof webServer.register !== 'function') {
    console.warn('[dsh-zhihu] webServer service unavailable; the panel API stays disabled.');
    return;
  }

  const zhihu = createZhihuClient();
  const resolveCookie = async () => {
    try {
      const credentials = ctx.get('credentials');
      if (credentials && typeof credentials.resolve === 'function') {
        const resolved = await credentials.resolve(COOKIE_NAME);
        if (resolved && typeof resolved.value === 'string' && resolved.value.trim()) {
          return resolved.value.trim();
        }
      }
    } catch {
      // credentials service absent
    }
    const raw = process.env.ZHIHU_COOKIE;
    return typeof raw === 'string' && raw.trim() ? raw.trim() : undefined;
  };
  let probeCache = null;

  /**
   * Live row config read straight from the config editor. The `config`
   * argument apply receives is not dependable for a schema-less row, so the
   * toggles always read the persisted truth instead.
   */
  function currentConfig() {
    try {
      const editor = ctx.get('configEditor');
      if (editor && typeof editor.configuration === 'function') {
        const row = editor.configuration()
          .find(row => row && row.entry && row.entry.options && row.entry.options.id === ENTRY_ID);
        if (row) return { ...(row.inherited ?? {}), ...(row.override ?? {}) };
      }
    } catch {
      // fall through to the activation config
    }
    return config && typeof config === 'object' ? config : {};
  }

  /** Persist a patch into this row's profile config through the config editor. */
  async function saveConfig(patch) {
    const editor = ctx.get('configEditor');
    const entry = editor && typeof editor.entries === 'function'
      ? editor.entries().find(row => row && row.options && row.options.id === ENTRY_ID)
      : undefined;
    if (!entry) throw fail('no-entry', '无法定位插件配置行（configEditor entry 缺失）。');
    // Base the write on the live merged config rather than the editor's
    // callback value, so one toggle never clobbers the other.
    await editor.edit(entry, () => ({ ...currentConfig(), ...patch }));
  }

  /** Login probe with a 10-minute cache so status stays cheap. */
  async function loginStatus(fresh = false) {
    const cookie = await resolveCookie();
    if (!cookie) return { configured: false, valid: null };
    const now = Date.now();
    if (fresh || probeCache === null || now - probeCache.at > 10 * 60 * 1000) {
      probeCache = { at: now, value: await zhihu.loginProbe(cookie) };
    }
    return { configured: true, valid: probeCache.value.ok === true, probe: probeCache.value };
  }

  async function handle(op, params, req) {
    const method = `${req.method} ${op}`;
    switch (method) {
      case 'GET status': {
        const current = currentConfig();
        return {
          login: await loginStatus(false),
          showLeftSidebar: current.showLeftSidebar !== false,
          showRightSidebar: current.showRightSidebar !== false,
        };
      }
      case 'GET login-check': {
        const login = await loginStatus(true);
        return { login };
      }
      case 'GET hot-list': {
        // Cookie-backed: when the anonymous channel is risk-controlled the
        // login cookie keeps the hot list working.
        const cookie = await resolveCookie();
        return zhihu.hotList(clampInt(params.get('limit'), 5, 30, 30), cookie);
      }
      case 'GET recommend': {
        const cookie = await resolveCookie();
        return zhihu.recommend(sanitizeCursor(params.get('cursor')), clampInt(params.get('limit'), 1, 20, 10), cookie);
      }
      case 'GET answers': {
        const questionUrl = normalizeQuestionUrl(params.get('url') ?? '');
        if (!questionUrl) {
          throw fail('bad-request', '需要知乎问题链接（https://www.zhihu.com/question/{id}）或问题 id。');
        }
        const offset = clampInt(params.get('offset'), 0, Number.MAX_SAFE_INTEGER, 0);
        const limit = clampInt(params.get('limit'), 1, 50, 10);
        const order = params.get('order') === 'time' ? 'time' : 'default';
        // Full content via the signed internal API; requires the login cookie.
        const cookie = await resolveCookie();
        if (!cookie) {
          throw fail('no-cookie', '展开回答全文需要登录：请在「设置 → 知乎」导入登录 Cookie。');
        }
        const internal = await zhihu.internalAnswers(cookie, questionUrl, offset, Math.min(20, limit), order);
        return { source: 'internal', order, ...internal };
      }
      case 'GET question': {
        const questionUrl = normalizeQuestionUrl(params.get('url') ?? '');
        if (!questionUrl) {
          throw fail('bad-request', '需要知乎问题链接（https://www.zhihu.com/question/{id}）或问题 id。');
        }
        const cookie = await resolveCookie();
        if (!cookie) throw fail('no-cookie', '完整问题内容需要登录（设置 → 知乎 → 登录 Cookie）。');
        const question = await zhihu.internalQuestion(cookie, questionUrl);
        return { source: 'internal', ...question };
      }
      case 'GET comments': {
        const id = (params.get('id') ?? '').replace(/\D/g, '');
        if (!id) throw fail('bad-request', '需要回答 id。');
        const cookie = await resolveCookie();
        if (!cookie) throw fail('no-cookie', '评论区需要登录（设置 → 知乎 → 登录 Cookie）。');
        // comment_v5 offsets are opaque cursors — pass through untouched.
        const offsetCursor = (params.get('offset') ?? '').trim();
        const orderBy = params.get('order') === 'ts' ? 'ts' : 'score';
        return zhihu.comments(cookie, 'root', id, offsetCursor, clampInt(params.get('limit'), 1, 20, 10), orderBy);
      }
      case 'GET child-comments': {
        const id = (params.get('id') ?? '').replace(/\D/g, '');
        if (!id) throw fail('bad-request', '需要评论 id。');
        const cookie = await resolveCookie();
        if (!cookie) throw fail('no-cookie', '评论区需要登录（设置 → 知乎 → 登录 Cookie）。');
        const offsetCursor = (params.get('offset') ?? '').trim();
        return zhihu.comments(cookie, 'child', id, offsetCursor, clampInt(params.get('limit'), 1, 20, 10), 'score');
      }
      case 'POST cookie': {
        const body = await readBody(req);
        const credentials = ctx.get('credentials');
        if (!credentials || typeof credentials.set !== 'function') {
          throw fail('no-credentials', '当前 profile 未挂载凭据服务；请手动将 ZHIHU_COOKIE 写入 $DSH_HOME/.env。');
        }
        if (body.clear === true) {
          if (typeof credentials.unset === 'function') await credentials.unset(COOKIE_NAME);
          probeCache = null;
          return { login: { configured: false, valid: null } };
        }
        const rawInput = typeof body.cookie === 'string' ? body.cookie : '';
        // Cookies are a single `; `-joined line. Normalize away newlines from
        // multi-line pastes — the credential store writes plain scalars, and
        // embedded newlines corrupt the YAML across host restarts.
        const raw = rawInput
          .split(/\r?\n|;/)
          .map(part => part.trim())
          .filter(Boolean)
          .join('; ');
        if (!/(?:^|;\s*)d_c0=/.test(raw) || !/(?:^|;\s*)z_c0=/.test(raw)) {
          throw fail('bad-request', 'Cookie 必须同时包含 d_c0 和 z_c0（从浏览器开发者工具的请求头里完整复制；多行粘贴也可以，会自动合并）。');
        }
        if (raw.length > 4096) throw fail('bad-request', 'Cookie 过长（>4096 字符）。');
        await credentials.set(COOKIE_NAME, raw);
        probeCache = null;
        const login = await loginStatus(true);
        return { login };
      }
      case 'POST settings': {
        const body = await readBody(req);
        const patch = {};
        if (typeof body.showLeftSidebar === 'boolean') patch.showLeftSidebar = body.showLeftSidebar;
        if (typeof body.showRightSidebar === 'boolean') patch.showRightSidebar = body.showRightSidebar;
        if (Object.keys(patch).length === 0) throw fail('bad-request', '没有任何可保存的字段。');
        // Volatile fields update in place — no plugin restart — so we can
        // await the write and echo the persisted truth directly.
        await saveConfig(patch);
        const current = currentConfig();
        return {
          showLeftSidebar: current.showLeftSidebar !== false,
          showRightSidebar: current.showRightSidebar !== false,
        };
      }
      default:
        throw fail(op.startsWith('status') || req.method === 'GET' ? 'not-found' : 'bad-request', `不支持的接口：${req.method} ${op}`);
    }
  }

  const disposeRoute = webServer.register({
    kind: 'prefix',
    path: API_PREFIX,
    auth: 'required',
    handler: async (req, res) => {
      const url = new URL(req.url, 'http://local');
      const op = url.pathname.slice(API_PREFIX.length).replace(/^\/+/, '') || 'status';
      try {
        const value = await handle(op, url.searchParams, req);
        sendJson(res, 200, { ok: true, value });
      } catch (error) {
        const code = error && typeof error.code === 'string' ? error.code : 'internal';
        const message = error && typeof error.message === 'string' ? error.message : String(error);
        if (code === 'bad-request' || code === 'not-found') {
          sendJson(res, 400, { ok: false, error: { code, message } });
          return;
        }
        console.warn(`[dsh-zhihu] ${req.method} ${op} failed (${code}): ${message}`);
        sendJson(res, 200, { ok: false, error: { code, message } });
      }
    },
  });

  ctx.effect(() => disposeRoute, 'zhihu.api-route');
}
