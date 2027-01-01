import { useEffect, useState } from 'react';

const LANG_KEY = 'deckverse_lang';
const LANG_EVENT = 'deckverse:lang-change';

export const CONTINENT_LANGUAGES = [
  { continent: 'América do Sul', items: [
    { code: 'pt-BR', base: 'pt', name: 'Português (Brasil)', native: 'Português (BR)' },
    { code: 'es-419', base: 'es', name: 'Espanhol (LatAm)', native: 'Español (LatAm)' },
  ]},
  { continent: 'América do Norte', items: [
    { code: 'en-US', base: 'en', name: 'Inglês (EUA)', native: 'English (US)' },
    { code: 'fr-CA', base: 'fr', name: 'Francês (Canadá)', native: 'Français (CA)' },
  ]},
  { continent: 'Europa', items: [
    { code: 'pt-PT', base: 'pt', name: 'Português (Portugal)', native: 'Português (PT)' },
    { code: 'es-ES', base: 'es', name: 'Espanhol (Espanha)', native: 'Español (ES)' },
    { code: 'fr-FR', base: 'fr', name: 'Francês', native: 'Français' },
    { code: 'de-DE', base: 'de', name: 'Alemão', native: 'Deutsch' },
    { code: 'it-IT', base: 'it', name: 'Italiano', native: 'Italiano' },
    { code: 'ru-RU', base: 'ru', name: 'Russo', native: 'Русский' },
  ]},
  { continent: 'Ásia', items: [
    { code: 'ja-JP', base: 'ja', name: 'Japonês', native: '日本語' },
    { code: 'ko-KR', base: 'ko', name: 'Coreano', native: '한국어' },
    { code: 'zh-CN', base: 'zh', name: 'Chinês Simplificado', native: '简体中文' },
    { code: 'hi-IN', base: 'hi', name: 'Hindi', native: 'हिन्दी' },
  ]},
  { continent: 'África & Oriente Médio', items: [
    { code: 'ar', base: 'ar', name: 'Árabe (RTL)', native: 'العربية', rtl: true },
    { code: 'sw', base: 'sw', name: 'Suaíli', native: 'Kiswahili' },
  ]},
  { continent: 'Oceania', items: [
    { code: 'en-AU', base: 'en', name: 'Inglês (Austrália/NZ)', native: 'English (AU)' },
  ]},
];

const ALL_LANGS = CONTINENT_LANGUAGES.flatMap((g) => g.items);
export const LANGUAGES = Object.fromEntries(ALL_LANGS.map((l) => [l.code, l.native]));

export const translations = {
  pt: {
    nav_collections: 'Coleções', nav_roster: 'Meu Roster', nav_store: 'Loja', nav_leaderboard: 'Ranking',
    nav_battles: 'Batalhas', nav_gacha: 'Gacha', nav_synergy: 'Sinergia', nav_upgrade: 'Upgrade',
    nav_market: 'Mercado', nav_arena: 'Arena', nav_quests: 'Missões', nav_guilds: 'Guildas', nav_settings: 'Configurações',
    arena_title: 'ARENA DE BATALHA', arena_subtitle: 'SISTEMA DE COMBATE PvE', arena_start: 'INICIAR BATALHA',
    arena_victory: 'VITÓRIA!', arena_defeat: 'DERROTA', quests_title: 'MISSÕES DIÁRIAS', guilds_title: 'GUILDAS',
    settings_title: 'CONFIGURAÇÕES', settings_theme: 'Tema Visual', settings_language: 'Idioma & Região',
    settings_help: 'Ajuda', settings_save: 'SALVAR', win: 'Vitória', loss: 'Derrota', gems: 'Gems',
    gold: 'Gold', level: 'Nível', back: 'Voltar', cancel: 'Cancelar', confirm: 'Confirmar',
    loading: 'Carregando...', error: 'Erro', success: 'Sucesso',
  },
  en: {
    nav_collections: 'Collections', nav_roster: 'My Roster', nav_store: 'Store', nav_leaderboard: 'Ranking',
    nav_battles: 'Battles', nav_gacha: 'Gacha', nav_synergy: 'Synergy', nav_upgrade: 'Upgrade',
    nav_market: 'Market', nav_arena: 'Arena', nav_quests: 'Quests', nav_guilds: 'Guilds', nav_settings: 'Settings',
    arena_title: 'BATTLE ARENA', arena_subtitle: 'PvE COMBAT SYSTEM', arena_start: 'START BATTLE',
    arena_victory: 'VICTORY!', arena_defeat: 'DEFEAT', quests_title: 'DAILY QUESTS', guilds_title: 'GUILDS',
    settings_title: 'SETTINGS', settings_theme: 'Visual Theme', settings_language: 'Language & Region',
    settings_help: 'Help', settings_save: 'SAVE', win: 'Win', loss: 'Loss', gems: 'Gems',
    gold: 'Gold', level: 'Level', back: 'Back', cancel: 'Cancel', confirm: 'Confirm',
    loading: 'Loading...', error: 'Error', success: 'Success',
  },
  es: {
    nav_collections: 'Colecciones', nav_roster: 'Mi Equipo', nav_store: 'Tienda', nav_leaderboard: 'Ranking',
    nav_battles: 'Batallas', nav_gacha: 'Gacha', nav_arena: 'Arena', nav_quests: 'Misiones', nav_guilds: 'Gremios',
    nav_settings: 'Configuración', settings_title: 'CONFIGURACIÓN', settings_language: 'Idioma y Región',
    settings_help: 'Ayuda', settings_save: 'GUARDAR', back: 'Volver', cancel: 'Cancelar', confirm: 'Confirmar', loading: 'Cargando...',
  },
  fr: {
    nav_collections: 'Collections', nav_roster: 'Mon Équipe', nav_gacha: 'Gacha', nav_arena: 'Arène',
    nav_quests: 'Quêtes', nav_guilds: 'Guildes', nav_settings: 'Paramètres', settings_title: 'PARAMÈTRES',
    settings_language: 'Langue & Région', settings_help: 'Aide', settings_save: 'ENREGISTRER', back: 'Retour', cancel: 'Annuler', confirm: 'Confirmer',
  },
  de: {
    nav_collections: 'Sammlungen', nav_roster: 'Mein Kader', nav_gacha: 'Gacha', nav_arena: 'Arena',
    nav_quests: 'Quests', nav_guilds: 'Gilden', nav_settings: 'Einstellungen', settings_title: 'EINSTELLUNGEN',
    settings_language: 'Sprache & Region', settings_help: 'Hilfe', settings_save: 'SPEICHERN', back: 'Zurück', cancel: 'Abbrechen', confirm: 'Bestätigen',
  },
  it: {
    nav_collections: 'Collezioni', nav_roster: 'La mia Squadra', nav_gacha: 'Gacha', nav_arena: 'Arena',
    nav_quests: 'Missioni', nav_guilds: 'Gilde', nav_settings: 'Impostazioni', settings_title: 'IMPOSTAZIONI',
    settings_language: 'Lingua e Regione', settings_help: 'Aiuto', settings_save: 'SALVA', back: 'Indietro', cancel: 'Annulla', confirm: 'Conferma',
  },
  ru: {
    nav_collections: 'Коллекции', nav_roster: 'Мой Отряд', nav_gacha: 'Гача', nav_arena: 'Арена',
    nav_quests: 'Задания', nav_guilds: 'Гильдии', nav_settings: 'Настройки', settings_title: 'НАСТРОЙКИ',
    settings_language: 'Язык и Регион', settings_help: 'Помощь', settings_save: 'СОХРАНИТЬ', back: 'Назад', cancel: 'Отмена', confirm: 'Подтвердить',
  },
  ja: {
    nav_collections: 'コレクション', nav_roster: 'マイ編成', nav_gacha: 'ガチャ', nav_arena: 'アリーナ',
    nav_quests: 'クエスト', nav_guilds: 'ギルド', nav_settings: '設定', settings_title: '設定',
    settings_language: '言語と地域', settings_help: 'ヘルプ', settings_save: '保存', back: '戻る', cancel: 'キャンセル', confirm: '確認',
  },
  ko: {
    nav_collections: '컬렉션', nav_roster: '내 로스터', nav_gacha: '가챠', nav_arena: '아레나',
    nav_quests: '퀘스트', nav_guilds: '길드', nav_settings: '설정', settings_title: '설정',
    settings_language: '언어 및 지역', settings_help: '도움말', settings_save: '저장', back: '뒤로', cancel: '취소', confirm: '확인',
  },
  zh: {
    nav_collections: '收藏', nav_roster: '我的阵容', nav_gacha: '抽卡', nav_arena: '竞技场',
    nav_quests: '任务', nav_guilds: '公会', nav_settings: '设置', settings_title: '设置',
    settings_language: '语言与地区', settings_help: '帮助', settings_save: '保存', back: '返回', cancel: '取消', confirm: '确认',
  },
  hi: {
    nav_collections: 'संग्रह', nav_roster: 'मेरी टीम', nav_gacha: 'गाचा', nav_arena: 'अखाड़ा',
    nav_quests: 'मिशन', nav_guilds: 'गिल्ड', nav_settings: 'सेटिंग्स', settings_title: 'सेटिंग्स',
    settings_language: 'भाषा और क्षेत्र', settings_help: 'सहायता', settings_save: 'सहेजें', back: 'वापस', cancel: 'रद्द करें', confirm: 'पुष्टि करें',
  },
  ar: {
    nav_collections: 'المجموعات', nav_roster: 'فريقي', nav_gacha: 'غاتشا', nav_arena: 'الساحة',
    nav_quests: 'المهام', nav_guilds: 'النقابات', nav_settings: 'الإعدادات', settings_title: 'الإعدادات',
    settings_language: 'اللغة والمنطقة', settings_help: 'مساعدة', settings_save: 'حفظ', back: 'رجوع', cancel: 'إلغاء', confirm: 'تأكيد',
  },
  sw: {
    nav_collections: 'Mikusanyo', nav_roster: 'Kikosi Changu', nav_gacha: 'Gacha', nav_arena: 'Uwanja',
    nav_quests: 'Misheni', nav_guilds: 'Vyama', nav_settings: 'Mipangilio', settings_title: 'MIPANGILIO',
    settings_language: 'Lugha na Eneo', settings_help: 'Msaada', settings_save: 'HIFADHI', back: 'Rudi', cancel: 'Ghairi', confirm: 'Thibitisha',
  },
};

export function normalizeLangCode(raw) {
  if (!raw) return 'pt-BR';
  const exact = ALL_LANGS.find((l) => l.code.toLowerCase() === String(raw).toLowerCase());
  if (exact) return exact.code;
  const prefix = String(raw).split('-')[0].toLowerCase();
  const byBase = ALL_LANGS.find((l) => l.base === prefix);
  return byBase ? byBase.code : 'en-US';
}

export function detectDeviceLanguage() {
  if (typeof navigator === 'undefined') return 'pt-BR';
  return normalizeLangCode(navigator.language || navigator.languages?.[0] || 'pt-BR');
}

export function getAppLanguage() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    return saved ? normalizeLangCode(saved) : detectDeviceLanguage();
  } catch { return 'pt-BR'; }
}

export function applyLanguageToDom(code) {
  if (typeof document === 'undefined') return;
  const entry = ALL_LANGS.find((l) => l.code === code);
  document.documentElement.lang = code;
  document.documentElement.dir = entry?.rtl ? 'rtl' : 'ltr';
}

export function setAppLanguage(code) {
  const norm = normalizeLangCode(code);
  try {
    localStorage.setItem(LANG_KEY, norm);
    applyLanguageToDom(norm);
    window.dispatchEvent(new CustomEvent(LANG_EVENT, { detail: norm }));
  } catch {}
  return norm;
}

applyLanguageToDom(getAppLanguage());

export function useI18n() {
  const [lang, setLang] = useState(getAppLanguage);
  useEffect(() => {
    const onChange = (e) => setLang(e.detail || getAppLanguage());
    window.addEventListener(LANG_EVENT, onChange);
    return () => window.removeEventListener(LANG_EVENT, onChange);
  }, []);
  const base = (ALL_LANGS.find((l) => l.code === lang)?.base) || lang.split('-')[0] || 'pt';
  const t = (key) => translations[base]?.[key] || translations.en[key] || key;
  return { t, lang, baseLang: base, setLanguage: setAppLanguage };
}
