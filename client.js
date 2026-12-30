/**
 * Client half of @local/dsh-zhihu.
 *
 * Surfaces (all toggleable from the plugin's settings page):
 * - Left sidebar: `sidebar.panellist` icon + `main` central reading panel.
 * - Right sidebar: a `zhihu` tab registered through the sidebarRightTabs
 *   registry plus a guide capsule entry; the body renders the same reader.
 * - Settings: one `settings.section` page with the login-cookie form and
 *   the two entry switches.
 */

const PANEL_ID = 'dsh-zhihu';
const KIND = 'zhihu';
const NS = 'zhihuPanel';
const API = '/zhihu/api';

const DICT = {
  zh: {
    panelLabel: '知乎',
    title: '知乎热榜',
    tabHot: '热榜',
    tabRecommend: '推荐',
     refresh: '刷新',
    loading: '加载中…',
    empty: '热榜暂无数据',
    loadFailed: '加载失败',
    badResponse: '接口响应异常',
    answers: '条回答',
    answerSummary: '回答摘要',
    openAnswer: '查看该回答',
    votesUnit: '赞同',
    commentsUnit: '评论',
    loginOk: '已登录 · 全文',
    loginBad: '登录失效',
    loginMissing: '未登录 · 仅推荐热榜',
    notLoggedIn: '展开回答全文、问题内容与评论区需要登录：请在「设置 → 知乎」导入登录 Cookie。',
    loginOk: '已登录 · 全文',
    loginBad: '登录失效',
    cookieLabel: '登录 Cookie',
    cookiePlaceholder: '粘贴浏览器中复制的知乎 Cookie（需含 d_c0 与 z_c0）',
    cookieHint: '浏览器登录知乎后，F12 → 网络 → 任意 zhihu 请求 → 请求头里完整复制 Cookie 整串。全文与评论区依赖登录态，仅存本机凭据存储。',
    verifyCookie: '保存并验证',
    clearCookie: '清除登录',
    cookieOk: '验证通过：已登录，全文可用',
    cookieBad: '验证未通过',
    expandQuestion: '展开完整问题',
    collapseQuestion: '收起，只看摘要',
    collapseAnswer: '折叠该回答',
    collapseQuestionAll: '折叠该问题',
    noQuestionDetail: '（该问题没有补充描述）',
    answersCollapsedHint: '回答默认折叠 · 点击标题阅读全文',
    sortDefault: '默认',
    sortNewest: '最新',
    sortHot: '热门',
    recycleHint: '已经到底了 · 继续滚动会加载新内容',
    digestLabel: '问题摘要（点击展开完整内容）',
    questionFullLabel: '问题全文',
    commentsLabel: '评论',
    likesLabel: '赞',
    showReplies: '展开回复',
    hideReplies: '收起回复',
    moreComments: '更多评论',
    noComments: '暂无评论',
    collapseComments: '折叠评论区',
    noReplies: '暂无回复',
    openOnZhihu: '在知乎打开',
    loadMore: '加载更多回答',
    noMore: '没有更多回答',
    settingsNav: '知乎',
    settingsTitle: '知乎设置',
    confirmClearTitle: '清除登录',
    confirmClearBody: '将删除本机保存的登录 Cookie；推荐/热榜不受影响，回答全文、问题内容与评论区将不可用。确定清除吗？',
    cancel: '取消',
    confirm: '确认清除',
    leftSwitch: '左侧边栏',
    rightSwitch: '右侧边栏',
    leftSwitchText: '在左侧边栏展示知乎入口',
    rightSwitchText: '在右侧边栏展示知乎页签',
    saving: '保存中…',
    cookieCleared: '登录已清除。',
    savedApplying: '已保存，正在应用…',
  },
  en: {
    panelLabel: 'Zhihu',
    title: 'Zhihu hot list',
    tabHot: 'Hot list',
    tabRecommend: 'Recommended',
     refresh: 'Refresh',
    loading: 'Loading…',
    empty: 'The hot list is empty.',
    loadFailed: 'Failed to load',
    badResponse: 'Malformed API response',
    answers: 'answers',
    answerSummary: 'Answer summary',
    openAnswer: 'View this answer',
    votesUnit: 'upvotes',
    commentsUnit: 'comments',
    loginOk: 'Logged in · full text',
    loginBad: 'Login expired',
    loginMissing: 'Not logged in · lists only',
    notLoggedIn: 'Full answers, question content and comments need a login: import the login cookie in Settings → Zhihu.',
    cookieLabel: 'Login cookie',
    cookiePlaceholder: 'Paste the Zhihu cookie copied from your browser (must contain d_c0 and z_c0)',
    cookieHint: 'Log in on zhihu.com, then F12 → Network → any zhihu request → copy the whole Cookie request header. Full text and comments need it; stored only in the local credential store.',
    verifyCookie: 'Save and verify',
    clearCookie: 'Clear login',
    cookieOk: 'Verified: logged in, full text available',
    cookieBad: 'Verification failed',
    expandQuestion: 'Show full question',
    collapseQuestion: 'Collapse to digest',
    collapseAnswer: 'Collapse this answer',
    collapseQuestionAll: 'Collapse question',
    noQuestionDetail: '(This question has no extra description.)',
    answersCollapsedHint: 'Answers collapsed by default · click a title to read the full text',
    sortDefault: 'Default',
    sortNewest: 'Newest',
    sortHot: 'Top',
    recycleHint: 'End of feed · keep scrolling for fresh content',
    digestLabel: 'Question digest (click to expand)',
    questionFullLabel: 'Full question',
    commentsLabel: 'Comments',
    likesLabel: 'likes',
    showReplies: 'Show replies',
    hideReplies: 'Hide replies',
    moreComments: 'More comments',
    noComments: 'No comments yet.',
    collapseComments: 'Collapse comments',
    noReplies: 'No replies yet.',
    openOnZhihu: 'Open on Zhihu',
    loadMore: 'Load more answers',
    noMore: 'No more answers',
    settingsNav: 'Zhihu',
    settingsTitle: 'Zhihu settings',
    confirmClearTitle: 'Clear login',
    confirmClearBody: 'The locally stored login cookie will be removed; recommend/hot-list keep working while full answers, question content and comments stop. Clear it?',
    cancel: 'Cancel',
    confirm: 'Clear it',
    leftSwitch: 'Left sidebar',
    rightSwitch: 'Right sidebar',
    leftSwitchText: 'Show the Zhihu entry in the left sidebar',
    rightSwitchText: 'Show the Zhihu tab in the right sidebar',
    saving: 'Saving…',
    cookieCleared: 'Login cleared.',
    savedApplying: 'Saved, applying…',
  },
};

const CSS = `
.dzh-root{position:relative;display:flex;flex-direction:column;height:100%;min-height:0;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.55;}
.dzh-head{display:flex;align-items:center;gap:10px;padding:10px 16px;border-bottom:1px solid var(--dsw-alias-border-l1);}
.dzh-title{font-size:15px;font-weight:600;}
.dzh-badge{font-size:11px;padding:1px 8px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary);}
.dzh-badge-ok{color:var(--dsw-alias-state-success-primary);border-color:var(--dsw-alias-state-success-primary);}
.dzh-badge-warn{color:var(--dsw-alias-state-warn-primary);border-color:var(--dsw-alias-state-warn-primary);}
.dzh-spacer{flex:1;}
.dzh-tabs{display:flex;gap:2px;background:var(--dsw-alias-bg-layer-1);border-radius:8px;padding:2px;}
.dzh-tab{border:none;background:transparent;color:var(--dsw-alias-label-secondary);border-radius:6px;padding:4px 16px;cursor:pointer;font-size:13px;}
.dzh-tab:hover{color:var(--dsw-alias-label-primary);}
.dzh-tab.active{background:var(--dsw-alias-bg-overlay);color:var(--dsw-alias-label-primary);font-weight:600;box-shadow:0 1px 3px rgba(0,0,0,.15);}
.dzh-input{flex:1;min-width:0;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);border-radius:6px;color:var(--dsw-alias-label-primary);padding:4px 10px;font-size:13px;outline:none;}
.dzh-input:focus{border-color:var(--dsw-alias-brand-primary);}
.dzh-body{flex:1;min-height:0;overflow:auto;padding:12px 16px;display:flex;flex-direction:column;gap:8px;}
.dzh-item{background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:10px;}
.dzh-row{display:flex;gap:10px;padding:10px 12px;cursor:pointer;align-items:baseline;}
.dzh-rank{min-width:22px;text-align:center;color:var(--dsw-alias-label-secondary);font-weight:600;}
.dzh-titletext{flex:1;min-width:0;font-weight:500;}
.dzh-meta{color:var(--dsw-alias-label-secondary);font-size:12px;white-space:nowrap;}
.dzh-detail{padding:2px 14px 12px 44px;display:flex;flex-direction:column;gap:8px;}
.dzh-excerpt{margin:0;color:var(--dsw-alias-label-secondary);display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden;}
.dzh-links{display:flex;gap:8px;align-items:center;flex-wrap:wrap;}
.dzh-link{display:inline-block;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);text-decoration:none;border-radius:999px;padding:2px 12px;font-size:12px;line-height:1.6;cursor:pointer;}
.dzh-link:hover{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary);text-decoration:none;}
.dzh-answer{border-top:1px solid var(--dsw-alias-border-l1);padding-top:8px;display:flex;flex-direction:column;gap:4px;}
.dzh-answerhead{display:flex;align-items:baseline;gap:8px;}
.dzh-author{font-weight:600;}
.dzh-btn{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);border-radius:999px;padding:2px 12px;cursor:pointer;font-size:12px;line-height:1.6;}
.dzh-btn:hover{border-color:var(--dsw-alias-brand-primary);}
.dzh-btn:disabled{opacity:.5;cursor:default;}
.dzh-btn-primary{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);color:#fff;}
.dzh-btn-danger{color:var(--dsw-alias-state-error-primary);border-color:var(--dsw-alias-state-error-primary);}
.dzh-textarea{width:100%;min-height:64px;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);border-radius:6px;color:var(--dsw-alias-label-primary);padding:6px 10px;font-size:12px;outline:none;resize:vertical;box-sizing:border-box;}
.dzh-textarea:focus{border-color:var(--dsw-alias-brand-primary);}
.dzh-content{font-size:13px;line-height:1.7;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere;}
.dzh-content img{max-width:100%;height:auto;border-radius:6px;}
.dzh-content blockquote{margin:6px 0;padding:2px 12px;border-left:3px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary);}
.dzh-content a{color:var(--dsw-alias-brand-primary);}
.dzh-content pre{background:var(--dsw-alias-bg-layer-2);border-radius:6px;padding:8px;overflow:auto;}
.dzh-content code{font-family:ui-monospace,Consolas,monospace;font-size:12px;}
.dzh-qcontent{background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:8px;padding:8px 12px;}
.dzh-comments{border-top:1px dashed var(--dsw-alias-border-l1);margin-top:8px;padding-top:8px;display:flex;flex-direction:column;gap:8px;}
.dzh-comment{display:flex;flex-direction:column;gap:2px;font-size:12px;color:var(--dsw-alias-label-secondary);}
.dzh-comment .dzh-author{font-size:12px;color:var(--dsw-alias-label-primary);font-weight:600;}
.dzh-comment .dzh-content{font-size:12px;color:var(--dsw-alias-label-secondary);}
.dzh-commentmeta{display:flex;gap:10px;align-items:center;}
.dzh-children{margin-left:24px;border-left:2px dashed var(--dsw-alias-border-l1);padding-left:10px;display:flex;flex-direction:column;gap:8px;}
.dzh-sortpills{display:inline-flex;gap:4px;margin-left:auto;flex:none;}
.dzh-sortpill{flex:none;min-width:52px;text-align:center;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);border-radius:999px;padding:2px 12px;cursor:pointer;font-size:12px;}
.dzh-sortpill:hover{color:var(--dsw-alias-label-primary);}
.dzh-sortpill.active{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-overlay);font-weight:600;}
.dzh-content img{cursor:zoom-in;}
.dzh-lightbox{position:fixed;inset:0;background:rgba(0,0,0,.82);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;z-index:200;cursor:zoom-out;padding:24px;}
.dzh-lightbox img{max-width:92vw;max-height:84vh;border-radius:8px;box-shadow:0 12px 40px rgba(0,0,0,.5);}
.dzh-lightbox-alt{color:#ddd;font-size:12px;max-width:80vw;text-align:center;}
.dzh-err{color:var(--dsw-alias-state-error-primary);}
.dzh-note{color:var(--dsw-alias-label-secondary);}
/* settings page */
.dzh-settings{display:flex;flex-direction:column;gap:16px;max-width:640px;padding:4px 0 24px;color:var(--dsw-alias-label-primary);font-size:13px;}
.dzh-settings h3{margin:0;font-size:14px;font-weight:600;}
.dzh-field{display:flex;flex-direction:column;gap:6px;}
.dzh-field-label{color:var(--dsw-alias-label-secondary);font-size:12px;}
.dzh-switch-row{display:flex;align-items:center;gap:12px;padding:10px 12px;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:8px;}
.dzh-switch-row .dzh-switch-name{flex:0 0 84px;font-weight:500;}
.dzh-switch-row .dzh-switch-text{color:var(--dsw-alias-label-secondary);font-size:12px;}
.dzh-switch{position:relative;width:36px;height:20px;border-radius:999px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);cursor:pointer;padding:0;}
.dzh-switch.on{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);}
.dzh-switch-knob{position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:#fff;transition:left .15s ease;}
.dzh-switch.on .dzh-switch-knob{left:18px;}
.dzh-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}
.dzh-status-text{font-size:12px;}
.dzh-status-ok{color:var(--dsw-alias-state-success-primary);}
.dzh-masked{font-size:12px;color:var(--dsw-alias-label-secondary);}
/* confirm dialog */
.dzh-modal-overlay{position:fixed;inset:0;background:rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;z-index:60;}
.dzh-modal{background:var(--dsw-alias-bg-overlay);color:var(--dsw-alias-label-primary);border:1px solid var(--dsw-alias-border-l2);border-radius:10px;min-width:320px;max-width:440px;padding:16px;display:flex;flex-direction:column;gap:10px;box-shadow:0 12px 32px rgba(0,0,0,.25);}
.dzh-modal-title{font-size:14px;font-weight:600;}
.dzh-modal-body{font-size:13px;color:var(--dsw-alias-label-secondary);}
`;

window.__ModuleLoader__.load({
  id: '@qbj/dsh-zhihu',
  factory(require) {
    console.log('[dsh-zhihu] client build 2c-4 loaded');
    const React = require('react');
    const { useState, useEffect, useCallback, useRef } = React;
    const h = React.createElement;

    /** Volatile synced-config reference handed to apply by the loader. */
    let syncedConfig = null;

    /** Question URLs whose first answers page was already requested. */
    const requestedAnswers = new Set();

    /** Read one volatile synced field defensively; undefined when absent. */
    function readSyncedField(config, name) {
      try {
        const ref = config ? config[name] : undefined;
        if (ref && typeof ref.get === 'function') return ref.get();
        if (typeof ref === 'boolean') return ref;
      } catch { /* synced config optional */ }
      return undefined;
    }

    /** Normalize flags to strict booleans; undefined can never leak into UI state. */
    function normalizeFlags(flags) {
      return { left: flags.left === true, right: flags.right === true };
    }
    function flagsFromSyncedConfig(config) {
      const left = readSyncedField(config, 'showLeftSidebar');
      const right = readSyncedField(config, 'showRightSidebar');
      if (typeof left === 'boolean' || typeof right === 'boolean') {
        return normalizeFlags({ left, right });
      }
      return null;
    }

    // Locale-resolved translator at factory scope: every component and slot
    // label reads the same dictionary; apply refreshes `lang` from the service.
    let lang = 'zh';
    const t = key => (DICT[lang] && DICT[lang][key]) ?? DICT.en[key] ?? key;

    /** Entry visibility store: which surfaces show the Zhihu entry (settings-driven). */
    const entryStore = {
      snap: { left: true, right: true },
      listeners: new Set(),
      set(next) {
        this.snap = { ...this.snap, ...next };
        for (const fn of this.listeners) { try { fn(); } catch { /* listener failure is isolated */ } }
      },
      subscribe(fn) {
        this.listeners.add(fn);
        return () => this.listeners.delete(fn);
      },
    };

    /** Badge store: settings writes (cookie), panel badges subscribe live. */
    const statusStore = {
      snap: { login: { configured: false, valid: null } },
      listeners: new Set(),
      set(next) {
        this.snap = { ...this.snap, ...next };
        for (const fn of this.listeners) { try { fn(); } catch { /* listener failure is isolated */ } }
      },
      subscribe(fn) {
        this.listeners.add(fn);
        return () => this.listeners.delete(fn);
      },
    };

    /** Settings-side push helper: merge partial badge updates into the store. */
    function loginStoreSet(next) {
      statusStore.set({
        login: { ...(statusStore.snap.login ?? { configured: false, valid: null }), ...(next.login ?? {}) },
      });
    }

    async function callApi(op, query, init) {
      const response = await fetch(`${API}/${op}${query || ''}`, { ...(init ?? {}), signal: AbortSignal.timeout(8000) });
      const body = await response.json().catch(() => null);
      if (!body) throw new Error(DICT.zh.badResponse);
      if (!body.ok) throw new Error((body.error && body.error.message) || 'unknown error');
      return body.value;
    }

    function post(op, payload) {
      return callApi(op, '', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
    }

    /** Brand glyph shared by the sidebar row, right-tab guide, and icon export. */
    function ZhihuGlyph({ size = 16 }) {
      return h('svg', {
        viewBox: '0 0 64 64', width: size, height: size, 'aria-hidden': true,
        style: { display: 'block' },
      },
        h('rect', { x: 2, y: 2, width: 60, height: 60, rx: 14, fill: '#0084ff' }),
        h('text', {
          x: 32, y: 45, textAnchor: 'middle',
          fontFamily: "'PingFang SC','Microsoft YaHei','Noto Sans SC',sans-serif",
          fontSize: 36, fontWeight: 600, fill: '#ffffff',
        }, '知'));
    }

    /** Left-sidebar row glyph; the sidebar passes `size` and `active`. */
    function ZhihuEntryIcon(props) {
      return h(ZhihuGlyph, { size: typeof props.size === 'number' ? props.size : 16 });
    }

    /** Accessible switch control (role="switch"), themed by tokens. */
    function Switch({ checked, onChange, label }) {
      return h('button', {
        type: 'button',
        role: 'switch',
        'aria-checked': !!checked,
        'aria-label': label,
        className: 'dzh-switch' + (checked ? ' on' : ''),
        onClick: () => onChange(!checked),
      }, h('span', { className: 'dzh-switch-knob', 'aria-hidden': true }));
    }

    /** Turn render crashes into visible diagnostics instead of a blank panel. */
    class DzhErrorBoundary extends React.Component {
      constructor(props) {
        super(props);
        this.state = { error: null };
      }
      static getDerivedStateFromError(error) {
        return { error };
      }
      render() {
        if (this.state.error) {
          const e = this.state.error;
          const stack = e && e.stack ? String(e.stack).split('\n').slice(0, 5).join('\n') : '';
          return h('div', { style: { padding: 16, color: 'var(--dsw-alias-state-error-primary)', fontSize: 12, lineHeight: 1.6 } },
            h('div', null, '知乎面板渲染失败：' + (e && e.message ? e.message : String(e))),
            stack ? h('pre', { style: { whiteSpace: 'pre-wrap', fontSize: 10, marginTop: 8, color: 'var(--dsw-alias-label-secondary)' } }, stack) : null);
        }
        return this.props.children;
      }
    }

    function ZhihuApp() {
      const [status, setStatus] = useState({ phase: 'loading', items: [], error: null });
      const [login, setLogin] = useState(statusStore.snap.login ?? { configured: false, valid: null });
      const [expanded, setExpanded] = useState(null);
      const [answers, setAnswers] = useState({});
      const [tab, setTab] = useState('recommend');
      const [recommend, setRecommend] = useState({ phase: 'idle', items: [], nextCursor: null, isEnd: true, error: null });
      const [questionFull, setQuestionFull] = useState({});
      const [openAnswers, setOpenAnswers] = useState({});
      const [comments, setComments] = useState({});
      const [children, setChildren] = useState({});
      const [commentsOpen, setCommentsOpen] = useState({});
      const [answersOrder, setAnswersOrder] = useState({});
      const [commentsOrder, setCommentsOrder] = useState({});
      const [lightbox, setLightbox] = useState(null);
      const lastRecycleAt = useRef(0);
      const commentsRef = useRef({});
      commentsRef.current = comments;
      const pendingComments = useRef(new Set());
      const answersRef = useRef({});
      answersRef.current = answers;
      const recommendRef = useRef(recommend);
      const recommendSentinel = useRef(null);
      const itemRefs = useRef({});
      recommendRef.current = recommend;

      /** After a collapse shrinks the list, restore the viewport to the question row. */
      const scrollToQuestion = useCallback(itemUrl => {
        const row = itemRefs.current[itemUrl];
        if (!row) return;
        const container = row.closest('.dzh-body');
        if (!container) return;
        const cRect = container.getBoundingClientRect();
        const rRect = row.getBoundingClientRect();
        container.scrollTop += rRect.top - cRect.top - 8;
      }, []);

      const loadQuestionFull = useCallback(async (questionUrl) => {
        setQuestionFull(current => ({ ...current, [questionUrl]: { phase: 'loading' } }));
        try {
          const value = await callApi('question', `?url=${encodeURIComponent(questionUrl)}`);
          setQuestionFull(current => ({
            ...current,
            [questionUrl]: { phase: 'ready', title: value.title, detail: value.detail, detailLength: value.detailLength, detailChars: value.detail ? value.detail.length : 0 },
          }));
        } catch (error) {
          setQuestionFull(current => ({ ...current, [questionUrl]: { phase: 'error', error: error.message } }));
        }
      }, []);

      const loadComments = useCallback(async (aid, offset, append, order = 'score') => {
        // offset 是 comment_v5 的不透明游标字符串（paging.next 原样下发），
        // 绝不可 Number() —— 会变 NaN 让上游退回第一页。
        const prevItems = append ? (commentsRef.current[aid]?.items ?? []) : [];
        setComments(current => {
          const prev = current[aid] ?? { items: prevItems };
          return { ...current, [aid]: { ...prev, phase: 'loading', error: null } };
        });
        try {
          // 上游可能重复返回已见页：沿游标链自动向后跳（最多 3 页），
          // 直到拉到新评论或到底。
          const seen = new Set(prevItems.map(p => p.id));
          const collected = [];
          let cur = offset;
          let nextOffset = null;
          let isEnd = false;
          let totals = null;
          for (let page = 0; page < 3; page += 1) {
            const value = await callApi('comments', `?id=${aid}&offset=${encodeURIComponent(String(cur))}&limit=10&order=${order}`);
            for (const item of value.items) {
              if (item.id && !seen.has(item.id)) {
                seen.add(item.id);
                collected.push(item);
              }
            }
            nextOffset = value.paging.nextOffset;
            isEnd = value.paging.isEnd;
            totals = typeof value.totals === 'number' ? value.totals : totals;
            if (isEnd || collected.length > 0 || !nextOffset) break;
            cur = nextOffset;
          }
          setComments(current => {
            const prev = current[aid] ?? { items: prevItems };
            const items = append ? [...prev.items, ...collected] : collected;
            return {
              ...current,
              [aid]: {
                phase: 'ready',
                items,
                nextOffset,
                isEnd,
                error: null,
                totals,
              },
            };
          });
        } catch (error) {
          setComments(current => ({
            ...current,
            [aid]: { ...(current[aid] ?? { items: prevItems }), phase: 'error', error: error.message },
          }));
        }
      }, []);

      const loadChildren = useCallback(async (cid, offset, append) => {
        setChildren(current => {
          const prev = current[cid] ?? { items: [] };
          return { ...current, [cid]: { ...prev, phase: 'loading', error: null } };
        });
        try {
          const value = await callApi('child-comments', `?id=${cid}&offset=${encodeURIComponent(offset ?? '')}&limit=10`);
          setChildren(current => {
            const prev = current[cid] ?? { items: [] };
            // The child endpoint may repeat replies already shown from the
            // root response's inline children — dedupe by comment id.
            const merged = append
              ? [...prev.items, ...value.items.filter(item => !prev.items.some(p => p.id && p.id === item.id))]
              : value.items;
            return {
              ...current,
              [cid]: {
                open: true,
                phase: 'ready',
                items: merged,
                nextCursor: value.paging.nextOffset ?? '',
                isEnd: value.paging.isEnd,
                error: null,
                attempts: value.attempts,
              },
            };
          });
        } catch (error) {
          setChildren(current => ({
            ...current,
            [cid]: { ...(current[cid] ?? { items: [] }), open: true, phase: 'error', error: error.message },
          }));
        }
      }, []);

      const toggleAnswer = useCallback((questionUrl, index) => {
        setOpenAnswers(current => {
          const list = current[questionUrl] ?? [];
          const next = list.includes(index) ? list.filter(i => i !== index) : [...list, index];
          return { ...current, [questionUrl]: next };
        });
      }, []);

      const toggleComments = useCallback(aid => {
        const opening = !commentsOpen[aid];
        setCommentsOpen(current => ({ ...current, [aid]: opening }));
        if (opening && !comments[aid] && !pendingComments.current.has(aid)) {
          pendingComments.current.add(aid);
          setComments(current => ({
            ...current,
            [aid]: { phase: 'loading', items: [], nextOffset: null, isEnd: true, error: null },
          }));
          // 首页游标必须是空串——comment_v5 对 offset=0 返回空数组。
          void loadComments(aid, '', false);
        }
      }, [comments, commentsOpen, loadComments]);

      const loadRecommend = useCallback(async (cursor, append) => {
        const prevUrls = new Set(append ? recommendRef.current.items.map(i => i.url) : []);
        setRecommend(current => ({ ...current, phase: 'loading', error: null }));
        try {
          const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : '?limit=10';
          const value = await callApi('recommend', query);
          const fresh = value.items.filter(item => !prevUrls.has(item.url));
          setRecommend(current => ({
            phase: 'ready',
            items: append ? [...current.items, ...fresh] : fresh,
            nextCursor: value.paging.nextCursor,
            isEnd: value.paging.isEnd,
            error: null,
          }));
        } catch (error) {
          setRecommend(current => ({ ...current, phase: 'error', error: error.message }));
        }
      }, []);

      useEffect(() => {
        if (tab === 'recommend' && recommend.phase === 'idle') void loadRecommend(null, false);
      }, [tab, recommend.phase, loadRecommend]);

      const loadHotList = useCallback(async () => {
        setStatus(current => ({ ...current, phase: 'loading', error: null }));
        try {
          const value = await callApi('hot-list?limit=30');
          setStatus({ phase: 'ready', items: value.items, error: null });
        } catch (error) {
          setStatus(current => ({ ...current, phase: 'error', error: error.message }));
        }
      }, []);

      useEffect(() => {
        loadHotList();
        callApi('status')
          .then(value => {
            const loginNext = {
              configured: Boolean(value.login && value.login.configured),
              valid: value.login ? value.login.valid : null,
            };
            setLogin(loginNext);
            statusStore.set({ login: loginNext });
          })
          .catch(() => { /* status is best-effort */ });
        const off = statusStore.subscribe(snap => {
          setLogin(snap.login ?? { configured: false, valid: null });
        });
        return off;
      }, [loadHotList]);

      const loadAnswers = useCallback(async (questionUrl, offset, append, order = 'default') => {
        const prevItems = append ? (answersRef.current[questionUrl]?.items ?? []) : [];
        setAnswers(current => {
          const base = append ? (current[questionUrl] ?? { items: prevItems }) : { items: [] };
          return {
            ...current,
            [questionUrl]: { ...base, phase: 'loading', error: null },
          };
        });
        try {
          // Offset paging can return pages of already-seen answers (the list
          // shifts under a fixed offset). Keep advancing — up to 4 pages —
          // until fresh answers arrive or the feed ends, so 加载更多回答
          // always visibly adds content.
          const seen = new Set(prevItems.map(p => p.url));
          const collected = [];
          let cur = offset;
          let nextOffset = null;
          let isEnd = false;
          for (let page = 0; page < 4; page += 1) {
            const value = await callApi('answers', `?url=${encodeURIComponent(questionUrl)}&offset=${cur}&limit=10&order=${order}`);
            for (const item of value.items) {
              if (item.url && !seen.has(item.url)) {
                seen.add(item.url);
                collected.push(item);
              }
            }
            nextOffset = value.paging.nextOffset;
            isEnd = value.paging.isEnd;
            if (isEnd || collected.length > 0) break;
            cur = nextOffset !== null ? Number(nextOffset) : Number(cur) + 10;
          }
          setAnswers(current => {
            const previous = current[questionUrl] ?? { items: prevItems };
            const items = append ? [...previous.items, ...collected] : collected;
            return {
              ...current,
              [questionUrl]: {
                phase: 'ready',
                items,
                nextOffset,
                isEnd,
                error: null,
                order,
              },
            };
          });
        } catch (error) {
          setAnswers(current => ({
            ...current,
            [questionUrl]: { ...(current[questionUrl] ?? { items: [] }), phase: 'error', error: error.message },
          }));
        }
      }, []);

      useEffect(() => {
        if (!expanded || !(login.configured && login.valid)) return;
        if (requestedAnswers.has(expanded)) return;
        requestedAnswers.add(expanded);
        setAnswers(current => ({
          ...current,
          [expanded]: { phase: 'loading', items: [], nextOffset: null, isEnd: true, error: null },
        }));
        void loadAnswers(expanded, 0, false, answersOrder[expanded] ?? 'default');
      }, [expanded, login.configured, login.valid, loadAnswers]);

      /** Switch answer sort: reset paging state for the question and refetch. */
      const changeAnswersOrder = useCallback((questionUrl, order) => {
        setAnswersOrder(current => ({ ...current, [questionUrl]: order }));
        setOpenAnswers(current => ({ ...current, [questionUrl]: [] }));
        setAnswers(current => ({
          ...current,
          [questionUrl]: { phase: 'loading', items: [], nextOffset: null, isEnd: true, error: null },
        }));
        void loadAnswers(questionUrl, 0, false, order);
      }, [loadAnswers]);

      /** Switch comment sort: reset and refetch the root page. */
      const changeCommentsOrder = useCallback((aid, order) => {
        setCommentsOrder(current => ({ ...current, [aid]: order }));
        setComments(current => ({
          ...current,
          [aid]: { phase: 'loading', items: [], nextOffset: null, isEnd: true, error: null },
        }));
        void loadComments(aid, '', false, order);
      }, [loadComments]);

      // 无限滚动：哨兵常驻观察。注意 root 必须指定为滚动容器 .dzh-body
      // 本身——rootMargin 只扩展 root 矩形，不扩展中间滚动容器的裁剪框，
      // 用默认视口做 root 时预载永远不会提前触发。
      useEffect(() => {
        if (tab !== 'recommend') return;
        const sentinel = recommendSentinel.current;
        if (!sentinel) return;
        const container = sentinel.closest('.dzh-body');
        const observer = new IntersectionObserver(entries => {
          if (!entries.some(e => e.isIntersecting)) return;
          const cur = recommendRef.current;
          if (cur.phase === 'loading') return;
          if (!cur.isEnd && cur.nextCursor) {
            void loadRecommend(cur.nextCursor, true);
            return;
          }
          if (Date.now() - lastRecycleAt.current > 8000) {
            lastRecycleAt.current = Date.now();
            void loadRecommend(null, true);
          }
        }, {
          root: container ?? null,
          rootMargin: '600px 0px 600px 0px',
        });
        observer.observe(sentinel);
        return () => observer.disconnect();
      }, [tab, recommend.phase, recommend.isEnd, recommend.nextCursor, loadRecommend]);

      // Lightbox closes on Escape like the host modals.
      useEffect(() => {
        if (!lightbox) return;
        const onKey = event => { if (event.key === 'Escape') setLightbox(null); };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
      }, [lightbox]);

      const toggle = useCallback(item => {
        setExpanded(current => (current === item.url ? null : item.url));
      }, []);

      function fmtTime(seconds) {
        if (!seconds) return '';
        const d = new Date(seconds * 1000);
        const diff = Math.floor((Date.now() - d.getTime()) / 60000);
        if (diff < 1) return '刚刚';
        if (diff < 60) return `${diff} 分钟前`;
        if (diff < 60 * 24) return `${Math.floor(diff / 60)} 小时前`;
        if (diff < 60 * 24 * 30) return `${Math.floor(diff / (60 * 24))} 天前`;
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      }

      /** Comment content: sanitized HTML when upstream used markup, plain text otherwise. */
      function richText(content, key) {
        if (!content) return null;
        return content.includes('<')
          ? h('div', {
            className: 'dzh-content', key,
            dangerouslySetInnerHTML: { __html: content },
            onClick: event => {
              const target = event.target;
              if (target && target.tagName === 'IMG') {
                event.preventDefault();
                setLightbox({ src: target.currentSrc || target.src, alt: target.alt || '' });
              }
            },
          })
          : h('span', { key }, content);
      }

      function renderChildComments(cid) {
        const st = children[cid];
        if (!st || !st.open) return null;
        // 加载更多时保留已加载回复（不卸载），仅在底部显示加载指示。
        const keepList = st.items.length > 0;
        const body = st.phase === 'loading' && !keepList
          ? h('div', { className: 'dzh-note' }, t('loading'))
          : st.phase === 'error' && !keepList
            ? h('div', { className: 'dzh-err' }, st.error)
            : st.items.length === 0
              ? h('div', { className: 'dzh-note', style: { fontSize: 11 } },
                '暂无回复' + (st.attempts && st.attempts.length
                  ? `（${st.attempts.map(a => `${a.base.includes('api.zhihu') ? 'api' : 'www'}${a.path && a.path.includes('comment_v5') ? '/v5' : '/legacy'}:${a.status}/${a.count}`).join(' | ')}）`
                  : ''))
              : st.items.map((c, i) => h('div', { className: 'dzh-comment', key: c.id || String(i) },
                h('div', { className: 'dzh-answerhead' },
                  h('span', { className: 'dzh-author' }, c.author),
                  c.likes ? h('span', { className: 'dzh-meta' }, `${c.likes} ${t('likesLabel')}`) : null,
                ),
                richText(c.content, 'c'),
                c.time ? h('div', { className: 'dzh-note', style: { fontSize: 11 } }, fmtTime(c.time)) : null,
              ));
        return h('div', { className: 'dzh-children' },
          body,
          st.phase === 'loading' && keepList ? h('div', { className: 'dzh-note' }, t('loading')) : null,
          st.phase === 'ready' && !st.isEnd && st.items.length > 0
            ? h('div', { className: 'dzh-links' },
              h('a', {
                className: 'dzh-link', href: '#',
                onClick: event => { event.preventDefault(); void loadChildren(cid, st.nextCursor ?? '', true); },
              }, t('moreComments')))
            : null,
        );
      }

      function renderComment(c) {
        const st = children[c.id];
        return h('div', { className: 'dzh-comment', key: c.id },
          h('div', { className: 'dzh-answerhead' },
            h('span', { className: 'dzh-author' }, c.author),
            c.likes ? h('span', { className: 'dzh-meta' }, `${c.likes} ${t('likesLabel')}`) : null,
          ),
          richText(c.content, 'c'),
          h('div', { className: 'dzh-commentmeta' },
            c.time ? h('span', { className: 'dzh-note', style: { fontSize: 11 } }, fmtTime(c.time)) : null,
            c.childCount > 0 ? h('a', {
              className: 'dzh-link', href: '#', style: { fontSize: 11 },
              onClick: event => {
                event.preventDefault();
                const currentSt = children[c.id];
                const opening = !(currentSt && currentSt.open);
                if (!opening) {
                  setChildren(current => ({
                    ...current,
                    [c.id]: { ...(current[c.id] ?? { items: [], nextOffset: null, isEnd: true }), open: false },
                  }));
                  return;
                }
                if (currentSt && currentSt.items && currentSt.items.length) {
                  // Already loaded via the child endpoint — just reopen.
                  setChildren(current => ({ ...current, [c.id]: { ...current[c.id], open: true } }));
                  return;
                }
                // Prefer the replies embedded in the root response (v5).
                const inline = Array.isArray(c.inlineChildren) ? c.inlineChildren : [];
                if (inline.length > 0) {
                  setChildren(current => ({
                    ...current,
                    [c.id]: {
                      open: true,
                      phase: 'ready',
                      items: inline,
                      nextCursor: c.childOffset ?? '',
                      isEnd: inline.length >= c.childCount,
                      error: null,
                    },
                  }));
                  return;
                }
                setChildren(current => ({
                  ...current,
                  [c.id]: { open: true, phase: 'loading', items: [], nextOffset: null, isEnd: true, error: null },
                }));
                void loadChildren(c.id, 0, false);
              },
            }, `${st && st.open ? t('hideReplies') : t('showReplies')} ${c.childCount}`) : null,
          ),
          renderChildComments(c.id),
        );
      }

      function renderComments(aid) {
        const st = comments[aid];
        const open = !!commentsOpen[aid];
        const count = st && st.phase === 'ready' ? st.items.length : null;
        const order = commentsOrder[aid] ?? 'score';
        const sortPills = h('span', { className: 'dzh-sortpills', key: 'sort', onClick: event => event.stopPropagation() },
          h('button', {
            className: order === 'score' ? 'dzh-sortpill active' : 'dzh-sortpill',
            onClick: () => changeCommentsOrder(aid, 'score'),
          }, t('sortHot')),
          h('button', {
            className: order === 'ts' ? 'dzh-sortpill active' : 'dzh-sortpill',
            onClick: () => changeCommentsOrder(aid, 'ts'),
          }, t('sortNewest')),
        );
        // 加载更多时保留已加载评论（不卸载），仅在底部显示加载指示。
        const keepList = st && st.items.length > 0;
        const body = !st || (st.phase === 'loading' && !keepList)
          ? [h('div', { className: 'dzh-note', key: 'cload' }, t('loading'))]
          : st.phase === 'error' && !keepList
            ? [h('div', { className: 'dzh-err', key: 'cerr' }, st.error)]
            : [
              st.items.length === 0 ? h('div', { className: 'dzh-note', key: 'cnone' }, t('noComments')) : null,
              ...st.items.map(renderComment),
              st.phase === 'loading'
                ? h('div', { className: 'dzh-note', key: 'cloading' }, t('loading'))
                : null,
              h('div', { className: 'dzh-links', key: 'clinks' },
                !st.isEnd && st.phase !== 'loading'
                  ? h('a', {
                    className: 'dzh-link', href: '#',
                    onClick: event => { event.preventDefault(); void loadComments(aid, st.nextOffset ?? 0, true, order); },
                  }, t('moreComments'))
                  : null,
                h('a', {
                  className: 'dzh-link', href: '#',
                  onClick: event => { event.preventDefault(); setCommentsOpen(current => ({ ...current, [aid]: false })); },
                }, t('collapseComments')),
              ),
            ];
        return h('div', { className: 'dzh-comments' },
          h('div', {
            className: 'dzh-answerhead', style: { cursor: 'pointer' },
            onClick: () => toggleComments(aid),
          },
            h('span', { className: 'dzh-note', style: { fontSize: 11, fontWeight: 600 } },
              `${t('commentsLabel')}${count !== null ? ` · ${count}${st.totals ? ` / ${st.totals}` : ''}` : ''}`),
            open ? sortPills : null,
            h('span', { className: 'dzh-meta', 'aria-hidden': true }, open ? '▾' : '▸'),
          ),
          open ? body : null,
        );
      }

      function renderDetail(item) {
        const parts = [];
        const qState = questionFull[item.url];
        const questionReady = qState && qState.phase === 'ready';

        // 问题摘要（默认）↔ 完整问题内容（点击展开）
        if (questionReady) {
          parts.push(h('div', { key: 'qfull' },
            h('div', { className: 'dzh-note', key: 'qlabel2', style: { fontSize: 11, fontWeight: 600 } }, t('questionFullLabel')),
            qState.detail
              ? h('div', {
                className: 'dzh-content dzh-qcontent',
                dangerouslySetInnerHTML: { __html: qState.detail },
                onClick: event => {
                  const target = event.target;
                  if (target && target.tagName === 'IMG') {
                    event.preventDefault();
                    setLightbox({ src: target.currentSrc || target.src, alt: target.alt || '' });
                  }
                },
              })
              : h('div', { className: 'dzh-note' }, t('noQuestionDetail')),
            h('div', { className: 'dzh-note', key: 'qlen', style: { fontSize: 11 } },
              `问题正文 ${qState.detailChars || 0} 字（上游原始 ${qState.detailLength || 0} 字）`),
            h('div', { className: 'dzh-links' },
              h('a', {
                className: 'dzh-link', href: '#',
                onClick: event => { event.preventDefault(); setQuestionFull(current => ({ ...current, [item.url]: { phase: 'idle' } })); },
              }, t('collapseQuestion')),
            ),
          ));
        } else {
          // 只有问题卡（热榜）的摘要是「问题摘要」；推荐卡片的摘要属于回答，
          // 不显示在顶部（下方折叠的回答列表已带摘要预览）。
          if (item.kind !== 'answer' && item.excerpt) {
            parts.push(h('div', { className: 'dzh-note', key: 'qlabel', style: { fontSize: 11 } }, t('digestLabel')));
            parts.push(h('p', {
              className: 'dzh-excerpt', key: 'excerpt',
              style: login && login.valid ? { cursor: 'pointer' } : undefined,
              onClick: () => { if (login && login.valid) void loadQuestionFull(item.url); },
            }, item.excerpt));
          }
          if (login && login.valid) {
            parts.push(h('div', { className: 'dzh-links', key: 'qexp' },
              h('a', {
                className: 'dzh-link', href: '#',
                onClick: event => { event.preventDefault(); void loadQuestionFull(item.url); },
              }, t('expandQuestion')),
            ));
          }
          if (qState && qState.phase === 'loading') {
            parts.push(h('div', { className: 'dzh-note', key: 'qload' }, t('loading')));
          } else if (qState && qState.phase === 'error') {
            parts.push(h('div', { className: 'dzh-err', key: 'qerr' }, qState.error));
          }
        }

        parts.push(h('div', { className: 'dzh-links', key: 'links' },
          item.url ? h('a', { className: 'dzh-link', href: item.url, target: '_blank', rel: 'noreferrer' }, t('openOnZhihu')) : null,
        ));

        if (!(login.configured && login.valid)) {
          parts.push(h('div', { className: 'dzh-note', key: 'note' }, t('notLoggedIn')));
        } else {
          const state = answers[item.url];
          // 加载更多时保留已加载列表原样渲染（不卸载），仅在底部显示加载
          // 指示——否则 DOM 塌缩会把滚动位置钳回问题顶部。
          const isLoading = state && state.phase === 'loading';
          if (!state) {
            parts.push(h('div', { className: 'dzh-note', key: 'aload' }, t('loading')));
          } else if (state.phase === 'error' && state.items.length === 0) {
            parts.push(h('div', { className: 'dzh-err', key: 'aerr' }, state.error));
          } else {
            const aOrder = answersOrder[item.url] ?? 'default';
            if (state.items.length > 0) {
              parts.push(h('div', { className: 'dzh-answerhead', key: 'hint' },
                h('span', { className: 'dzh-note', style: { fontSize: 11 } }, t('answersCollapsedHint')),
                h('span', { className: 'dzh-sortpills' },
                  h('button', {
                    className: aOrder === 'default' ? 'dzh-sortpill active' : 'dzh-sortpill',
                    onClick: () => changeAnswersOrder(item.url, 'default'),
                  }, t('sortDefault')),
                  h('button', {
                    className: aOrder === 'time' ? 'dzh-sortpill active' : 'dzh-sortpill',
                    onClick: () => changeAnswersOrder(item.url, 'time'),
                  }, t('sortNewest')),
                ),
              ));
            }
            const opened = openAnswers[item.url] ?? [];
            const openImage = event => {
              const target = event.target;
              if (target && target.tagName === 'IMG') {
                event.preventDefault();
                setLightbox({ src: target.currentSrc || target.src, alt: target.alt || '' });
              }
            };
            parts.push(...state.items.map((answer, index) => {
              const isOpen = opened.includes(index);
              const aid = answer.url ? (/answer\/(\d+)/.exec(answer.url) || [])[1] : null;
              return h('div', { className: 'dzh-answer', key: answer.url || String(index) },
                h('div', {
                  className: 'dzh-answerhead', style: { cursor: 'pointer' },
                  onClick: () => toggleAnswer(item.url, index),
                },
                  h('span', { className: 'dzh-author' }, `${index + 1}. ${answer.author || t('answerSummary')}`),
                  answer.votes ? h('span', { className: 'dzh-meta' }, `${answer.votes} ${t('votesUnit')} · ${answer.comments} ${t('commentsUnit')}`) : null,
                  h('span', { className: 'dzh-meta', 'aria-hidden': true }, isOpen ? '▾' : '▸'),
                ),
                !isOpen && (answer.excerpt || answer.summary)
                  ? h('p', { className: 'dzh-excerpt' }, answer.excerpt || answer.summary) : null,
                isOpen && answer.content
                  ? h('div', { className: 'dzh-content', dangerouslySetInnerHTML: { __html: answer.content }, onClick: openImage })
                  : null,
                isOpen && answer.url ? h('div', { className: 'dzh-links' },
                  h('a', { className: 'dzh-link', href: answer.url, target: '_blank', rel: 'noreferrer' }, t('openAnswer')),
                  h('a', { className: 'dzh-link', href: '#', onClick: event => { event.preventDefault(); toggleAnswer(item.url, index); } }, t('collapseAnswer')),
                ) : null,
                isOpen && aid ? renderComments(aid) : null,
              );
            }));
            if (state.items.length === 0) parts.push(h('div', { className: 'dzh-note', key: 'anone' }, t('notLoggedIn')));
            // 底部操作条：加载更多（未到底时）+ 折叠该问题（收起整个展开区）。
            const footLinks = [];
            if (isLoading) {
              footLinks.push(h('span', { className: 'dzh-note', key: 'moreloading' }, t('loading')));
            } else if (!state.isEnd) {
              footLinks.push(h('button', {
                className: 'dzh-btn', key: 'more',
                onClick: () => void loadAnswers(item.url, Number(state.nextOffset ?? 0), true, aOrder),
              }, t('loadMore')));
            }
            if (state.items.length > 0) {
              footLinks.push(h('a', {
                className: 'dzh-link', href: '#', key: 'collapseq',
                onClick: event => {
                  event.preventDefault();
                  setExpanded(null);
                  requestAnimationFrame(() => requestAnimationFrame(() => scrollToQuestion(item.url)));
                },
              }, t('collapseQuestionAll')));
            }
            if (footLinks.length > 0) {
              parts.push(h('div', { className: 'dzh-links', key: 'alistfoot' }, footLinks));
            }
            if (state.isEnd && state.items.length > 0) {
              parts.push(h('div', { className: 'dzh-note', key: 'aend' }, t('noMore')));
            }
          }
        }
        return h('div', { className: 'dzh-detail' }, parts);
      }

      function renderHotList() {
        if (status.phase === 'loading' && status.items.length === 0) return h('div', { className: 'dzh-note' }, t('loading'));
        if (status.phase === 'error') return h('div', { className: 'dzh-err' }, `${t('loadFailed')}：${status.error}`);
        if (status.items.length === 0) return h('div', { className: 'dzh-note' }, t('empty'));
        return status.items.map((item, index) => h('div', {
          className: 'dzh-item',
          key: item.questionId || String(index),
          ref: el => { itemRefs.current[item.url] = el; },
        },
          h('div', { className: 'dzh-row', onClick: () => toggle(item) },
            h('span', { className: 'dzh-rank' }, String(index + 1)),
            h('span', { className: 'dzh-titletext' }, item.title),
            h('span', { className: 'dzh-meta' }, `${item.answerCount} ${t('answers')}${item.heat ? ' · ' + item.heat : ''}`),
          ),
          expanded === item.url ? renderDetail(item) : null,
        ));
      }

      function renderRecommend() {
        if (recommend.phase === 'loading' && recommend.items.length === 0) return h('div', { className: 'dzh-note' }, t('loading'));
        if (recommend.phase === 'error') return h('div', { className: 'dzh-err' }, `${t('loadFailed')}：${recommend.error}`);
        if (recommend.items.length === 0) return h('div', { className: 'dzh-note' }, t('empty'));
        return [
          ...recommend.items.map((item, index) => h('div', {
            className: 'dzh-item',
            key: `${item.questionId}-${index}`,
            ref: el => { itemRefs.current[item.url] = el; },
          },
            h('div', { className: 'dzh-row', onClick: () => toggle(item) },
              h('span', { className: 'dzh-titletext' }, item.title),
              h('span', { className: 'dzh-meta' },
                [item.author, `${item.likes} ${t('votesUnit')}`, item.answerCount !== null && item.answerCount !== undefined ? `${item.answerCount} ${t('answers')}` : ''].filter(Boolean).join(' · ')),
            ),
            expanded === item.url ? renderDetail(item) : null,
          )),
          // Infinite scroll sentinel: observed while more pages remain; when
          // everything is loaded it just reads as the end of the feed.
          // 哨兵常驻：isEnd 时也不消失（否则 observer 失去观察目标，
          // 无限滚动会永久停摆），到底后继续滚动自动开新一轮补给。
          h('div', {
            key: 'recsentinel',
            ref: recommendSentinel,
            className: 'dzh-note',
            style: { textAlign: 'center', padding: '8px 0' },
          },
            recommend.phase === 'loading' ? t('loading')
              : recommend.isEnd ? t('recycleHint') : ''),
        ];
      }

      return h('div', { className: 'dzh-root' },
        h('style', null, CSS),
        h('div', { className: 'dzh-head' },
          h('div', { className: 'dzh-tabs', role: 'tablist' },
            h('button', {
              role: 'tab', 'aria-selected': tab === 'recommend',
              className: tab === 'recommend' ? 'dzh-tab active' : 'dzh-tab',
              onClick: () => setTab('recommend'),
            }, t('tabRecommend')),
            h('button', {
              role: 'tab', 'aria-selected': tab === 'hot',
              className: tab === 'hot' ? 'dzh-tab active' : 'dzh-tab',
              onClick: () => setTab('hot'),
            }, t('tabHot')),
          ),
          login && login.configured
            ? h('span', { className: login.valid ? 'dzh-badge dzh-badge-ok' : 'dzh-badge dzh-badge-warn' },
              login.valid ? t('loginOk') : t('loginBad'))
            : h('span', { className: 'dzh-badge dzh-badge-warn' }, t('loginMissing')),
          h('div', { className: 'dzh-spacer' }),
          h('button', {
            className: 'dzh-btn',
            onClick: () => void (tab === 'hot' ? loadHotList() : loadRecommend(null, false)),
          }, t('refresh')),
        ),
        h('div', { className: 'dzh-body' },
          tab === 'hot' ? renderHotList() : renderRecommend()),
        lightbox ? h('div', {
          className: 'dzh-lightbox',
          role: 'dialog',
          'aria-modal': true,
          'aria-label': lightbox.alt || 'image',
          onClick: () => setLightbox(null),
        },
          h('img', { src: lightbox.src, alt: lightbox.alt || '' }),
          lightbox.alt ? h('div', { className: 'dzh-lightbox-alt' }, lightbox.alt) : null,
        ) : null,
      );
    }

    function ZhihuSettingsPage() {
      const [flags, setFlags] = useState(normalizeFlags(entryStore.snap));
      const [status, setStatus] = useState(null);
      const [cookieDraft, setCookieDraft] = useState('');
      const [loginInfo, setLoginInfo] = useState(null);
      const [confirmClear, setConfirmClear] = useState(false);

      const refresh = useCallback(async () => {
        try {
          const value = await callApi('status');
          const next = {
            left: value.showLeftSidebar !== false,
            right: value.showRightSidebar !== false,
          };
          setLoginInfo(value.login ?? null);
          loginStoreSet({
            login: {
              configured: Boolean(value.login && value.login.configured),
              valid: value.login ? value.login.valid : null,
            },
          });
          setFlags(normalizeFlags(next));
          entryStore.set(normalizeFlags(next));
        } catch { /* status is best-effort on the settings page */ }
      }, []);

      const applyFlags = useCallback(flags => {
        if (!flags) return;
        const normalized = normalizeFlags(flags);
        setFlags(normalized);
        entryStore.set(normalized);
      }, []);

      useEffect(() => {
        // Prefer the volatile synced config (live push), then calibrate
        // against the authoritative server read.
        const synced = flagsFromSyncedConfig(syncedConfig);
        if (synced) applyFlags(synced);
        void refresh();
        const subscriptions = [];
        try {
          for (const name of ['showLeftSidebar', 'showRightSidebar']) {
            const ref = syncedConfig ? syncedConfig[name] : undefined;
            if (ref && typeof ref.subscribe === 'function') {
              subscriptions.push(ref.subscribe(() => applyFlags(flagsFromSyncedConfig(syncedConfig))));
            }
          }
        } catch { /* subscription face optional */ }
        const off = entryStore.subscribe(snap => setFlags(normalizeFlags(snap)));
        return () => {
          off();
          subscriptions.forEach(dispose => { try { dispose(); } catch { /* optional */ } });
        };
      }, [refresh, applyFlags]);

      const saveCookie = useCallback(async () => {
        const raw = cookieDraft.trim();
        if (!raw) return;
        setStatus({ ok: null, text: t('saving') });
        try {
          const result = await post('cookie', { cookie: raw });
          setCookieDraft('');
          setLoginInfo(result.login ?? null);
          loginStoreSet({
            login: {
              configured: Boolean(result.login && result.login.configured),
              valid: result.login ? result.login.valid : null,
            },
          });
          const probe = result.login && result.login.probe;
          setStatus({
            ok: Boolean(probe && probe.ok),
            text: probe && probe.ok
              ? `验证通过：已登录为「${probe.name || '知乎用户'}」，全文可用`
              : `${t('cookieBad')}：${probe ? JSON.stringify(probe) : '?'}`,
          });
        } catch (error) {
          setStatus({ ok: false, text: error.message });
        }
      }, [cookieDraft]);

      const clearCookie = useCallback(async () => {
        setStatus({ ok: null, text: t('saving') });
        try {
          const result = await post('cookie', { clear: true });
          setLoginInfo(result.login ?? null);
          loginStoreSet({ login: { configured: false, valid: null } });
          setStatus({ ok: true, text: t('cookieCleared') });
        } catch (error) {
          setStatus({ ok: false, text: error.message });
        }
      }, []);

      const toggleSide = useCallback(async (which, value) => {
        setStatus({ ok: null, text: t('saving') });
        // Optimistic update: reflect the new state immediately.
        setFlags(current => normalizeFlags({ ...current, [which]: value }));
        entryStore.set(normalizeFlags({ ...entryStore.snap, [which]: value }));
        try {
          // The volatile field persists in place; the host echoes the truth.
          const echoed = await post('settings', which === 'left' ? { showLeftSidebar: value } : { showRightSidebar: value });
          applyFlags({
            left: echoed.showLeftSidebar !== false,
            right: echoed.showRightSidebar !== false,
          });
          setStatus({ ok: true, text: t('savedApplying') });
          setTimeout(() => { void refresh(); }, 2000);
        } catch (error) {
          setFlags(current => normalizeFlags({ ...current, [which]: !value }));
          entryStore.set(normalizeFlags({ ...entryStore.snap, [which]: !value }));
          setStatus({ ok: false, text: error.message });
        }
      }, [applyFlags, refresh]);

      return h('div', { className: 'dzh-settings' },
        h('style', null, CSS),
        h('h3', null, t('settingsTitle')),
        h('div', { className: 'dzh-field' },
          h('span', { className: 'dzh-field-label' }, `${t('cookieLabel')}${loginInfo && loginInfo.configured ? ` · ${loginInfo.valid ? t('loginOk') : t('loginBad')}` : ''}`),
          h('textarea', {
            className: 'dzh-textarea',
            rows: 3,
            value: cookieDraft,
            spellCheck: false,
            autoComplete: 'off',
            placeholder: t('cookiePlaceholder'),
            onChange: event => setCookieDraft(event.target.value),
          }),
          h('span', { className: 'dzh-field-label' }, t('cookieHint')),
        ),
        h('div', { className: 'dzh-actions' },
          h('button', { className: 'dzh-btn dzh-btn-primary', disabled: !cookieDraft.trim(), onClick: () => void saveCookie() }, t('verifyCookie')),
          h('button', {
            className: 'dzh-btn dzh-btn-danger',
            disabled: !(loginInfo && loginInfo.configured),
            onClick: () => setConfirmClear(true),
          }, t('clearCookie')),
          status ? h('span', { className: 'dzh-status-text ' + (status.ok === true ? 'dzh-status-ok' : status.ok === false ? 'dzh-err' : 'dzh-note') }, status.text) : null,
        ),
        h('div', { className: 'dzh-switch-row' },
          h('span', { className: 'dzh-switch-name' }, t('leftSwitch')),
          h(Switch, { checked: flags.left, onChange: value => void toggleSide('left', value), label: t('leftSwitchText') }),
          h('span', { className: 'dzh-switch-text' }, t('leftSwitchText')),
        ),
        h('div', { className: 'dzh-switch-row' },
          h('span', { className: 'dzh-switch-name' }, t('rightSwitch')),
          h(Switch, { checked: flags.right, onChange: value => void toggleSide('right', value), label: t('rightSwitchText') }),
          h('span', { className: 'dzh-switch-text' }, t('rightSwitchText')),
        ),
        confirmClear ? h('div', {
          className: 'dzh-modal-overlay',
          onClick: event => { if (event.target === event.currentTarget) setConfirmClear(false); },
        },
          h('div', { className: 'dzh-modal', role: 'dialog', 'aria-modal': true, 'aria-label': t('confirmClearTitle') },
            h('div', { className: 'dzh-modal-title' }, t('confirmClearTitle')),
            h('div', { className: 'dzh-modal-body' }, t('confirmClearBody')),
            h('div', { className: 'dzh-actions' },
              h('button', { className: 'dzh-btn', onClick: () => setConfirmClear(false) }, t('cancel')),
              h('button', { className: 'dzh-btn dzh-btn-danger', onClick: () => void clearCookie() }, t('confirm')))),
        ) : null,
      );
    }

    return {
      inject: ['slots', 'sidebarRightTabs'],
      apply(ctx, config) {
        syncedConfig = config ?? null;
        const slots = ctx.get('slots');
        if (!slots || typeof slots.inject !== 'function') {
          console.warn('[dsh-zhihu] slots service unavailable; client surfaces disabled.');
          return;
        }
        const locale = ctx.get('locale');
        try {
          const snapshot = locale && typeof locale.getLocale === 'function' ? locale.getLocale() : null;
          lang = String((snapshot && snapshot.id) ?? '').toLowerCase().startsWith('en') ? 'en' : 'zh';
          if (locale && typeof locale.register === 'function') {
            locale.register(NS, { en: DICT.en, 'zh-CN': DICT.zh, zh: DICT.zh });
          }
        } catch {
          // locale service is optional; the panel falls back to the built-in dicts
        }

        /** (Re)register the entries currently enabled by the settings switches. */
        function registerEntries(flags) {
          const disposers = [];
          if (flags.left) {
            disposers.push(slots.inject('sidebar.panellist', () => slots.register({
              name: 'sidebar.panellist', id: PANEL_ID, order: 60, label: t('panelLabel'),
            }, ZhihuEntryIcon)));
            disposers.push(slots.inject('main', () => slots.register({
              name: 'main', id: 'dsh-zhihu-main', key: PANEL_ID,
            }, props => h(DzhErrorBoundary, null, h(ZhihuApp)))));
          }
          if (flags.right) {
            const tabs = ctx.sidebarRightTabs ?? ctx.get('sidebarRightTabs');
            if (tabs && typeof tabs.register === 'function') {
              try {
                disposers.push(tabs.register({
                  id: PANEL_ID,
                  kind: KIND,
                  title: () => t('panelLabel'),
                  keepMounted: true,
                  guide: [{
                    id: PANEL_ID,
                    kind: KIND,
                    title: () => t('panelLabel'),
                    description: () => t('title'),
                    order: 60,
                    icon: ZhihuGlyph,
                  }],
                }));
                disposers.push(slots.inject('sidebar.right.pane.tab', () => slots.register({
                  name: 'sidebar.right.pane.tab', key: PANEL_ID,
                }, props => h(DzhErrorBoundary, null, h(ZhihuApp)))));
              } catch (error) {
                console.warn('[dsh-zhihu] right-sidebar registration failed:', error);
              }
            } else {
              console.warn('[dsh-zhihu] sidebarRightTabs service unavailable; the right-sidebar entry is skipped.');
            }
          }
          return () => disposers.forEach(dispose => { try { dispose(); } catch { /* already gone */ } });
        }

        // Entry visibility follows the settings switches: unregister, then
        // re-register per flag. The saved flags arrive from the host /status.
        ctx.effect(() => {
          let last = null;
          let cleanup = null;
          const sync = () => {
            const key = (entryStore.snap.left ? 'L' : '-') + (entryStore.snap.right ? 'R' : '-');
            if (key === last) return;
            last = key;
            if (cleanup) cleanup();
            cleanup = registerEntries(entryStore.snap);
          };
          const off = entryStore.subscribe(sync);
          callApi('status')
            .then(value => {
              entryStore.set({
                left: value.showLeftSidebar !== false,
                right: value.showRightSidebar !== false,
              });
              sync();
            })
            .catch(() => sync());
          return () => { off(); if (cleanup) cleanup(); cleanup = null; };
        }, 'dsh-zhihu: entry toggles');

        ctx.effect(() => slots.inject('settings.section', () => slots.register({
          name: 'settings.section', id: PANEL_ID, order: 60, label: t('settingsNav'),
        }, ZhihuSettingsPage)), 'dsh-zhihu: settings section');
      },
    };
  },
});
