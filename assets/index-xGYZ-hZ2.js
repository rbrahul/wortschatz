(function polyfill() {
  const relList = document.createElement("link").relList;
  if (relList && relList.supports && relList.supports("modulepreload")) {
    return;
  }
  for (const link of document.querySelectorAll('link[rel="modulepreload"]')) {
    processPreload(link);
  }
  new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type !== "childList") {
        continue;
      }
      for (const node of mutation.addedNodes) {
        if (node.tagName === "LINK" && node.rel === "modulepreload")
          processPreload(node);
      }
    }
  }).observe(document, { childList: true, subtree: true });
  function getFetchOpts(link) {
    const fetchOpts = {};
    if (link.integrity) fetchOpts.integrity = link.integrity;
    if (link.referrerPolicy) fetchOpts.referrerPolicy = link.referrerPolicy;
    if (link.crossOrigin === "use-credentials")
      fetchOpts.credentials = "include";
    else if (link.crossOrigin === "anonymous") fetchOpts.credentials = "omit";
    else fetchOpts.credentials = "same-origin";
    return fetchOpts;
  }
  function processPreload(link) {
    if (link.ep)
      return;
    link.ep = true;
    const fetchOpts = getFetchOpts(link);
    fetch(link.href, fetchOpts);
  }
})();
const LANGUAGE_MAP = {
  // Germanic
  en: "English",
  de: "German",
  nl: "Dutch",
  sv: "Swedish",
  da: "Danish",
  no: "Norwegian",
  nb: "Norwegian",
  nn: "Norwegian",
  af: "Afrikaans",
  is: "Icelandic",
  // Romance
  fr: "French",
  es: "Spanish",
  it: "Italian",
  pt: "Portuguese",
  ro: "Romanian",
  ca: "Catalan",
  gl: "Galician",
  la: "Latin",
  // Slavic
  ru: "Russian",
  pl: "Polish",
  cs: "Czech",
  sk: "Slovak",
  uk: "Ukrainian",
  bg: "Bulgarian",
  hr: "Croatian",
  sr: "Serbian",
  bs: "Bosnian",
  sl: "Slovenian",
  mk: "Macedonian",
  // Baltic
  lt: "Lithuanian",
  lv: "Latvian",
  // Finno-Ugric
  fi: "Finnish",
  hu: "Hungarian",
  et: "Estonian",
  // Semitic
  ar: "Arabic",
  he: "Hebrew",
  fa: "Persian",
  ur: "Urdu",
  // South Asian
  hi: "Hindi",
  bn: "Bengali",
  pa: "Punjabi",
  gu: "Gujarati",
  mr: "Marathi",
  ta: "Tamil",
  te: "Telugu",
  kn: "Kannada",
  ml: "Malayalam",
  // East / South-East Asian
  zh: "Chinese (Simplified)",
  ja: "Japanese",
  ko: "Korean",
  vi: "Vietnamese",
  th: "Thai",
  id: "Indonesian",
  ms: "Malay",
  tl: "Filipino",
  // Turkic
  tr: "Turkish",
  az: "Azerbaijani",
  kk: "Kazakh",
  uz: "Uzbek",
  // Other
  el: "Greek",
  ka: "Georgian",
  hy: "Armenian",
  sw: "Swahili"
};
const REGION_OVERRIDES = {
  "zh-tw": "Chinese (Traditional)",
  "zh-hk": "Chinese (Traditional)",
  "zh-mo": "Chinese (Traditional)"
};
const LANGUAGE_OPTIONS = [...new Set(Object.values(LANGUAGE_MAP))].sort();
function langTagToName(tag) {
  if (!tag) return null;
  const lower = tag.toLowerCase().trim();
  if (REGION_OVERRIDES[lower]) return REGION_OVERRIDES[lower];
  if (LANGUAGE_MAP[lower]) return LANGUAGE_MAP[lower];
  const prefix = lower.split("-")[0];
  return LANGUAGE_MAP[prefix] ?? null;
}
function languageNameToTag(name) {
  var _a;
  if (name === "Chinese (Traditional)") return "zh-TW";
  return ((_a = Object.entries(LANGUAGE_MAP).find(([, language]) => language === name)) == null ? void 0 : _a[0]) ?? null;
}
function buildLanguageOptions(selected = "", placeholder = null) {
  let html = placeholder !== null ? `<option value="">${placeholder}</option>` : "";
  for (const lang of LANGUAGE_OPTIONS) {
    const sel = lang === selected ? " selected" : "";
    html += `<option value="${lang}"${sel}>${lang}</option>`;
  }
  return html;
}
const STORAGE_KEY_VOCABULARIES = "rbvb_vocabularies";
const STORAGE_KEY_SETTINGS = "rbvb_settings";
const POS_VALUES = [
  "",
  "Noun",
  "Verb",
  "Adjective",
  "Adverb",
  "Pronoun",
  "Preposition",
  "Conjunction",
  "Interjection",
  "Article",
  "Numeral"
];
const VFORM_VALUES = ["Present", "Past", "Perfect"];
const LEVEL_VALUES = ["", "A1", "A2", "B1", "B2", "C1", "C2"];
const COLOR_CODES = [
  { value: "green", label: "Green" },
  { value: "red", label: "Red" },
  { value: "ember", label: "Ember" },
  { value: "light-gray", label: "Light Gray" }
];
const DEFAULT_COLOR_CODE = "light-gray";
const DEFAULT_IS_BOOKMARKED = false;
class StorageAdapter {
  async get(_key) {
    throw new Error("StorageAdapter.get() must be implemented");
  }
  async set(_key, _value) {
    throw new Error("StorageAdapter.set() must be implemented");
  }
  subscribe(_listener) {
    throw new Error("StorageAdapter.subscribe() must be implemented");
  }
}
class ChromeStorageAdapter extends StorageAdapter {
  constructor(storageArea) {
    super();
    this.storageArea = storageArea;
  }
  async get(key) {
    const result = await this.storageArea.get(key);
    return result[key];
  }
  async set(key, value) {
    await this.storageArea.set({ [key]: value });
  }
  subscribe(listener) {
    var _a, _b;
    if (!((_b = (_a = globalThis.chrome) == null ? void 0 : _a.storage) == null ? void 0 : _b.onChanged)) return () => {
    };
    const chromeStorage = globalThis.chrome.storage;
    const handler = (changes, area) => listener(changes, area);
    chromeStorage.onChanged.addListener(handler);
    return () => chromeStorage.onChanged.removeListener(handler);
  }
}
class LocalStorageAdapter extends StorageAdapter {
  constructor(storage = globalThis.localStorage) {
    super();
    this.storage = storage;
    this.listeners = /* @__PURE__ */ new Set();
  }
  async get(key) {
    var _a;
    const value = (_a = this.storage) == null ? void 0 : _a.getItem(key);
    if (value === null || value === void 0) return void 0;
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }
  async set(key, value) {
    var _a;
    const oldValue = await this.get(key);
    (_a = this.storage) == null ? void 0 : _a.setItem(key, JSON.stringify(value));
    const changes = { [key]: { oldValue, newValue: value } };
    this.listeners.forEach((listener) => listener(changes, "local"));
  }
  subscribe(listener) {
    this.listeners.add(listener);
    if (!globalThis.addEventListener) return () => this.listeners.delete(listener);
    const handler = (event) => {
      if (event.storageArea !== this.storage) return;
      let oldValue;
      let newValue;
      try {
        oldValue = event.oldValue == null ? void 0 : JSON.parse(event.oldValue);
      } catch {
        oldValue = event.oldValue;
      }
      try {
        newValue = event.newValue == null ? void 0 : JSON.parse(event.newValue);
      } catch {
        newValue = event.newValue;
      }
      listener({ [event.key]: { oldValue, newValue } }, "local");
    };
    globalThis.addEventListener("storage", handler);
    return () => {
      this.listeners.delete(listener);
      globalThis.removeEventListener("storage", handler);
    };
  }
}
function mergeImportedVocabulary(existing, incoming) {
  var _a;
  const existingTranslations = ((existing == null ? void 0 : existing.translations) ?? []).map(({ sentences: _sentences, ...translation }) => translation);
  const incomingTranslations = ((incoming == null ? void 0 : incoming.translations) ?? []).map(({ sentences: _sentences, ...translation }) => translation);
  const translations = [...existingTranslations];
  for (const translation of incomingTranslations) {
    const lang = (translation.lang ?? "").trim();
    const meaning = (translation.meaning ?? "").trim();
    const duplicate = translations.some(
      (existingTranslation) => (existingTranslation.lang ?? "").trim() === lang && (existingTranslation.meaning ?? "").trim() === meaning
    );
    if (!duplicate) translations.push({ ...translation, lang, meaning });
  }
  const existingSentences = ((_a = existing == null ? void 0 : existing.sentences) == null ? void 0 : _a.length) ? existing.sentences : ((existing == null ? void 0 : existing.translations) ?? []).flatMap((translation) => translation.sentences ?? []);
  const incomingRootSentences = (incoming == null ? void 0 : incoming.sentences) ?? [];
  const incomingLegacySentences = ((incoming == null ? void 0 : incoming.translations) ?? []).flatMap((translation) => translation.sentences ?? []);
  const sentences = [...new Set([...existingSentences, ...incomingRootSentences, ...incomingLegacySentences].map((sentence) => sentence.trim()).filter(Boolean))];
  return {
    ...existing,
    ...incoming,
    id: existing.id,
    sentences,
    translations
  };
}
const DEFAULT_SETTINGS = {
  appliedFilters: { text: "", level: "", langFrom: "", langTo: "", colorCode: "", bookmarkedOnly: false, sortOrder: "storage" },
  lastTranslationLang: "English",
  theme: "light"
};
class VocabularyRepository {
  constructor(storageAdapter) {
    if (!storageAdapter) throw new Error("A storage adapter is required");
    this.storage = storageAdapter;
  }
  async getAllVocabularies() {
    const entries = await this.storage.get(STORAGE_KEY_VOCABULARIES) ?? [];
    let needsMigration = false;
    const normalized = entries.map((entry) => {
      var _a;
      const colorCode = this.isValidColorCode(entry.colorCode) ? entry.colorCode : DEFAULT_COLOR_CODE;
      const isBookmarked = typeof entry.isBookmarked === "boolean" ? entry.isBookmarked : DEFAULT_IS_BOOKMARKED;
      const legacySentences = (entry.translations ?? []).flatMap((t) => t.sentences ?? []);
      const sentences = ((_a = entry.sentences) == null ? void 0 : _a.length) ? [...new Set(entry.sentences)] : [...new Set(legacySentences)];
      const translations = (entry.translations ?? []).map(({ sentences: _sentences, ...translation }) => translation);
      const hasLegacyTranslations = (entry.translations ?? []).some((translation) => "sentences" in translation);
      const unchanged = entry.colorCode === colorCode && entry.isBookmarked === isBookmarked && Array.isArray(entry.sentences) && !hasLegacyTranslations;
      if (unchanged) return entry;
      needsMigration = true;
      return { ...entry, translations, sentences, colorCode, isBookmarked };
    });
    if (needsMigration) {
      await this.storage.set(STORAGE_KEY_VOCABULARIES, normalized);
    }
    return normalized;
  }
  normalizeEntryShape(entry) {
    var _a;
    const legacySentences = (entry.translations ?? []).flatMap((translation) => translation.sentences ?? []);
    return {
      ...entry,
      sentences: [...new Set(((_a = entry.sentences) == null ? void 0 : _a.length) ? entry.sentences : legacySentences)],
      translations: (entry.translations ?? []).map(({ sentences: _sentences, ...translation }) => translation)
    };
  }
  async saveVocabulary(entry) {
    var _a, _b;
    const all = await this.getAllVocabularies();
    const idx = all.findIndex((v) => v.id === entry.id);
    const normalizedEntry = this.withDefaultColorCode(this.normalizeEntryShape({
      ...entry,
      colorCode: entry.colorCode ?? ((_a = all[idx]) == null ? void 0 : _a.colorCode),
      isBookmarked: entry.isBookmarked ?? ((_b = all[idx]) == null ? void 0 : _b.isBookmarked)
    }));
    const savedEntry = { ...normalizedEntry, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
    if (idx >= 0) {
      all[idx] = savedEntry;
    } else {
      all.push(savedEntry);
    }
    await this.storage.set(STORAGE_KEY_VOCABULARIES, all);
  }
  async saveVocabularies(entries) {
    var _a, _b;
    const all = await this.getAllVocabularies();
    for (const entry of entries) {
      const idx = all.findIndex((v) => v.id === entry.id);
      const normalizedEntry = this.withDefaultColorCode(this.normalizeEntryShape({
        ...entry,
        colorCode: entry.colorCode ?? ((_a = all[idx]) == null ? void 0 : _a.colorCode),
        isBookmarked: entry.isBookmarked ?? ((_b = all[idx]) == null ? void 0 : _b.isBookmarked)
      }));
      const savedEntry = { ...normalizedEntry, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
      if (idx >= 0) {
        all[idx] = savedEntry;
      } else {
        all.push(savedEntry);
      }
    }
    await this.storage.set(STORAGE_KEY_VOCABULARIES, all);
  }
  async deleteVocabulary(id) {
    const all = await this.getAllVocabularies();
    await this.storage.set(STORAGE_KEY_VOCABULARIES, all.filter((v) => v.id !== id));
  }
  async deleteVocabularies(ids) {
    const idSet = new Set(ids);
    const all = await this.getAllVocabularies();
    await this.storage.set(STORAGE_KEY_VOCABULARIES, all.filter((v) => !idSet.has(v.id)));
  }
  async getSettings() {
    const stored = await this.storage.get(STORAGE_KEY_SETTINGS) ?? {};
    return {
      ...DEFAULT_SETTINGS,
      ...stored,
      appliedFilters: { ...DEFAULT_SETTINGS.appliedFilters, ...stored.appliedFilters ?? {} }
    };
  }
  async saveSettings(partial) {
    const current = await this.getSettings();
    const merged = { ...current, ...partial };
    if (partial.appliedFilters) {
      merged.appliedFilters = { ...current.appliedFilters, ...partial.appliedFilters };
    }
    await this.storage.set(STORAGE_KEY_SETTINGS, merged);
  }
  async wordExists(word, lang) {
    const all = await this.getAllVocabularies();
    const needle = word.toLowerCase().trim();
    return all.some((v) => v.word.toLowerCase().trim() === needle && v.lang === lang);
  }
  isValidColorCode(colorCode) {
    return COLOR_CODES.some((color) => color.value === colorCode);
  }
  withDefaultColorCode(entry) {
    return {
      ...entry,
      colorCode: this.isValidColorCode(entry.colorCode) ? entry.colorCode : DEFAULT_COLOR_CODE,
      isBookmarked: typeof entry.isBookmarked === "boolean" ? entry.isBookmarked : DEFAULT_IS_BOOKMARKED
    };
  }
  subscribe(listener) {
    return this.storage.subscribe(listener);
  }
}
function createStorageAdapter() {
  var _a, _b;
  if ((_b = (_a = globalThis.chrome) == null ? void 0 : _a.storage) == null ? void 0 : _b.local) {
    return new ChromeStorageAdapter(globalThis.chrome.storage.local);
  }
  return new LocalStorageAdapter();
}
let repository = null;
function initializeStorage(adapter) {
  if (!adapter) throw new Error("A storage adapter is required");
  repository = new VocabularyRepository(adapter);
}
function getRepository() {
  if (!repository) throw new Error("Storage has not been initialized");
  return repository;
}
function subscribeToStorageChanges(listener) {
  return getRepository().subscribe(listener);
}
const getAllVocabularies = () => getRepository().getAllVocabularies();
const saveVocabulary = (entry) => getRepository().saveVocabulary(entry);
const saveVocabularies = (entries) => getRepository().saveVocabularies(entries);
const deleteVocabulary = (id) => getRepository().deleteVocabulary(id);
const deleteVocabularies = (ids) => getRepository().deleteVocabularies(ids);
const getSettings = () => getRepository().getSettings();
const saveSettings = (partial) => getRepository().saveSettings(partial);
const generateId = () => crypto.randomUUID();
const svg = (path) => `<svg class="rbvb-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${path}"/></svg>`;
const icons = {
  edit: svg("M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"),
  delete: svg("M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"),
  trash: svg("M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"),
  close: svg("M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"),
  add: svg("M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"),
  speaker: svg("M3 9v6h4l5 4V5L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"),
  translate: svg("M12.2977 3.31161C12.1077 3.22946 11.8923 3.22946 11.7023 3.31161L2.45232 7.31161C2.17775 7.43034 2 7.70087 2 8C2 8.29913 2.17775 8.56966 2.45232 8.68839L5.125 9.84415V14.252C5.125 17.1514 7.4755 19.502 10.375 19.502H13.625C16.5245 19.502 18.875 17.1514 18.875 14.252V9.84415L20.5 9.14145V14.7207C20.5 15.1349 20.8358 15.4707 21.25 15.4707C21.6642 15.4707 22 15.1349 22 14.7207V8.00195C22 8.00228 22 8.00163 22 8.00195C22 8.00163 22 8.00032 22 8C22 7.70087 21.8222 7.43034 21.5477 7.31161L12.2977 3.31161ZM17.375 10.4928V14.252C17.375 16.323 15.6961 18.002 13.625 18.002H10.375C8.30393 18.002 6.625 16.323 6.625 14.252V10.4928L11.7023 12.6884C11.8923 12.7705 12.1077 12.7705 12.2977 12.6884L17.375 10.4928ZM12 11.1829L4.63959 8L12 4.81712L19.3604 8L12 11.1829Z"),
  bookmarkOutline: '<svg class="rbvb-icon rbvb-icon--outline" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.75 3.75h8.5A1.75 1.75 0 0 1 18 5.5V21l-6-3.5L6 21V5.5a1.75 1.75 0 0 1 1.75-1.75Z"/></svg>',
  bookmarkFilled: svg("M7.75 3.75h8.5A1.75 1.75 0 0 1 18 5.5V21l-6-3.5L6 21V5.5a1.75 1.75 0 0 1 1.75-1.75Z")
};
const TOOLTIP_STYLES = `
.rbvb-custom-tooltip {
  position: fixed;
  z-index: 2147483647;
  max-width: min(280px, calc(100vw - 16px));
  padding: 7px 10px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 6px;
  background: #202124;
  box-shadow: 0 5px 18px rgba(0, 0, 0, 0.24);
  color: #fff;
  font: 500 12px/1.4 -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  text-align: left;
  white-space: normal;
  pointer-events: none;
  opacity: 0;
  transform: translate(-50%, 4px);
  transition: opacity 100ms ease, transform 100ms ease;
}
.rbvb-custom-tooltip[data-side='bottom'] { transform: translate(-50%, -4px); }
.rbvb-custom-tooltip.rbvb-custom-tooltip--visible,
.rbvb-custom-tooltip[data-side='bottom'].rbvb-custom-tooltip--visible {
  opacity: 1;
  transform: translate(-50%, 0);
}
.rbvb-custom-tooltip::after {
  position: absolute;
  left: 50%;
  width: 0;
  height: 0;
  content: '';
  transform: translateX(-50%);
}
.rbvb-custom-tooltip[data-side='top']::after {
  top: 100%;
  border: 5px solid transparent;
  border-top-color: #202124;
  border-bottom: 0;
}
.rbvb-custom-tooltip[data-side='bottom']::after {
  bottom: 100%;
  border: 5px solid transparent;
  border-bottom-color: #202124;
  border-top: 0;
}
@media (prefers-reduced-motion: reduce) {
  .rbvb-custom-tooltip { transition: none; }
}
`;
const initializedRoots = /* @__PURE__ */ new WeakSet();
let tooltipCounter = 0;
function initTooltips(container) {
  var _a, _b;
  if (!container || initializedRoots.has(container)) return;
  initializedRoots.add(container);
  const doc = container.ownerDocument || document;
  const root = container.getRootNode();
  const styleHost = root.nodeType === 11 ? root : doc.head;
  const overlayHost = root.nodeType === 11 ? root : doc.body;
  if (!styleHost.querySelector(".rbvb-custom-tooltip-styles")) {
    const style = doc.createElement("style");
    style.className = "rbvb-custom-tooltip-styles";
    style.textContent = TOOLTIP_STYLES;
    styleHost.appendChild(style);
  }
  const tooltip = doc.createElement("div");
  tooltip.className = "rbvb-custom-tooltip";
  tooltip.id = `rbvb-tooltip-${++tooltipCounter}`;
  tooltip.setAttribute("role", "tooltip");
  tooltip.hidden = true;
  overlayHost.appendChild(tooltip);
  let activeTarget = null;
  let showTimer = null;
  const removeDescription = (target) => {
    if (!target) return;
    const describedBy = (target.getAttribute("aria-describedby") || "").split(/\s+/).filter((id) => id && id !== tooltip.id);
    if (describedBy.length) target.setAttribute("aria-describedby", describedBy.join(" "));
    else target.removeAttribute("aria-describedby");
  };
  const hide = () => {
    clearTimeout(showTimer);
    showTimer = null;
    tooltip.classList.remove("rbvb-custom-tooltip--visible");
    tooltip.hidden = true;
    removeDescription(activeTarget);
    activeTarget = null;
  };
  const position = (target) => {
    const rect = target.getBoundingClientRect();
    tooltip.hidden = false;
    tooltip.classList.remove("rbvb-custom-tooltip--visible");
    const tooltipRect = tooltip.getBoundingClientRect();
    const side = rect.top >= tooltipRect.height + 10 ? "top" : "bottom";
    const left = Math.max(
      tooltipRect.width / 2 + 8,
      Math.min(rect.left + rect.width / 2, window.innerWidth - tooltipRect.width / 2 - 8)
    );
    const top = side === "top" ? rect.top - tooltipRect.height - 8 : rect.bottom + 8;
    tooltip.dataset.side = side;
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
    tooltip.classList.add("rbvb-custom-tooltip--visible");
  };
  const show = (target) => {
    var _a2;
    const text = (_a2 = target.dataset.tooltip) == null ? void 0 : _a2.trim();
    if (!text) return;
    clearTimeout(showTimer);
    activeTarget = target;
    tooltip.textContent = text;
    const describedBy = (target.getAttribute("aria-describedby") || "").split(/\s+/).filter(Boolean);
    if (!describedBy.includes(tooltip.id)) describedBy.push(tooltip.id);
    target.setAttribute("aria-describedby", describedBy.join(" "));
    position(target);
  };
  const scheduleShow = (target) => {
    if (!(target == null ? void 0 : target.dataset.tooltip)) return;
    if (activeTarget && activeTarget !== target) hide();
    activeTarget = target;
    clearTimeout(showTimer);
    showTimer = setTimeout(() => show(target), 140);
  };
  const findTooltipTarget = (event) => {
    var _a2, _b2;
    const target = (_b2 = (_a2 = event.target) == null ? void 0 : _a2.closest) == null ? void 0 : _b2.call(_a2, "[data-tooltip]");
    return target && container.contains(target) ? target : null;
  };
  const prepareElement = (element) => {
    var _a2, _b2;
    if (element.nodeType === 1 && element.hasAttribute("title")) {
      const title = (_a2 = element.getAttribute("title")) == null ? void 0 : _a2.trim();
      if (title) {
        if (!element.hasAttribute("data-tooltip")) element.setAttribute("data-tooltip", title);
        element.removeAttribute("title");
      }
    }
    (_b2 = element.querySelectorAll) == null ? void 0 : _b2.call(element, "[title]").forEach(prepareElement);
  };
  prepareElement(container);
  new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === "attributes") prepareElement(record.target);
      else record.addedNodes.forEach(prepareElement);
    }
  }).observe(container, { subtree: true, childList: true, attributes: true, attributeFilter: ["title"] });
  container.addEventListener("pointerover", (event) => {
    const target = findTooltipTarget(event);
    if (!target || event.relatedTarget && target.contains(event.relatedTarget)) return;
    scheduleShow(target);
  });
  container.addEventListener("pointerout", (event) => {
    const target = findTooltipTarget(event);
    if (target && activeTarget === target && (!event.relatedTarget || !target.contains(event.relatedTarget))) hide();
  });
  container.addEventListener("focusin", (event) => {
    const target = findTooltipTarget(event);
    if (target) scheduleShow(target);
  });
  container.addEventListener("focusout", (event) => {
    const target = findTooltipTarget(event);
    if (target && activeTarget === target) hide();
  });
  (_a = doc.defaultView) == null ? void 0 : _a.addEventListener("scroll", hide, true);
  (_b = doc.defaultView) == null ? void 0 : _b.addEventListener("resize", hide);
}
const runtimeErrorLogs = [];
const MAX_ERROR_LOGS = 200;
let initialized = false;
function formatError(value) {
  if (value instanceof Error) {
    return [value.name, value.message].filter(Boolean).join(": ");
  }
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}
function addRuntimeError(message, level = "error", details = null) {
  runtimeErrorLogs.unshift({
    id: `${Date.now()}-${runtimeErrorLogs.length}`,
    date: (/* @__PURE__ */ new Date()).toISOString(),
    level,
    message: formatError(message),
    details: details == null ? null : formatError(details)
  });
  if (runtimeErrorLogs.length > MAX_ERROR_LOGS) runtimeErrorLogs.length = MAX_ERROR_LOGS;
}
function getRuntimeErrors() {
  return runtimeErrorLogs.map((log) => ({ ...log }));
}
function clearRuntimeErrors() {
  runtimeErrorLogs.length = 0;
}
function initializeRuntimeErrorLogging() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;
  const originalError = console.error;
  const originalWarn = console.warn;
  console.error = (...args) => {
    addRuntimeError(args.map(formatError).join(" "), "error");
    originalError.apply(console, args);
  };
  console.warn = (...args) => {
    addRuntimeError(args.map(formatError).join(" "), "warn");
    originalWarn.apply(console, args);
  };
  window.addEventListener("error", (event) => {
    addRuntimeError(event.message || "Uncaught window error", "error", event.error);
  });
  window.addEventListener("unhandledrejection", (event) => {
    addRuntimeError("Unhandled promise rejection", "error", event.reason);
  });
}
let speechUnlocked = false;
function speechButtonAvailable() {
  return typeof window !== "undefined" && "speechSynthesis" in window && typeof globalThis.SpeechSynthesisUtterance === "function";
}
function findSpeechVoice(language) {
  var _a;
  if (!speechButtonAvailable() || !language) return null;
  const targetTag = (_a = languageNameToTag(language)) == null ? void 0 : _a.toLowerCase();
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  return voices.find((voice) => {
    var _a2;
    const voiceTag = (_a2 = voice.lang) == null ? void 0 : _a2.toLowerCase();
    if (!voiceTag) return false;
    return langTagToName(voice.lang) === language || targetTag && (voiceTag === targetTag || voiceTag.startsWith(`${targetTag}-`));
  }) ?? null;
}
function speakText(text, language) {
  if (!text) {
    addRuntimeError("Audio playback: no text to speak", "warn", { language });
    return false;
  }
  if (!speechButtonAvailable()) {
    addRuntimeError("Audio playback unavailable", "error", {
      reason: "Web Speech Synthesis is not supported in this browser",
      language,
      text
    });
    return false;
  }
  const synth = window.speechSynthesis;
  const utterance = new globalThis.SpeechSynthesisUtterance(text);
  const voice = findSpeechVoice(language);
  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang;
  } else {
    const targetTag = languageNameToTag(language);
    utterance.lang = targetTag ? toLocaleTag(targetTag) : "en-US";
  }
  utterance.rate = 1;
  utterance.pitch = 1;
  utterance.volume = 1;
  utterance.onerror = (event) => {
    const browserError = event.error ?? "unknown";
    if (browserError === "canceled" || browserError === "interrupted") return;
    addRuntimeError("Audio playback failed", "error", {
      language,
      text,
      browserError,
      charIndex: event.charIndex
    });
  };
  try {
    synth.cancel();
    if (speechUnlocked && typeof synth.resume === "function") synth.resume();
    if (!speechUnlocked) {
      speechUnlocked = true;
      const unlock = new globalThis.SpeechSynthesisUtterance(".");
      unlock.volume = 0;
      unlock.lang = utterance.lang;
      synth.speak(unlock);
      synth.cancel();
      if (typeof synth.resume === "function") synth.resume();
    }
    synth.speak(utterance);
    return true;
  } catch (error) {
    addRuntimeError("Audio playback could not start", "error", {
      language,
      text,
      reason: error instanceof Error ? error.message : String(error)
    });
    return false;
  }
}
function toLocaleTag(tag) {
  if (!tag) return "en-US";
  if (tag.includes("-")) return tag;
  const localeDefaults = {
    af: "af-ZA",
    ar: "ar-SA",
    bn: "bn-IN",
    ca: "ca-ES",
    cs: "cs-CZ",
    da: "da-DK",
    de: "de-DE",
    el: "el-GR",
    en: "en-US",
    es: "es-ES",
    fa: "fa-IR",
    fi: "fi-FI",
    fr: "fr-FR",
    gu: "gu-IN",
    he: "he-IL",
    hi: "hi-IN",
    hu: "hu-HU",
    id: "id-ID",
    it: "it-IT",
    ja: "ja-JP",
    ko: "ko-KR",
    nl: "nl-NL",
    no: "nb-NO",
    pl: "pl-PL",
    pt: "pt-PT",
    ro: "ro-RO",
    ru: "ru-RU",
    sk: "sk-SK",
    sv: "sv-SE",
    ta: "ta-IN",
    te: "te-IN",
    th: "th-TH",
    tr: "tr-TR",
    uk: "uk-UA",
    ur: "ur-PK",
    vi: "vi-VN",
    zh: "zh-CN",
    "zh-tw": "zh-TW",
    "zh-hk": "zh-HK"
  };
  return localeDefaults[tag.toLowerCase()] ?? `${tag}-${tag.toUpperCase()}`;
}
const TABLE_BATCH_SIZE = 100;
const state = {
  all: [],
  filtered: [],
  renderedCount: 0,
  rowsLoading: false,
  selectedId: null,
  editMode: false,
  createMode: false,
  theme: "light",
  filters: { text: "", level: "", langFrom: "", langTo: "", colorCode: "", bookmarkedOnly: false, sortOrder: "storage" },
  flashCard: { active: false, deck: [], index: 0, flipped: false },
  backdropTarget: null,
  checked: /* @__PURE__ */ new Set()
};
async function init() {
  initializeRuntimeErrorLogging();
  initializeStorage(createStorageAdapter());
  const settings = await getSettings();
  state.theme = settings.theme ?? (prefersDark() ? "dark" : "light");
  applyTheme(state.theme);
  state.filters = { ...state.filters, ...settings.appliedFilters };
  populateFilterSelects();
  restoreFilterValues();
  await reload();
  bindEvents();
  initTooltips(document.body);
  if ("speechSynthesis" in window) {
    window.speechSynthesis.addEventListener("voiceschanged", refreshSpeechControls);
  }
  bindRuntimeLogEvents();
  subscribeToStorageChanges((changes, area) => {
    if (area === "local" && changes.rbvb_vocabularies) reload({ preservePosition: true });
  });
}
async function reload({ preservePosition = false } = {}) {
  const tableContainer = document.getElementById("rbvb-table-container");
  const previousScrollTop = tableContainer.scrollTop;
  const previousRenderedCount = state.renderedCount;
  state.all = await getAllVocabularies();
  applyFilters({ resetView: !preservePosition });
  if (preservePosition) {
    state.renderedCount = Math.min(previousRenderedCount, state.filtered.length);
  }
  renderTable();
  if (state.selectedId) {
    const still = state.all.find((v) => v.id === state.selectedId);
    if (still) renderDetailPanel();
    else {
      state.selectedId = null;
      state.editMode = false;
      closeDetailPanel();
    }
  }
  if (preservePosition) tableContainer.scrollTop = previousScrollTop;
}
function prefersDark() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}
function applyTheme(theme) {
  document.getElementById("rbvb-app").className = `rbvb-app rbvb-theme-${theme}`;
  document.getElementById("rbvb-row-loading").className = `rbvb-row-loading-overlay rbvb-theme-${theme}`;
  const icon = document.getElementById("rbvb-theme-icon");
  icon.innerHTML = theme === "dark" ? '<path d="M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zM2 13h2c.55 0 1-.45 1-1s-.45-1-1-1H2c-.55 0-1 .45-1 1s.45 1 1 1zm18 0h2c.55 0 1-.45 1-1s-.45-1-1-1h-2c-.55 0-1 .45-1 1s.45 1 1 1zM11 2v2c0 .55.45 1 1 1s1-.45 1-1V2c0-.55-.45-1-1-1s-1 .45-1 1zm0 18v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1zM5.99 4.58c-.39-.39-1.03-.39-1.41 0-.39.39-.39 1.03 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41L5.99 4.58zm12.37 12.37c-.39-.39-1.03-.39-1.41 0-.39.39-.39 1.03 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0 .39-.39.39-1.03 0-1.41l-1.06-1.06zm1.06-10.96c.39-.39.39-1.03 0-1.41-.39-.39-1.03-.39-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06zM7.05 18.36c.39-.39.39-1.03 0-1.41-.39-.39-1.03-.39-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41.39.39 1.03.39 1.41 0l1.06-1.06z"/>' : '<path d="M12 3c-4.97 0-9 4.03-9 9s4.03 9 9 9 9-4.03 9-9c0-.46-.04-.92-.1-1.36-.98 1.37-2.58 2.26-4.4 2.26-2.98 0-5.4-2.42-5.4-5.4 0-1.81.89-3.42 2.26-4.4-.44-.06-.9-.1-1.36-.1z"/>';
}
function populateFilterSelects() {
  document.getElementById("rbvb-filter-lang-from").innerHTML = buildLanguageOptions("", "All Languages");
  document.getElementById("rbvb-filter-lang-to").innerHTML = buildLanguageOptions("", "All");
  document.getElementById("rbvb-filter-level").innerHTML = LEVEL_VALUES.map((l) => `<option value="${l}">${l || "None selected"}</option>`).join("");
}
function restoreFilterValues() {
  const { text, level, langFrom, langTo, colorCode, bookmarkedOnly, sortOrder } = state.filters;
  document.getElementById("rbvb-filter-word").value = text;
  document.getElementById("rbvb-filter-level").value = level;
  document.getElementById("rbvb-filter-lang-from").value = langFrom;
  document.getElementById("rbvb-filter-lang-to").value = langTo;
  renderFilterColorPicker(colorCode);
  document.getElementById("rbvb-filter-bookmarked").setAttribute("aria-checked", String(bookmarkedOnly));
  document.getElementById("rbvb-sort-order").value = sortOrder;
}
function renderFilterColorPicker(colorCode) {
  const selectedColor = COLOR_CODES.find((color) => color.value === colorCode);
  const selectedValue = (selectedColor == null ? void 0 : selectedColor.value) ?? "";
  const selectedLabel = (selectedColor == null ? void 0 : selectedColor.label) ?? "All Colors";
  const picker = document.getElementById("rbvb-filter-color-picker");
  const trigger = picker.querySelector('[data-action="filter-color-toggle"]');
  const menu = picker.querySelector(".rbvb-color-menu");
  trigger.title = `Color code: ${selectedLabel}`;
  trigger.querySelector(".rbvb-color-dot").dataset.colorCode = selectedValue;
  document.getElementById("rbvb-filter-color-value").textContent = selectedLabel;
  menu.innerHTML = [
    { value: "", label: "All Colors" },
    ...COLOR_CODES
  ].map((color) => `
    <button type="button" class="rbvb-color-menu__option" role="menuitemradio"
            aria-checked="${color.value === selectedValue}" data-action="filter-color-option"
            data-color-code="${color.value}">
      <span class="rbvb-color-dot" data-color-code="${color.value}" aria-hidden="true"></span>
      <span>${esc(color.label)}</span>
    </button>
  `).join("");
}
function applyFilters({ resetView = true } = {}) {
  const { text, level, langFrom, langTo, colorCode, bookmarkedOnly, sortOrder } = state.filters;
  state.filtered = state.all.filter((v) => {
    var _a;
    if (langFrom && v.lang !== langFrom) return false;
    if (langTo && !((_a = v.translations) == null ? void 0 : _a.some((t) => t.lang === langTo))) return false;
    if (level && v.level !== level) return false;
    if (colorCode && v.colorCode !== colorCode) return false;
    if (bookmarkedOnly && v.isBookmarked !== true) return false;
    if (text) {
      const needle = text.toLowerCase().trim();
      if (!v.word.toLowerCase().includes(needle)) return false;
    }
    return true;
  });
  const dateValue = (value) => {
    const timestamp = Date.parse(value || "");
    return Number.isNaN(timestamp) ? 0 : timestamp;
  };
  if (sortOrder === "alphabetical") {
    state.filtered.sort((a, b) => a.word.localeCompare(b.word, void 0, { sensitivity: "base" }));
  } else if (sortOrder === "oldest") {
    state.filtered.sort((a, b) => dateValue(a.createdAt) - dateValue(b.createdAt));
  } else if (sortOrder === "newest") {
    state.filtered.sort((a, b) => dateValue(b.createdAt) - dateValue(a.createdAt));
  } else if (sortOrder === "updated") {
    state.filtered.sort((a, b) => dateValue(b.updatedAt) - dateValue(a.updatedAt));
  }
  if (resetView) {
    state.renderedCount = 0;
    document.getElementById("rbvb-table-container").scrollTop = 0;
  }
}
async function persistFilters() {
  await saveSettings({ appliedFilters: { ...state.filters } });
}
async function resetFilters() {
  state.filters = { text: "", level: "", langFrom: "", langTo: "", colorCode: "", bookmarkedOnly: false, sortOrder: "storage" };
  restoreFilterValues();
  applyFilters();
  renderTable();
  await persistFilters();
}
function renderTable() {
  const tbody = document.getElementById("rbvb-tbody");
  const empty = document.getElementById("rbvb-empty");
  const table = document.getElementById("rbvb-vocab-table");
  const onboarding = document.getElementById("rbvb-onboarding");
  const countEl = document.getElementById("rbvb-word-count");
  const fcBtn = document.getElementById("rbvb-flashcard-btn");
  const rowsToRestore = state.renderedCount;
  tbody.innerHTML = "";
  state.renderedCount = 0;
  countEl.textContent = `${state.filtered.length} of ${state.all.length} word${state.all.length !== 1 ? "s" : ""}`;
  fcBtn.disabled = state.filtered.length === 0;
  if (state.all.length === 0) {
    onboarding.hidden = false;
    table.hidden = true;
    empty.hidden = true;
    updateBulkUI();
    return;
  }
  onboarding.hidden = true;
  if (!state.filtered.length) {
    table.hidden = true;
    empty.hidden = false;
    updateBulkUI();
    return;
  }
  table.hidden = false;
  empty.hidden = true;
  const targetCount = Math.max(TABLE_BATCH_SIZE, rowsToRestore);
  while (state.renderedCount < targetCount && state.renderedCount < state.filtered.length) {
    appendNextRows();
  }
  updateBulkUI();
}
function appendNextRows() {
  const tbody = document.getElementById("rbvb-tbody");
  const start = state.renderedCount;
  const entries = state.filtered.slice(start, start + TABLE_BATCH_SIZE);
  if (!entries.length) return;
  tbody.insertAdjacentHTML("beforeend", entries.map((entry, offset) => {
    const i = start + offset;
    const meaning = getMeaningDisplay(entry, state.filters.langTo);
    const sel = entry.id === state.selectedId ? " rbvb-row--selected" : "";
    const chk = state.checked.has(entry.id) ? " checked" : "";
    const colorCode = COLOR_CODES.some((color) => color.value === entry.colorCode) ? entry.colorCode : DEFAULT_COLOR_CODE;
    const colorLabel = COLOR_CODES.find((color) => color.value === colorCode).label;
    return `
      <tr class="${sel}" data-id="${entry.id}">
        <td class="rbvb-td-check">
          <input type="checkbox" class="rbvb-checkbox rbvb-row-check"
                 data-id="${entry.id}" aria-label="Select ${esc(entry.word)}"${chk}>
        </td>
        <td>${i + 1}</td>
        <td class="rbvb-td-word">
          <div class="rbvb-word-cell">
            <span class="rbvb-word-cell__text">${esc(entry.word)}</span>
            <div class="rbvb-color-picker">
              <button type="button" class="rbvb-color-trigger" data-action="color-toggle" data-id="${entry.id}"
                      title="Color code: ${colorLabel}" aria-label="Color code: ${colorLabel}"
                      aria-haspopup="menu" aria-expanded="false">
                <span class="rbvb-color-dot" data-color-code="${colorCode}" aria-hidden="true"></span>
              </button>
              <div class="rbvb-color-menu" role="menu" hidden></div>
            </div>
          </div>
        </td>
        <td class="rbvb-td-meaning">${esc(meaning)}</td>
        <td class="rbvb-td-actions">
          <div class="rbvb-desktop-actions">
            <a class="rbvb-icon-btn" href="https://translate.google.com/?sl=${entry.langFrom}&tl=en&text=${encodeURIComponent(entry.word)}&op=translate" data-id="${entry.id}" target="_blank" title="Open in Google Translator">${icons.translate}</a>
            <button class="rbvb-icon-btn${entry.isBookmarked ? " rbvb-icon-btn--bookmarked" : ""}" data-action="bookmark" data-id="${entry.id}"
                    title="${entry.isBookmarked ? "Remove bookmark" : "Bookmark word"}"
                    aria-label="${entry.isBookmarked ? "Remove bookmark" : "Bookmark word"}"
                    aria-pressed="${entry.isBookmarked === true}">
              ${entry.isBookmarked ? icons.bookmarkFilled : icons.bookmarkOutline}
            </button>
            <button class="rbvb-icon-btn" data-action="edit" data-id="${entry.id}" title="Edit">
              ${icons.edit}
            </button>
            <button class="rbvb-icon-btn rbvb-icon-btn--danger" data-action="delete" data-id="${entry.id}" title="Delete">
              ${icons.delete}
            </button>
          </div>
          <div class="rbvb-mobile-actions">
            <button type="button" class="rbvb-icon-btn rbvb-row-actions-trigger" data-action="row-menu-toggle" data-id="${entry.id}"
                    title="More actions" aria-label="More actions" aria-haspopup="menu" aria-expanded="false">&#8942;</button>
            <div class="rbvb-row-actions-menu" role="menu" hidden>
              <a class="rbvb-row-actions-menu__item" role="menuitem" href="https://translate.google.com/?sl=${entry.langFrom}&tl=en&text=${encodeURIComponent(entry.word)}&op=translate" target="_blank">
                ${icons.translate}<span>Translate</span>
              </a>
              <button type="button" class="rbvb-row-actions-menu__item" role="menuitem" data-action="bookmark" data-id="${entry.id}" aria-pressed="${entry.isBookmarked === true}">
                ${entry.isBookmarked ? icons.bookmarkFilled : icons.bookmarkOutline}<span>${entry.isBookmarked ? "Remove bookmark" : "Bookmark"}</span>
              </button>
              <button type="button" class="rbvb-row-actions-menu__item" role="menuitem" data-action="edit" data-id="${entry.id}">
                ${icons.edit}<span>Edit</span>
              </button>
              <button type="button" class="rbvb-row-actions-menu__item rbvb-row-actions-menu__item--danger" role="menuitem" data-action="delete" data-id="${entry.id}">
                ${icons.delete}<span>Delete</span>
              </button>
            </div>
          </div>
        </td>
      </tr>`;
  }).join(""));
  state.renderedCount += entries.length;
}
function getMeaningDisplay(entry, langTo) {
  var _a;
  if (!((_a = entry.translations) == null ? void 0 : _a.length)) return "—";
  if (langTo) {
    const meanings2 = entry.translations.filter((t) => t.lang === langTo).map((t) => t.meaning).filter(Boolean);
    return meanings2.join(" / ") || "—";
  }
  const meanings = entry.translations.map((t) => t.meaning).filter(Boolean);
  return meanings.join(" / ") || "—";
}
function updateLayoutClass() {
  document.getElementById("rbvb-layout").classList.toggle(
    "rbvb-layout--with-panel",
    Boolean(state.selectedId || state.createMode)
  );
}
function openDetailPanel() {
  var _a;
  const detail = document.getElementById("rbvb-detail");
  (_a = detail.querySelector(".rbvb-detail__inner")) == null ? void 0 : _a.scrollTo({ top: 0, left: 0 });
  updateLayoutClass();
  if (window.innerWidth < 1024) {
    detail.classList.add("rbvb-detail--open");
    showBackdrop("detail");
  }
}
function closeDetailPanel() {
  document.getElementById("rbvb-detail").classList.remove("rbvb-detail--open");
  hideBackdrop("detail");
  updateLayoutClass();
}
function renderDetailPanel() {
  if (state.createMode) {
    renderEditForm({ word: "", lang: state.filters.langFrom || "English", PoS: "", vForm: null, level: "", translations: [] }, true);
    openDetailPanel();
    return;
  }
  const entry = state.all.find((v) => v.id === state.selectedId);
  if (!entry) return;
  if (state.editMode) renderEditForm(entry);
  else renderDetailView(entry);
  openDetailPanel();
}
function renderDetailView(entry) {
  var _a, _b, _c, _d;
  const chips = [entry.lang];
  if (entry.PoS) chips.push(entry.PoS);
  if (entry.vForm) chips.push(entry.vForm);
  if (entry.level) chips.push(entry.level);
  const transHTML = ((_a = entry.translations) == null ? void 0 : _a.length) ? entry.translations.map((t) => `
        <div class="rbvb-detail__trans-item">
          <div class="rbvb-detail__trans-lang">${esc(t.lang)}</div>
          <div class="rbvb-detail__meaning">
            <span>${esc(t.meaning || "—")}</span>
            ${t.meaning ? speakButtonHTML(t.meaning, t.lang, "Play translation") : ""}
          </div>
        </div>`).join("") : '<p class="rbvb-detail__no-trans">No translations yet.</p>';
  document.getElementById("rbvb-detail-inner").innerHTML = `
    <div class="rbvb-detail__word">
      <span>${esc(entry.word)}</span>
      ${speakButtonHTML(entry.word, entry.lang)}
    </div>
    <div class="rbvb-detail__chips">
      ${chips.map((c) => `<span class="rbvb-badge">${esc(c)}</span>`).join("")}
    </div>
    ${((_b = entry.translations) == null ? void 0 : _b.length) ? '<div class="rbvb-detail__section-title">Translations</div>' : ""}
    ${transHTML}
    ${((_c = entry.sentences) == null ? void 0 : _c.length) ? '<div class="rbvb-detail__section-title">Example Sentences</div>' : ""}
    ${((_d = entry.sentences) == null ? void 0 : _d.length) ? `<ul class="rbvb-detail__sentences">${entry.sentences.map((s) => `<li class="rbvb-detail__sentence">${esc(s)}</li>`).join("")}</ul>` : ""}
    <div class="rbvb-detail__actions">
      <button class="rbvb-btn rbvb-btn--secondary" id="rbvb-detail-edit">
        ${icons.edit} Edit
      </button>
    </div>
  `;
  document.getElementById("rbvb-detail-edit").addEventListener("click", () => {
    state.editMode = true;
    renderDetailPanel();
  });
}
function renderEditForm(entry, isCreate = false) {
  var _a, _b, _c, _d;
  const posOpts = POS_VALUES.map((p) => `<option value="${p}"${p === entry.PoS ? " selected" : ""}>${p || "None"}</option>`).join("");
  const levelOpts = LEVEL_VALUES.map((l) => `<option value="${l}"${l === entry.level ? " selected" : ""}>${l || "None selected"}</option>`).join("");
  const vFormOpts = VFORM_VALUES.map((v) => `<option value="${v}"${v === entry.vForm ? " selected" : ""}>${v}</option>`).join("");
  const lastLang = ((_b = (_a = entry.translations) == null ? void 0 : _a[0]) == null ? void 0 : _b.lang) || "English";
  const transGroups = ((_c = entry.translations) == null ? void 0 : _c.length) ? entry.translations.map((t, i) => buildTransGroupHTML(t, i)).join("") : buildTransGroupHTML(null, 0);
  document.getElementById("rbvb-detail-inner").innerHTML = `
    <div class="rbvb-edit-form" id="rbvb-edit-form">
      <div class="rbvb-field">
        <label class="rbvb-label" for="rbvb-edit-word">Word</label>
        <input class="rbvb-input" id="rbvb-edit-word" type="text" value="${esc(entry.word)}">
      </div>
      <div class="rbvb-row-2col">
        <div class="rbvb-field">
          <label class="rbvb-label" for="rbvb-edit-lang">Language</label>
          <select class="rbvb-select" id="rbvb-edit-lang">
            ${buildLanguageOptions(entry.lang)}
          </select>
        </div>
        <div class="rbvb-field">
          <label class="rbvb-label" for="rbvb-edit-level">Level</label>
          <select class="rbvb-select" id="rbvb-edit-level">${levelOpts}</select>
        </div>
      </div>
      <div class="rbvb-row-2col">
        <div class="rbvb-field">
          <label class="rbvb-label" for="rbvb-edit-pos">Part of Speech</label>
          <select class="rbvb-select" id="rbvb-edit-pos">${posOpts}</select>
        </div>
        <div class="rbvb-field" id="rbvb-edit-vform-wrap" ${entry.PoS !== "Verb" ? "hidden" : ""}>
          <label class="rbvb-label" for="rbvb-edit-vform">Verb Form</label>
          <select class="rbvb-select" id="rbvb-edit-vform">${vFormOpts}</select>
        </div>
      </div>

      <div class="rbvb-divider"></div>

      <div class="rbvb-field">
        <label class="rbvb-label">Example Sentences</label>
        <div class="rbvb-sent-container" id="rbvb-root-sentences">${(((_d = entry.sentences) == null ? void 0 : _d.length) ? entry.sentences : [""]).map((s) => buildSentRowHTML(s)).join("")}</div>
        <button class="rbvb-btn rbvb-btn--ghost" id="rbvb-add-root-sent-btn" type="button" style="font-size:13px;padding:4px 0;">
          ${icons.add} Add Sentence
        </button>
      </div>

      <div class="rbvb-divider"></div>

      <div id="rbvb-trans-container">${transGroups}</div>
      <div>
        <button class="rbvb-btn rbvb-btn--ghost" id="rbvb-add-trans-btn" type="button">
          ${icons.add} Add Translation
        </button>
      </div>

      <div class="rbvb-form-actions">
        <button class="rbvb-btn rbvb-btn--secondary" id="rbvb-edit-cancel">Cancel</button>
        <button class="rbvb-btn rbvb-btn--primary" id="rbvb-edit-save">${isCreate ? "Save Vocabulary" : "Save Changes"}</button>
      </div>
    </div>
  `;
  const form = document.getElementById("rbvb-edit-form");
  attachEditFormHandlers(form, entry, lastLang, isCreate);
  form.querySelector("#rbvb-edit-word").addEventListener("input", (e) => {
    e.target.setCustomValidity("");
    e.target.removeAttribute("title");
  });
}
function buildTransGroupHTML(trans, index) {
  const langOpts = buildLanguageOptions((trans == null ? void 0 : trans.lang) || "English");
  return `
    <div class="rbvb-trans-group">
      ${index > 0 ? `
        <button class="rbvb-trans-remove rbvb-icon-btn" type="button" title="Remove translation">
          ${icons.close}
        </button>` : ""}
      <div class="rbvb-row-2col">
        <div class="rbvb-field">
          <label class="rbvb-label">Translate To</label>
          <select class="rbvb-select rbvb-trans-lang">${langOpts}</select>
        </div>
        <div class="rbvb-field">
          <label class="rbvb-label">Meaning</label>
          <input class="rbvb-input rbvb-trans-meaning" type="text" value="${esc((trans == null ? void 0 : trans.meaning) || "")}" placeholder="Translation">
        </div>
      </div>
    </div>
  `;
}
function buildSentRowHTML(text = "") {
  return `
    <div class="rbvb-sentence-row">
      <input class="rbvb-input rbvb-sent-input" type="text" value="${esc(text)}" placeholder="Example sentence…">
      <button class="rbvb-sent-remove" type="button" title="Remove sentence">${icons.trash}</button>
    </div>
  `;
}
function attachEditFormHandlers(form, entry, lastLang, isCreate = false) {
  form.querySelector("#rbvb-edit-pos").addEventListener("change", (e) => {
    form.querySelector("#rbvb-edit-vform-wrap").hidden = e.target.value !== "Verb";
  });
  form.querySelector("#rbvb-add-trans-btn").addEventListener("click", () => {
    const container = form.querySelector("#rbvb-trans-container");
    const idx = container.querySelectorAll(".rbvb-trans-group").length;
    const div = document.createElement("div");
    div.innerHTML = buildTransGroupHTML({ lang: lastLang, meaning: "" }, idx);
    container.appendChild(div.firstElementChild);
  });
  form.addEventListener("click", (e) => {
    if (e.target.closest(".rbvb-trans-remove")) {
      e.target.closest(".rbvb-trans-group").remove();
    }
    if (e.target.closest("#rbvb-add-root-sent-btn")) {
      const sentContainer = form.querySelector("#rbvb-root-sentences");
      const div = document.createElement("div");
      div.innerHTML = buildSentRowHTML("");
      sentContainer.appendChild(div.firstElementChild);
    }
    if (e.target.closest(".rbvb-sent-remove")) {
      const sentRow = e.target.closest(".rbvb-sentence-row");
      const sentContainer = sentRow.parentElement;
      if (sentContainer.querySelectorAll(".rbvb-sentence-row").length > 1) sentRow.remove();
    }
  });
  form.querySelector("#rbvb-edit-cancel").addEventListener("click", () => {
    if (isCreate) {
      state.createMode = false;
      state.editMode = false;
      closeDetailPanel();
      return;
    }
    state.editMode = false;
    renderDetailPanel();
  });
  form.querySelector("#rbvb-edit-save").addEventListener("click", () => handleEditSave(form, entry));
}
function collectTranslations(container) {
  return [...container.querySelectorAll(".rbvb-trans-group")].map((row) => ({
    lang: row.querySelector(".rbvb-trans-lang").value,
    meaning: row.querySelector(".rbvb-trans-meaning").value.trim()
  }));
}
function collectRootSentences(form) {
  return [...form.querySelectorAll("#rbvb-root-sentences .rbvb-sent-input")].map((input) => input.value.trim()).filter(Boolean);
}
async function handleEditSave(form, original) {
  const word = form.querySelector("#rbvb-edit-word").value.trim();
  if (!word) {
    form.querySelector("#rbvb-edit-word").focus();
    return;
  }
  const PoS = form.querySelector("#rbvb-edit-pos").value;
  const now = (/* @__PURE__ */ new Date()).toISOString();
  if (state.createMode && state.all.some(
    (entry) => entry.word.toLowerCase().trim() === word.toLowerCase() && entry.lang === form.querySelector("#rbvb-edit-lang").value
  )) {
    const wordInput = form.querySelector("#rbvb-edit-word");
    wordInput.focus();
    wordInput.title = "This word already exists for the selected language.";
    wordInput.setCustomValidity("This word already exists for the selected language.");
    wordInput.reportValidity();
    return;
  }
  const wasCreate = state.createMode;
  const updated = {
    ...original,
    id: (original == null ? void 0 : original.id) || generateId(),
    word,
    lang: form.querySelector("#rbvb-edit-lang").value,
    PoS,
    vForm: PoS === "Verb" ? form.querySelector("#rbvb-edit-vform").value : null,
    level: form.querySelector("#rbvb-edit-level").value,
    sentences: collectRootSentences(form),
    translations: collectTranslations(form.querySelector("#rbvb-trans-container")),
    createdAt: (original == null ? void 0 : original.createdAt) || now,
    updatedAt: now
  };
  await saveVocabulary(updated);
  state.editMode = false;
  state.createMode = false;
  await reload({ preservePosition: true });
  if (wasCreate) {
    const createdEntry = state.filtered.find((entry) => entry.id === updated.id);
    if (createdEntry) selectRow(createdEntry);
    showToast("Vocabulary created.", "success");
  } else {
    showToast("Entry updated.", "success");
  }
}
function updateSelectAllState() {
  const selectAll = document.getElementById("rbvb-select-all");
  if (!selectAll) return;
  const total = state.filtered.length;
  selectAll.indeterminate = false;
  if (total === 0 || state.checked.size === 0) {
    selectAll.checked = false;
  } else if (state.checked.size === total) {
    selectAll.checked = true;
  } else {
    selectAll.indeterminate = true;
  }
}
function updateBulkUI() {
  const count = state.checked.size;
  const btn = document.getElementById("rbvb-delete-selected-btn");
  if (!btn) return;
  btn.hidden = count === 0;
  const countEl = document.getElementById("rbvb-selected-count");
  if (countEl) countEl.textContent = count;
  updateSelectAllState();
}
async function handleBulkDelete() {
  const count = state.checked.size;
  if (!count) return;
  const ids = [...state.checked];
  showModal(
    "Delete Words",
    `Delete <strong>${count} word${count !== 1 ? "s" : ""}</strong>? This action cannot be undone.`,
    async () => {
      await deleteVocabularies(ids);
      if (ids.includes(state.selectedId)) {
        state.selectedId = null;
        state.editMode = false;
        closeDetailPanel();
      }
      state.checked.clear();
      await reload({ preservePosition: true });
      showToast(`${count} word${count !== 1 ? "s" : ""} deleted.`, "success");
    }
  );
}
async function handleDelete(id) {
  const entry = state.all.find((v) => v.id === id);
  if (!entry) return;
  showModal(
    "Delete Word",
    `Delete "<strong>${esc(entry.word)}</strong>"? This action cannot be undone.`,
    async () => {
      await deleteVocabulary(id);
      if (state.selectedId === id) {
        state.selectedId = null;
        state.editMode = false;
        closeDetailPanel();
      }
      state.checked.delete(id);
      await reload({ preservePosition: true });
      showToast(`"${entry.word}" deleted.`, "success");
    }
  );
}
function handleExport() {
  if (!state.all.length) {
    showToast("Nothing to export", "error");
    return;
  }
  const json = JSON.stringify(state.all, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `vocabulary-pro-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
async function handleImport(file) {
  let incoming;
  try {
    const text = await file.text();
    const data = JSON.parse(text);
    incoming = Array.isArray(data) ? data : data.vocabularies ?? [];
  } catch {
    showToast("Invalid JSON file", "error");
    return;
  }
  if (!incoming.length) {
    showToast("No vocabularies found in file", "error");
    return;
  }
  const valid = incoming.filter((v) => v && typeof v.word === "string" && typeof v.lang === "string");
  const existingMap = new Map(state.all.map((v) => [`${v.word.toLowerCase()}::${v.lang}`, v]));
  const toAdd = [];
  const toUpdate = [];
  for (const item of valid) {
    const key = `${item.word.toLowerCase()}::${item.lang}`;
    const existing = existingMap.get(key);
    if (!existing) {
      toAdd.push({ ...item, id: generateId() });
    } else {
      const merged = mergeImportedVocabulary(existing, item);
      if (JSON.stringify(merged) !== JSON.stringify(existing)) {
        toUpdate.push(merged);
      }
    }
  }
  if (!toAdd.length && !toUpdate.length) {
    showToast("No changes — everything is already up to date");
    return;
  }
  if (toAdd.length) await saveVocabularies(toAdd);
  for (const entry of toUpdate) await saveVocabulary(entry);
  await reload();
  const parts = [];
  if (toAdd.length) parts.push(`${toAdd.length} new word${toAdd.length !== 1 ? "s" : ""} added`);
  if (toUpdate.length) parts.push(`${toUpdate.length} word${toUpdate.length !== 1 ? "s" : ""} updated`);
  showToast(parts.join(", "));
}
function selectRow(entry, { allowWhileLoading = false } = {}) {
  var _a;
  if (state.rowsLoading && !allowWhileLoading) return;
  if (!entry) return;
  const index = state.filtered.findIndex((v) => v.id === entry.id);
  if (index < 0) return;
  while (state.renderedCount <= index) appendNextRows();
  (_a = document.querySelector(".rbvb-row--selected")) == null ? void 0 : _a.classList.remove("rbvb-row--selected");
  state.selectedId = entry.id;
  state.editMode = false;
  renderDetailPanel();
  const selectedRow = document.getElementById("rbvb-tbody").rows[index];
  setSelectedRow(selectedRow);
  selectedRow == null ? void 0 : selectedRow.scrollIntoView({ block: "nearest" });
}
function setSelectedRow(row) {
  var _a;
  (_a = document.querySelector(".rbvb-row--selected")) == null ? void 0 : _a.classList.remove("rbvb-row--selected");
  row == null ? void 0 : row.classList.add("rbvb-row--selected");
}
function clearSelectedRow() {
  var _a;
  (_a = document.querySelector(".rbvb-row--selected")) == null ? void 0 : _a.classList.remove("rbvb-row--selected");
}
function firstRow() {
  selectRow(state.filtered[0]);
}
async function lastRow() {
  var _a, _b;
  const entry = state.filtered[state.filtered.length - 1];
  if (!entry || state.rowsLoading) return;
  const index = state.filtered.length - 1;
  if (state.renderedCount > index) {
    selectRow(entry);
    return;
  }
  state.rowsLoading = true;
  setRowsLoading(true);
  try {
    await waitForPaint();
    while (((_a = state.filtered[index]) == null ? void 0 : _a.id) === entry.id) {
      if (state.renderedCount > index) break;
      appendNextRows();
      const loadingText = document.getElementById("rbvb-row-loading-text");
      loadingText.textContent = `Loading rows… ${Math.min(state.renderedCount, index + 1)} of ${index + 1}`;
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
    if (((_b = state.filtered[index]) == null ? void 0 : _b.id) !== entry.id) return;
    selectRow(entry, { allowWhileLoading: true });
  } catch (err) {
    console.error("Vocabulary Pro: failed to load the last row", err);
    showToast("Could not load the last row. Please try again.", "error");
  } finally {
    state.rowsLoading = false;
    setRowsLoading(false);
  }
}
function waitForPaint() {
  return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}
function setRowsLoading(isLoading) {
  const app = document.getElementById("rbvb-app");
  const loadingOverlay = document.getElementById("rbvb-row-loading");
  app.inert = isLoading;
  app.setAttribute("aria-busy", String(isLoading));
  loadingOverlay.hidden = !isLoading;
}
function prevRow() {
  if (!state.filtered.length) return;
  const idx = state.selectedId ? state.filtered.findIndex((v) => v.id === state.selectedId) : 0;
  selectRow(state.filtered[(idx - 1 + state.filtered.length) % state.filtered.length]);
}
function nextRow() {
  if (!state.filtered.length) return;
  const idx = state.selectedId ? state.filtered.findIndex((v) => v.id === state.selectedId) : -1;
  selectRow(state.filtered[(idx + 1) % state.filtered.length]);
}
function enterFlashCardMode() {
  if (!state.filtered.length) return;
  const startIndex = state.selectedId ? Math.max(0, state.filtered.findIndex((v) => v.id === state.selectedId)) : 0;
  state.flashCard = { active: true, deck: [...state.filtered], index: startIndex, flipped: false };
  document.getElementById("rbvb-layout").hidden = true;
  document.getElementById("rbvb-fc-view").hidden = false;
  renderFlashCard();
}
function exitFlashCardMode() {
  state.flashCard.active = false;
  document.getElementById("rbvb-fc-view").hidden = true;
  document.getElementById("rbvb-layout").hidden = false;
}
function renderFlashCard() {
  var _a, _b;
  const { deck, index, flipped } = state.flashCard;
  const entry = deck[index];
  document.getElementById("rbvb-fc-progress").textContent = `Card ${index + 1} of ${deck.length}`;
  document.getElementById("rbvb-fc-word").innerHTML = `
    <span>${esc(entry.word)}</span>
    ${speakButtonHTML(entry.word, entry.lang)}
  `;
  const chips = [];
  if (entry.PoS) chips.push(entry.PoS);
  if (entry.vForm) chips.push(entry.vForm);
  if (entry.level) chips.push(entry.level);
  if (entry.lang) chips.push(entry.lang);
  const transHTML = ((_a = entry.translations) == null ? void 0 : _a.length) ? entry.translations.map((t) => `
        <div class="rbvb-fc-card__back-trans-item">
          <div class="rbvb-fc-card__back-trans-line">
            <strong>${esc(t.lang)}: </strong>
            <span>${esc(t.meaning || "—")}</span>
            ${t.meaning ? speakButtonHTML(t.meaning, t.lang, "Play translation") : ""}
          </div>
        </div>`).join("") : "<span>No translations available yet.</span>";
  document.getElementById("rbvb-fc-back").innerHTML = `
    <div class="rbvb-fc-card__back-word">
      <span>${esc(entry.word)}</span>
      ${speakButtonHTML(entry.word, entry.lang)}
    </div>
    <hr class="rbvb-fc-card__back-sep">
    ${chips.length ? `<div class="rbvb-fc-card__back-chips">${chips.map((c) => `<span class="rbvb-badge">${esc(c)}</span>`).join("")}</div>` : ""}
    <div class="rbvb-fc-card__back-trans">${transHTML}</div>
    ${((_b = entry.sentences) == null ? void 0 : _b.length) ? `<div class="rbvb-fc-card__back-sentences"><div class="rbvb-fc-card__back-trans-lang">Example Sentences</div>${entry.sentences.map((s) => `<div class="rbvb-fc-card__back-sentence">${esc(s)}</div>`).join("")}</div>` : ""}
  `;
  const card = document.getElementById("rbvb-fc-card");
  card.classList.toggle("rbvb-fc-card--flipped", flipped);
}
function flipCard() {
  state.flashCard.flipped = !state.flashCard.flipped;
  document.getElementById("rbvb-fc-card").classList.toggle("rbvb-fc-card--flipped");
}
function prevCard() {
  const { deck } = state.flashCard;
  state.flashCard.index = (state.flashCard.index - 1 + deck.length) % deck.length;
  state.flashCard.flipped = false;
  renderFlashCard();
}
function nextCard() {
  const { deck } = state.flashCard;
  state.flashCard.index = (state.flashCard.index + 1) % deck.length;
  state.flashCard.flipped = false;
  renderFlashCard();
}
function firstCard() {
  state.flashCard.index = 0;
  state.flashCard.flipped = false;
  renderFlashCard();
}
function lastCard() {
  state.flashCard.index = state.flashCard.deck.length - 1;
  state.flashCard.flipped = false;
  renderFlashCard();
}
function openSidebar() {
  document.getElementById("rbvb-sidebar").classList.add("rbvb-sidebar--open");
  document.getElementById("rbvb-filter-toggle").setAttribute("aria-expanded", "true");
  showBackdrop("sidebar");
}
function closeSidebar() {
  document.getElementById("rbvb-sidebar").classList.remove("rbvb-sidebar--open");
  document.getElementById("rbvb-filter-toggle").setAttribute("aria-expanded", "false");
  hideBackdrop("sidebar");
}
function toggleSidebar() {
  if (!window.matchMedia("(min-width: 1024px)").matches) {
    openSidebar();
    return;
  }
  const layout = document.getElementById("rbvb-layout");
  const isCollapsed = layout.classList.toggle("rbvb-layout--filters-collapsed");
  document.getElementById("rbvb-filter-toggle").setAttribute("aria-expanded", String(!isCollapsed));
}
function showBackdrop(target) {
  state.backdropTarget = target;
  document.getElementById("rbvb-backdrop").classList.remove("rbvb-hidden");
}
function hideBackdrop(target) {
  if (target && state.backdropTarget !== target) return;
  document.getElementById("rbvb-backdrop").classList.add("rbvb-hidden");
  state.backdropTarget = null;
}
function showToast(message, type = "success") {
  const container = document.getElementById("rbvb-toast-container");
  const toast = document.createElement("div");
  toast.className = `rbvb-toast rbvb-toast--${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add("rbvb-toast--out");
    toast.addEventListener("animationend", () => toast.remove(), { once: true });
  }, 2800);
}
let onModalConfirm = null;
function showModal(title, body, onConfirm) {
  onModalConfirm = onConfirm;
  document.getElementById("rbvb-modal-title").textContent = title;
  document.getElementById("rbvb-modal-body").innerHTML = body;
  document.getElementById("rbvb-modal-overlay").classList.remove("rbvb-hidden");
}
function hideModal() {
  document.getElementById("rbvb-modal-overlay").classList.add("rbvb-hidden");
  onModalConfirm = null;
}
function bindEvents() {
  document.getElementById("rbvb-theme-toggle").addEventListener("click", async () => {
    state.theme = state.theme === "light" ? "dark" : "light";
    applyTheme(state.theme);
    await saveSettings({ theme: state.theme });
  });
  const filterDebounce = debounce(async () => {
    applyFilters();
    renderTable();
    await persistFilters();
  }, 200);
  document.getElementById("rbvb-filter-word").addEventListener("input", (e) => {
    state.filters.text = e.target.value;
    filterDebounce();
  });
  document.getElementById("rbvb-filter-lang-from").addEventListener("change", async (e) => {
    state.filters.langFrom = e.target.value;
    applyFilters();
    renderTable();
    await persistFilters();
  });
  document.getElementById("rbvb-filter-lang-to").addEventListener("change", async (e) => {
    state.filters.langTo = e.target.value;
    applyFilters();
    renderTable();
    await persistFilters();
  });
  document.getElementById("rbvb-filter-level").addEventListener("change", async (e) => {
    state.filters.level = e.target.value;
    applyFilters();
    renderTable();
    await persistFilters();
  });
  document.getElementById("rbvb-filter-bookmarked").addEventListener("click", async (e) => {
    state.filters.bookmarkedOnly = e.currentTarget.getAttribute("aria-checked") !== "true";
    restoreFilterValues();
    applyFilters();
    renderTable();
    await persistFilters();
  });
  document.getElementById("rbvb-filter-reset").addEventListener("click", resetFilters);
  document.getElementById("rbvb-blur-word-toggle").addEventListener("click", (e) => {
    const enabled = e.currentTarget.getAttribute("aria-checked") !== "true";
    e.currentTarget.setAttribute("aria-checked", String(enabled));
    document.getElementById("rbvb-vocab-table").classList.toggle("rbvb-vocab-table--blur-word", enabled);
  });
  document.getElementById("rbvb-blur-meaning-toggle").addEventListener("click", (e) => {
    const enabled = e.currentTarget.getAttribute("aria-checked") !== "true";
    e.currentTarget.setAttribute("aria-checked", String(enabled));
    document.getElementById("rbvb-vocab-table").classList.toggle("rbvb-vocab-table--blur-meaning", enabled);
  });
  document.getElementById("rbvb-sort-order").addEventListener("change", async (e) => {
    state.filters.sortOrder = e.target.value;
    applyFilters();
    renderTable();
    await persistFilters();
  });
  document.getElementById("rbvb-add-vocab-btn").addEventListener("click", () => {
    state.selectedId = null;
    state.editMode = false;
    state.createMode = true;
    updateLayoutClass();
    renderDetailPanel();
  });
  document.getElementById("rbvb-table-container").addEventListener("scroll", (e) => {
    const container = e.currentTarget;
    if (container.scrollTop + container.clientHeight >= container.scrollHeight - 300) {
      appendNextRows();
    }
  });
  document.getElementById("rbvb-filter-toggle").addEventListener("click", toggleSidebar);
  document.getElementById("rbvb-sidebar-close").addEventListener("click", closeSidebar);
  document.getElementById("rbvb-sidebar-done").addEventListener("click", closeSidebar);
  document.getElementById("rbvb-backdrop").addEventListener("click", () => {
    if (state.backdropTarget === "sidebar") closeSidebar();
    if (state.backdropTarget === "detail") {
      state.selectedId = null;
      state.editMode = false;
      state.createMode = false;
      clearSelectedRow();
      closeDetailPanel();
    }
  });
  document.getElementById("rbvb-detail-close").addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    state.selectedId = null;
    state.editMode = false;
    state.createMode = false;
    clearSelectedRow();
    closeDetailPanel();
  });
  const tbody = document.getElementById("rbvb-tbody");
  document.getElementById("rbvb-detail-inner").addEventListener("click", (e) => {
    const speakButton = e.target.closest('[data-action="speak"]');
    if (!speakButton) return;
    e.stopPropagation();
    speakText(speakButton.dataset.text, speakButton.dataset.lang);
  });
  const filterColorPicker = document.getElementById("rbvb-filter-color-picker");
  filterColorPicker.addEventListener("click", async (e) => {
    const colorToggle = e.target.closest('[data-action="filter-color-toggle"]');
    if (colorToggle) {
      e.stopPropagation();
      const menu = filterColorPicker.querySelector(".rbvb-color-menu");
      const shouldOpen = menu.hidden;
      closeColorMenus(tbody);
      closeColorMenus(filterColorPicker);
      if (shouldOpen) {
        menu.hidden = false;
        colorToggle.setAttribute("aria-expanded", "true");
        menu.classList.toggle("rbvb-color-menu--above", menu.getBoundingClientRect().bottom > window.innerHeight);
      }
      return;
    }
    const colorOption = e.target.closest('[data-action="filter-color-option"]');
    if (colorOption) {
      e.stopPropagation();
      state.filters.colorCode = colorOption.dataset.colorCode;
      closeColorMenus(filterColorPicker);
      renderFilterColorPicker(state.filters.colorCode);
      applyFilters();
      renderTable();
      await persistFilters();
    }
  });
  tbody.addEventListener("click", async (e) => {
    const colorToggle = e.target.closest('[data-action="color-toggle"]');
    if (colorToggle) {
      e.stopPropagation();
      const menu = colorToggle.parentElement.querySelector(".rbvb-color-menu");
      const shouldOpen = menu.hidden;
      closeColorMenus(tbody);
      if (shouldOpen) {
        const entry = state.all.find((v) => v.id === colorToggle.dataset.id);
        if (!entry) return;
        menu.innerHTML = COLOR_CODES.map((color) => `
          <button type="button" class="rbvb-color-menu__option" role="menuitemradio"
                  aria-checked="${color.value === entry.colorCode}" data-action="set-color"
                  data-id="${entry.id}" data-color-code="${color.value}">
            <span class="rbvb-color-dot" data-color-code="${color.value}" aria-hidden="true"></span>
            <span>${esc(color.label)}</span>
          </button>
        `).join("");
        menu.hidden = false;
        colorToggle.setAttribute("aria-expanded", "true");
        positionColorMenu(menu, colorToggle);
      }
      return;
    }
    const colorOption = e.target.closest('[data-action="set-color"]');
    if (colorOption) {
      e.stopPropagation();
      const entry = state.all.find((v) => v.id === colorOption.dataset.id);
      if (!entry) return;
      closeColorMenus(tbody);
      await saveVocabulary({ ...entry, colorCode: colorOption.dataset.colorCode });
      return;
    }
    const rowMenuToggle = e.target.closest('[data-action="row-menu-toggle"]');
    if (rowMenuToggle) {
      e.stopPropagation();
      const menu = rowMenuToggle.nextElementSibling;
      const shouldOpen = menu.hidden;
      closeRowMenus(tbody);
      if (shouldOpen) {
        menu.hidden = false;
        rowMenuToggle.setAttribute("aria-expanded", "true");
        menu.classList.toggle("rbvb-row-actions-menu--above", menu.getBoundingClientRect().bottom > window.innerHeight);
      }
      return;
    }
    const actionBtn = e.target.closest("[data-action]");
    if (actionBtn) {
      e.stopPropagation();
      const id = actionBtn.dataset.id;
      if (actionBtn.dataset.action === "edit") {
        state.selectedId = id;
        state.editMode = true;
        setSelectedRow(actionBtn.closest("tr"));
        renderDetailPanel();
      } else if (actionBtn.dataset.action === "delete") {
        handleDelete(id);
      } else if (actionBtn.dataset.action === "bookmark") {
        const entry = state.all.find((v) => v.id === id);
        if (entry) {
          await saveVocabulary({ ...entry, isBookmarked: !entry.isBookmarked });
        }
      }
      return;
    }
    const chkBox = e.target.closest(".rbvb-row-check");
    if (chkBox) {
      const id = chkBox.dataset.id;
      if (chkBox.checked) state.checked.add(id);
      else state.checked.delete(id);
      updateBulkUI();
      return;
    }
    const row = e.target.closest("tr[data-id]");
    if (row) {
      const entry = state.filtered.find((v) => v.id === row.dataset.id);
      selectRow(entry);
    }
  });
  document.addEventListener("click", (e) => {
    const activePicker = e.target.closest(".rbvb-color-picker");
    if (!activePicker || !tbody.contains(activePicker)) closeColorMenus(tbody);
    if (!activePicker || !filterColorPicker.contains(activePicker)) closeColorMenus(filterColorPicker);
    if (!e.target.closest(".rbvb-mobile-actions")) closeRowMenus(tbody);
  });
  document.getElementById("rbvb-select-all").addEventListener("change", (e) => {
    if (e.target.checked) {
      state.filtered.forEach((v) => state.checked.add(v.id));
    } else {
      state.filtered.forEach((v) => state.checked.delete(v.id));
    }
    document.querySelectorAll("#rbvb-tbody .rbvb-row-check").forEach((checkbox) => {
      checkbox.checked = e.target.checked;
    });
    updateBulkUI();
  });
  document.getElementById("rbvb-delete-selected-btn").addEventListener("click", handleBulkDelete);
  document.getElementById("rbvb-export-btn").addEventListener("click", handleExport);
  const triggerImport = () => document.getElementById("rbvb-import-input").click();
  document.getElementById("rbvb-import-btn").addEventListener("click", triggerImport);
  document.getElementById("rbvb-onboarding-import-btn").addEventListener("click", triggerImport);
  document.getElementById("rbvb-import-input").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) handleImport(file);
    e.target.value = "";
  });
  document.getElementById("rbvb-row-first").addEventListener("click", firstRow);
  document.getElementById("rbvb-row-last").addEventListener("click", lastRow);
  document.getElementById("rbvb-flashcard-btn").addEventListener("click", enterFlashCardMode);
  document.getElementById("rbvb-fc-listview").addEventListener("click", exitFlashCardMode);
  document.getElementById("rbvb-fc-card").addEventListener("click", (e) => {
    const speakButton = e.target.closest('[data-action="speak"]');
    if (speakButton) {
      e.stopPropagation();
      speakText(speakButton.dataset.text, speakButton.dataset.lang);
      return;
    }
    flipCard();
  });
  document.getElementById("rbvb-fc-first").addEventListener("click", firstCard);
  document.getElementById("rbvb-fc-prev").addEventListener("click", prevCard);
  document.getElementById("rbvb-fc-next").addEventListener("click", nextCard);
  document.getElementById("rbvb-fc-last").addEventListener("click", lastCard);
  document.addEventListener("keydown", (e) => {
    if (state.rowsLoading) return;
    if (state.flashCard.active) {
      if (e.key === "Escape") exitFlashCardMode();
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        nextCard();
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        prevCard();
      }
      if (e.key === "Enter") flipCard();
      if ((e.metaKey || e.ctrlKey) && e.key === "ArrowUp") {
        e.preventDefault();
        firstCard();
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "ArrowDown") {
        e.preventDefault();
        lastCard();
      }
    } else {
      if ((e.metaKey || e.ctrlKey) && e.key === "ArrowUp") {
        e.preventDefault();
        firstRow();
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "ArrowDown") {
        e.preventDefault();
        lastRow();
      }
      if (!e.metaKey && !e.ctrlKey && e.key === "ArrowUp") {
        e.preventDefault();
        prevRow();
      }
      if (!e.metaKey && !e.ctrlKey && e.key === "ArrowDown") {
        e.preventDefault();
        nextRow();
      }
    }
  });
  document.getElementById("rbvb-modal-cancel").addEventListener("click", hideModal);
  document.getElementById("rbvb-modal-confirm").addEventListener("click", async () => {
    if (onModalConfirm) await onModalConfirm();
    hideModal();
  });
  document.getElementById("rbvb-modal-overlay").addEventListener("click", (e) => {
    if (e.target === document.getElementById("rbvb-modal-overlay")) hideModal();
  });
}
function formatRuntimeLogDate(dateString) {
  const date = new Date(dateString);
  return Number.isNaN(date.getTime()) ? dateString : date.toLocaleString([], { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });
}
function renderRuntimeLogList() {
  const list = document.getElementById("rbvb-runtime-log-list");
  const logs = getRuntimeErrors();
  if (!logs.length) {
    list.innerHTML = '<div class="rbvb-runtime-log-empty">No runtime logs.</div>';
    return;
  }
  list.innerHTML = `<ol class="rbvb-runtime-log-list">${logs.map((log) => `
    <li class="rbvb-runtime-log-item">
      <time class="rbvb-runtime-log-item__date" datetime="${esc(log.date)}">${esc(formatRuntimeLogDate(log.date))}</time>
      <div class="rbvb-runtime-log-item__level rbvb-runtime-log-item__level--${log.level === "warn" ? "warn" : "error"}">${esc(log.level.toUpperCase())}</div>
      <div class="rbvb-runtime-log-item__message">${esc(log.message)}</div>
      ${log.details ? `<div class="rbvb-runtime-log-item__details">${esc(log.details)}</div>` : ""}
    </li>
  `).join("")}</ol>`;
}
function openRuntimeLogPanel() {
  renderRuntimeLogList();
  document.getElementById("rbvb-runtime-log-panel").classList.remove("rbvb-hidden");
  document.getElementById("rbvb-runtime-log-btn").setAttribute("aria-expanded", "true");
  document.getElementById("rbvb-runtime-log-close").focus();
}
function closeRuntimeLogPanel() {
  document.getElementById("rbvb-runtime-log-panel").classList.add("rbvb-hidden");
  document.getElementById("rbvb-runtime-log-btn").setAttribute("aria-expanded", "false");
}
function bindRuntimeLogEvents() {
  document.getElementById("rbvb-runtime-log-btn").addEventListener("click", openRuntimeLogPanel);
  document.getElementById("rbvb-runtime-log-close").addEventListener("click", closeRuntimeLogPanel);
  document.getElementById("rbvb-runtime-log-clear").addEventListener("click", () => {
    clearRuntimeErrors();
    renderRuntimeLogList();
  });
}
function closeRowMenus(tbody) {
  tbody.querySelectorAll(".rbvb-row-actions-menu:not([hidden])").forEach((menu) => {
    var _a;
    menu.hidden = true;
    menu.classList.remove("rbvb-row-actions-menu--above");
    (_a = menu.parentElement.querySelector('[aria-haspopup="menu"]')) == null ? void 0 : _a.setAttribute("aria-expanded", "false");
  });
}
function positionColorMenu(menu, trigger) {
  var _a, _b;
  menu.classList.remove("rbvb-color-menu--above", "rbvb-color-menu--clamped-right");
  menu.style.removeProperty("--rbvb-color-menu-left");
  trigger.getBoundingClientRect();
  const menuRect = menu.getBoundingClientRect();
  const viewportWidth = ((_a = window.visualViewport) == null ? void 0 : _a.width) ?? window.innerWidth;
  const viewportLeft = ((_b = window.visualViewport) == null ? void 0 : _b.offsetLeft) ?? 0;
  const viewportRight = viewportLeft + viewportWidth;
  if (menuRect.bottom > window.innerHeight) {
    menu.classList.add("rbvb-color-menu--above");
  }
  const updatedRect = menu.getBoundingClientRect();
  const overflowRight = updatedRect.right - viewportRight;
  const overflowLeft = updatedRect.left - viewportLeft;
  if (overflowRight > 0) {
    menu.style.setProperty("--rbvb-color-menu-left", `${-overflowRight - 8}px`);
  } else if (overflowLeft < 0) {
    menu.style.setProperty("--rbvb-color-menu-left", `${-overflowLeft + 8}px`);
  }
}
function closeColorMenus(tbody) {
  tbody.querySelectorAll(".rbvb-color-menu:not([hidden])").forEach((menu) => {
    var _a;
    menu.hidden = true;
    menu.classList.remove("rbvb-color-menu--above");
    (_a = menu.parentElement.querySelector('[aria-haspopup="menu"]')) == null ? void 0 : _a.setAttribute("aria-expanded", "false");
  });
}
function speakButtonHTML(text, language, title = `Play ${text}`) {
  if (!speechButtonAvailable()) return "";
  return `
    <button type="button" class="rbvb-icon-btn rbvb-speak-btn" data-action="speak"
            data-text="${esc(text)}" data-lang="${esc(language)}"
            title="${esc(title)}" aria-label="Play ${esc(text)} in ${esc(language)}">
      ${icons.speaker}
    </button>`;
}
function refreshSpeechControls() {
  if (state.flashCard.active) {
    renderFlashCard();
  } else if (state.selectedId && !state.editMode) {
    renderDetailPanel();
  }
}
function esc(str) {
  return String(str ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function debounce(fn, ms) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}
init();
