import Prism from 'prismjs';
import 'prismjs/plugins/line-numbers/prism-line-numbers';
import 'prismjs/plugins/toolbar/prism-toolbar';
import 'prismjs/plugins/copy-to-clipboard/prism-copy-to-clipboard';
import { ref, onUnmounted } from 'vue'; // 适配Vue框架，可根据需求替换为React/原生实现

// 按需引入语言支持，支持懒加载
const supportedLanguages = {
  javascript: () => import('prismjs/components/prism-javascript'),
  typescript: () => import('prismjs/components/prism-typescript'),
  python: () => import('prismjs/components/prism-python'),
  java: () => import('prismjs/components/prism-java'),
  go: () => import('prismjs/components/prism-go'),
  rust: () => import('prismjs/components/prism-rust'),
  cpp: () => import('prismjs/components/prism-cpp'),
  c: () => import('prismjs/components/prism-c'),
  csharp: () => import('prismjs/components/prism-csharp'),
  php: () => import('prismjs/components/prism-php'),
  ruby: () => import('prismjs/components/prism-ruby'),
  swift: () => import('prismjs/components/prism-swift'),
  kotlin: () => import('prismjs/components/prism-kotlin'),
  dart: () => import('prismjs/components/prism-dart'),
  sql: () => import('prismjs/components/prism-sql'),
  html: () => import('prismjs/components/prism-markup'),
  css: () => import('prismjs/components/prism-css'),
  scss: () => import('prismjs/components/prism-scss'),
  less: () => import('prismjs/components/prism-less'),
  json: () => import('prismjs/components/prism-json'),
  yaml: () => import('prismjs/components/prism-yaml'),
  markdown: () => import('prismjs/components/prism-markdown'),
  bash: () => import('prismjs/components/prism-bash'),
  dockerfile: () => import('prismjs/components/prism-docker'),
  nginx: () => import('prismjs/components/prism-nginx'),
  // 更多语言可扩展
};

// 主题配置
const themes = {
  light: {
    background: '#f6f8fa',
    text: '#24292e',
    keyword: '#d73a49',
    string: '#032f62',
    comment: '#6a737d',
    function: '#6f42c1',
    number: '#005cc5',
    operator: '#d73a49',
    punctuation: '#24292e',
    tag: '#22863a',
    attribute: '#005cc5'
  },
  dark: {
    background: '#24292e',
    text: '#c9d1d9',
    keyword: '#ff7b72',
    string: '#a5d6ff',
    comment: '#8b949e',
    function: '#d2a8ff',
    number: '#79c0ff',
    operator: '#ff7b72',
    punctuation: '#c9d1d9',
    tag: '#7ee787',
    attribute: '#79c0ff'
  },
  dracula: {
    background: '#282a36',
    text: '#f8f8f2',
    keyword: '#ff79c6',
    string: '#f1fa8c',
    comment: '#6272a4',
    function: '#50fa7b',
    number: '#bd93f9',
    operator: '#ff79c6',
    punctuation: '#f8f8f2',
    tag: '#ff79c6',
    attribute: '#50fa7b'
  },
  github: {
    background: '#ffffff',
    text: '#24292e',
    keyword: '#d73a49',
    string: '#032f62',
    comment: '#6a737d',
    function: '#6f42c1',
    number: '#005cc5',
    operator: '#d73a49',
    punctuation: '#24292e',
    tag: '#22863a',
    attribute: '#005cc5'
  }
};

/**
 * Markdown代码高亮优化服务
 * 支持多语言、多主题、虚拟滚动、懒加载
 */
class HighlightService {
  constructor() {
    this.currentTheme = ref('light');
    this.loadedLanguages = new Set(['markup', 'css', 'clike', 'javascript']); // 默认加载基础语言
    this.virtualScrollThreshold = 100; // 超过100行代码启用虚拟滚动
    this.cache = new Map(); // 高亮结果缓存
  }

  /**
   * 加载语言支持
   * @param {string} lang 语言标识
   * @returns {boolean} 是否加载成功
   */
  async loadLanguage(lang) {
    if (this.loadedLanguages.has(lang)) return true;
    if (!supportedLanguages[lang]) {
      console.warn(`不支持的语言: ${lang}`);
      return false;
    }

    try {
      await supportedLanguages[lang]();
      this.loadedLanguages.add(lang);
      return true;
    } catch (err) {
      console.error(`加载语言失败: ${lang}`, err);
      return false;
    }
  }

  /**
   * 切换主题
   * @param {string} themeName 主题名称 light|dark|dracula|github
   */
  setTheme(themeName) {
    if (!themes[themeName]) {
      console.warn(`不支持的主题: ${themeName}`);
      return;
    }
    this.currentTheme.value = themeName;
    const theme = themes[themeName];
    
    // 应用主题CSS变量
    Object.entries(theme).forEach(([key, value]) => {
      document.documentElement.style.setProperty(`--prism-${key}`, value);
    });
  }

  /**
   * 获取当前主题
   * @returns {string} 当前主题名称
   */
  getCurrentTheme() {
    return this.currentTheme.value;
  }

  /**
   * 高亮代码
   * @param {string} code 原始代码
   * @param {string} lang 编程语言
   * @param {Object} options 配置项
   * @returns {Object} 高亮结果
   */
  async highlight(code, lang = 'javascript', options = {}) {
    const cacheKey = `${lang}:${code.length}:${this.currentTheme.value}`;
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    const { lineNumbers = true, showCopyButton = true, virtualScroll = true } = options;
    
    // 加载对应的语言
    const langLoaded = await this.loadLanguage(lang);
    const grammar = langLoaded ? Prism.languages[lang] : Prism.languages.plain;
    
    // 执行高亮
    const highlightedCode = Prism.highlight(code, grammar, lang);
    
    // 计算是否需要虚拟滚动
    const lines = code.split('\n').length;
    const useVirtualScroll = virtualScroll && lines > this.virtualScrollThreshold;

    const result = {
      html: highlightedCode,
      lang,
      lines,
      useVirtualScroll,
      lineNumbers,
      showCopyButton,
      theme: this.currentTheme.value
    };

    // 缓存结果，最多缓存100条
    if (this.cache.size > 100) {
      this.cache.delete(this.cache.keys().next().value);
    }
    this.cache.set(cacheKey, result);

    return result;
  }

  /**
   * 批量高亮代码块
   * @param {Array} codeBlocks 代码块数组 [{code, lang, options}]
   * @returns {Array} 高亮结果数组
   */
  async highlightBatch(codeBlocks) {
    return Promise.all(
      codeBlocks.map(block => this.highlight(block.code, block.lang, block.options))
    );
  }

  /**
   * 注册自定义语言
   * @param {string} langName 语言名称
   * @param {Object} grammar 语法规则
   * @param {Function} loader 懒加载函数
   */
  registerLanguage(langName, grammar, loader) {
    Prism.languages[langName] = grammar;
    if (loader) {
      supportedLanguages[langName] = loader;
    } else {
      this.loadedLanguages.add(langName);
    }
  }

  /**
   * 注册自定义主题
   * @param {string} themeName 主题名称
   * @param {Object} themeConfig 主题配置
   */
  registerTheme(themeName, themeConfig) {
    themes[themeName] = themeConfig;
  }

  /**
   * 获取支持的语言列表
   * @returns {Array} 支持的语言列表
   */
  getSupportedLanguages() {
    return Object.keys(supportedLanguages);
  }

  /**
   * 获取支持的主题列表
   * @returns {Array} 支持的主题列表
   */
  getSupportedThemes() {
    return Object.keys(themes);
  }

  /**
   * 清空缓存
   */
  clearCache() {
    this.cache.clear();
  }
}

// 单例导出
export const highlightService = new HighlightService();

// 自定义CSS样式
export const highlightCSS = `
pre[class*="language-"] {
  background: var(--prism-background);
  color: var(--prism-text);
  border-radius: 6px;
  padding: 1rem;
  overflow-x: auto;
  margin: 1rem 0;
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  font-size: 14px;
  line-height: 1.5;
}

.token.keyword { color: var(--prism-keyword); font-weight: bold; }
.token.string { color: var(--prism-string); }
.token.comment { color: var(--prism-comment); font-style: italic; }
.token.function { color: var(--prism-function); }
.token.number { color: var(--prism-number); }
.token.operator { color: var(--prism-operator); }
.token.punctuation { color: var(--prism-punctuation); }
.token.tag { color: var(--prism-tag); }
.token.attr-name { color: var(--prism-attribute); }

pre.line-numbers {
  position: relative;
  padding-left: 3.8em;
  counter-reset: linenumber;
}

pre.line-numbers > code {
  position: relative;
  white-space: inherit;
}

.line-numbers .line-numbers-rows {
  position: absolute;
  pointer-events: none;
  top: 0;
  font-size: 100%;
  left: -3.8em;
  width: 3em;
  letter-spacing: -1px;
  border-right: 1px solid #999;
  user-select: none;
}

.line-numbers-rows > span {
  display: block;
  counter-increment: linenumber;
}

.line-numbers-rows > span:before {
  content: counter(linenumber);
  color: #999;
  display: block;
  padding-right: 0.8em;
  text-align: right;
}

div.code-toolbar {
  position: relative;
}

div.code-toolbar > .toolbar {
  position: absolute;
  top: .3em;
  right: .3em;
  transition: opacity 0.3s ease-in-out;
  opacity: 0;
}

div.code-toolbar:hover > .toolbar {
  opacity: 1;
}

div.code-toolbar > .toolbar button {
  background: rgba(128, 128, 128, 0.2);
  border: 0;
  border-radius: 3px;
  color: inherit;
  font: inherit;
  padding: 0.2em 0.5em;
  cursor: pointer;
}
`;
