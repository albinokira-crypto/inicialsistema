let lastSavedVistoriaId = null;

function openMenuSection(targetDay) {
  handleMenuButtonClick(targetDay);
}
window.openMenuSection = openMenuSection;

function backToHomeMenu() {
  selectedOficinaForTodasVistorias = null;
  showOficinasInTodasVistorias = false;
  selectedTodasVistoriasFilter = 'Vistorias';
  selectedTodasVistoriasDateFilter = 'Todas';
  todasVistoriasOficinaSearchQuery = '';
  selectedVistoriaOficina = 'Todas';
  selectedDay = getAutomaticDayOfWeek() || 'Segunda';
  editingId = null;
  editingSupervisaoId = null;
  isSupervisaoFormOpen = false;
  selectedType = '';
  if (typeof typeInput !== 'undefined' && typeInput) typeInput.value = '';
  updateTypeButtonsHighlight();
  if (typeof searchInput !== 'undefined' && searchInput) {
    searchInput.value = '';
    if (typeof clearSearchButton !== 'undefined' && clearSearchButton) clearSearchButton.hidden = true;
  }
  const supPlateInputEl = document.getElementById('supervisaoPlateSearchInput');
  const supPlateClearEl = document.getElementById('supervisaoPlateSearchClearBtn');
  if (supPlateInputEl) supPlateInputEl.value = '';
  if (supPlateClearEl) supPlateClearEl.style.display = 'none';
  const ofSearchInputEl = document.getElementById('oficinaSearchInput');
  const ofSearchClearEl = document.getElementById('oficinaSearchClearBtn');
  if (ofSearchInputEl) ofSearchInputEl.value = '';
  if (ofSearchClearEl) ofSearchClearEl.style.display = 'none';

  if (typeof closeAllCompactSuggestions === 'function') {
    closeAllCompactSuggestions();
  }

  showWelcomeScreen();
  if (typeof window.scrollTo === 'function') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
window.backToHomeMenu = backToHomeMenu;

function homeLogout() {
  const savedFolder = localStorage.getItem('photo_folder_name_friendly');
  const savedCamera = localStorage.getItem('preferred_camera_label');
  localStorage.removeItem('authenticated');
  if (savedFolder) localStorage.setItem('photo_folder_name_friendly', savedFolder);
  if (savedCamera) localStorage.setItem('preferred_camera_label', savedCamera);
  window.location.replace('index.html');
}
window.homeLogout = homeLogout;

let CURRENT_APP_VERSION = 'v2.58.4';
let appNavStack = [];

function pushAppNavSnapshot() {
  appNavStack.push({
    day: selectedDay,
    showOficinas: showOficinasInTodasVistorias,
    oficina: selectedOficinaForTodasVistorias
  });
  if (appNavStack.length > 20) appNavStack.shift();
}

const SMOOTH_REVEAL_DIRS = ['bottom', 'left', 'right'];
const SMOOTH_REVEAL_CLASSES = [
  'smooth-tab-enter',
  'smooth-tab-enter-bottom',
  'smooth-tab-enter-left',
  'smooth-tab-enter-right',
  'smooth-subpanel-enter',
  'smooth-subpanel-enter-bottom',
  'smooth-subpanel-enter-left',
  'smooth-subpanel-enter-right'
];

function triggerSmoothReveal(el, className = 'smooth-tab-enter', durationMs = 520) {
  if (!el) return;
  const token = (el._smoothRevealSeq = (el._smoothRevealSeq || 0) + 1);
  if (el._smoothRevealTimer) clearTimeout(el._smoothRevealTimer);
  el.classList.remove(...SMOOTH_REVEAL_CLASSES);
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.style.opacity = '';
    el.style.transform = '';
    return;
  }

  const isSub = className === 'smooth-subpanel-enter';
  const dir = SMOOTH_REVEAL_DIRS[Math.floor(Math.random() * SMOOTH_REVEAL_DIRS.length)];
  const activeClass = `${className}-${dir}`;
  const startTransformMap = isSub
    ? {
        bottom: 'translate3d(0, 18px, 0)',
        left: 'translate3d(-22px, 0, 0)',
        right: 'translate3d(22px, 0, 0)'
      }
    : {
        bottom: 'translate3d(0, 26px, 0) scale(0.97)',
        left: 'translate3d(-34px, 0, 0) scale(0.985)',
        right: 'translate3d(34px, 0, 0) scale(0.985)'
      };

  el.style.opacity = '0';
  el.style.transform = startTransformMap[dir];
  void el.offsetWidth;

  requestAnimationFrame(() => {
    if (el._smoothRevealSeq !== token) return;
    el.style.opacity = '';
    el.style.transform = '';
    el.classList.add(activeClass);
    const cleanup = () => {
      if (el._smoothRevealSeq !== token) return;
      el.classList.remove(activeClass);
      el.style.opacity = '';
      el.style.transform = '';
      if (el._smoothRevealTimer) {
        clearTimeout(el._smoothRevealTimer);
        el._smoothRevealTimer = null;
      }
    };
    el.addEventListener('animationend', cleanup, { once: true });
    el._smoothRevealTimer = setTimeout(cleanup, durationMs + 140);
  });
}

function normalizeSearchText(value) {
  if (!value) return '';
  return String(value)
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function getRecordOficinaDisplayName(record) {
  if (!record) return '';
  const ofObj = record.oficinaId != null
    ? oficinas.find(o => String(o.id) === String(record.oficinaId))
    : null;
  return (ofObj ? ofObj.name : '') || record.oficinaName || '';
}

function getRecordOficinaSearchText(record) {
  if (!record) return '';
  const ofObj = record.oficinaId != null
    ? oficinas.find(o => String(o.id) === String(record.oficinaId))
    : null;
  return `${record.oficinaName || ''} ${ofObj ? ofObj.name : ''}`.trim();
}

function matchesUnifiedQuery(rawQuery, textParts, cleanParts = []) {
  const qNorm = normalizeSearchText(rawQuery);
  if (!qNorm) return true;
  const qClean = qNorm.replace(/[^a-z0-9]/g, '');
  const normalizedParts = (textParts || []).map(p => normalizeSearchText(p)).filter(Boolean);
  const combined = normalizedParts.join(' ');
  if (combined.includes(qNorm)) return true;
  if (qClean) {
    const cleanCandidates = [...(cleanParts || []), ...normalizedParts];
    if (cleanCandidates.some(p => normalizeSearchText(p).replace(/[^a-z0-9]/g, '').includes(qClean))) {
      return true;
    }
  }
  const tokens = qNorm.split(/\s+/).filter(Boolean);
  if (tokens.length > 1 && tokens.every(t => combined.includes(t))) {
    return true;
  }
  return false;
}
try {
  localStorage.removeItem('gestao_app_theme');
  document.documentElement.removeAttribute('data-theme');
} catch(e) {}

function parseVersionNum(v) {
  if (!v) return 0;
  const cleaned = String(v).replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.').map(n => parseInt(n, 10) || 0);
  let num = 0;
  if (parts.length >= 1) num += parts[0] * 100000;
  if (parts.length >= 2) num += parts[1] * 1000;
  if (parts.length >= 3) num += parts[2];
  return num;
}

async function checkForSystemUpdates(showFeedback = false) {
  const versionEl = document.getElementById('systemAppVersionDisplay') || document.getElementById('systemVersionText');
  const serverJsonEl = document.getElementById('serverVersionJsonDisplay');
  const statusBadge = document.getElementById('systemVersionStatusBadge');
  const statusDot = document.getElementById('systemVersionStatusDot');
  const statusText = document.getElementById('systemVersionStatusText');

  let activeVersion = CURRENT_APP_VERSION;
  if (versionEl) versionEl.textContent = activeVersion;
  if (serverJsonEl && (!serverJsonEl.textContent || serverJsonEl.textContent === '...' || serverJsonEl.textContent === 'Verificando...')) {
    serverJsonEl.textContent = activeVersion;
  }

  try {
    const timestamp = Date.now();
    const endpoints = [
      'https://inicialsistema.pages.dev/version.json?_t=' + timestamp,
      '/version.json?_t=' + timestamp
    ];
    let data = null;
    for (const url of endpoints) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000);
        const res = await fetch(url, { 
          cache: 'no-store', 
          headers: { 
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Pragma': 'no-cache'
          }, 
          signal: controller.signal 
        });
        clearTimeout(timeoutId);
        if (res.ok) {
          data = await res.json();
          if (data && data.version) break;
        }
      } catch(e) {}
    }

    if (data && data.version) {
      const serverVer = data.version.startsWith('v') ? data.version : 'v' + data.version;
      CURRENT_APP_VERSION = serverVer;
      const isNewer = parseVersionNum(serverVer) > parseVersionNum(activeVersion);

      if (isNewer) {
        if (serverJsonEl) serverJsonEl.textContent = serverVer;
        const dlBtn = document.getElementById('downloadApkBtn');
        if (dlBtn) dlBtn.innerHTML = '📥 Baixar APK Atualizado (' + serverVer + ')';
        if (statusBadge) {
          statusBadge.style.background = '#fef3c7';
          statusBadge.style.borderColor = '#fde68a';
          statusBadge.style.color = '#92400e';
        }
        if (statusDot) statusDot.style.background = '#d97706';
        if (statusText) statusText.textContent = `Atualização ${serverVer}`;
        if (versionEl) versionEl.textContent = `${activeVersion} (Nova: ${serverVer})`;

        // Auto-atualização instantânea: recarrega automaticamente ao detectar nova versão
        const autoKey = 'last_auto_applied_' + serverVer;
        if (!sessionStorage.getItem(autoKey)) {
          sessionStorage.setItem(autoKey, 'true');
          forceAppRefresh(serverVer);
          return;
        }

        if (showFeedback) {
          forceAppRefresh(serverVer);
          return;
        }
      } else {
        if (serverJsonEl) serverJsonEl.textContent = serverVer;
        if (statusBadge) {
          statusBadge.style.background = '#dcfce7';
          statusBadge.style.borderColor = '#86efac';
          statusBadge.style.color = '#166534';
        }
        if (statusDot) statusDot.style.background = '#16a34a';
        if (statusText) statusText.textContent = 'Ativo / Atualizado';
        if (versionEl) versionEl.textContent = `${serverVer}`;

        if (showFeedback) {
          alert(`✅ Seu aplicativo está na versão mais recente (${activeVersion}) conectada diretamente ao servidor!`);
        }
      }
    } else {
      if (serverJsonEl) serverJsonEl.textContent = activeVersion;
      if (statusBadge) {
        statusBadge.style.background = '#dcfce7';
        statusBadge.style.borderColor = '#86efac';
        statusBadge.style.color = '#166534';
      }
      if (statusDot) statusDot.style.background = '#16a34a';
      if (statusText) statusText.textContent = 'Ativo';
    }
  } catch (err) {
    if (serverJsonEl) serverJsonEl.textContent = activeVersion;
    if (statusBadge) {
      statusBadge.style.background = '#dcfce7';
      statusBadge.style.borderColor = '#86efac';
      statusBadge.style.color = '#166534';
    }
    if (statusDot) statusDot.style.background = '#16a34a';
    if (statusText) statusText.textContent = 'Ativo';
    if (showFeedback) {
      alert('Não foi possível verificar a versão no servidor.');
    }
  }
}

const STORAGE_KEY = 'web-system-items-v1';
const form = document.getElementById('itemForm');
const dateInput = document.getElementById('dateInput');
const dayInput = document.getElementById('dayInput');
const plateInput = document.getElementById('plateInput');
const providerSelect = document.getElementById('providerSelect');
const valueInput = document.getElementById('valueInput');
const searchInput = document.getElementById('searchInput');
const clearSearchButton = document.getElementById('clearSearchButton');
const dayTabs = document.getElementById('dayTabs');
const cancelEditButton = document.getElementById('cancelEditButton');
const logoutButton = document.getElementById('logoutButton');
const summaryGrid = document.getElementById('summaryGrid');
const itemList = document.getElementById('itemList');
const reportBody = document.getElementById('reportBody');
const weeklyVisits = document.getElementById('weeklyVisits');
const weeklyValue = document.getElementById('weeklyValue');
const clearWeekButton = document.getElementById('clearWeekButton');
const clearMonthButton = document.getElementById('clearMonthButton');
const installButton = document.getElementById('installButton');
const currentDateLabel = document.getElementById('currentDateLabel');
const currentDayLabel = document.getElementById('currentDayLabel');
const formTitle = document.getElementById('formTitle');
const insurerForm = document.getElementById('insurerForm');
const insurerNameInput = document.getElementById('insurerNameInput');
const insurerValueInput = document.getElementById('insurerValueInput');
const cancelInsurerEditButton = document.getElementById('cancelInsurerEditButton');
const insurerCard = document.getElementById('insurerCard');
const insurerList = document.getElementById('insurerList');
const formCard = document.getElementById('formCard');
const recordsCard = document.getElementById('recordsCard');
const reportCard = document.getElementById('reportCard');
const sharePdfButton = document.getElementById('sharePdfButton');
const noInsurersNote = document.getElementById('noInsurersNote');

const welcomeScreen = document.getElementById('welcomeScreen');
const appHeader = document.getElementById('appHeader');
const homeSummaryCard = document.getElementById('homeSummaryCard');
const homeSummaryGrid = document.getElementById('homeSummaryGrid');
const homeClearWeekButton = document.getElementById('homeClearWeekButton');
const homeLogoutButton = document.getElementById('homeLogoutButton');
const appContent = document.getElementById('appContent');
const backToMenuButton = document.getElementById('backToMenuButton');
const currentPageTitle = document.getElementById('currentPageTitle');
const insurerButtonsContainer = document.getElementById('insurerButtonsContainer');
const typeInput = document.getElementById('typeInput');

// Vistoria sub-tabs
const vistoriaTypeTabsCard = document.getElementById('vistoriaTypeTabsCard');
const vistoriaTypeTabs = document.getElementById('vistoriaTypeTabs');

// Dynamic Survey Fields Container
const dynamicFieldsContainer = document.getElementById('dynamicFieldsContainer');

// Oficinas Elements
const oficinaCard = document.getElementById('oficinaCard');
const oficinaForm = document.getElementById('oficinaForm');
const oficinaNameInput = document.getElementById('oficinaNameInput');
const cancelOficinaEditButton = document.getElementById('cancelOficinaEditButton');
const oficinaList = document.getElementById('oficinaList');
const oficinaResponsaveisContainer = document.getElementById('oficinaResponsaveisContainer');
const addResponsavelBtn = document.getElementById('addResponsavelBtn');

// Supervisão Elements
const supervisaoFormCard = document.getElementById('supervisaoFormCard');
const supervisaoRecordsCard = document.getElementById('supervisaoRecordsCard');
const supervisaoForm = document.getElementById('supervisaoForm');
const supervisaoVehicleInput = document.getElementById('supervisaoVehicleInput');
const supervisaoOficinaSelect = document.getElementById('supervisaoOficinaSelect');
const supervisaoAttendedInput = document.getElementById('supervisaoAttendedInput');
const supervisaoStageInput = document.getElementById('supervisaoStageInput');
const supervisaoPartsPendingButtons = document.getElementById('supervisaoPartsPendingButtons');
const supervisaoPartsPendingInput = document.getElementById('supervisaoPartsPendingInput');
const supervisaoPartsDetailsContainer = document.getElementById('supervisaoPartsDetailsContainer');
const supervisaoPartsInput = document.getElementById('supervisaoPartsInput');
const supervisaoArrivalInput = document.getElementById('supervisaoArrivalInput');
const supervisaoOtherInput = document.getElementById('supervisaoOtherInput');
const supervisaoFinishInput = document.getElementById('supervisaoFinishInput');
const saveSupervisaoButton = document.getElementById('saveSupervisaoButton');
const cancelSupervisaoEditButton = document.getElementById('cancelSupervisaoEditButton');
const newSupervisaoButton = document.getElementById('newSupervisaoButton');
const supervisaoStageFilterContainer = document.getElementById('supervisaoStageFilterContainer');
const supervisaoOficinaFilterContainer = document.getElementById('supervisaoOficinaFilterContainer');
const supervisaoOficinaFilterSelect = document.getElementById('supervisaoOficinaFilterSelect');
const supervisaoOficinaFilterCount = document.getElementById('supervisaoOficinaFilterCount');
const supervisaoOficinaSearchInput = document.getElementById('supervisaoOficinaSearchInput');
const supervisaoOficinaSearchClearBtn = document.getElementById('supervisaoOficinaSearchClearBtn');
const supervisaoReportContent = document.getElementById('supervisaoReportContent');

// Report Preview Modal Elements
const reportPreviewModal = document.getElementById('reportPreviewModal');
const reportPreviewTitle = document.getElementById('reportPreviewTitle');
const reportPreviewBadge = document.getElementById('reportPreviewBadge');
const reportPreviewMeta = document.getElementById('reportPreviewMeta');
const reportPreviewContent = document.getElementById('reportPreviewContent');
const partsReportPreviewBtn = document.getElementById('partsReportPreviewBtn');
const obsReportPreviewBtn = document.getElementById('obsReportPreviewBtn');
const photosReportPreviewBtn = document.getElementById('photosReportPreviewBtn');
let currentReportModalId = null;

const STAGES_STORAGE_KEY = 'web-system-stages-v1';
const DEFAULT_STAGES = [
  "Aguardando peças fora de serviço",
  "Em posse do proprietário",
  "Em lanternagem",
  "Em funilaria",
  "Em preparação de pintura",
  "Em pintura",
  "Em montagem",
  "Testes finais",
  "Finalizado e entregue",
  "Finalizado"
];

const DELETED_RECORDS_SYNC_KEY = 'web-system-deleted-records-v1';

function toNumericTimestamp(val) {
  if (typeof val === 'number' && !isNaN(val)) return val;
  if (!val) return 0;
  const s = String(val).trim();
  if (/^\d+$/.test(s)) return Number(s) || 0;
  const brMatch = s.match(/^(\d{2})\/(\d{2})\/(\d{4})(?:,\s*(\d{2}):(\d{2})(?::(\d{2}))?)?$/);
  if (brMatch) {
    const dt = new Date(
      parseInt(brMatch[3], 10),
      parseInt(brMatch[2], 10) - 1,
      parseInt(brMatch[1], 10),
      parseInt(brMatch[4] || '0', 10),
      parseInt(brMatch[5] || '0', 10),
      parseInt(brMatch[6] || '0', 10)
    );
    return isNaN(dt.getTime()) ? 0 : dt.getTime();
  }
  const parsed = Date.parse(s);
  return isNaN(parsed) ? 0 : parsed;
}

function normalizeDeletedMeta(raw) {
  const base = { deletedIds: {}, clearedAllAt: {} };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  if (raw.deletedIds && typeof raw.deletedIds === 'object') {
    Object.keys(raw.deletedIds).forEach(k => {
      const bucket = raw.deletedIds[k];
      if (bucket && typeof bucket === 'object') {
        base.deletedIds[k] = { ...bucket };
      }
    });
  }
  if (raw.clearedAllAt && typeof raw.clearedAllAt === 'object') {
    Object.keys(raw.clearedAllAt).forEach(k => {
      base.clearedAllAt[k] = toNumericTimestamp(raw.clearedAllAt[k]);
    });
  }
  return base;
}

function getSyncedDeletedMeta() {
  let localMeta = normalizeDeletedMeta(null);
  let nativeMeta = normalizeDeletedMeta(null);

  try {
    const raw = localStorage.getItem(DELETED_RECORDS_SYNC_KEY);
    if (raw) localMeta = normalizeDeletedMeta(JSON.parse(raw));
  } catch (e) {}

  if (window.AndroidInterface && typeof window.AndroidInterface.getNativeData === 'function') {
    try {
      const nativeRaw = window.AndroidInterface.getNativeData(DELETED_RECORDS_SYNC_KEY);
      if (nativeRaw) nativeMeta = normalizeDeletedMeta(JSON.parse(nativeRaw));
    } catch (e) {}
  }

  const merged = normalizeDeletedMeta(nativeMeta);
  Object.keys(localMeta.clearedAllAt).forEach(k => {
    merged.clearedAllAt[k] = Math.max(merged.clearedAllAt[k] || 0, localMeta.clearedAllAt[k] || 0);
  });
  Object.keys(localMeta.deletedIds).forEach(k => {
    if (!merged.deletedIds[k]) merged.deletedIds[k] = {};
    Object.keys(localMeta.deletedIds[k]).forEach(id => {
      merged.deletedIds[k][id] = Math.max(
        toNumericTimestamp(merged.deletedIds[k][id]),
        toNumericTimestamp(localMeta.deletedIds[k][id])
      );
    });
  });
  return merged;
}

function saveSyncedDeletedMeta(meta) {
  const normalized = normalizeDeletedMeta(meta);
  Object.keys(normalized.deletedIds).forEach(k => {
    const entries = Object.entries(normalized.deletedIds[k]);
    if (entries.length > 500) {
      entries.sort((a, b) => b[1] - a[1]);
      normalized.deletedIds[k] = Object.fromEntries(entries.slice(0, 500));
    }
  });
  const jsonStr = JSON.stringify(normalized);
  try {
    localStorage.setItem(DELETED_RECORDS_SYNC_KEY, jsonStr);
  } catch (e) {}
  if (window.AndroidInterface && typeof window.AndroidInterface.saveNativeData === 'function') {
    try {
      window.AndroidInterface.saveNativeData(DELETED_RECORDS_SYNC_KEY, jsonStr);
    } catch (e) {}
  }
}

function recordDeletedEntity(storageKey, id) {
  if (!storageKey || id === undefined || id === null) return;
  const meta = getSyncedDeletedMeta();
  if (!meta.deletedIds[storageKey]) meta.deletedIds[storageKey] = {};
  meta.deletedIds[storageKey][String(id)] = Date.now();
  saveSyncedDeletedMeta(meta);
}

function recordClearAllEntities(storageKey) {
  if (!storageKey) return;
  const meta = getSyncedDeletedMeta();
  meta.clearedAllAt[storageKey] = Date.now();
  saveSyncedDeletedMeta(meta);
}

function filterDeletedRecords(list, storageKey, syncMeta) {
  if (!Array.isArray(list) || !syncMeta) return list;
  const deletedBucket = (syncMeta.deletedIds && syncMeta.deletedIds[storageKey]) || {};
  const clearedAt = toNumericTimestamp(syncMeta.clearedAllAt && syncMeta.clearedAllAt[storageKey]);
  return list.filter(item => {
    if (!item || typeof item !== 'object') return true;
    const itemId = item.id !== undefined && item.id !== null ? String(item.id) : null;
    const itemTime = toNumericTimestamp(item.updatedAtTime || item.updatedAt) || (itemId && /^\d+$/.test(itemId) ? Number(itemId) : 0);
    if (clearedAt > 0 && itemTime <= clearedAt) {
      return false;
    }
    if (itemId && deletedBucket[itemId]) {
      const deletedAt = toNumericTimestamp(deletedBucket[itemId]);
      if (itemTime <= deletedAt) return false;
    }
    return true;
  });
}

function clearCurrentWeekRecords() {
  const now = Date.now();
  lastSavedVistoriaId = null;
  items.forEach((item) => {
    item.clearedFromWeek = true;
    item.weekClearedAt = now;
    item.updatedAtTime = Math.max(toNumericTimestamp(item.updatedAtTime), now);
  });
  saveItems();
  updateHomeSummary();
  render();
}

function clearAllVistoriasAndSupervisoes() {
  recordClearAllEntities(STORAGE_KEY);
  recordClearAllEntities('web-system-supervisoes-v1');
  lastSavedVistoriaId = null;
  items = [];
  supervisoes = [];
  saveItems();
  saveSupervisoes();
}

function getSafeStorage(key, defaultVal) {
  let localData = null;
  let nativeData = null;

  try {
    const raw = localStorage.getItem(key);
    if (raw && raw !== 'null' && raw !== 'undefined' && raw !== '') {
      localData = JSON.parse(raw);
    }
  } catch (e) {}

  if (window.AndroidInterface && typeof window.AndroidInterface.getNativeData === 'function') {
    try {
      const nativeRaw = window.AndroidInterface.getNativeData(key);
      if (nativeRaw && nativeRaw !== 'null' && nativeRaw !== 'undefined' && nativeRaw !== '') {
        nativeData = JSON.parse(nativeRaw);
      }
    } catch (e) {}
  }

  const syncMeta = getSyncedDeletedMeta();

  // Se ambas as fontes possuem arrays de registros (ex: vistorias / supervisões), fazemos MERGE bidirecional seguro
  // garantindo que registros atualizados, limpos da semana ou excluídos permaneçam consistentes entre offline e online
  if (Array.isArray(localData) && Array.isArray(nativeData)) {
    // Caso especial para arrays de strings (como etapas/tipos de serviço)
    const isStringArray = (localData.length > 0 && typeof localData[0] === 'string') ||
                          (nativeData.length > 0 && typeof nativeData[0] === 'string');
    if (isStringArray) {
      const mergedSet = new Set();
      localData.forEach(s => { if (typeof s === 'string' && s.trim()) mergedSet.add(s.trim()); });
      nativeData.forEach(s => { if (typeof s === 'string' && s.trim()) mergedSet.add(s.trim()); });
      let merged = Array.from(mergedSet);
      if (merged.length === 0 && Array.isArray(defaultVal)) {
        merged = [...defaultVal];
      }
      try {
        const jsonStr = JSON.stringify(merged);
        localStorage.setItem(key, jsonStr);
        if (window.AndroidInterface && typeof window.AndroidInterface.saveNativeData === 'function') {
          window.AndroidInterface.saveNativeData(key, jsonStr);
        }
      } catch(e) {}
      return merged;
    }

    const cleanNative = filterDeletedRecords(nativeData, key, syncMeta);
    const cleanLocal = filterDeletedRecords(localData, key, syncMeta);

    const getItemKey = (item) => {
      if (!item) return null;
      if (item.id !== undefined && item.id !== null) return String(item.id);
      if (item.name) return 'name_' + String(item.name).toLowerCase().trim();
      if (item.key) return 'key_' + String(item.key).toLowerCase().trim();
      try {
        return 'obj_' + JSON.stringify(item);
      } catch(e) {
        return null;
      }
    };

    const mergedMap = new Map();
    // 1. Insere itens nativos primeiro
    cleanNative.forEach(item => {
      const k = getItemKey(item);
      if (k) mergedMap.set(k, item);
    });
    // 2. Mescla itens do localStorage preservando a versão mais recente (por timestamp numérico)
    cleanLocal.forEach(item => {
      const k = getItemKey(item);
      if (!k) return;
      if (!mergedMap.has(k)) {
        mergedMap.set(k, item);
      } else {
        const existing = mergedMap.get(k);
        const existingTime = toNumericTimestamp(existing.updatedAtTime || existing.updatedAt);
        const itemTime = toNumericTimestamp(item.updatedAtTime || item.updatedAt);
        if (itemTime > existingTime) {
          mergedMap.set(k, { ...existing, ...item });
        } else if (existingTime > itemTime) {
          mergedMap.set(k, { ...item, ...existing });
        } else {
          const mergedItem = { ...existing, ...item };
          if (existing.clearedFromWeek === true || item.clearedFromWeek === true) {
            mergedItem.clearedFromWeek = true;
            mergedItem.weekClearedAt = Math.max(
              toNumericTimestamp(existing.weekClearedAt),
              toNumericTimestamp(item.weekClearedAt)
            );
          }
          mergedMap.set(k, mergedItem);
        }
      }
    });
    const merged = Array.from(mergedMap.values());
    if (merged.length === 0 && Array.isArray(defaultVal) && defaultVal.length > 0 && !(syncMeta.clearedAllAt && syncMeta.clearedAllAt[key])) {
      return [...defaultVal];
    }
    // Sincroniza em ambas as pontas para ficarem 100% íntegras
    try {
      const jsonStr = JSON.stringify(merged);
      localStorage.setItem(key, jsonStr);
      if (window.AndroidInterface && typeof window.AndroidInterface.saveNativeData === 'function') {
        window.AndroidInterface.saveNativeData(key, jsonStr);
      }
    } catch(e) {}
    return merged;
  }

  if (localData !== null) {
    const cleaned = Array.isArray(localData) ? filterDeletedRecords(localData, key, syncMeta) : localData;
    if (window.AndroidInterface && typeof window.AndroidInterface.saveNativeData === 'function') {
      try { window.AndroidInterface.saveNativeData(key, JSON.stringify(cleaned)); } catch(e) {}
    }
    return cleaned;
  }

  if (nativeData !== null) {
    const cleaned = Array.isArray(nativeData) ? filterDeletedRecords(nativeData, key, syncMeta) : nativeData;
    try { localStorage.setItem(key, JSON.stringify(cleaned)); } catch(e) {}
    return cleaned;
  }

  return defaultVal;
}

function setSafeStorage(key, value) {
  const jsonStr = typeof value === 'string' ? value : JSON.stringify(value);
  try {
    localStorage.setItem(key, jsonStr);
  } catch (e) {}
  if (window.AndroidInterface && typeof window.AndroidInterface.saveNativeData === 'function') {
    try {
      window.AndroidInterface.saveNativeData(key, jsonStr);
    } catch (e) {}
  }

  // Backup imutável de segurança: preserva cópia das últimas 100 vistorias
  if (key === STORAGE_KEY && Array.isArray(value)) {
    try {
      const backupHistoryKey = 'web-system-items-backup-history';
      let historyList = [];
      try {
        const existingHistoryRaw = localStorage.getItem(backupHistoryKey);
        if (existingHistoryRaw) historyList = JSON.parse(existingHistoryRaw);
      } catch(e) {}
      if (!Array.isArray(historyList)) historyList = [];
      const historyMap = new Map();
      historyList.forEach(i => { if (i && i.id) historyMap.set(String(i.id), i); });
      value.forEach(i => { if (i && i.id) historyMap.set(String(i.id), i); });
      const mergedHistory = Array.from(historyMap.values()).slice(0, 100);
      const historyJson = JSON.stringify(mergedHistory);
      localStorage.setItem(backupHistoryKey, historyJson);
      if (window.AndroidInterface && typeof window.AndroidInterface.saveNativeData === 'function') {
        window.AndroidInterface.saveNativeData(backupHistoryKey, historyJson);
      }
    } catch(e) {}
  }
}

function loadStages() {
  const loaded = getSafeStorage(STAGES_STORAGE_KEY, DEFAULT_STAGES);
  if (!Array.isArray(loaded) || loaded.length === 0) {
    setSafeStorage(STAGES_STORAGE_KEY, DEFAULT_STAGES);
    return [...DEFAULT_STAGES];
  }
  return loaded;
}

function saveStages() {
  setSafeStorage(STAGES_STORAGE_KEY, stages);
}

let deferredPrompt = null;
let items = loadItems();
let insurers = loadInsurers();
let oficinas = loadOficinas();
let supervisoes = loadSupervisoes();
let stages = loadStages();
const COMPANIES_STORAGE_KEY = 'web-system-companies-v1';
const DEFAULT_COMPANIES = [
  { id: 'empresa-1', name: 'RL', color: '#2563eb' },
  { id: 'empresa-2', name: 'Segunda Empresa', color: '#7c3aed' }
];

function loadCompanies() {
  const parsed = getSafeStorage(COMPANIES_STORAGE_KEY, DEFAULT_COMPANIES);
  let list = Array.isArray(parsed) && parsed.length ? parsed : DEFAULT_COMPANIES;
  let changed = false;
  list = list.map(c => {
    if (c.id === 'empresa-1' && (c.name === 'Empresa Principal' || !c.name)) {
      changed = true;
      return { ...c, name: 'RL' };
    }
    return c;
  });
  if (changed) {
    try {
      setSafeStorage(COMPANIES_STORAGE_KEY, list);
    } catch (e) {}
  }
  return list;
}

function saveCompanies() {
  setSafeStorage(COMPANIES_STORAGE_KEY, companies);
}

const COMPANY_REPORT_TEMPLATES_KEY = 'web-system-company-report-templates-v1';

function getCompanyReportTemplate(companyId) {
  const targetId = companyId || activeCompanyId || 'empresa-1';
  const savedMap = getSafeStorage(COMPANY_REPORT_TEMPLATES_KEY, {});
  if (savedMap && typeof savedMap === 'object' && savedMap[targetId]) {
    return savedMap[targetId];
  }
  return 'detalhado'; // Padrão: Modelo Detalhado
}
window.getCompanyReportTemplate = getCompanyReportTemplate;

function setCompanyReportTemplate(companyId, templateId) {
  const targetId = companyId || activeCompanyId || 'empresa-1';
  let savedMap = getSafeStorage(COMPANY_REPORT_TEMPLATES_KEY, {});
  if (!savedMap || typeof savedMap !== 'object' || Array.isArray(savedMap)) {
    savedMap = {};
  }
  savedMap[targetId] = templateId;
  setSafeStorage(COMPANY_REPORT_TEMPLATES_KEY, savedMap);
}
window.setCompanyReportTemplate = setCompanyReportTemplate;

function isDetailedVistoriaEligible(type = selectedType) {
  const t = (type || selectedType || '').trim();
  return ['Inicial', 'Incêndio', 'Enchente', 'Roubo Recuperado', 'Roubo'].includes(t);
}
window.isDetailedVistoriaEligible = isDetailedVistoriaEligible;

let companyReportTemplateEditOpen = false;

window.toggleCompanyReportTemplateEdit = function(open) {
  companyReportTemplateEditOpen = Boolean(open);
  updateCompanyReportTemplateUI();
};

function updateCompanyReportTemplateUI() {
  const container = document.getElementById('companyReportTemplateContainer');
  const summaryBar = document.getElementById('companyReportTemplateSummaryBar');
  const summaryText = document.getElementById('companyReportTemplateSummaryText');
  const selectEl = document.getElementById('companyReportTemplateSelect');
  if (!container || !selectEl) return;

  if (isDetailedVistoriaEligible(selectedType)) {
    const currentTpl = getCompanyReportTemplate(activeCompanyId);
    selectEl.value = currentTpl;
    if (summaryText) {
      summaryText.textContent = currentTpl === 'detalhado' ? 'Detalhado' : 'Padrão';
    }

    if (companyReportTemplateEditOpen) {
      container.style.display = 'block';
      if (summaryBar) summaryBar.style.display = 'none';
    } else {
      container.style.display = 'none';
      if (summaryBar) summaryBar.style.display = 'flex';
    }
  } else {
    container.style.display = 'none';
    if (summaryBar) summaryBar.style.display = 'none';
  }
}
window.updateCompanyReportTemplateUI = updateCompanyReportTemplateUI;

function saveActiveCompanyReportTemplate() {
  const selectEl = document.getElementById('companyReportTemplateSelect');
  if (!selectEl) return;
  const chosen = selectEl.value;
  setCompanyReportTemplate(activeCompanyId, chosen);

  // Oculta o card após salvar e exibe o resumo discreto com botão de reaparecer
  companyReportTemplateEditOpen = false;
  updateCompanyReportTemplateUI();

  const activeComp = companies.find(c => c.id === activeCompanyId) || { name: 'Empresa' };
  if (typeof showToastNotification === 'function') {
    showToastNotification(`Modelo "${chosen === 'detalhado' ? 'Detalhado' : 'Padrão'}" salvo para a empresa ${activeComp.name}!`, 3000);
  } else {
    alert(`Modelo salvo com sucesso para a empresa ${activeComp.name}!`);
  }

  // Recarrega os campos dinâmicos da vistoria para refletir o novo modelo imediatamente
  renderDynamicSurveyFields();
}
window.saveActiveCompanyReportTemplate = saveActiveCompanyReportTemplate;

let companies = loadCompanies();
let activeCompanyId = localStorage.getItem('active_company_id') || (companies[0] ? companies[0].id : 'empresa-1');

const VISTORIA_TYPES_ORDER_KEY = 'web-system-vistoria-types-order-v1';
const DEFAULT_VISTORIA_TYPES_META = [
  { type: 'Inicial', icon: '🚗', label: 'Inicial' },
  { type: 'Roubo Recuperado', icon: '🚨', label: 'Roubo' },
  { type: 'Incêndio', icon: '🔥', label: 'Incêndio' },
  { type: 'Enchente', icon: '🌊', label: 'Enchente' },
  { type: 'Moto', icon: '🏍️', label: 'Moto' },
  { type: 'Complemento', icon: '➕', label: 'Complem.' },
  { type: 'Pós entrega', icon: '📦', label: 'Pós entrega' },
  { type: 'Vistoria Rio log', icon: '🚛', label: 'Rio Log' },
  { type: 'Vistoria final', icon: '🏁', label: 'Vistoria Final' },
  { type: '+ Fotos', icon: '📸', label: '+ Fotos' }
];

function isNoCostVistoriaType(type) {
  if (!type) return false;
  const norm = String(type).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return norm === 'vistoria final' || norm === 'complemento' || norm === 'pos entrega' || norm === '+ fotos' || norm === 'fotos';
}
window.isNoCostVistoriaType = isNoCostVistoriaType;

function getEffectiveVistoriaValue(item) {
  if (!item || isNoCostVistoriaType(item.type)) return 0;
  const num = Number(item.value);
  return Number.isFinite(num) && num > 0 ? num : 0;
}
window.getEffectiveVistoriaValue = getEffectiveVistoriaValue;

function syncSurveyValueFieldVisibility(typeVal = selectedType) {
  const labelEl = document.getElementById('valueInputLabel') || (valueInput ? valueInput.closest('label') : null);
  const noCost = isNoCostVistoriaType(typeVal);
  if (labelEl) {
    labelEl.hidden = noCost;
    labelEl.style.display = noCost ? 'none' : '';
  }
  if (valueInput) {
    if (noCost) {
      valueInput.value = '0.00';
    } else if (providerSelect && providerSelect.value) {
      const ins = insurers.find(i => i.id === providerSelect.value);
      if (ins) valueInput.value = Number(ins.price || 0).toFixed(2);
    }
  }
}

function isCompanyRL(companyId) {
  if (!companyId || companyId === 'Todas') return false;
  const comp = companies.find(c => c.id === companyId);
  if (comp && String(comp.name || '').trim().toUpperCase() === 'RL') return true;
  if (!comp && companyId === 'empresa-1') return true;
  return false;
}

function shouldIncludeInWeeklyReportTable(item, reportCompanyId) {
  if (!item || item.clearedFromWeek === true) return false;
  if (reportCompanyId !== 'Todas') {
    const cId = item.companyId || 'empresa-1';
    if (cId !== reportCompanyId) return false;
  }
  if (isCompanyRL(reportCompanyId)) {
    return getEffectiveVistoriaValue(item) > 0;
  }
  return true;
}

function normalizeVistoriaTypesOrder(rawOrder) {
  const validTypes = DEFAULT_VISTORIA_TYPES_META.map(m => m.type);
  const list = [];
  if (Array.isArray(rawOrder)) {
    rawOrder.forEach(t => {
      if (validTypes.includes(t) && !list.includes(t)) list.push(t);
    });
  }
  validTypes.forEach(t => {
    if (!list.includes(t)) list.push(t);
  });
  return list;
}

function loadVistoriaTypesOrder() {
  const saved = getSafeStorage(VISTORIA_TYPES_ORDER_KEY, null);
  if (Array.isArray(saved) && saved.length > 0 && saved[0] && Array.isArray(saved[0].order)) {
    return normalizeVistoriaTypesOrder(saved[0].order);
  }
  if (Array.isArray(saved) && saved.length > 0 && typeof saved[0] === 'string') {
    return normalizeVistoriaTypesOrder(saved);
  }
  return DEFAULT_VISTORIA_TYPES_META.map(m => m.type);
}

function saveVistoriaTypesOrder(orderArr) {
  const normalized = normalizeVistoriaTypesOrder(orderArr);
  vistoriaTypesOrder = normalized;
  setSafeStorage(VISTORIA_TYPES_ORDER_KEY, [{
    id: 'vistoria_types_order',
    order: normalized,
    updatedAtTime: Date.now()
  }]);
}

let vistoriaTypesOrder = loadVistoriaTypesOrder();

function renderVistoriaTypeTabs() {
  const tabsEl = document.getElementById('vistoriaTypeTabs');
  if (!tabsEl) return;
  const order = normalizeVistoriaTypesOrder(vistoriaTypesOrder);
  const metaMap = new Map(DEFAULT_VISTORIA_TYPES_META.map(m => [m.type, m]));
  tabsEl.innerHTML = order.map(t => {
    const meta = metaMap.get(t);
    if (!meta) return '';
    const isAct = Boolean(selectedType) && selectedType === meta.type;
    return `
      <button class="tab-btn${isAct ? ' active' : ''}" type="button" data-type="${escapeHtml(meta.type)}">
        <div class="tab-btn-icon-box">${meta.icon}</div>
        <span class="tab-btn-label">${escapeHtml(meta.label)}</span>
      </button>
    `;
  }).join('');
}

let editingId = null;
let editingInsurerId = null;
let editingOficinaId = null;
let editingSupervisaoId = null;
let isSupervisaoFormOpen = false;
let selectedDay = 'Seguradoras';
let selectedType = '';
let appInitialized = false;
let selectedSupervisaoStage = 'Todos';
let selectedSupervisaoOficina = 'Todas';
let selectedOficinaForTodasVistorias = null;
let selectedTodasVistoriasFilter = 'Vistorias';
let selectedTodasVistoriasDateFilter = 'Todas';
let todasVistoriasOficinaSearchQuery = '';
let showOficinasInTodasVistorias = false;

function renderVistoriaOrSupervisaoCard(entry) {
  const badgeClasses = {
    'Inicial': 'badge-inicial',
    'Roubo Recuperado': 'badge-roubo',
    'Incêndio': 'badge-incendio',
    'Enchente': 'badge-enchente',
    'Moto': 'badge-moto',
    'Complemento': 'badge-complemento',
    'Pós entrega': 'badge-pos',
    'Vistoria Rio log': 'badge-riolog',
    'Vistoria final': 'badge-final',
    '+ Fotos': 'badge-fotos'
  };

  if (entry.isSupervisao) {
    const isLongVehicle = entry.vehicle && entry.vehicle.length > 20;
    const mainInfoStyle = isLongVehicle ? 'style="flex-direction: column; align-items: flex-start; gap: 6px; width: 100%;"' : '';
    const badgeStyle = isLongVehicle ? 'style="width: 100% !important; max-width: 100% !important; min-width: 100% !important; justify-content: flex-start !important; padding: 5px 8px !important; box-sizing: border-box;"' : '';
    const badgeTextStyle = isLongVehicle ? 'style="white-space: normal !important; word-break: break-word;"' : '';
    const dataUnica = entry.updatedAt || entry.createdAt || (entry.date ? formatDateString(entry.date) : '—');
    const ofObj = oficinas.find(o => o.id === entry.oficinaId);
    const ofName = entry.oficinaName || (ofObj ? ofObj.name : '');

    return `
      <li class="item-card compact-item-card">
        <div class="item-main-info" ${mainInfoStyle}>
          <div class="plate-badge compact-plate-badge clickable-plate-link" data-super-action="open-report" data-id="${entry.id}" title="Clique para abrir o relatório" style="cursor: pointer; ${badgeStyle}">
            <span class="plate-badge-text" ${badgeTextStyle}>🚗 ${escapeHtml(entry.vehicle || entry.plate || 'Supervisão')}</span>
          </div>
          <div class="item-details">
            <strong class="item-provider">${escapeHtml(entry.attended ? 'Atendido: ' + entry.attended : 'Sem atendente')}</strong>
            ${entry.plate && entry.plate !== entry.vehicle ? `<span class="item-meta">· Placa: <strong>${escapeHtml(entry.plate)}</strong></span>` : ''}
            ${entry.stage && entry.stage !== 'Supervisão' ? `<span class="badge-supervisao" style="margin-left: 6px;">${escapeHtml(entry.stage)}</span>` : ''}
            ${ofName ? `<div class="item-meta" style="margin-top: 4px; color: var(--color-slate-700);">Oficina: <strong>${escapeHtml(ofName)}</strong></div>` : ''}
            ${entry.partsPending === 'Sim' ? `<div class="item-meta" style="color: #b91c1c; margin-top: 2px;">Peças: <strong>${escapeHtml(entry.parts || 'Pendentes')}</strong></div>` : ''}
            <div style="font-size: 0.72rem; color: #64748b; margin-top: 3px;">🕒 ${escapeHtml(dataUnica)}</div>
          </div>
        </div>
        <div class="actions card-actions-grid">
          <div class="btn-row">
            <button class="action-btn" type="button" data-super-action="photos" data-id="${entry.id}">📸 Fotos</button>
            <button class="action-btn" type="button" data-super-action="open-folder" data-id="${entry.id}">📂 Pasta</button>
            <button class="action-btn" type="button" data-super-action="edit" data-id="${entry.id}">Editar</button>
            <button class="action-btn" type="button" data-super-action="delete" data-id="${entry.id}">Excluir</button>
          </div>
          <div class="btn-row" style="margin-top: 4px; display: flex; gap: 6px;">
            <button class="action-btn" type="button" data-super-action="share-whatsapp-sequence" data-id="${entry.id}" style="font-weight: 800; font-size: 0.82rem !important; padding: 10px 8px !important; background: ${entry.sent ? '#059669' : '#16a34a'}; color: #ffffff; border: none; border-radius: 10px; flex: 2; display: flex; align-items: center; justify-content: center; gap: 6px; box-shadow: ${entry.sent ? '0 2px 4px rgba(5,150,105,0.35)' : '0 2px 4px rgba(22,163,74,0.2)'};">
              ${entry.sent ? '✅ Enviado' : '📲 Enviar Supervisão'}
            </button>
            <button class="action-btn" type="button" data-super-action="share-whatsapp-text" data-id="${entry.id}" style="font-weight: 700; font-size: 0.80rem !important; padding: 10px 6px !important; background: #f0fdf4; color: #166534; border: 1px solid #bbf7d0; border-radius: 10px; flex: 1; display: flex; align-items: center; justify-content: center; gap: 4px;">
              💬 Só Texto
            </button>
          </div>
        </div>
      </li>
    `;
  } else {
    const badgeClass = badgeClasses[entry.type || 'Inicial'] || 'badge-inicial';
    const isLongPlate = entry.plate && entry.plate.length > 20;
    const mainInfoStyle = isLongPlate ? 'style="flex-direction: column; align-items: flex-start; gap: 6px; width: 100%;"' : '';
    const badgeStyle = isLongPlate ? 'style="width: 100% !important; max-width: 100% !important; min-width: 100% !important; justify-content: flex-start !important; padding: 5px 8px !important; box-sizing: border-box;"' : '';
    const badgeTextStyle = isLongPlate ? 'style="white-space: normal !important; word-break: break-word;"' : '';
    const dataCriacao = entry.date ? formatDateString(entry.date) : (entry.createdAt || '—');
    const dataAtualizacao = entry.updatedAt || entry.createdAt || '—';
    const ofObj = oficinas.find(o => o.id === entry.oficinaId);
    const ofName = entry.oficinaName || (ofObj ? ofObj.name : '');

    return `
      <li class="item-card compact-item-card">
        <div class="item-main-info" ${mainInfoStyle}>
          <div class="plate-badge compact-plate-badge clickable-plate-link" data-action="open-report" data-id="${entry.id}" title="Clique para abrir o relatório" style="cursor: pointer; ${badgeStyle}">
            <span class="plate-badge-text" ${badgeTextStyle}>🚗 ${escapeHtml(entry.plate)}</span>
          </div>
          <div class="item-details">
            <strong class="item-provider">${escapeHtml(entry.provider || 'Sem seguradora')}</strong>
            <span class="item-meta">· ${isNoCostVistoriaType(entry.type) ? 'Sem custo' : `R$ ${getEffectiveVistoriaValue(entry).toFixed(2).replace('.', ',')}`}</span>
            <span class="item-meta">· 📅 ${escapeHtml(dataCriacao)}</span>
            <span class="${badgeClass}" style="margin-left: 6px;">${escapeHtml(entry.type || 'Inicial')}</span>
            ${entry.companyName ? `<span class="badge-empresa">🏢 ${escapeHtml(entry.companyName)}</span>` : ''}
            ${ofName ? `<div class="item-meta" style="margin-top: 4px; color: var(--color-slate-700);">Oficina: <strong>${escapeHtml(ofName)}</strong></div>` : ''}
            <div style="font-size: 0.72rem; color: #64748b; margin-top: 3px;">🕒 Atualizado: ${escapeHtml(dataAtualizacao)}</div>
          </div>
        </div>
        <div class="actions card-actions-grid">
          <div class="btn-row">
            <button class="action-btn" type="button" data-action="photos" data-id="${entry.id}">📸 Fotos</button>
            <button class="action-btn" type="button" data-action="open-folder" data-id="${entry.id}">📂 Pasta</button>
            <button class="action-btn" type="button" data-action="edit" data-id="${entry.id}">Editar</button>
            <button class="action-btn" type="button" data-action="delete" data-id="${entry.id}">Excluir</button>
          </div>
          <div class="btn-row" style="margin-top: 4px; display: flex; gap: 6px;">
            ${entry.type === 'Complemento' ? '' : (() => {
              const itemVType = entry.vehicleType || (entry.type === 'Moto' ? 'moto' : vpDetectVehicleTypeFromText(entry.plate || entry.vehicle || ''));
              const vBtnIcon = itemVType === 'moto' ? '🏍️' : (itemVType === 'caminhao' ? '🚛' : (itemVType === 'picape' ? '🛻' : '🚗'));
              const vBtnLabel = itemVType === 'moto' ? 'Partes da Moto' : (itemVType === 'caminhao' ? 'Partes do Caminhão' : (itemVType === 'picape' ? 'Partes da Picape' : 'Partes do Veículo'));
              return `
                <button class="action-btn" type="button" data-action="parts" data-id="${entry.id}" style="font-weight: 800; font-size: 0.82rem !important; padding: 10px 8px !important; background: #2563eb; color: #ffffff; border: none; border-radius: 10px; flex: 0.9; display: flex; align-items: center; justify-content: center; gap: 6px; box-shadow: 0 2px 4px rgba(37,99,235,0.2);">
                  ${vBtnIcon} ${vBtnLabel}
                </button>
              `;
            })()}
            <button class="action-btn" type="button" data-action="share-whatsapp-sequence" data-id="${entry.id}" style="font-weight: 800; font-size: 0.82rem !important; padding: 10px 8px !important; background: ${entry.sent ? '#059669' : '#16a34a'}; color: #ffffff; border: none; border-radius: 10px; flex: ${entry.type === 'Complemento' ? '1' : '1.1'}; display: flex; align-items: center; justify-content: center; gap: 6px; box-shadow: ${entry.sent ? '0 2px 4px rgba(5,150,105,0.35)' : '0 2px 4px rgba(22,163,74,0.2)'};">
              ${entry.sent ? '✅ Enviado' : '📲 Enviar Vistoria'}
            </button>
          </div>
        </div>
      </li>
    `;
  }
}

function getAllAvailableDates(oficinaId = null) {
  const dateSet = new Set();
  items.forEach(item => {
    if (item.date && (!oficinaId || item.oficinaId === oficinaId)) {
      dateSet.add(item.date);
    }
  });
  supervisoes.forEach(s => {
    if (s.date && (!oficinaId || s.oficinaId === oficinaId)) {
      dateSet.add(s.date);
    }
  });
  const arr = Array.from(dateSet);
  arr.sort((a, b) => b.localeCompare(a));
  return arr;
}

function countRecordsForDate(dateVal, oficinaId = null) {
  const vCount = items.filter(item => item.date === dateVal && (!oficinaId || item.oficinaId === oficinaId)).length;
  const sCount = supervisoes.filter(s => s.date === dateVal && (!oficinaId || s.oficinaId === oficinaId)).length;
  return { total: vCount + sCount, vistorias: vCount, supervisoes: sCount };
}

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  deferredPrompt = event;
  if (installButton) installButton.hidden = false;
});

window.addEventListener('appinstalled', () => {
  deferredPrompt = null;
  if (installButton) installButton.hidden = true;
  console.log('App instalado');
});

function ensureAuthentication() {
  if (localStorage.getItem('authenticated') !== 'true') {
    window.location.href = 'index.html';
  }
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator && !window.AndroidInterface) {
    navigator.serviceWorker.register('/sw.js?v=212')
      .then((registration) => {
        registration.update();
      })
      .catch((error) => {
        console.warn('Registro do service worker falhou', error);
      });
  }
}

// Verificação automática de versão na inicialização e ao focar no app
setTimeout(() => {
  checkForSystemUpdates(false);
  try {
    if (window.AndroidInterface && typeof window.AndroidInterface.cleanupShareTemp === 'function') {
      window.AndroidInterface.cleanupShareTemp();
    }
  } catch (e) {}
}, 1200);

window.addEventListener('focus', () => {
  checkForSystemUpdates(false);
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    checkForSystemUpdates(false);
  }
});

function attachGlobalEventListeners() {
  // Logout (home)
  if (homeLogoutButton) {
    homeLogoutButton.addEventListener('click', () => {
      localStorage.removeItem('authenticated');
      window.location.href = 'index.html';
    });
  }

  // Logout (generic)
  if (logoutButton) {
    logoutButton.addEventListener('click', () => {
      localStorage.removeItem('authenticated');
      window.location.href = 'index.html';
    });
  }

  // Settings button
  const systemSettingsBtn = document.getElementById('systemSettingsBtn');
  if (systemSettingsBtn) {
    systemSettingsBtn.addEventListener('click', () => {
      openSystemSettings();
    });
  }

  const closeSystemSettingsBtn = document.getElementById('closeSystemSettingsBtn');
  if (closeSystemSettingsBtn) {
    closeSystemSettingsBtn.addEventListener('click', () => {
      closeSystemSettings();
    });
  }

  // Share PDF button
  if (sharePdfButton) {
    sharePdfButton.addEventListener('click', () => generateWeeklyReportPDF());
  }

  // Botão Nova Supervisão (abre a área de preenchimento)
  if (newSupervisaoButton) {
    newSupervisaoButton.addEventListener('click', () => {
      openNewSupervisaoForm();
    });
  }

  const supervisaoQuickAdd = document.getElementById('supervisaoQuickAddOficina');
  if (supervisaoQuickAdd) {
    supervisaoQuickAdd.addEventListener('click', (e) => {
      e.preventDefault();
      openQuickAddOficinaModal('supervisao');
    });
  }

  setupSupervisaoFormOficinaCombobox();

  const supervisaoQuickAddStage = document.getElementById('supervisaoQuickAddStage');
  if (supervisaoQuickAddStage) {
    supervisaoQuickAddStage.addEventListener('click', (e) => {
      e.preventDefault();
      const name = window.prompt('Digite o nome da nova etapa:');
      if (name && name.trim()) {
        const cleanedName = name.trim();
        const exists = stages.some(st => st.toLowerCase() === cleanedName.toLowerCase());
        if (exists) {
          alert('Esta etapa já está cadastrada!');
          return;
        }
        stages.push(cleanedName);
        saveStages();
        populateSupervisaoStageSelect();
        if (supervisaoStageInput) {
          supervisaoStageInput.value = cleanedName;
        }
      }
    });
  }

  function openStageManagerModal() {
    const modal = document.getElementById('stageManagerModal');
    if (!modal) return;
    renderStageManagerList();
    modal.style.display = 'flex';
  }
  window.openStageManagerModal = openStageManagerModal;

  function closeStageManagerModal() {
    const modal = document.getElementById('stageManagerModal');
    if (modal) modal.style.display = 'none';
  }
  window.closeStageManagerModal = closeStageManagerModal;

  function renderStageManagerList() {
    const list = document.getElementById('stageManagerList');
    if (!list) return;

    if (!stages.length) {
      list.innerHTML = '<li style="text-align: center; color: #94a3b8; padding: 12px;">Nenhuma etapa cadastrada.</li>';
      return;
    }

    list.innerHTML = stages.map((st) => `
      <li style="display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; background: #f8fafc; border-radius: 8px; border: 1px solid #e2e8f0;">
        <span style="font-weight: 600; color: #1e293b; font-size: 0.9rem;">${escapeHtml(st)}</span>
        <button type="button" onclick="deleteStage('${escapeHtml(st).replace(/'/g, "\\'")}')" style="background: #fee2e2; color: #dc2626; border: 1px solid #fca5a5; border-radius: 6px; padding: 4px 10px; font-weight: 700; cursor: pointer; font-size: 0.8rem; display: flex; align-items: center; gap: 4px;">
          ❌ Excluir
        </button>
      </li>
    `).join('');
  }

  function deleteStage(stageName) {
    if (window.confirm(`Deseja realmente excluir a etapa "${stageName}"?`)) {
      stages = stages.filter(st => st !== stageName);
      saveStages();
      populateSupervisaoStageSelect();
      renderStageManagerList();
    }
  }
  window.deleteStage = deleteStage;

  if (homeClearWeekButton) {
    homeClearWeekButton.addEventListener('click', () => {
      const verification = window.prompt(
        '⚠️ CONFIRMAÇÃO:\n\n' +
        'Deseja limpar os registros da semana atual? Eles continuarão no relatório de "Todas as Vistorias".\n\n' +
        'Para confirmar, digite a palavra LIMPAR abaixo:'
      );
      if (verification && verification.trim().toUpperCase() === 'LIMPAR') {
        clearCurrentWeekRecords();
      }
    });
  }
}

let serverSync = false;
let syncIntervalId = null;
let syncStatusLabel = null;

async function updateLocalAndServerData() {
  saveItems();
  saveInsurers();
  if (serverSync) {
    await syncDataToServer();
  }
}

function updateSyncStatus(message) {
  if (!syncStatusLabel) return;
  syncStatusLabel.textContent = message;
}


form.addEventListener('submit', saveItem);

let searchInputDebounce = null;
if (searchInput) {
  const triggerMainSearch = () => {
    if (clearSearchButton) {
      clearSearchButton.hidden = !searchInput.value.trim();
    }
    if (searchInputDebounce) clearTimeout(searchInputDebounce);
    searchInputDebounce = setTimeout(() => {
      render();
    }, 100);
  };
  ['input', 'keyup', 'change', 'paste', 'search'].forEach(evt => {
    searchInput.addEventListener(evt, triggerMainSearch);
  });
}

if (clearSearchButton) {
  clearSearchButton.addEventListener('click', () => {
    if (searchInput) {
      searchInput.value = '';
      clearSearchButton.hidden = true;
      render();
      searchInput.focus();
    }
  });
}
dayTabs.addEventListener('click', (event) => {
  const target = event.target;
  if (!target.matches('.tab-btn')) return;
  if (target.dataset.day && target.dataset.day !== selectedDay) {
    pushAppNavSnapshot();
  }
  selectedDay = target.dataset.day;
  
  if (['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta'].includes(selectedDay)) {
    selectedType = '';
    if (vistoriaTypeTabs) {
      vistoriaTypeTabs.querySelectorAll('.tab-btn').forEach((b) => {
        b.classList.remove('active');
      });
    }
    if (typeInput) typeInput.value = '';
    updateVistoriaFormTitle();
  }

  updateDayTabs();
  render();
  if (appContent) triggerSmoothReveal(appContent, 'smooth-tab-enter', 520);
});
cancelEditButton.addEventListener('click', cancelEdit);
if (logoutButton) {
  logoutButton.addEventListener('click', () => {
    localStorage.removeItem('authenticated');
    window.location.href = 'index.html';
  });
}
installButton.addEventListener('click', async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  const choice = await deferredPrompt.userChoice;
  deferredPrompt = null;
  installButton.hidden = true;
  if (choice.outcome === 'accepted') {
    console.log('Usuário aceitou o atalho');
  }
});
insurerForm.addEventListener('submit', saveInsurer);
cancelInsurerEditButton.addEventListener('click', cancelInsurerEdit);

if (oficinaForm) {
  oficinaForm.addEventListener('submit', saveOficina);
}
if (cancelOficinaEditButton) {
  cancelOficinaEditButton.addEventListener('click', cancelOficinaEdit);
}
if (addResponsavelBtn) {
  addResponsavelBtn.addEventListener('click', () => {
    addResponsavelRow();
  });
}
if (supervisaoOficinaSelect) {
  supervisaoOficinaSelect.addEventListener('change', () => {
    populateSupervisaoAttendedSelect();
  });
}
if (clearWeekButton) {
  clearWeekButton.addEventListener('click', () => {
    if (window.confirm('Deseja apagar os registros da semana atual? Eles continuarão no relatório mensal.')) {
      clearCurrentWeekRecords();
    }
  });
}

if (clearMonthButton) {
  clearMonthButton.addEventListener('click', () => {
    if (window.confirm('Deseja apagar permanentemente todos os registros de todas as vistorias e supervisões?')) {
      clearAllVistoriasAndSupervisoes();
      render();
      renderSupervisaoReport();
    }
  });
}

function updateVistoriaFormTitle() {
  const formTitleEl = document.getElementById('formTitle');
  if (!formTitleEl) return;
  const currentDay = getSelectedSaveDay() || getWeekdayName(new Date());
  const isEditing = Boolean(editingId);
  
  if (selectedDay === 'Seguradoras') {
    formTitleEl.innerHTML = `
      <div class="form-title-wrapper">
        <div class="form-title-primary">
          <span class="form-title-icon">🏢</span>
          <span class="form-title-text">${isEditing ? 'Editar Seguradora' : 'Cadastrar Seguradoras'}</span>
        </div>
      </div>
    `;
    return;
  }
  
  if (selectedDay === 'Oficinas') {
    formTitleEl.innerHTML = `
      <div class="form-title-wrapper">
        <div class="form-title-primary">
          <span class="form-title-icon">🔧</span>
          <span class="form-title-text">${isEditing ? 'Editar Oficina' : 'Cadastrar Oficinas'}</span>
        </div>
      </div>
    `;
    return;
  }

  const typeName = selectedType || 'Inicial';
  const badgeClasses = {
    'Inicial': 'badge-inicial',
    'Roubo Recuperado': 'badge-roubo',
    'Incêndio': 'badge-incendio',
    'Enchente': 'badge-enchente',
    'Moto': 'badge-moto',
    'Complemento': 'badge-complemento',
    'Pós entrega': 'badge-pos',
    'Vistoria Rio log': 'badge-riolog',
    'Vistoria final': 'badge-final',
    '+ Fotos': 'badge-fotos'
  };
  const typeIcons = {
    'Inicial': '🚗',
    'Roubo Recuperado': '🚨',
    'Incêndio': '🔥',
    'Enchente': '🌊',
    'Moto': '🏍️',
    'Complemento': '➕',
    'Pós entrega': '📦',
    'Vistoria Rio log': '🚛',
    'Vistoria final': '🏁',
    '+ Fotos': '📸'
  };

  const badgeClass = badgeClasses[typeName] || 'badge-inicial';
  const typeIcon = typeIcons[typeName] || '📋';
  const dayDisplay = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta'].includes(currentDay) ? `${currentDay}-feira` : currentDay;

  formTitleEl.innerHTML = `
    <div class="form-title-wrapper">
      <div class="form-title-primary">
        <span class="form-title-status-indicator ${isEditing ? 'editing' : 'new'}">
          ${isEditing ? '✏️ Editar Registro' : '✨ Novo Registro'}
        </span>
        <span class="${badgeClass} form-title-type-badge">
          ${typeIcon} ${escapeHtml(typeName)}
        </span>
      </div>
      <div class="form-title-secondary">
        <span class="form-title-day-badge">
          📅 ${escapeHtml(dayDisplay)}
        </span>
      </div>
    </div>
  `;
}

let suppressNextVistoriaTabClickUntil = 0;

function setupVistoriaTabsDragAndDrop() {
  const container = document.getElementById('vistoriaTypeTabs');
  if (!container || container.dataset.dragBound === 'true') return;
  container.dataset.dragBound = 'true';

  const hintEl = document.getElementById('vistoriaTypeTabsHint');
  const defaultHintText = 'Toque para abrir • Segure e arraste para reordenar';
  let holdTimer = null;
  let isDragging = false;
  let draggedBtn = null;
  let ghostEl = null;
  let startX = 0;
  let startY = 0;
  let activePointerType = null;
  let lastTouchAt = 0;

  const setHintDragging = (active) => {
    if (!hintEl) return;
    if (active) {
      hintEl.textContent = '↕️ Arraste para a posição desejada e solte';
      hintEl.style.color = '#2563eb';
    } else {
      hintEl.textContent = defaultHintText;
      hintEl.style.color = '#64748b';
    }
  };

  const cleanupDragState = (shouldSave) => {
    if (holdTimer) {
      clearTimeout(holdTimer);
      holdTimer = null;
    }
    if (ghostEl && ghostEl.parentNode) {
      ghostEl.parentNode.removeChild(ghostEl);
    }
    ghostEl = null;
    if (draggedBtn) {
      draggedBtn.classList.remove('dragging-placeholder');
    }
    if (isDragging && shouldSave) {
      suppressNextVistoriaTabClickUntil = Date.now() + 450;
      const newOrder = Array.from(container.querySelectorAll('.tab-btn'))
        .map(b => b.dataset.type)
        .filter(Boolean);
      saveVistoriaTypesOrder(newOrder);
      if (typeof showToastNotification === 'function') {
        showToastNotification('Ordem das abas salva!', 2000);
      }
    }
    isDragging = false;
    draggedBtn = null;
    activePointerType = null;
    setHintDragging(false);
  };

  const createGhostFromButton = (btn, x, y) => {
    const rect = btn.getBoundingClientRect();
    const clone = btn.cloneNode(true);
    clone.classList.remove('active', 'dragging-placeholder');
    clone.classList.add('vistoria-tab-drag-ghost');
    clone.style.width = `${Math.max(rect.width, 54)}px`;
    clone.style.left = `${x}px`;
    clone.style.top = `${y}px`;
    document.body.appendChild(clone);
    return clone;
  };

  const moveDraggedTabToPoint = (clientX, clientY) => {
    if (!isDragging || !draggedBtn) return;
    if (ghostEl) {
      ghostEl.style.left = `${clientX}px`;
      ghostEl.style.top = `${clientY}px`;
    }
    const elUnder = document.elementFromPoint(clientX, clientY);
    const targetBtn = elUnder ? elUnder.closest('#vistoriaTypeTabs .tab-btn') : null;
    if (!targetBtn || targetBtn === draggedBtn) return;

    const buttons = Array.from(container.querySelectorAll('.tab-btn'));
    const draggedIndex = buttons.indexOf(draggedBtn);
    const targetIndex = buttons.indexOf(targetBtn);
    if (draggedIndex === -1 || targetIndex === -1) return;

    if (draggedIndex < targetIndex) {
      targetBtn.after(draggedBtn);
    } else {
      targetBtn.before(draggedBtn);
    }
  };

  const startHold = (btn, x, y, pointerType) => {
    cleanupDragState(false);
    draggedBtn = btn;
    startX = x;
    startY = y;
    activePointerType = pointerType;

    holdTimer = setTimeout(() => {
      if (!draggedBtn) return;
      isDragging = true;
      setHintDragging(true);
      try {
        if (navigator.vibrate) navigator.vibrate(25);
      } catch (e) {}
      draggedBtn.classList.add('dragging-placeholder');
      ghostEl = createGhostFromButton(draggedBtn, startX, startY);
    }, 350);
  };

  container.addEventListener('contextmenu', (e) => {
    if (e.target.closest('.tab-btn')) {
      e.preventDefault();
    }
  });

  container.addEventListener('touchstart', (e) => {
    lastTouchAt = Date.now();
    if (e.touches.length !== 1) {
      cleanupDragState(false);
      return;
    }
    const btn = e.target.closest('.tab-btn');
    if (!btn) return;
    const t = e.touches[0];
    startHold(btn, t.clientX, t.clientY, 'touch');
  }, { passive: true });

  container.addEventListener('touchmove', (e) => {
    if (activePointerType !== 'touch' || !draggedBtn || !e.touches.length) return;
    const t = e.touches[0];
    if (!isDragging) {
      if (Math.hypot(t.clientX - startX, t.clientY - startY) > 10) {
        cleanupDragState(false);
      }
      return;
    }
    e.preventDefault();
    moveDraggedTabToPoint(t.clientX, t.clientY);
  }, { passive: false });

  container.addEventListener('touchend', () => {
    lastTouchAt = Date.now();
    if (activePointerType !== 'touch') return;
    cleanupDragState(true);
  });

  container.addEventListener('touchcancel', () => {
    lastTouchAt = Date.now();
    if (activePointerType !== 'touch') return;
    cleanupDragState(false);
  });

  container.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || activePointerType === 'touch' || (Date.now() - lastTouchAt < 600)) return;
    const btn = e.target.closest('.tab-btn');
    if (!btn) return;
    startHold(btn, e.clientX, e.clientY, 'mouse');
  });

  window.addEventListener('mousemove', (e) => {
    if (activePointerType !== 'mouse' || !draggedBtn) return;
    if (!isDragging) {
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 8) {
        cleanupDragState(false);
      }
      return;
    }
    e.preventDefault();
    moveDraggedTabToPoint(e.clientX, e.clientY);
  });

  window.addEventListener('mouseup', () => {
    if (activePointerType !== 'mouse') return;
    cleanupDragState(true);
  });
}

if (vistoriaTypeTabs) {
  vistoriaTypeTabs.addEventListener('click', (event) => {
    if (Date.now() < suppressNextVistoriaTabClickUntil) return;
    const btn = event.target.closest('.tab-btn');
    if (!btn) return;
    selectedType = btn.dataset.type || '';
    vistoriaTypeTabs.querySelectorAll('.tab-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.type === selectedType);
    });
    const wasFormHidden = formCard ? formCard.hidden : false;
    if (typeInput) typeInput.value = selectedType;
    if (formCard) formCard.hidden = !Boolean(selectedType);
    syncSurveyValueFieldVisibility(selectedType);
    
    updateVistoriaFormTitle();
    updateCompanyReportTemplateUI();
    renderDynamicSurveyFields();
    render();
    if (selectedType) {
      if (wasFormHidden && formCard) {
        triggerSmoothReveal(formCard, 'smooth-tab-enter', 520);
      } else if (dynamicFieldsContainer) {
        triggerSmoothReveal(dynamicFieldsContainer, 'smooth-subpanel-enter', 420);
      }
    }

    // Sincroniza o tipo de veículo ativo para o seletor de partes e catálogo
    if (typeof window.vpSetVehicleType === 'function') {
      const targetVehicleType = selectedType === 'Moto' ? 'moto' : 'carro';
      window.vpSetVehicleType(targetVehicleType, false, true);
    }
  });
}

if (supervisaoForm) {
  supervisaoForm.addEventListener('submit', saveSupervisao);
}

if (cancelSupervisaoEditButton) {
  cancelSupervisaoEditButton.addEventListener('click', cancelSupervisaoEdit);
}

if (supervisaoPartsPendingButtons) {
  supervisaoPartsPendingButtons.addEventListener('click', (event) => {
    const btn = event.target;
    if (!btn.matches('.type-btn')) return;
    const value = btn.dataset.value;
    if (supervisaoPartsPendingInput) supervisaoPartsPendingInput.value = value;
    supervisaoPartsPendingButtons.querySelectorAll('.type-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.value === value);
    });
    
    if (supervisaoPartsDetailsContainer) {
      supervisaoPartsDetailsContainer.style.display = value === 'Sim' ? 'block' : 'none';
      if (value === 'Sim') {
        if (supervisaoPartsInput) supervisaoPartsInput.required = true;
        if (supervisaoArrivalInput) supervisaoArrivalInput.required = true;
      } else {
        if (supervisaoPartsInput) supervisaoPartsInput.required = false;
        if (supervisaoArrivalInput) supervisaoArrivalInput.required = false;
      }
    }
  });
}



let selectedVistoriaOficina = 'Todas';

function setupOficinaCombobox({
  inputId,
  clearBtnId,
  toggleBtnId,
  listId,
  getItems,
  getSelectedOficina,
  setSelectedOficina,
  onSelectionChange
}) {
  const inputEl = document.getElementById(inputId);
  const clearBtn = document.getElementById(clearBtnId);
  const toggleBtn = document.getElementById(toggleBtnId);
  const listEl = document.getElementById(listId);

  if (!inputEl || !listEl) return;

  function renderDropdown(filterText = '') {
    const q = filterText.trim().toLowerCase();
    const currentSelected = getSelectedOficina();
    const allItems = getItems();
    const totalCount = allItems.length;

    const matchingOficinas = q
      ? oficinas.filter(o => o.name.toLowerCase().includes(q))
      : oficinas;

    let html = `
      <li data-oficina-id="Todas" style="padding: 10px 14px; font-size: 0.88rem; font-weight: 700; color: ${currentSelected === 'Todas' ? '#16a34a' : '#2563eb'}; cursor: pointer; border-bottom: 1px solid #f1f5f9; display: flex; justify-content: space-between; align-items: center; background: ${currentSelected === 'Todas' ? '#f0fdf4' : 'transparent'};">
        <span>🏢 Todas as Oficinas</span>
        <span style="font-size: 0.75rem; background: #e2e8f0; color: #475569; padding: 2px 6px; border-radius: 999px;">${totalCount}</span>
      </li>
    `;

    if (matchingOficinas.length === 0) {
      html += `<li style="padding: 12px 14px; font-size: 0.85rem; color: #94a3b8; text-align: center;">Nenhuma oficina encontrada</li>`;
    } else {
      matchingOficinas.forEach(oficina => {
        const count = allItems.filter(item => item.oficinaId === oficina.id).length;
        const isSel = currentSelected === oficina.id;
        html += `
          <li data-oficina-id="${oficina.id}" data-name="${escapeHtml(oficina.name)}" style="padding: 10px 14px; font-size: 0.88rem; font-weight: 600; color: ${isSel ? '#16a34a' : '#0f172a'}; cursor: pointer; border-bottom: 1px solid #f8fafc; display: flex; justify-content: space-between; align-items: center; background: ${isSel ? '#f0fdf4' : 'transparent'};">
            <span>${escapeHtml(oficina.name)}</span>
            <span style="font-size: 0.75rem; background: #e2e8f0; color: #475569; padding: 2px 6px; border-radius: 999px;">${count}</span>
          </li>
        `;
      });
    }

    listEl.innerHTML = html;
  }

  function openDropdown() {
    renderDropdown(inputEl.value.startsWith('🏢') ? '' : inputEl.value);
    listEl.style.display = 'block';
  }

  function closeDropdown() {
    listEl.style.display = 'none';
  }

  function selectOficina(oficinaId, oficinaName) {
    setSelectedOficina(oficinaId);
    if (oficinaId === 'Todas') {
      inputEl.value = '';
      inputEl.placeholder = '🏢 Todas as Oficinas (digite ou selecione...)';
      if (clearBtn) clearBtn.style.display = 'none';
    } else {
      inputEl.value = oficinaName;
      if (clearBtn) clearBtn.style.display = 'block';
    }
    closeDropdown();
    onSelectionChange();
  }

  inputEl.addEventListener('focus', () => {
    openDropdown();
  });

  inputEl.addEventListener('input', (e) => {
    const val = e.target.value;
    if (clearBtn) clearBtn.style.display = val ? 'block' : 'none';
    renderDropdown(val);
    listEl.style.display = 'block';
    
    if (!val.trim()) {
      setSelectedOficina('Todas');
      onSelectionChange();
    } else {
      const matchExact = oficinas.find(o => o.name.toLowerCase() === val.trim().toLowerCase());
      if (matchExact) {
        setSelectedOficina(matchExact.id);
      } else {
        setSelectedOficina('Todas');
      }
      onSelectionChange();
    }
  });

  if (toggleBtn) {
    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (listEl.style.display === 'block') {
        closeDropdown();
      } else {
        openDropdown();
        inputEl.focus();
      }
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      selectOficina('Todas', '');
    });
  }

  listEl.addEventListener('click', (e) => {
    const li = e.target.closest('li[data-oficina-id]');
    if (!li) return;
    const id = li.dataset.oficinaId;
    const name = li.dataset.name || '🏢 Todas as Oficinas';
    selectOficina(id, name);
  });

  document.addEventListener('click', (e) => {
    if (!inputEl.contains(e.target) && !listEl.contains(e.target) && (!toggleBtn || !toggleBtn.contains(e.target))) {
      closeDropdown();
    }
  });
}

// Inicializa a pesquisa unificada na Supervisão (placa, veículo ou oficina)
function setupSupervisaoPlateSearch() {
  const supPlateInput = document.getElementById('supervisaoPlateSearchInput');
  const supPlateClearBtn = document.getElementById('supervisaoPlateSearchClearBtn');
  if (supPlateInput && !supPlateInput.dataset.searchListenerAttached) {
    supPlateInput.dataset.searchListenerAttached = 'true';
    let supDebounce = null;
    const triggerSearch = () => {
      if (supPlateClearBtn) supPlateClearBtn.style.display = supPlateInput.value.trim() ? 'flex' : 'none';
      if (supDebounce) clearTimeout(supDebounce);
      supDebounce = setTimeout(() => {
        renderSupervisaoReport();
      }, 50);
    };
    ['input', 'keyup', 'change', 'paste', 'search'].forEach(evt => {
      supPlateInput.addEventListener(evt, triggerSearch);
    });
  }
  if (supPlateClearBtn && supPlateInput && !supPlateClearBtn.dataset.searchListenerAttached) {
    supPlateClearBtn.dataset.searchListenerAttached = 'true';
    supPlateClearBtn.addEventListener('click', () => {
      supPlateInput.value = '';
      supPlateClearBtn.style.display = 'none';
      supPlateInput.focus();
      renderSupervisaoReport();
    });
  }
}
setupSupervisaoPlateSearch();

// Inicializa a pesquisa dedicada na aba Oficinas (somente nome da oficina)
function setupOficinaSearch() {
  const ofInput = document.getElementById('oficinaSearchInput');
  const ofClearBtn = document.getElementById('oficinaSearchClearBtn');
  if (ofInput && !ofInput.dataset.searchListenerAttached) {
    ofInput.dataset.searchListenerAttached = 'true';
    let ofDebounce = null;
    const triggerSearch = () => {
      if (ofClearBtn) ofClearBtn.style.display = ofInput.value.trim() ? 'flex' : 'none';
      if (ofDebounce) clearTimeout(ofDebounce);
      ofDebounce = setTimeout(() => {
        renderOficinas();
      }, 50);
    };
    ['input', 'keyup', 'change', 'paste', 'search'].forEach(evt => {
      ofInput.addEventListener(evt, triggerSearch);
    });
  }
  if (ofClearBtn && ofInput && !ofClearBtn.dataset.searchListenerAttached) {
    ofClearBtn.dataset.searchListenerAttached = 'true';
    ofClearBtn.addEventListener('click', () => {
      ofInput.value = '';
      ofClearBtn.style.display = 'none';
      ofInput.focus();
      renderOficinas();
    });
  }
}
setupOficinaSearch();

function openNewSupervisaoForm() {
  editingSupervisaoId = null;
  isSupervisaoFormOpen = true;
  if (supervisaoForm) supervisaoForm.reset();
  const supOficinaInput = document.getElementById('supervisaoFormOficinaComboboxInput');
  const supOficinaClearBtn = document.getElementById('supervisaoFormOficinaComboboxClearBtn');
  if (supOficinaInput) supOficinaInput.value = '';
  if (supOficinaClearBtn) supOficinaClearBtn.style.display = 'none';
  if (supervisaoOficinaSelect) supervisaoOficinaSelect.value = '';
  populateSupervisaoOficinaSelect();
  populateSupervisaoStageSelect();
  populateSupervisaoAttendedSelect();
  if (supervisaoPartsPendingInput) supervisaoPartsPendingInput.value = 'Não';
  if (supervisaoPartsPendingButtons) {
    supervisaoPartsPendingButtons.querySelectorAll('.type-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.value === 'Não');
    });
  }
  if (supervisaoPartsDetailsContainer) supervisaoPartsDetailsContainer.style.display = 'none';
  const formTitleEl = document.getElementById('supervisaoFormTitle');
  if (formTitleEl) formTitleEl.textContent = 'Novo Registro de Supervisão';
  if (cancelSupervisaoEditButton) cancelSupervisaoEditButton.hidden = false;
  if (saveSupervisaoButton) saveSupervisaoButton.textContent = 'Salvar';
  updateFormDisplay();
  if (supervisaoFormCard) {
    triggerSmoothReveal(supervisaoFormCard, 'smooth-tab-enter', 520);
    if (typeof supervisaoFormCard.scrollIntoView === 'function') {
      supervisaoFormCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
}

function openReportModal(id) {
  if (typeof checkAndResetSupervisoesDaily === 'function' && checkAndResetSupervisoesDaily(supervisoes)) {
    saveSupervisoes();
  }
  const item = items.find(entry => entry.id === id) || supervisoes.find(s => s.id === id);
  if (!item) {
    alert('Registro não encontrado!');
    return;
  }
  currentReportModalId = id;

  const isInspection = items.some(entry => entry.id === id);
  const vehicleName = (item.plate || item.vehicle || 'Veículo').trim();
  const reportText = isInspection ? getSurveyText(id) : formatSingleSupervisaoText(item);

  const modalEl = document.getElementById('reportPreviewModal');
  const titleEl = document.getElementById('reportPreviewTitle');
  const badgeEl = document.getElementById('reportPreviewBadge');
  const metaEl = document.getElementById('reportPreviewMeta');
  const contentEl = document.getElementById('reportPreviewContent');

  if (titleEl) titleEl.textContent = `📋 Relatório: ${vehicleName}`;
  if (badgeEl) {
    if (isInspection) {
      badgeEl.textContent = item.type || 'Vistoria';
      badgeEl.className = 'badge-inicial';
    } else {
      badgeEl.textContent = `Supervisão: ${item.stage || 'Em andamento'}`;
      badgeEl.className = 'badge-supervisao';
    }
  }
  if (metaEl) {
    if (isInspection) {
      const dataCriacao = item.date ? formatDateString(item.date) : (item.createdAt || '—');
      const dataAtualizacao = item.updatedAt || item.createdAt || '—';
      metaEl.innerHTML = `📅 <strong>Data:</strong> ${escapeHtml(dataCriacao)} &nbsp;|&nbsp; 🕒 <strong>Última Atualização:</strong> ${escapeHtml(dataAtualizacao)}`;
    } else {
      const dataUnica = item.updatedAt || item.createdAt || (item.date ? formatDateString(item.date) : '—');
      metaEl.innerHTML = `🕒 <strong>Última Atualização:</strong> ${escapeHtml(dataUnica)}`;
    }
  }
  if (contentEl) {
    contentEl.value = reportText;
    contentEl.style.height = '260px';
  }

  toggleReportPreviewObsEditor(false);
  updateObsReportPreviewBtnLabel(item, isInspection);

  if (partsReportPreviewBtn) {
    if (!isInspection || item.type === 'Complemento') {
      partsReportPreviewBtn.style.display = 'none';
    } else {
      partsReportPreviewBtn.style.display = 'flex';
      const isMoto = item.type === 'Moto' || item.vehicleType === 'moto';
      const repVType = item.vehicleType || (isMoto ? 'moto' : vpDetectVehicleTypeFromText(item.plate || item.vehicle || ''));
      const repIcon = repVType === 'moto' ? '🏍️' : (repVType === 'caminhao' ? '🚛' : (repVType === 'picape' ? '🛻' : '🚗'));
      const repLabel = repVType === 'moto' ? 'Partes da Moto' : (repVType === 'caminhao' ? 'Partes do Caminhão' : (repVType === 'picape' ? 'Partes da Picape' : 'Partes do Veículo'));
      partsReportPreviewBtn.innerHTML = `${repIcon} ${repLabel}`;
    }
  }

  if (modalEl) {
    modalEl.style.display = 'flex';
  }
}

function getReportModalRecord(id) {
  if (!id) return null;
  const insp = items.find(entry => entry.id === id);
  if (insp) return { item: insp, isInspection: true };
  const sup = supervisoes.find(s => s.id === id);
  if (sup) return { item: sup, isInspection: false };
  return null;
}

function getReportModalObsValue(item, isInspection) {
  if (!item) return '';
  if (isInspection) {
    const d = item.details || {};
    return (d.obs || d.obsRoubo || d.obsIncendio || d.obsEnchente || (item.type === 'Complemento' ? d.conteudoLivre : '') || '').toString();
  }
  return (item.obs || '').toString();
}

function updateObsReportPreviewBtnLabel(item, isInspection) {
  if (!obsReportPreviewBtn) return;
  const obsVal = getReportModalObsValue(item, isInspection).trim();
  if (obsVal) {
    obsReportPreviewBtn.innerHTML = '📝 Editar Obs.';
    obsReportPreviewBtn.style.background = '#b45309';
  } else {
    obsReportPreviewBtn.innerHTML = '📝 Observação';
    obsReportPreviewBtn.style.background = '#d97706';
  }
}

function toggleReportPreviewObsEditor(show) {
  const editorEl = document.getElementById('reportPreviewObsEditor');
  const textareaEl = document.getElementById('reportPreviewObsTextarea');
  const previewEl = document.getElementById('reportPreviewContent');
  if (!editorEl) return;

  if (show) {
    const rec = getReportModalRecord(currentReportModalId);
    if (!rec) return;
    if (textareaEl) {
      textareaEl.value = getReportModalObsValue(rec.item, rec.isInspection);
    }
    if (previewEl) {
      previewEl.style.height = '155px';
    }
    editorEl.style.display = 'block';
    setTimeout(() => {
      if (textareaEl) {
        textareaEl.focus();
        const len = textareaEl.value.length;
        textareaEl.setSelectionRange(len, len);
        editorEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }, 40);
  } else {
    editorEl.style.display = 'none';
    if (previewEl) {
      previewEl.style.height = '260px';
    }
  }
}

function saveReportPreviewObs() {
  const rec = getReportModalRecord(currentReportModalId);
  const textareaEl = document.getElementById('reportPreviewObsTextarea');
  if (!rec || !textareaEl) return;

  const newObs = textareaEl.value.trim();
  const { item, isInspection } = rec;
  const nowStr = new Date().toLocaleString('pt-BR');
  const nowTime = Date.now();

  if (isInspection) {
    if (!item.details || typeof item.details !== 'object') {
      item.details = {};
    }
    item.details.obs = newObs;
    if ('obsIncendio' in item.details) item.details.obsIncendio = newObs;
    if ('obsRoubo' in item.details) item.details.obsRoubo = newObs;
    if ('obsEnchente' in item.details) item.details.obsEnchente = newObs;
    if (item.type === 'Complemento' && 'conteudoLivre' in item.details && !newObs) {
      item.details.conteudoLivre = '';
    }
    item.updatedAt = nowStr;
    item.updatedAtTime = nowTime;
    saveItems();
    render();
    updateLocalAndServerData();
  } else {
    item.obs = newObs;
    item.updatedAt = nowStr;
    item.updatedAtTime = nowTime;
    saveSupervisoes();
    renderSupervisaoReport();
    render();
  }

  const contentEl = document.getElementById('reportPreviewContent');
  if (contentEl) {
    contentEl.value = isInspection ? getSurveyText(currentReportModalId) : formatSingleSupervisaoText(item);
  }

  const metaEl = document.getElementById('reportPreviewMeta');
  if (metaEl) {
    if (isInspection) {
      const dataCriacao = item.date ? formatDateString(item.date) : (item.createdAt || '—');
      metaEl.innerHTML = `📅 <strong>Data:</strong> ${escapeHtml(dataCriacao)} &nbsp;|&nbsp; 🕒 <strong>Última Atualização:</strong> ${escapeHtml(nowStr)}`;
    } else {
      metaEl.innerHTML = `🕒 <strong>Última Atualização:</strong> ${escapeHtml(nowStr)}`;
    }
  }

  toggleReportPreviewObsEditor(false);
  updateObsReportPreviewBtnLabel(item, isInspection);
  if (typeof showToastNotification === 'function') {
    showToastNotification('Observação salva no relatório!', 2500);
  }
}

function closeReportPreviewModal() {
  toggleReportPreviewObsEditor(false);
  const modalEl = document.getElementById('reportPreviewModal');
  if (modalEl) {
    modalEl.style.display = 'none';
  }
  currentReportModalId = null;
}

// Listeners dos botões de ação do modal de relatório do veículo
if (partsReportPreviewBtn) {
  partsReportPreviewBtn.addEventListener('click', () => {
    if (!currentReportModalId) return;
    const targetId = currentReportModalId;
    closeReportPreviewModal();
    if (typeof window.openVehiclePartsForVistoriaId === 'function') {
      window.openVehiclePartsForVistoriaId(targetId);
    } else if (typeof window.openVehiclePartsModalForId === 'function') {
      window.openVehiclePartsModalForId(targetId);
    }
  });
}

if (obsReportPreviewBtn) {
  obsReportPreviewBtn.addEventListener('click', () => {
    if (!currentReportModalId) return;
    const editorEl = document.getElementById('reportPreviewObsEditor');
    const isCurrentlyOpen = editorEl && editorEl.style.display !== 'none';
    toggleReportPreviewObsEditor(!isCurrentlyOpen);
  });
}

const saveReportPreviewObsBtn = document.getElementById('saveReportPreviewObsBtn');
if (saveReportPreviewObsBtn) {
  saveReportPreviewObsBtn.addEventListener('click', saveReportPreviewObs);
}

const cancelReportPreviewObsBtn = document.getElementById('cancelReportPreviewObsBtn');
if (cancelReportPreviewObsBtn) {
  cancelReportPreviewObsBtn.addEventListener('click', () => {
    toggleReportPreviewObsEditor(false);
  });
}

if (photosReportPreviewBtn) {
  photosReportPreviewBtn.addEventListener('click', () => {
    if (!currentReportModalId) return;
    if (typeof openPhotoManagerForId === 'function') {
      openPhotoManagerForId(currentReportModalId);
    }
  });
}

function formatPlateInput() {
  // No-op (plate and model are combined)
}

function normalizePlate(value) {
  return value ? value.toUpperCase().trim() : '';
}

function isValidPlate(value) {
  return value && value.trim().length > 0;
}

function cancelEdit() {
  editingId = null;
  form.reset();
  if (typeof vpSelectedPartsMap !== 'undefined' && vpSelectedPartsMap) {
    vpSelectedPartsMap.clear();
  }
  currentVistoriaIdForParts = null;
  const avariasReset = document.querySelector('textarea[name="avarias"]');
  if (avariasReset) avariasReset.value = '';
  const avaliacaoReset = document.querySelector('textarea[name="avaliacao"]');
  if (avaliacaoReset) avaliacaoReset.value = '';
  const avaliacaoInput = document.getElementById('avaliacaoItemInput');
  if (avaliacaoInput) avaliacaoInput.value = '';
  selectedType = '';
  if (providerSelect) providerSelect.value = '';
  if (typeInput) typeInput.value = '';
  updateTypeButtonsHighlight();
  updateInsurerButtonsHighlight();
  updateFormState();
  updateFormDisplay();
  renderDynamicSurveyFields();
}

function cancelInsurerEdit() {
  editingInsurerId = null;
  insurerForm.reset();
  cancelInsurerEditButton.hidden = true;
}

let selectedHomeSummaryCompanyId = 'Todas';

function selectHomeSummaryCompany(compKey) {
  selectedHomeSummaryCompanyId = compKey;
  updateHomeSummary();
}
window.selectHomeSummaryCompany = selectHomeSummaryCompany;

function updateHomeSummary() {
  const summaryGridEl = document.getElementById('homeSummaryGrid');
  const tabsContainerEl = document.getElementById('homeSummaryCompanyTabs');
  if (!summaryGridEl) return;

  const allStatsItems = items.filter(item => item.clearedFromWeek !== true);

  // Render company filter pills inside homeSummaryCompanyTabs
  if (tabsContainerEl) {
    const totalAll = allStatsItems.length;
    let tabsHtml = `
      <button type="button" onclick="selectHomeSummaryCompany('Todas')" style="padding: 6px 14px; border-radius: 999px; font-weight: 700; font-size: 0.80rem; cursor: pointer; border: 1.5px solid ${selectedHomeSummaryCompanyId === 'Todas' ? '#2563eb' : '#cbd5e1'}; background: ${selectedHomeSummaryCompanyId === 'Todas' ? '#2563eb' : '#ffffff'}; color: ${selectedHomeSummaryCompanyId === 'Todas' ? '#ffffff' : '#334155'}; transition: all 0.2s;">
        🏢 Todas (${totalAll})
      </button>
    `;

    companies.forEach(c => {
      const cItems = allStatsItems.filter(i => (i.companyId || 'empresa-1') === c.id);
      const isAct = selectedHomeSummaryCompanyId === c.id;
      const cColor = c.color || '#2563eb';
      tabsHtml += `
        <button type="button" onclick="selectHomeSummaryCompany('${c.id}')" style="padding: 6px 14px; border-radius: 999px; font-weight: 700; font-size: 0.80rem; cursor: pointer; border: 1.5px solid ${isAct ? cColor : '#cbd5e1'}; background: ${isAct ? cColor : '#ffffff'}; color: ${isAct ? '#ffffff' : '#334155'}; transition: all 0.2s;">
          🏢 ${escapeHtml(c.name)} (${cItems.length})
        </button>
      `;
    });
    tabsContainerEl.innerHTML = tabsHtml;
  }

  // Filter items for the selected company or all
  const statsItems = (selectedHomeSummaryCompanyId === 'Todas')
    ? allStatsItems
    : allStatsItems.filter(item => (item.companyId || 'empresa-1') === selectedHomeSummaryCompanyId);

  // Vistorias com valor vs Vistorias Extras (sem valor, valor <= 0 ou tipos sem custo)
  const vistoriasComValor = statsItems.filter(item => getEffectiveVistoriaValue(item) > 0);
  const vistoriasExtras = statsItems.filter(item => getEffectiveVistoriaValue(item) <= 0);

  const countComValor = vistoriasComValor.length;
  const countExtras = vistoriasExtras.length;
  const totalValue = statsItems.reduce((sum, item) => sum + getEffectiveVistoriaValue(item), 0);
  const uniqueDays = new Set(statsItems.map((item) => item.day)).size;
  const lastRecord = statsItems.length ? (statsItems[0].date ? formatDateString(statsItems[0].date) : (statsItems[0].createdAt || '—')) : '—';

  // Per-company breakdown cards displayed below the summary grid
  let perCompanyCardsHtml = '';
  if (companies.length > 0) {
    perCompanyCardsHtml = `
      <div style="grid-column: 1 / -1; margin-top: 14px; text-align: left; width: 100%;">
        <div style="font-size: 0.82rem; font-weight: 800; color: #475569; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px;">
          Separado por Empresa Cadastrada:
        </div>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px; width: 100%;">
          ${companies.map(c => {
            const cItems = allStatsItems.filter(i => (i.companyId || 'empresa-1') === c.id);
            const cComValor = cItems.filter(i => getEffectiveVistoriaValue(i) > 0).length;
            const cExtras = cItems.filter(i => getEffectiveVistoriaValue(i) <= 0).length;
            const cTotal = cItems.reduce((sum, i) => sum + getEffectiveVistoriaValue(i), 0);
            const isSelected = selectedHomeSummaryCompanyId === c.id;
            const cColor = c.color || '#2563eb';
            return `
              <div onclick="selectHomeSummaryCompany('${c.id}')" style="background: ${isSelected ? '#eff6ff' : '#ffffff'}; border: 1.5px solid ${isSelected ? '#3b82f6' : '#cbd5e1'}; border-radius: 12px; padding: 11px 13px; cursor: pointer; transition: all 0.2s; box-shadow: 0 1px 3px rgba(0,0,0,0.04);">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                  <strong style="color: ${cColor}; font-size: 0.95rem;">🏢 ${escapeHtml(c.name)}</strong>
                  <span style="font-size: 0.72rem; font-weight: 800; background: ${cColor}18; color: ${cColor}; padding: 2px 7px; border-radius: 999px;">
                    ${cItems.length} vistorias
                  </span>
                </div>
                <div style="font-size: 0.75rem; color: #64748b; margin-bottom: 4px;">
                  Com valor: <strong>${cComValor}</strong> | Extras: <strong>${cExtras}</strong>
                </div>
                <div style="font-size: 0.92rem; font-weight: 800; color: #059669;">
                  R$ ${cTotal.toFixed(2).replace('.', ',')}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  summaryGridEl.innerHTML = `
    <!-- LINHA 1 (3 CARDS) -->
    <article class="summary-item summary-item-top" style="grid-column: span 2; background: #eff6ff; border: 1px solid #bfdbfe; padding: 10px 4px; border-radius: 12px; text-align: center;">
      <strong style="font-size: 1.25rem; color: #1e40af; display: block; font-weight: 800;">${countComValor}</strong>
      <span style="font-size: 0.70rem; color: #2563eb; font-weight: 700; text-transform: uppercase; letter-spacing: 0.3px;">Vistorias</span>
    </article>

    <article class="summary-item summary-item-top" style="grid-column: span 2; background: #fff7ed; border: 1px solid #fed7aa; padding: 10px 4px; border-radius: 12px; text-align: center;">
      <strong style="font-size: 1.25rem; color: #c2410c; display: block; font-weight: 800;">${countExtras}</strong>
      <span style="font-size: 0.70rem; color: #ea580c; font-weight: 700; text-transform: uppercase; letter-spacing: 0.3px;">Vistorias Extras</span>
    </article>

    <article class="summary-item summary-item-top" style="grid-column: span 2; background: #ecfdf5; border: 1px solid #a7f3d0; padding: 10px 4px; border-radius: 12px; text-align: center;">
      <strong style="font-size: 1.10rem; color: #065f46; display: block; font-weight: 800;">R$ ${totalValue.toFixed(2).replace('.', ',')}</strong>
      <span style="font-size: 0.70rem; color: #059669; font-weight: 700; text-transform: uppercase; letter-spacing: 0.3px;">Valor Total</span>
    </article>

    <!-- LINHA 2 (2 CARDS DO MESMO TAMANHO) -->
    <article class="summary-item summary-item-bottom" style="grid-column: span 3; background: #fefce8; border: 1px solid #fef08a; padding: 10px 6px; border-radius: 12px; text-align: center;">
      <strong style="font-size: 1.20rem; color: #854d0e; display: block; font-weight: 800;">${uniqueDays}</strong>
      <span style="font-size: 0.72rem; color: #ca8a04; font-weight: 700; text-transform: uppercase; letter-spacing: 0.3px;">Dias Preenchidos</span>
    </article>

    <article class="summary-item summary-item-bottom" style="grid-column: span 3; background: #f3e8ff; border: 1px solid #e9d5ff; padding: 10px 6px; border-radius: 12px; text-align: center;">
      <strong style="font-size: 0.95rem; color: #6b21a8; display: block; word-break: break-word; font-weight: 800;">${lastRecord}</strong>
      <span style="font-size: 0.72rem; color: #9333ea; font-weight: 700; text-transform: uppercase; letter-spacing: 0.3px;">Último Registro</span>
    </article>

    ${perCompanyCardsHtml}
  `;
}

function showWelcomeScreen() {
  const welcomeScreenEl = document.getElementById('welcomeScreen');
  const homeSummaryCardEl = document.getElementById('homeSummaryCard');
  const appHeaderEl = document.getElementById('appHeader');
  const appContentEl = document.getElementById('appContent');

  if (welcomeScreenEl) {
    welcomeScreenEl.hidden = false;
    welcomeScreenEl.style.display = 'block';
  }
  if (homeSummaryCardEl) {
    homeSummaryCardEl.hidden = false;
    homeSummaryCardEl.style.display = 'block';
  }
  if (appHeaderEl) appHeaderEl.style.display = 'flex';
  if (appContentEl) {
    appContentEl.hidden = true;
    appContentEl.style.display = 'none';
  }
  updateHomeSummary();
  if (welcomeScreenEl) triggerSmoothReveal(welcomeScreenEl, 'smooth-tab-enter', 520);
  if (homeSummaryCardEl) triggerSmoothReveal(homeSummaryCardEl, 'smooth-subpanel-enter', 420);
}

function getAutomaticDayOfWeek() {
  const dayIndex = new Date().getDay();
  const map = {
    1: 'Segunda',
    2: 'Terça',
    3: 'Quarta',
    4: 'Quinta',
    5: 'Sexta'
  };
  return map[dayIndex] || 'Segunda';
}

function handleMenuButtonClick(targetDay) {
  try {
    const welcomeScreenEl = document.getElementById('welcomeScreen');
    const homeSummaryCardEl = document.getElementById('homeSummaryCard');
    const appHeaderEl = document.getElementById('appHeader');
    const appContentEl = document.getElementById('appContent');
    const wasInContent = Boolean(appContentEl && appContentEl.style.display !== 'none' && !appContentEl.hidden);

    if (!wasInContent) {
      appNavStack = [];
    } else if (targetDay !== selectedDay) {
      pushAppNavSnapshot();
    }

    if (typeof window._vistoriasEnsureWebHistory === 'function') {
      window._vistoriasEnsureWebHistory();
    }

    if (targetDay === 'Vistorias') {
      selectedDay = getAutomaticDayOfWeek() || 'Segunda';
      selectedOficinaForTodasVistorias = null;
      showOficinasInTodasVistorias = false;
      selectedTodasVistoriasFilter = 'Vistorias';
      selectedTodasVistoriasDateFilter = 'Todas';
      todasVistoriasOficinaSearchQuery = '';
      selectedVistoriaOficina = 'Todas';
      if (typeof searchInput !== 'undefined' && searchInput) {
        searchInput.value = '';
        if (typeof clearSearchButton !== 'undefined' && clearSearchButton) clearSearchButton.hidden = true;
      }
    } else {
      selectedDay = targetDay;
      if (targetDay === 'Todas as vistorias' && typeof searchInput !== 'undefined' && searchInput) {
        searchInput.value = '';
        if (typeof clearSearchButton !== 'undefined' && clearSearchButton) clearSearchButton.hidden = true;
      }
      if (targetDay === 'Supervisão') {
        isSupervisaoFormOpen = false;
        editingSupervisaoId = null;
        const supPlateInputEl = document.getElementById('supervisaoPlateSearchInput');
        const supPlateClearEl = document.getElementById('supervisaoPlateSearchClearBtn');
        if (supPlateInputEl) supPlateInputEl.value = '';
        if (supPlateClearEl) supPlateClearEl.style.display = 'none';
      }
    }
    
    if (['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta'].includes(selectedDay)) {
      editingId = null;
      selectedType = '';
      if (form) form.reset();
      if (typeof vpSelectedPartsMap !== 'undefined' && vpSelectedPartsMap) {
        vpSelectedPartsMap.clear();
      }
      currentVistoriaIdForParts = null;
      if (providerSelect) providerSelect.value = '';
      updateInsurerButtonsHighlight();
      updateFormState();
      const typeTabsEl = document.getElementById('vistoriaTypeTabs');
      if (typeTabsEl) {
        typeTabsEl.querySelectorAll('.tab-btn').forEach((b) => {
          b.classList.remove('active');
        });
      }
      const typeInputEl = document.getElementById('typeInput');
      if (typeInputEl) typeInputEl.value = '';
      renderVistoriaTypeTabs();
      setupVistoriaTabsDragAndDrop();
      syncSurveyValueFieldVisibility('');
      updateVistoriaFormTitle();
    }
    
    if (welcomeScreenEl) {
      welcomeScreenEl.hidden = true;
      welcomeScreenEl.style.display = 'none';
    }
    if (homeSummaryCardEl) {
      homeSummaryCardEl.hidden = true;
      homeSummaryCardEl.style.display = 'none';
    }
    if (appHeaderEl) appHeaderEl.style.display = 'none';
    if (appContentEl) {
      appContentEl.hidden = false;
      appContentEl.style.display = 'block';
    }

    updateDayTabs();
    render();
    if (selectedDay === 'Supervisão') {
      populateSupervisaoOficinaSelect();
      populateSupervisaoOficinaFilter();
      populateSupervisaoStageSelect();
      setupSupervisaoPlateSearch();
      renderSupervisaoReport();
    } else if (selectedDay === 'Seguradoras') {
      renderInsurers();
    } else if (selectedDay === 'Oficinas') {
      const ofSearchEl = document.getElementById('oficinaSearchInput');
      const ofClearEl = document.getElementById('oficinaSearchClearBtn');
      if (ofSearchEl) ofSearchEl.value = '';
      if (ofClearEl) ofClearEl.style.display = 'none';
      setupOficinaSearch();
      renderOficinas();
    } else if (selectedDay === 'Valor KM') {
      if (typeof initValorKmSection === 'function') {
        initValorKmSection();
      }
    }

    updatePageTitleHeader();
    if (appContentEl) triggerSmoothReveal(appContentEl, 'smooth-tab-enter', 520);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (err) {
    console.error('Erro ao abrir seção:', err);
  }
}

window.openMenuSection = function(targetDay) {
  handleMenuButtonClick(targetDay);
};

window.backToHomeMenu = function() {
  appNavStack = [];
  selectedOficinaForTodasVistorias = null;
  showOficinasInTodasVistorias = false;
  selectedTodasVistoriasFilter = 'Vistorias';
  selectedTodasVistoriasDateFilter = 'Todas';
  todasVistoriasOficinaSearchQuery = '';
  selectedVistoriaOficina = 'Todas';
  selectedDay = getAutomaticDayOfWeek() || 'Segunda';
  editingId = null;
  editingSupervisaoId = null;
  isSupervisaoFormOpen = false;
  selectedType = '';
  if (typeof typeInput !== 'undefined' && typeInput) typeInput.value = '';
  updateTypeButtonsHighlight();
  if (typeof searchInput !== 'undefined' && searchInput) {
    searchInput.value = '';
    if (typeof clearSearchButton !== 'undefined' && clearSearchButton) clearSearchButton.hidden = true;
  }
  const supPlateInputEl = document.getElementById('supervisaoPlateSearchInput');
  const supPlateClearEl = document.getElementById('supervisaoPlateSearchClearBtn');
  if (supPlateInputEl) supPlateInputEl.value = '';
  if (supPlateClearEl) supPlateClearEl.style.display = 'none';
  const ofSearchInputEl = document.getElementById('oficinaSearchInput');
  const ofSearchClearEl = document.getElementById('oficinaSearchClearBtn');
  if (ofSearchInputEl) ofSearchInputEl.value = '';
  if (ofSearchClearEl) ofSearchClearEl.style.display = 'none';

  if (typeof closeAllCompactSuggestions === 'function') {
    closeAllCompactSuggestions();
  }

  showWelcomeScreen();
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.homeClearWeek = function() {
  const verification = window.prompt(
    '⚠️ CONFIRMAÇÃO:\n\n' +
    'Deseja limpar os registros da semana atual? Eles continuarão no relatório de "Todas as Vistorias".\n\n' +
    'Para confirmar, digite a palavra LIMPAR abaixo:'
  );
  if (verification && verification.trim().toUpperCase() === 'LIMPAR') {
    clearCurrentWeekRecords();
  }
};


function attachMenuListeners() {
  if (backToMenuButton) {
    backToMenuButton.addEventListener('click', (e) => {
      e.preventDefault();
      backToHomeMenu();
    });
  }
}

function setupNetworkStatusMonitor() {
  const showBanner = (isOnline) => {
    let banner = document.getElementById('networkStatusFloatingBanner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'networkStatusFloatingBanner';
      banner.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:999999;padding:10px 18px;border-radius:24px;font-size:0.88rem;font-weight:700;box-shadow:0 4px 16px rgba(0,0,0,0.3);transition:all 0.4s ease;display:flex;align-items:center;gap:8px;pointer-events:none;max-width:90%;text-align:center;';
      document.body.appendChild(banner);
    }

    if (isOnline) {
      banner.style.opacity = '1';
      banner.style.background = '#059669';
      banner.style.color = '#ffffff';
      banner.innerHTML = '🟢 Conexão restabelecida • Sistema online';
      setTimeout(() => {
        if (banner) banner.style.opacity = '0';
      }, 3500);
      if (typeof vpSyncCatalogWithCloud === 'function') vpSyncCatalogWithCloud(false);
      if (typeof checkForSystemUpdates === 'function') checkForSystemUpdates(false);
    } else {
      banner.style.opacity = '1';
      banner.style.background = '#d97706';
      banner.style.color = '#ffffff';
      banner.innerHTML = '📡 Modo Offline • Tudo continua sendo salvo no aparelho';
    }
  };

  window.addEventListener('online', () => showBanner(true));
  window.addEventListener('offline', () => showBanner(false));

  if (!navigator.onLine) {
    setTimeout(() => showBanner(false), 500);
  }
}

function initializeApp() {
  if (appInitialized) return;
  appInitialized = true;

  try {
    ensureAuthentication();
    registerServiceWorker();
    setupNetworkStatusMonitor();
    renderVistoriaTypeTabs();
    setupVistoriaTabsDragAndDrop();
    updateFormState();
    populateProviderSelect();
    render();
    renderInsurers();
    renderOficinas();
    renderCompanyButtons();
    checkForSystemUpdates(false);
  } catch (error) {
    console.error('Erro ao iniciar o app:', error);
  }
}

function initAppWithDOM() {
  initializeApp();
  showWelcomeScreen();
  attachMenuListeners();
  attachGlobalEventListeners();
  setupSupervisaoPlateSearch();
  setupOficinaSearch();
}

if (window.AndroidInterface || window.location.protocol === 'file:') {
  localStorage.setItem('authenticated', 'true');
}

if (localStorage.getItem('authenticated') !== 'true') {
  window.location.href = 'index.html';
} else {
  registerServiceWorker();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAppWithDOM);
  } else {
    initAppWithDOM();
  }
}

function saveItem(event) {
  event.preventDefault();

  const date = getTodayDateValue();
  const day = getSelectedSaveDay();
  const plate = normalizePlate(plateInput.value.trim());
  const providerId = providerSelect.value;
  const selectedInsurer = insurers.find((insurer) => insurer.id === providerId);
  const provider = selectedInsurer ? selectedInsurer.name : '';
  const type = typeInput ? typeInput.value : 'Inicial';
  const value = isNoCostVistoriaType(type) ? 0 : (selectedInsurer ? selectedInsurer.price : parseFloat(valueInput.value) || 0);

  // Read oficina
  const oficinaSelect = document.getElementById('itemOficinaSelect');
  const oficinaId = oficinaSelect ? oficinaSelect.value : '';
  const selectedOficina = oficinas.find(o => o.id === oficinaId);
  const oficinaName = selectedOficina ? selectedOficina.name : '';

  if (!date || !day || !plate || !providerId || !oficinaId) {
    alert('Por favor, preencha todos os campos obrigatórios, incluindo a oficina.');
    return;
  }
  if (!isValidPlate(plate)) return;

  // Gather details dynamically
  const details = {};
  if (dynamicFieldsContainer) {
    const inputs = dynamicFieldsContainer.querySelectorAll('input, select, textarea');
    inputs.forEach((input) => {
      if (input.name && input.name !== 'oficinaId') {
        details[input.name] = input.value;
      }
    });
  }

  const detectedVehicleType = type === 'Moto' ? 'moto' : (typeof vpDetectedVehicleType !== 'undefined' && vpDetectedVehicleType ? vpDetectedVehicleType : 'carro');

  const activeCompany = companies.find((c) => c.id === activeCompanyId) || { id: activeCompanyId, name: 'Empresa Principal' };
  const companyId = activeCompany.id;
  const companyName = activeCompany.name;

  if (editingId) {
    const existing = items.find((i) => i.id === editingId);
    const mergedDetails = { ...(existing?.details || {}), ...details };
    items = items.map((item) => item.id === editingId ? { 
      ...item, date, day, plate, provider, value, providerId, type, vehicleType: (type === 'Moto' ? 'moto' : (item.vehicleType || detectedVehicleType)), oficinaId, oficinaName, details: mergedDetails,
      trocas: 'trocas' in details ? details.trocas : item.trocas,
      reparos: 'reparos' in details ? details.reparos : item.reparos,
      companyId: item.companyId || companyId,
      companyName: item.companyName || companyName,
      updatedAt: new Date().toLocaleString('pt-BR'),
      updatedAtTime: Date.now()
    } : item);
    lastSavedVistoriaId = editingId;
  } else {
    const newItemId = Date.now().toString();
    const newItem = {
      id: newItemId,
      date,
      day,
      plate,
      provider,
      providerId,
      value,
      type,
      vehicleType: detectedVehicleType,
      oficinaId,
      oficinaName,
      companyId,
      companyName,
      details,
      createdAt: new Date().toLocaleString('pt-BR'),
      updatedAt: new Date().toLocaleString('pt-BR'),
      updatedAtTime: Date.now()
    };
    items.unshift(newItem);
    lastSavedVistoriaId = newItemId;
  }

  saveItems();
  if (typeof vpScanAndHarvestPartsFromAllVistorias === 'function') {
    vpScanAndHarvestPartsFromAllVistorias(true);
  }
  form.reset();
  if (typeof vpSelectedPartsMap !== 'undefined' && vpSelectedPartsMap) {
    vpSelectedPartsMap.clear();
  }
  currentVistoriaIdForParts = null;
  const avariasReset = document.querySelector('textarea[name="avarias"]');
  if (avariasReset) avariasReset.value = '';
  const avaliacaoReset = document.querySelector('textarea[name="avaliacao"]');
  if (avaliacaoReset) avaliacaoReset.value = '';
  const avaliacaoInput = document.getElementById('avaliacaoItemInput');
  if (avaliacaoInput) avaliacaoInput.value = '';
  const trocasReset = document.querySelector('textarea[name="trocas"]');
  if (trocasReset) trocasReset.value = '';
  const reparosReset = document.querySelector('textarea[name="reparos"]');
  if (reparosReset) reparosReset.value = '';
  const obsReset = document.querySelector('textarea[name="obs"]');
  if (obsReset) obsReset.value = '';
  selectedType = '';
  if (providerSelect) providerSelect.value = '';
  if (typeInput) typeInput.value = '';
  updateTypeButtonsHighlight();
  updateInsurerButtonsHighlight();
  editingId = null;

  // Limpa filtro de busca para que o item recém-salvo apareça normalmente
  if (typeof searchInput !== 'undefined' && searchInput) {
    searchInput.value = '';
    if (typeof clearSearchButton !== 'undefined' && clearSearchButton) clearSearchButton.hidden = true;
  }
  selectedVistoriaOficina = 'Todas';

  updateFormState();
  updateFormDisplay();
  renderDynamicSurveyFields();
  render();
  updateLocalAndServerData();
  if (typeof window.scrollTo === 'function') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function saveInsurer(event) {
  event.preventDefault();

  const name = insurerNameInput.value.trim();
  // accept comma as decimal separator; default to 0 when empty
  const raw = (insurerValueInput.value || '').toString().trim();
  const normalized = raw === '' ? '0' : raw.replace(',', '.');
  const price = parseFloat(normalized);
  if (!name) return;
  if (!Number.isFinite(price) || price < 0) return;

  if (editingInsurerId) {
    insurers = insurers.map((insurer) => insurer.id === editingInsurerId ? { ...insurer, name, price } : insurer);
  } else {
    insurers.push({
      id: Date.now().toString(),
      name,
      price
    });
  }

  saveInsurers();
  insurerForm.reset();
  editingInsurerId = null;
  cancelInsurerEditButton.hidden = true;
  renderInsurers();
  populateProviderSelect();
  // keep user on Seguradoras tab after saving
  selectedDay = 'Seguradoras';
  updateDayTabs();
  if (insurerForm) insurerForm.hidden = false;
  if (insurerCard) insurerCard.hidden = false;
  if (formCard) formCard.hidden = true;
  if (recordsCard) recordsCard.hidden = true;
  if (reportCard) reportCard.hidden = true;
  render();
  updateLocalAndServerData();
}

function render() {
  if (typeof checkAndResetSupervisoesDaily === 'function' && checkAndResetSupervisoesDaily(supervisoes)) {
    saveSupervisoes();
  }
  const query = searchInput.value.toLowerCase();
  const isTodasVistorias = selectedDay === 'Todas as vistorias';

  if (summaryGrid) {
    // Show summaryGrid only on "Mês vigente" (which is now replaced, but keep compatibility or hide it)
    summaryGrid.style.display = 'none';
  }

  if (isTodasVistorias) {
    const searchActionsEl = recordsCard ? recordsCard.querySelector('.search-actions') : null;
    if (searchActionsEl) {
      searchActionsEl.style.display = (showOficinasInTodasVistorias && !query.trim()) ? 'none' : 'flex';
    }
    clearSearchButton.hidden = !query;
    installButton.hidden = !deferredPrompt;

    if (reportCard) reportCard.hidden = true;
    if (formCard) formCard.hidden = true;
    if (recordsCard) recordsCard.hidden = false;

    const allDates = getAllAvailableDates();
    const totalAllRecords = items.length + supervisoes.length;

    function attachCardActionListeners() {
      itemList.querySelectorAll('[data-action]').forEach((button) => {
        button.addEventListener('click', () => handleAction(button.dataset.action, button.dataset.id));
      });
      itemList.querySelectorAll('[data-super-action]').forEach((button) => {
        button.addEventListener('click', () => handleSupervisaoAction(button.dataset.superAction, button.dataset.id));
      });
      const toggleVistoriasBtn = itemList.querySelector('#toggleFilterVistorias');
      const toggleSupervisoesBtn = itemList.querySelector('#toggleFilterSupervisoes');
      if (toggleVistoriasBtn) {
        toggleVistoriasBtn.addEventListener('click', () => {
          selectedTodasVistoriasFilter = 'Vistorias';
          render();
          triggerSmoothReveal(itemList, 'smooth-subpanel-enter', 420);
        });
      }
      if (toggleSupervisoesBtn) {
        toggleSupervisoesBtn.addEventListener('click', () => {
          selectedTodasVistoriasFilter = 'Supervisões';
          render();
          triggerSmoothReveal(itemList, 'smooth-subpanel-enter', 420);
        });
      }
    }

    // =========================================================================
    // CASO 1: BUSCA GLOBAL POR DIGITAÇÃO (Placa, Oficina, Seguradora, Dia, etc.)
    // =========================================================================
    if (query.trim()) {
      const filteredVistorias = items.filter(item => {
        const dStr = item.date ? formatDateString(item.date) : '';
        const ofSearch = getRecordOficinaSearchText(item);
        return matchesUnifiedQuery(
          query,
          [item.date, dStr, item.day, item.plate, item.provider, item.type, ofSearch, JSON.stringify(item.details || {})],
          [item.plate]
        );
      });

      const filteredSupervisoes = supervisoes.filter(s => {
        const dStr = s.date ? formatDateString(s.date) : '';
        const ofSearch = getRecordOficinaSearchText(s);
        return matchesUnifiedQuery(
          query,
          [s.date, dStr, s.day, s.vehicle, s.plate, s.attended, s.stage, ofSearch, s.parts, s.other],
          [s.plate, s.vehicle]
        );
      });

      // Alterna automaticamente para a aba com resultados se a aba atual estiver vazia
      if (filteredVistorias.length === 0 && filteredSupervisoes.length > 0 && selectedTodasVistoriasFilter === 'Vistorias') {
        selectedTodasVistoriasFilter = 'Supervisões';
      } else if (filteredSupervisoes.length === 0 && filteredVistorias.length > 0 && selectedTodasVistoriasFilter === 'Supervisões') {
        selectedTodasVistoriasFilter = 'Vistorias';
      }

      let listToDisplay = [];
      if (selectedTodasVistoriasFilter === 'Vistorias') {
        listToDisplay = filteredVistorias.map(i => ({ ...i, isSupervisao: false }));
        listToDisplay.sort((a, b) => b.id.localeCompare(a.id));
      } else {
        listToDisplay = filteredSupervisoes.map(s => ({ ...s, isSupervisao: true }));
        listToDisplay.sort((a, b) => {
          const timeA = a.updatedAtTime || Number(a.id) || 0;
          const timeB = b.updatedAtTime || Number(b.id) || 0;
          return timeB - timeA;
        });
      }

      const headerHtml = `
        <li style="list-style: none; grid-column: 1 / -1; display: flex; flex-direction: column; gap: 10px; margin-bottom: 12px; width: 100%; box-sizing: border-box;">
          <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; background: #eff6ff; border-radius: 12px; border: 1px solid #bfdbfe; flex-wrap: wrap; gap: 8px;">
            <div>
              <strong style="color: #1e40af; font-size: 0.92rem;">🔍 Resultados para: "${escapeHtml(query)}"</strong>
              <div style="font-size: 0.75rem; color: #3b82f6; font-weight: 600;">${filteredVistorias.length + filteredSupervisoes.length} registro(s) encontrado(s)</div>
            </div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <button onclick="openMenuSection('Vistorias')" type="button" style="font-size: 0.76rem; padding: 6px 12px; font-weight: 800; background: #2563eb; color: #ffffff; border: none; border-radius: 999px; cursor: pointer; display: flex; align-items: center; gap: 4px;">
                ➕ Nova Vistoria
              </button>
              <button id="clearGlobalSearchBtn" class="ghost-btn" style="font-size: 0.76rem; padding: 6px 12px; width: auto; font-weight: 700; background: #ffffff; color: #1e40af; border: 1px solid #bfdbfe; border-radius: 999px; cursor: pointer;">
                ✕ Limpar
              </button>
            </div>
          </div>
          <div class="tabs" style="display: flex; gap: 8px; width: 100%;">
            <button class="tab-btn ${selectedTodasVistoriasFilter === 'Vistorias' ? 'active' : ''}" type="button" id="toggleFilterVistorias" style="flex: 1; text-align: center; font-weight: 700; border-radius: 12px; padding: 12px 14px;">
              📋 Vistorias (${filteredVistorias.length})
            </button>
            <button class="tab-btn ${selectedTodasVistoriasFilter === 'Supervisões' ? 'active' : ''}" type="button" id="toggleFilterSupervisoes" style="flex: 1; text-align: center; font-weight: 700; border-radius: 12px; padding: 12px 14px;">
              🔍 Supervisões (${filteredSupervisoes.length})
            </button>
          </div>
        </li>
      `;

      const itemsHtml = listToDisplay.map(renderVistoriaOrSupervisaoCard).join('');
      itemList.innerHTML = headerHtml + (listToDisplay.length ? itemsHtml : `<li class="empty">Nenhum registro de ${selectedTodasVistoriasFilter.toLowerCase()} encontrado para "${escapeHtml(query)}".</li>`);

      const clearBtn = itemList.querySelector('#clearGlobalSearchBtn');
      if (clearBtn) {
        clearBtn.addEventListener('click', () => {
          searchInput.value = '';
          render();
          searchInput.focus();
        });
      }
      attachCardActionListeners();
      return;
    }

    // =========================================================================
    // CASO 2: VISUALIZANDO UMA OFICINA ESPECÍFICA
    // =========================================================================
    if (selectedOficinaForTodasVistorias !== null) {
      const o = oficinas.find(oficina => oficina.id === selectedOficinaForTodasVistorias) || { name: 'Sem oficina' };

      const filteredVistorias = items.filter(item => {
        if (item.oficinaId !== selectedOficinaForTodasVistorias) return false;
        if (selectedTodasVistoriasDateFilter !== 'Todas' && item.date !== selectedTodasVistoriasDateFilter) return false;
        return true;
      });
      const filteredSupervisoes = supervisoes.filter(s => {
        if (s.oficinaId !== selectedOficinaForTodasVistorias) return false;
        if (selectedTodasVistoriasDateFilter !== 'Todas' && s.date !== selectedTodasVistoriasDateFilter) return false;
        return true;
      });
      
      let listToDisplay = [];
      if (selectedTodasVistoriasFilter === 'Vistorias') {
        listToDisplay = filteredVistorias.map(i => ({ ...i, isSupervisao: false }));
        listToDisplay.sort((a, b) => b.id.localeCompare(a.id));
      } else {
        listToDisplay = filteredSupervisoes.map(s => ({ ...s, isSupervisao: true }));
        listToDisplay.sort((a, b) => {
          const timeA = a.updatedAtTime || Number(a.id) || 0;
          const timeB = b.updatedAtTime || Number(b.id) || 0;
          return timeB - timeA;
        });
      }
      
      const headerHtml = `
        <li style="list-style: none; grid-column: 1 / -1; display: flex; flex-direction: column; gap: 10px; margin-bottom: 12px; width: 100%; box-sizing: border-box;">
          <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; background: #f0fdf4; border-radius: 12px; border: 1px solid #bbf7d0; flex-wrap: wrap; gap: 8px;">
            <strong style="color: #15803d; font-size: 0.95rem;">🏢 Oficina: ${escapeHtml(o.name)}</strong>
            <div style="display: flex; align-items: center; gap: 8px;">
              <button onclick="openMenuSection('Vistorias')" type="button" style="font-size: 0.76rem; padding: 6px 12px; font-weight: 800; background: #2563eb; color: #ffffff; border: none; border-radius: 999px; cursor: pointer; display: flex; align-items: center; gap: 4px;">
                ➕ Nova Vistoria
              </button>
              <button id="backToOficinasList" class="ghost-btn" style="font-size: 0.76rem; padding: 6px 12px; width: auto; font-weight: 700; background: #e8f5e9; color: #2e7d32; border: 1px solid #a5d6a7; border-radius: 999px; cursor: pointer;">
                ← Voltar às Oficinas
              </button>
            </div>
          </div>
          <div class="tabs" style="display: flex; gap: 8px; width: 100%;">
            <button class="tab-btn ${selectedTodasVistoriasFilter === 'Vistorias' ? 'active' : ''}" type="button" id="toggleFilterVistorias" style="flex: 1; text-align: center; font-weight: 700; border-radius: 12px; padding: 12px 14px;">
              📋 Vistorias (${filteredVistorias.length})
            </button>
            <button class="tab-btn ${selectedTodasVistoriasFilter === 'Supervisões' ? 'active' : ''}" type="button" id="toggleFilterSupervisoes" style="flex: 1; text-align: center; font-weight: 700; border-radius: 12px; padding: 12px 14px;">
              🔍 Supervisões (${filteredSupervisoes.length})
            </button>
          </div>
        </li>
      `;

      const itemsHtml = listToDisplay.map(renderVistoriaOrSupervisaoCard).join('');
      itemList.innerHTML = headerHtml + (listToDisplay.length ? itemsHtml : `<li class="empty">Nenhum registro de ${selectedTodasVistoriasFilter.toLowerCase()} encontrado para esta oficina.</li>`);
      
      const backBtn = itemList.querySelector('#backToOficinasList');
      if (backBtn) {
        backBtn.addEventListener('click', () => {
          if (appNavStack.length > 0 && appNavStack[appNavStack.length - 1].oficina === null) {
            appNavStack.pop();
          }
          selectedOficinaForTodasVistorias = null;
          showOficinasInTodasVistorias = true;
          render();
        });
      }
      attachCardActionListeners();
      return;
    }

    // =========================================================================
    // CASO 3: EXIBIR LISTA DE OFICINAS (Quando showOficinasInTodasVistorias === true)
    // =========================================================================
    if (showOficinasInTodasVistorias) {
      const ofQuery = normalizeSearchText(todasVistoriasOficinaSearchQuery || '');
      const filteredOficinas = ofQuery ? oficinas.filter(o => normalizeSearchText(o.name).includes(ofQuery)) : oficinas;

      itemList.innerHTML = `
        <li style="list-style: none; grid-column: 1 / -1; display: flex; flex-direction: column; gap: 10px; margin-bottom: 12px; width: 100%; box-sizing: border-box;">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; width: 100%; flex-wrap: wrap;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <h3 style="margin: 0; color: #1e40af; font-size: 1rem; font-weight: 700;">🏢 Lista de Oficinas</h3>
              <span style="font-size: 0.75rem; font-weight: 700; background: #eff6ff; color: #2563eb; padding: 2px 8px; border-radius: 6px; border: 1px solid #bfdbfe;">${filteredOficinas.length} oficinas</span>
            </div>
            <div style="display: flex; align-items: center; gap: 6px;">
              <button id="btnOcultarOficinas" class="ghost-btn" style="font-size: 0.78rem; padding: 6px 12px; width: auto; font-weight: 700; background: #eff6ff; color: #1e40af; border: 1.5px solid #93c5fd; border-radius: 8px; cursor: pointer;">
                ✕ Ocultar Oficinas
              </button>
              <button id="tabClearAllButton" class="ghost-btn" style="font-size: 0.76rem; padding: 6px 12px; width: auto; font-weight: 700; background: #fee2e2; color: #b91c1c; border: 1px solid #fca5a5; border-radius: 999px; cursor: pointer;">
                🧹 Limpar Tudo
              </button>
            </div>
          </div>

          <!-- Campo de Busca por Digitação para Oficinas -->
          <div style="position: relative; width: 100%;">
            <input id="todasVistoriasOficinaSearchInput" type="text" placeholder="🔍 Digite para procurar a oficina..." value="${escapeHtml(todasVistoriasOficinaSearchQuery || '')}" style="width: 100%; padding: 9px 34px 9px 12px; border-radius: 10px; border: 1.5px solid #cbd5e1; font-size: 0.88rem; font-weight: 600; box-sizing: border-box; outline: none; background: #ffffff; color: #0f172a;" />
            <button id="todasVistoriasOficinaSearchClearBtn" type="button" style="display: ${todasVistoriasOficinaSearchQuery ? 'block' : 'none'}; position: absolute; right: 8px; top: 50%; transform: translateY(-50%); background: none; border: none; font-size: 1.1rem; color: #94a3b8; cursor: pointer; padding: 4px;">✕</button>
          </div>
        </li>

        <div style="display: flex; flex-direction: column; gap: 8px; width: 100%;">
          ${filteredOficinas.map(o => {
            const count = (items.filter(i => i.oficinaId === o.id).length) + (supervisoes.filter(s => s.oficinaId === o.id).length);
            return `
              <div class="oficina-list-card" data-oficina-btn-id="${o.id}" style="display: flex; align-items: center; justify-content: space-between; padding: 12px 14px; background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 14px; cursor: pointer; transition: all 0.2s; box-shadow: 0 1px 3px rgba(0,0,0,0.03);">
                <div style="display: flex; align-items: center; gap: 10px;">
                  <span style="font-size: 1.25rem;">🏢</span>
                  <strong style="color: #1e3a8a; font-size: 0.92rem;">${escapeHtml(o.name)}</strong>
                </div>
                <div style="display: flex; align-items: center; gap: 8px;">
                  <span style="font-size: 0.75rem; font-weight: 700; background: ${count > 0 ? '#eff6ff' : '#f1f5f9'}; color: ${count > 0 ? '#2563eb' : '#64748b'}; border: 1px solid ${count > 0 ? '#bfdbfe' : '#e2e8f0'}; padding: 3px 10px; border-radius: 999px;">
                    ${count} registros
                  </span>
                  <span style="color: #94a3b8; font-size: 1.1rem; font-weight: bold;">›</span>
                </div>
              </div>
            `;
          }).join('')}
          ${!filteredOficinas.length ? '<div style="text-align: center; padding: 16px; color: #64748b; font-size: 0.88rem;">Nenhuma oficina encontrada com esse nome.</div>' : ''}
        </div>
      `;

      const ofSearchInput = itemList.querySelector('#todasVistoriasOficinaSearchInput');
      const ofClearBtn = itemList.querySelector('#todasVistoriasOficinaSearchClearBtn');
      if (ofSearchInput) {
        ofSearchInput.addEventListener('input', (e) => {
          todasVistoriasOficinaSearchQuery = e.target.value;
          render();
          const freshInput = document.getElementById('todasVistoriasOficinaSearchInput');
          if (freshInput) {
            freshInput.focus();
            const len = freshInput.value.length;
            freshInput.setSelectionRange(len, len);
          }
        });
      }
      if (ofClearBtn) {
        ofClearBtn.addEventListener('click', () => {
          todasVistoriasOficinaSearchQuery = '';
          render();
        });
      }

      const btnOcultar = itemList.querySelector('#btnOcultarOficinas');
      if (btnOcultar) {
        btnOcultar.addEventListener('click', () => {
          showOficinasInTodasVistorias = false;
          render();
          triggerSmoothReveal(itemList, 'smooth-subpanel-enter', 420);
        });
      }

      const clearAllBtn = itemList.querySelector('#tabClearAllButton');
      if (clearAllBtn) {
        clearAllBtn.addEventListener('click', () => {
          const verification = window.prompt(
            '⚠️ AVISO DE SEGURANÇA:\n\n' +
            'Esta ação irá apagar PERMANENTEMENTE todos os registros cadastrados (vistorias e supervisões) de todas as oficinas.\n' +
            'Esta ação não poderá ser desfeita.\n\n' +
            'Para confirmar que deseja prosseguir, digite a palavra APAGAR no campo abaixo:'
          );
          if (verification && verification.trim().toUpperCase() === 'APAGAR') {
            clearAllVistoriasAndSupervisoes();
            selectedOficinaForTodasVistorias = null;
            render();
            renderSupervisaoReport();
          }
        });
      }

      itemList.querySelectorAll('[data-oficina-btn-id]').forEach(btn => {
        btn.addEventListener('click', () => {
          pushAppNavSnapshot();
          selectedOficinaForTodasVistorias = btn.dataset.oficinaBtnId;
          selectedTodasVistoriasFilter = 'Vistorias';
          render();
          triggerSmoothReveal(itemList, 'smooth-subpanel-enter', 420);
        });
      });
      return;
    }

    // =========================================================================
    // CASO 4 (PADRÃO): EXIBIR TODAS AS VISTORIAS E SUPERVISÕES (Com Botão Exibir Oficinas)
    // =========================================================================
    const isDateFiltered = selectedTodasVistoriasDateFilter !== 'Todas';
    const selectedDate = selectedTodasVistoriasDateFilter;
    const formattedDate = formatDateString(selectedDate);
    const weekdayName = getWeekdayFromDateString(selectedDate) || '';

    const filteredVistorias = isDateFiltered 
      ? items.filter(item => item.date === selectedDate)
      : items;

    const filteredSupervisoes = isDateFiltered
      ? supervisoes.filter(s => s.date === selectedDate)
      : supervisoes;

    let listToDisplay = [];
    if (selectedTodasVistoriasFilter === 'Vistorias') {
      listToDisplay = filteredVistorias.map(i => ({ ...i, isSupervisao: false }));
      listToDisplay.sort((a, b) => b.id.localeCompare(a.id));
    } else {
      listToDisplay = filteredSupervisoes.map(s => ({ ...s, isSupervisao: true }));
      listToDisplay.sort((a, b) => {
        const timeA = a.updatedAtTime || Number(a.id) || 0;
        const timeB = b.updatedAtTime || Number(b.id) || 0;
        return timeB - timeA;
      });
    }

    const dateLabelHtml = isDateFiltered
      ? `<span style="color: #2563eb; font-weight: 800; background: #eff6ff; padding: 2px 8px; border-radius: 6px; border: 1px solid #bfdbfe; font-size: 0.85rem;">${formattedDate} (${weekdayName})</span>`
      : `<span style="color: #64748b; font-weight: 700; background: #f1f5f9; padding: 2px 8px; border-radius: 6px; border: 1px solid #e2e8f0; margin-left: 4px;">Todas as Datas</span>`;

    const headerHtml = `
      <li style="list-style: none; grid-column: 1 / -1; display: flex; flex-direction: column; gap: 10px; margin-bottom: 12px; width: 100%; box-sizing: border-box;">
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; width: 100%; flex-wrap: wrap;">
          <div style="display: flex; align-items: center; gap: 8px;">
            <button onclick="openMenuSection('Vistorias')" type="button" style="font-size: 0.82rem; padding: 8px 14px; font-weight: 800; background: #2563eb; color: #ffffff; border: none; border-radius: 10px; cursor: pointer; display: flex; align-items: center; gap: 6px; box-shadow: 0 1px 3px rgba(37,99,235,0.2);">
              ➕ Nova Vistoria
            </button>
            <button id="btnExibirOficinas" class="ghost-btn" style="display: flex; align-items: center; gap: 6px; font-size: 0.82rem; padding: 8px 14px; font-weight: 700; background: #eff6ff; color: #1e40af; border: 1.5px solid #93c5fd; border-radius: 10px; cursor: pointer; transition: all 0.15s ease; box-shadow: 0 1px 3px rgba(37,99,235,0.1);">
              🏢 Exibir Oficinas (${oficinas.length})
            </button>
          </div>
          <button id="tabClearAllButton" class="ghost-btn" style="font-size: 0.76rem; padding: 6px 12px; width: auto; font-weight: 700; background: #fee2e2; color: #b91c1c; border: 1px solid #fca5a5; border-radius: 999px; cursor: pointer;">
            🧹 Limpar Tudo
          </button>
        </div>

        <div style="display: flex; flex-direction: column; gap: 6px; background: #f8fafc; padding: 10px 12px; border-radius: 12px; border: 1px solid #e2e8f0; width: 100%; box-sizing: border-box;">
          <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 6px;">
            <div style="display: flex; align-items: center; gap: 6px;">
              <span style="font-size: 0.82rem; font-weight: 700; color: #1e293b;">📅 Filtrar por Data:</span>
              ${dateLabelHtml}
            </div>
            <span style="font-size: 0.75rem; color: #64748b; font-weight: 700;">Total: ${isDateFiltered ? (filteredVistorias.length + filteredSupervisoes.length) : totalAllRecords}</span>
          </div>
          <select id="todasVistoriasDateSelect" class="custom-select" style="width: 100%; padding: 8px 12px; border-radius: 10px; border: 1.5px solid #cbd5e1; font-weight: 600; font-size: 0.85rem; background-color: #ffffff; color: #0f172a; cursor: pointer; outline: none;">
            <option value="Todas"${!isDateFiltered ? ' selected' : ''}>📅 Todas as Datas (${totalAllRecords})</option>
            ${allDates.map(d => {
              const counts = countRecordsForDate(d);
              const wd = getWeekdayFromDateString(d);
              return `<option value="${d}"${selectedDate === d ? ' selected' : ''}>📅 ${formatDateString(d)} (${wd || ''}) - ${counts.total} registros</option>`;
            }).join('')}
          </select>
        </div>

        <div class="tabs" style="display: flex; gap: 8px; width: 100%;">
          <button class="tab-btn ${selectedTodasVistoriasFilter === 'Vistorias' ? 'active' : ''}" type="button" id="toggleFilterVistorias" style="flex: 1; text-align: center; font-weight: 700; border-radius: 12px; padding: 12px 16px;">
            📋 Vistorias (${filteredVistorias.length})
          </button>
          <button class="tab-btn ${selectedTodasVistoriasFilter === 'Supervisões' ? 'active' : ''}" type="button" id="toggleFilterSupervisoes" style="flex: 1; text-align: center; font-weight: 700; border-radius: 12px; padding: 12px 16px;">
            🔍 Supervisões (${filteredSupervisoes.length})
          </button>
        </div>
      </li>
    `;

    const itemsHtml = listToDisplay.map(renderVistoriaOrSupervisaoCard).join('');
    itemList.innerHTML = headerHtml + (listToDisplay.length ? itemsHtml : `<li class="empty">Nenhum registro de ${selectedTodasVistoriasFilter.toLowerCase()} encontrado${isDateFiltered ? ' para a data ' + formattedDate : ''}.</li>`);

    const btnExibir = itemList.querySelector('#btnExibirOficinas');
    if (btnExibir) {
      btnExibir.addEventListener('click', () => {
        showOficinasInTodasVistorias = true;
        render();
        triggerSmoothReveal(itemList, 'smooth-subpanel-enter', 420);
      });
    }

    const dateSelect = itemList.querySelector('#todasVistoriasDateSelect');
    if (dateSelect) {
      dateSelect.addEventListener('change', (e) => {
        selectedTodasVistoriasDateFilter = e.target.value;
        render();
      });
    }

    const clearAllBtn = itemList.querySelector('#tabClearAllButton');
    if (clearAllBtn) {
      clearAllBtn.addEventListener('click', () => {
        const verification = window.prompt(
          '⚠️ AVISO DE SEGURANÇA:\n\n' +
          'Esta ação irá apagar PERMANENTEMENTE todos os registros cadastrados (vistorias e supervisões) de todas as oficinas.\n' +
          'Esta ação não poderá ser desfeita.\n\n' +
          'Para confirmar que deseja prosseguir, digite a palavra APAGAR no campo abaixo:'
        );
        if (verification && verification.trim().toUpperCase() === 'APAGAR') {
          clearAllVistoriasAndSupervisoes();
          selectedOficinaForTodasVistorias = null;
          showOficinasInTodasVistorias = false;
          render();
          renderSupervisaoReport();
        }
      });
    }

    attachCardActionListeners();
    return;
  }

// Helper functions para associação de vistorias ao dia da semana
function normalizeWeekday(dayStr) {
  if (!dayStr) return '';
  return String(dayStr)
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/-feira/g, '')
    .trim();
}

function isSameWeekday(day1, day2) {
  if (!day1 || !day2) return false;
  return normalizeWeekday(day1) === normalizeWeekday(day2);
}

function getWeekdayFromDate(dateStr) {
  if (!dateStr) return null;
  const str = String(dateStr).trim();
  let d = null;
  if (str.includes('-')) {
    const parts = str.split('-');
    if (parts.length === 3) {
      d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    }
  } else if (str.includes('/')) {
    const parts = str.split('/');
    if (parts.length === 3) {
      d = new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10));
    }
  }
  if (d && !isNaN(d.getTime())) {
    const weekdayNames = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    return weekdayNames[d.getDay()];
  }
  return null;
}

function isTodayItem(item) {
  if (!item) return false;
  if (lastSavedVistoriaId && item.id === lastSavedVistoriaId) return true;
  const todayYmd = getTodayDateValue();
  if (item.date && String(item.date).trim() === todayYmd) return true;
  const todayBr = new Date().toLocaleDateString('pt-BR');
  if (item.date && String(item.date).trim() === todayBr) return true;
  if (item.createdAt && String(item.createdAt).includes(todayBr)) return true;
  return false;
}

function isItemForDay(item, targetDay) {
  if (!item || !targetDay) return false;
  if (lastSavedVistoriaId && item.id === lastSavedVistoriaId) return true;

  // 1. Pelo campo item.day (ex: Terça, terça, Terça-feira)
  if (item.day && isSameWeekday(item.day, targetDay)) return true;

  // 2. Pela data do item convertida para dia da semana
  if (item.date) {
    const w = getWeekdayFromDate(item.date);
    if (w && isSameWeekday(w, targetDay)) return true;
  }

  // 3. Se targetDay for o dia de HOJE, incluir qualquer registro feito hoje
  const todayWd = getAutomaticDayOfWeek() || 'Segunda';
  if (isSameWeekday(targetDay, todayWd) && isTodayItem(item)) {
    return true;
  }

  return false;
}

  // Normal filtering for regular vistorias na aba Vistorias
  const searchActionsEl = recordsCard ? recordsCard.querySelector('.search-actions') : null;
  if (searchActionsEl) {
    searchActionsEl.style.display = 'flex';
  }

  const qRaw = (query || '').trim();

  const activeDay = selectedDay || getAutomaticDayOfWeek() || 'Segunda';

  const filtered = items.filter((item) => {
    // 1. O item recém-salvo nesta sessão sempre passa na filtragem de dia
    const isRecentlySaved = Boolean(lastSavedVistoriaId && item.id === lastSavedVistoriaId);

    // 2. Filtro do dia da semana (ex: vistorias de Terça-feira)
    const matchesDay = isRecentlySaved || isItemForDay(item, activeDay);
    if (!matchesDay) return false;

    // 3. Registros com clearedFromWeek = true são ocultados da semana (exceto se recém-salvos nesta sessão)
    if (item.clearedFromWeek === true && !isRecentlySaved) {
      return false;
    }

    // 4. Pesquisa unificada por placa, oficina, seguradora, tipo ou dia/data
    if (qRaw) {
      const ofSearch = getRecordOficinaSearchText(item);
      const dStr = item.date ? formatDateString(item.date) : '';
      const matchesQ = matchesUnifiedQuery(
        qRaw,
        [item.date, dStr, item.day, item.plate, item.provider, ofSearch, item.type],
        [item.plate]
      );
      if (!matchesQ) return false;
    }

    return true;
  });

  // Garante que a vistoria recém-salva esteja em primeiríssimo lugar na lista
  if (lastSavedVistoriaId) {
    const savedIdx = filtered.findIndex(i => i.id === lastSavedVistoriaId);
    if (savedIdx > 0) {
      const [savedItem] = filtered.splice(savedIdx, 1);
      filtered.unshift(savedItem);
    }
  }

  clearSearchButton.hidden = !query;
  installButton.hidden = !deferredPrompt;

  const recordsTitleEl = document.getElementById('recordsTitle');
  if (recordsTitleEl) {
    recordsTitleEl.textContent = `Registros de ${activeDay}-feira (${filtered.length})`;
  }

  const statsItems = items.filter(item => item.clearedFromWeek !== true);
  const vistoriasComValor = statsItems.filter(item => getEffectiveVistoriaValue(item) > 0);
  const vistoriasExtras = statsItems.filter(item => getEffectiveVistoriaValue(item) <= 0);
  const totalValue = statsItems.reduce((sum, item) => sum + getEffectiveVistoriaValue(item), 0);
  const uniqueDays = new Set(statsItems.map((item) => item.day)).size;
  const lastRecord = statsItems.length ? (statsItems[0].date ? formatDateString(statsItems[0].date) : (statsItems[0].createdAt || '—')) : '—';

  summaryGrid.innerHTML = `
    <article class="summary-item">
      <strong>${vistoriasComValor.length}</strong>
      <span>vistorias</span>
    </article>
    <article class="summary-item">
      <strong>${vistoriasExtras.length}</strong>
      <span>vistorias extras</span>
    </article>
    <article class="summary-item">
      <strong>R$ ${totalValue.toFixed(2).replace('.', ',')}</strong>
      <span>valor total</span>
    </article>
    <article class="summary-item">
      <strong>${uniqueDays}</strong>
      <span>dias preenchidos</span>
    </article>
    <article class="summary-item">
      <strong>${lastRecord}</strong>
      <span>último registro</span>
    </article>
  `;

  if (!filtered.length) {
    itemList.innerHTML = `<li class="empty">Nenhum registro de vistoria encontrado para ${escapeHtml(activeDay)}-feira.</li>`;
    renderReport(filtered);
    return;
  }

  const badgeClasses = {
    'Inicial': 'badge-inicial',
    'Roubo Recuperado': 'badge-roubo',
    'Incêndio': 'badge-incendio',
    'Enchente': 'badge-enchente',
    'Moto': 'badge-moto',
    'Complemento': 'badge-complemento',
    'Pós entrega': 'badge-pos',
    'Vistoria Rio log': 'badge-riolog',
    'Vistoria final': 'badge-final',
    '+ Fotos': 'badge-fotos'
  };

  itemList.innerHTML = filtered.map((item) => {
    const badgeClass = badgeClasses[item.type || 'Inicial'] || 'badge-inicial';
    const dataCriacao = item.date ? formatDateString(item.date) : (item.createdAt || '—');
    const dataAtualizacao = item.updatedAt || item.createdAt || '—';
    const isMotoItem = item.type === 'Moto' || item.vehicleType === 'moto';
    const itemVType = item.vehicleType || (isMotoItem ? 'moto' : vpDetectVehicleTypeFromText(item.plate || item.vehicle || ''));
    const itemIcon = itemVType === 'moto' ? '🏍️' : (itemVType === 'caminhao' ? '🚛' : (itemVType === 'picape' ? '🛻' : '🚗'));
    const partsLabel = itemVType === 'moto' ? 'Partes da Moto' : (itemVType === 'caminhao' ? 'Partes do Caminhão' : (itemVType === 'picape' ? 'Partes da Picape' : 'Partes do Veículo'));
    const itemOficinaDisplay = getRecordOficinaDisplayName(item);

    return `
      <li class="item-card compact-item-card">
        <div class="item-main-info">
          <div class="plate-badge compact-plate-badge clickable-plate-link" data-action="open-report" data-id="${item.id}" title="Clique para abrir o relatório" style="cursor: pointer;">
            <span class="plate-badge-text">${itemIcon} ${escapeHtml(item.plate)}</span>
          </div>
          <div class="item-details">
            <strong class="item-provider">${escapeHtml(item.provider || 'Sem seguradora')}</strong>
            <span class="item-meta">· 📅 ${escapeHtml(dataCriacao)}</span>
            <strong class="item-value">· ${isNoCostVistoriaType(item.type) ? 'Sem custo' : `R$ ${escapeHtml(getEffectiveVistoriaValue(item).toFixed(2).replace('.', ','))}`}</strong>
            <span class="${badgeClass}" style="margin-left: 6px;">
              ${escapeHtml(item.type || 'Inicial')}
            </span>
            ${itemOficinaDisplay ? `<div class="item-meta" style="margin-top: 4px; color: var(--color-slate-700);">Oficina: <strong>${escapeHtml(itemOficinaDisplay)}</strong></div>` : ''}
            <div style="font-size: 0.72rem; color: #64748b; margin-top: 3px;">🕒 Atualizado: ${escapeHtml(dataAtualizacao)}</div>
          </div>
        </div>
        <div class="actions card-actions-grid">
          <div class="btn-row">
            <button class="action-btn" type="button" data-action="photos" data-id="${item.id}">📸 Fotos</button>
            <button class="action-btn" type="button" data-action="open-folder" data-id="${item.id}">📂 Pasta</button>
            <button class="action-btn" type="button" data-action="edit" data-id="${item.id}">Editar</button>
            <button class="action-btn" type="button" data-action="delete" data-id="${item.id}">Excluir</button>
          </div>
          <div class="btn-row" style="margin-top: 4px; display: flex; gap: 6px;">
            ${item.type === 'Complemento' ? '' : `
            <button class="action-btn" type="button" data-action="parts" data-id="${item.id}" style="font-weight: 800; font-size: 0.82rem !important; padding: 10px 8px !important; background: #2563eb; color: #ffffff; border: none; border-radius: 10px; flex: 0.9; display: flex; align-items: center; justify-content: center; gap: 6px; box-shadow: 0 2px 4px rgba(37,99,235,0.2);">
              ${itemIcon} ${partsLabel}
            </button>`}
            <button class="action-btn" type="button" data-action="share-whatsapp-sequence" data-id="${item.id}" style="font-weight: 800; font-size: 0.82rem !important; padding: 10px 8px !important; background: ${item.sent ? '#059669' : '#16a34a'}; color: #ffffff; border: none; border-radius: 10px; flex: ${item.type === 'Complemento' ? '1' : '1.1'}; display: flex; align-items: center; justify-content: center; gap: 6px; box-shadow: ${item.sent ? '0 2px 4px rgba(5,150,105,0.35)' : '0 2px 4px rgba(22,163,74,0.2)'};">
              ${item.sent ? '✅ Enviado' : '📲 Enviar Vistoria'}
            </button>
          </div>
        </div>
      </li>
    `;
  }).join('');

  itemList.querySelectorAll('[data-action]').forEach((button) => {
    button.addEventListener('click', (e) => {
      if (button.tagName.toLowerCase() === 'a' || button.classList.contains('clickable-plate-link')) {
        e.preventDefault();
      }
      handleAction(button.dataset.action, button.dataset.id);
    });
  });

  renderReport(filtered);
}

let selectedReportCompanyId = 'Todas';

function selectReportCompany(companyId) {
  selectedReportCompanyId = companyId;
  renderReport();
}
window.selectReportCompany = selectReportCompany;

function renderReport(filteredItems) {
  const reportCompanyTabsEl = document.getElementById('reportCompanyTabs');
  if (reportCompanyTabsEl) {
    const allWeekItems = items.filter((item) => item.clearedFromWeek !== true);
    let tabsHtml = `
      <button type="button" onclick="selectReportCompany('Todas')" style="padding: 6px 14px; border-radius: 999px; font-weight: 700; font-size: 0.80rem; cursor: pointer; border: 1.5px solid ${selectedReportCompanyId === 'Todas' ? '#2563eb' : '#cbd5e1'}; background: ${selectedReportCompanyId === 'Todas' ? '#2563eb' : '#ffffff'}; color: ${selectedReportCompanyId === 'Todas' ? '#ffffff' : '#334155'}; transition: all 0.2s;">
        🏢 Todas (${allWeekItems.length})
      </button>
    `;

    companies.forEach(c => {
      const cItems = allWeekItems.filter(i => {
        if ((i.companyId || 'empresa-1') !== c.id) return false;
        if (isCompanyRL(c.id)) return getEffectiveVistoriaValue(i) > 0;
        return true;
      });
      const isAct = selectedReportCompanyId === c.id;
      const cColor = c.color || '#2563eb';
      tabsHtml += `
        <button type="button" onclick="selectReportCompany('${c.id}')" style="padding: 6px 14px; border-radius: 999px; font-weight: 700; font-size: 0.80rem; cursor: pointer; border: 1.5px solid ${isAct ? cColor : '#cbd5e1'}; background: ${isAct ? cColor : '#ffffff'}; color: ${isAct ? '#ffffff' : '#334155'}; transition: all 0.2s;">
          🏢 ${escapeHtml(c.name)} (${cItems.length})
        </button>
      `;
    });
    reportCompanyTabsEl.innerHTML = tabsHtml;
  }

  const days = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  const totals = days.map((day) => {
    const itemsForDay = items.filter((item) => {
      if (item.day !== day) return false;
      return shouldIncludeInWeeklyReportTable(item, selectedReportCompanyId);
    });
    itemsForDay.sort((a, b) => a.id.localeCompare(b.id));

    const platesHtml = itemsForDay.length
      ? itemsForDay.map((item, index) => '<div style="padding: 3px 0; border-bottom: 1px dashed #cbd5e1; font-weight: 500;">' + (index + 1) + '. ' + escapeHtml(item.plate) + (selectedReportCompanyId === 'Todas' && item.companyName ? ` <span style="font-size:0.75rem; color:#64748b; font-weight:700;">[${escapeHtml(item.companyName)}]</span>` : '') + '</div>').join('')
      : '-';
    return {
      day,
      visits: itemsForDay.length,
      platesHtml,
      value: itemsForDay.reduce((sum, item) => sum + getEffectiveVistoriaValue(item), 0)
    };
  });

  reportBody.innerHTML = totals.map(({ day, visits, platesHtml, value }) => `
    <tr>
      <td data-label="Dia" style="font-weight: 600;">${escapeHtml(day)}</td>
      <td data-label="Nº Vistorias" style="font-weight: 600;">${visits}</td>
      <td data-label="Vistorias (Placas)" style="word-break: break-word;">${platesHtml}</td>
      <td data-label="Valor Total" style="font-weight: 600; white-space: nowrap;">R$ ${value.toFixed(2).replace('.', ',')}</td>
    </tr>
  `).join('');

  const totalVisits = totals.reduce((sum, d) => sum + d.visits, 0);
  const totalValue = totals.reduce((sum, d) => sum + d.value, 0);
  weeklyVisits.textContent = totalVisits;
  weeklyValue.textContent = `R$ ${totalValue.toFixed(2).replace('.', ',')}`;
}

function getSurveyText(id) {
  const item = items.find(entry => entry.id === id);
  if (!item) return '';

  const dateParts = item.date ? item.date.split('-') : [];
  const formattedDate = dateParts.length === 3 ? `${dateParts[2]}/${dateParts[1]}` : item.date;

  const details = item.details || {};

  // Checklist helper: retorna apenas a opção selecionada
  const getCheckmark = (val) => {
    const v = (val || '').toLowerCase().trim();
    if (v === 'sim') return 'Sim';
    if (v === 'não' || v === 'nao') return 'Não';
    if (v === 'n/i') return 'N/I';
    return val || 'Não';
  };

  const radioVal = details.radio === 'Original'
    ? 'original'
    : (details.radioBrand || (details.radio === 'N/I' ? 'N/I' : 'Marca'));

  const formatBateriaReportVal = (val, defaultVal = '') => {
    if (!val || !String(val).trim()) return defaultVal;
    const v = String(val).trim();
    if (v.toLowerCase() === 'ausente') return 'Sem';
    return v;
  };

  let sections = [];

  const isDetailed = isDetailedVistoriaEligible(item.type) && (getCompanyReportTemplate(item.companyId || activeCompanyId) === 'detalhado');

  if (isDetailed) {
    sections.push(`${item.plate || ''} - ${item.provider || 'Sem seguradora'} - ${item.oficinaName || 'Sem oficina'}`);

    let checklist = [];
    checklist.push(`VISTORIA REALIZADA EM: ${formattedDate}`);
    if (details.contatoOficina) checklist.push(`CONTATO DA OFICINA: ${details.contatoOficina}`);
    if (details.telefoneOficina) checklist.push(`TELEFONE DA OFICINA: ${details.telefoneOficina}`);
    if (details.emailOficina) checklist.push(`EMAIL DA OFICINA: ${details.emailOficina}`);
    checklist.push('');

    checklist.push(`REBOCADO?: ${getCheckmark(details.rebocado || 'Não')}`);
    checklist.push(`MOTOR FUNCIONANDO?: ${getCheckmark(details.motorFunciona || 'Não')}`);

    const formatPneuLine = (label, marca, medida, estado) => {
      const parts = [];
      if (marca && marca.trim()) parts.push(marca.trim());
      if (medida && medida.trim()) parts.push(medida.trim());
      if (estado && estado.trim()) parts.push(estado.trim());
      return `${label}: ${parts.join(' ') || (estado || 'Bom')}`;
    };

    checklist.push(formatPneuLine('PNEU D.D.', details.pneu_dd_marca, details.pneu_dd_medida, details.pneu_dd_estado || 'Bom'));
    checklist.push(formatPneuLine('PNEU D.E.', details.pneu_de_marca, details.pneu_de_medida, details.pneu_de_estado || 'Bom'));
    checklist.push(formatPneuLine('PNEU T.D.', details.pneu_td_marca, details.pneu_td_medida, details.pneu_td_estado || 'Bom'));
    checklist.push(formatPneuLine('PNEU T.E.', details.pneu_te_marca, details.pneu_te_medida, details.pneu_te_estado || 'Bom'));
    checklist.push(formatPneuLine('ESTEPE', details.estepe_marca, details.estepe_medida, details.estepe_estado || 'Bom'));

    checklist.push(`MACACO?: ${getCheckmark(details.macaco || 'Não')}`);
    checklist.push(`TRIÂNGULO?: ${getCheckmark(details.triangulo || 'Não')}`);
    checklist.push(`CHAVE DE RODA?: ${getCheckmark(details.chaveRoda || 'Não')}`);
    checklist.push(`RÁDIO / MARCA: ${radioVal}`);
    checklist.push(`PARABRISA: ${details.parabrisa || 'Bom'}`);
    checklist.push(`BATERIA / MARCA: ${formatBateriaReportVal(details.bateria, 'Sem')}`);

    const altImpacto = details.alturaImpacto ? (String(details.alturaImpacto).toLowerCase().includes('cm') ? details.alturaImpacto : `${details.alturaImpacto} cm`) : '';
    checklist.push(`ALTURA DO PONTO DE IMPACTO: ${altImpacto}`);

    const vestCor = details.vestigioCor === 'Sim' ? `Sim (${details.corVestigio || ''})` : 'Não';
    checklist.push(`HÁ VESTÍGIO DE COR NAS PARTES AFETADAS?: ${vestCor}`);

    checklist.push(`NÍVEIS DE FLUÍDOS:`);
    checklist.push(`Nível de óleo: ${details.fluidoOleo || 'OK'}`);
    checklist.push(`Arrefecimento: ${details.fluidoArrefecimento || 'OK'}`);
    checklist.push(`Óleo hidráulico: ${details.fluidoHidraulico || 'OK'}`);

    checklist.push(`PLACA / CHASSI: ${details.placaChassi || 'Confere'}`);
    checklist.push(`OBS.: ${details.obs || ''}`);

    if (details.ressalvas === 'Sim') {
      checklist.push(`RESSALVAS: Sim`);
      if (details.pecasRessalva && details.pecasRessalva.trim()) {
        checklist.push(`QUAIS PEÇAS DE RESSALVA: ${details.pecasRessalva.trim()}`);
      }
    }

    const estimativa = details.estimativaServico ? `${details.estimativaServico} dias úteis após chegada de peças` : `dias úteis após chegada de peças`;
    checklist.push(`ESTIMATIVA DE TEMPO DE SERVIÇO: ${estimativa}`);

    sections.push(checklist.join('\n'));
  } else if (item.type === 'Incêndio') {
    sections.push(`Incêndio`);
    sections.push(`${item.plate || ''} - ${item.provider || 'Sem seguradora'} - ${item.oficinaName || 'Sem oficina'}`);
    
    let checklist = [];
    checklist.push(`VISTORIA REALIZADA EM: ${formattedDate}`);
    checklist.push(`REBOCADO?: ${getCheckmark(details.rebocado || 'Não', 'rebocado')}`);
    checklist.push(`VEICULO COM CHAVE?: ${getCheckmark(details.chaveVeiculo || 'N/I', 'chaveVeiculo')}`);
    checklist.push(`MOTOR FUNCIONA?: ${getCheckmark(details.motorFunciona || 'Não', 'motorFunciona')}`);
    checklist.push(`AR CONDICIONADO?: ${getCheckmark(details.arCondicionado || 'N/I', 'arCondicionado')}`);
    checklist.push(`VEICULO COM ESTEPE?: ${getCheckmark(details.estepe || 'Não', 'estepe')}`);
    checklist.push(`MACACO?: ${getCheckmark(details.macaco || 'Não', 'macaco')}`);
    checklist.push(`TRIÂNGULO ?: ${getCheckmark(details.triangulo || 'Não', 'triangulo')}`);
    checklist.push(`CHAVE DE RODA ?: ${getCheckmark(details.chaveRoda || 'Não', 'chaveRoda')}`);
    checklist.push(`RÁDIO / MARCA:${radioVal}`);
    checklist.push(`PARABRISA.: ${(details.parabrisa || 'Bom').toLowerCase()}`);
    checklist.push(`BATERIA / MARCA: ${formatBateriaReportVal(details.bateria, '')}`);
    checklist.push(`NÚMERO DO MOTOR?: ${getCheckmark(details.numeroMotor || 'Sim', 'numeroMotor')}`);
    sections.push(checklist.join('\n'));

    let fireDetails = [];
    if (details.origemIncendio) fireDetails.push(`Ponto de Origem do Incêndio : ${details.origemIncendio}`);
    
    if (details.sistemaCombustivel) {
      const scVal = details.sistemaCombustivel;
      const scObs = (details.obsSistemaCombustivel || '').trim();
      fireDetails.push(`Avaliação do Sistema de Combustível e Fluidos : ${scVal}${scObs ? ` (${scObs})` : ''}`);
    }

    if (details.sistemaEletrico) {
      const seVal = details.sistemaEletrico;
      const seObs = (details.obsSistemaEletrico || '').trim();
      fireDetails.push(`Avaliação do Sistema Elétrico : ${seVal}${seObs ? ` (${seObs})` : ''}`);
    }

    if (details.residuosExtincao) {
      const resVal = details.residuosExtincao === 'Obs' ? 'Obs' : getCheckmark(details.residuosExtincao || 'Não', 'residuosExtincao');
      const resObs = (details.obsResiduosExtincao || '').trim();
      fireDetails.push(`Resíduos de Extinção do Incêndio : ${resVal}${resObs ? ` (${resObs})` : ''}`);
    }

    if (details.tanqueAfetado) {
      fireDetails.push(`Tanque de combustível foi afetado ?: ${getCheckmark(details.tanqueAfetado || 'Não', 'tanqueAfetado')}`);
    }

    if (fireDetails.length > 0) {
      sections.push(fireDetails.join('\n'));
    }

    const obsVal = details.obs || details.obsIncendio || '';
    if (obsVal) {
      sections.push(`Observações Complementares : ${obsVal}`);
    }
  } else if (item.type === 'Pós entrega') {
    sections.push(`${item.plate || ''} - ${item.provider || 'Sem seguradora'} - ${item.oficinaName || 'Sem oficina'}`);
    sections.push(`VISTORIA REALIZADA EM: ${formattedDate}`);

    const reclamacaoVal = (details.reclamacao || details.obs || details.conteudoLivre || '').trim();
    if (reclamacaoVal) {
      sections.push(`Reclamação\n${reclamacaoVal}`);
    } else {
      sections.push(`Reclamação`);
    }

    if (details.trocas && details.trocas.trim()) {
      sections.push(`Trocas\n${details.trocas.trim()}`);
    }

    if (details.reparos && details.reparos.trim()) {
      sections.push(`Reparos\n${details.reparos.trim()}`);
    }

    if (details.obs && details.obs.trim() && details.obs.trim() !== reclamacaoVal) {
      sections.push(`Obs.: ${details.obs.trim()}`);
    }

    return sections.join('\n\n');
  } else if (item.type === 'Vistoria final') {
    const ofName = item.oficinaName || 'Sem oficina';
    sections.push(`${item.plate || ''} - ${item.provider || 'Sem seguradora'} - ${ofName} - FINAL - Vistorias - ${ofName}`);
    sections.push(`VISTORIA REALIZADA EM: ${formattedDate}`);

    let checklist = [];
    checklist.push(`VEICULO COM CHAVE?: ${(details.chaveVeiculo || 'Sim').toLowerCase()}`);
    checklist.push(`MOTOR FUNCIONA?: ${(details.motorFunciona || 'Sim').toLowerCase()}`);
    checklist.push(`AR CONDICIONADO?: ${(details.arCondicionado || 'Sim').toLowerCase()}`);
    sections.push(checklist.join('\n'));

    if (details.avaliacao && details.avaliacao.trim()) {
      sections.push(`Avaliação: \n${details.avaliacao.trim()}`);
    } else {
      sections.push(`Avaliação:`);
    }

    if (details.obs && details.obs.trim()) {
      sections.push(`Obs.: ${details.obs.trim()}`);
    }

    return sections.join('\n\n');
  } else if (item.type === 'Complemento') {
    sections.push(`${item.plate || ''} - ${item.provider || 'Sem seguradora'} - ${item.oficinaName || 'Sem oficina'}`);

    let displayDate = formattedDate;
    if (!displayDate || !displayDate.trim()) {
      const now = new Date();
      const d = String(now.getDate()).padStart(2, '0');
      const m = String(now.getMonth() + 1).padStart(2, '0');
      displayDate = `${d}/${m}`;
    }
    sections.push(`Vistoria Realizada em : ${displayDate}`);

    const trocasRaw = details.trocas !== undefined ? details.trocas : (item.trocas || '');
    const reparosRaw = details.reparos !== undefined ? details.reparos : (item.reparos || '');
    const trocasVal = String(trocasRaw || '').trim();
    const reparosVal = String(reparosRaw || '').trim();

    if (trocasVal || reparosVal) {
      sections.push(`Complementos:`);

      let partsLines = [];
      if (trocasVal) {
        partsLines.push(`Trocas:\n${trocasVal}`);
      }
      if (reparosVal) {
        partsLines.push(`Reparos:\n${reparosVal}`);
      }
      sections.push(partsLines.join('\n\n'));
    }

    const obsVal = (details.obs || details.conteudoLivre || '').trim();
    if (obsVal) {
      sections.push(`Obs.: ${obsVal}`);
    }

    return sections.join('\n\n');
  } else if (item.type === '+ Fotos') {
    sections.push(`${item.plate || ''} - ${item.provider || 'Sem seguradora'} - ${item.oficinaName || 'Sem oficina'}`);

    const obsVal = (details.obs || details.conteudoLivre || '').trim();
    if (obsVal) {
      sections.push(`Obs.: ${obsVal}`);
    }

    sections.push('Seguem imagens solicitadas');

    return sections.join('\n\n');
  } else {
    // Other survey types
    sections.push(`${item.plate || ''} - ${item.provider || 'Sem seguradora'} - ${item.oficinaName || 'Sem oficina'}`);
    
    let checklist = [];
    checklist.push(`VISTORIA REALIZADA EM: ${formattedDate}`);
    checklist.push(`REBOCADO?: ${getCheckmark(details.rebocado || 'Não', 'rebocado')}`);
    checklist.push(`VEICULO COM CHAVE?: ${getCheckmark(details.chaveVeiculo || 'N/I', 'chaveVeiculo')}`);
    checklist.push(`MOTOR FUNCIONA?: ${getCheckmark(details.motorFunciona || 'Não', 'motorFunciona')}`);
    if (item.type !== 'Moto') {
      checklist.push(`AR CONDICIONADO?: ${getCheckmark(details.arCondicionado || 'N/I', 'arCondicionado')}`);
    }
    
    if ('estepe' in details) {
      checklist.push(`VEICULO COM ESTEPE?: ${getCheckmark(details.estepe || 'Não', 'estepe')}`);
      checklist.push(`MACACO?: ${getCheckmark(details.macaco || 'Não', 'macaco')}`);
      checklist.push(`TRIÂNGULO ?: ${getCheckmark(details.triangulo || 'Não', 'triangulo')}`);
      checklist.push(`CHAVE DE RODA ?: ${getCheckmark(details.chaveRoda || 'Não', 'chaveRoda')}`);
      checklist.push(`RÁDIO / MARCA:${radioVal}`);
      checklist.push(`PARABRISA.: ${(details.parabrisa || 'Bom').toLowerCase()}`);
      checklist.push(`BATERIA / MARCA: ${formatBateriaReportVal(details.bateria, '')}`);
      checklist.push(`NÚMERO DO MOTOR?: ${getCheckmark(details.numeroMotor || 'Sim', 'numeroMotor')}`);
    }

    if (item.type === 'Roubo Recuperado' && details.obsRoubo) {
      checklist.push(`Observações Roubo: ${details.obsRoubo}`);
    }
    if (item.type === 'Enchente') {
      const yesNo = (val) => val === 'Sim' ? 'Sim' : 'Não';
      if (details.aguaOleo) checklist.push(`Vestígios de água no óleo: ${yesNo(details.aguaOleo)}`);
      if (details.aguaVelas) checklist.push(`Vestígios de água nas velas: ${yesNo(details.aguaVelas)}`);
      if (details.aguaFarois) checklist.push(`Vestígios de água nos faróis: ${yesNo(details.aguaFarois)}`);
      if (details.aguaLanternas) checklist.push(`Vestígios de água nas lanternas: ${yesNo(details.aguaLanternas)}`);
      if (details.aguaFiltro) checklist.push(`Vestígios de água no filtro: ${yesNo(details.aguaFiltro)}`);
      if (details.motorTravado) checklist.push(`Motor travado: ${yesNo(details.motorTravado)}`);
      if (details.alturaAgua) checklist.push(`Altura da água: ${details.alturaAgua}`);
    }
    
    sections.push(checklist.join('\n'));

    const obsVal = details.obs || details.obsRoubo || details.obsIncendio || details.obsEnchente || '';
    if (obsVal) {
      sections.push(`Obs.: ${obsVal}`);
    }
  }

  if (item.type === 'Vistoria Rio log') {
    if (details.avarias) {
      sections.push(`Avarias\n${details.avarias}`);
    } else {
      sections.push(`Avarias`);
    }
  } else {
    // Universal fields (Trocas & Reparos)
    const trocasVal = (details.trocas || item.trocas || '').trim();
    if (trocasVal) {
      sections.push(`Trocas\n${trocasVal}`);
    }

    const reparosVal = (details.reparos || item.reparos || '').trim();
    if (reparosVal) {
      sections.push(`Reparos\n${reparosVal}`);
    }
  }

  return sections.join('\n\n');
}

function shareSurveyText(id) {
  const text = getSurveyText(id);
  if (!text) return;

  if (window.AndroidInterface && typeof window.AndroidInterface.shareText === 'function') {
    window.AndroidInterface.shareText('Compartilhamento de Vistoria', text);
  } else if (navigator.share) {
    navigator.share({
      title: 'Compartilhamento de Vistoria',
      text: text
    }).catch(err => {
      if (err.name === 'AbortError') return;
      console.warn('Erro ao compartilhar pelo Web Share API, copiando para a área de transferência...', err);
      copyTextToClipboard(text);
    });
  } else {
    copyTextToClipboard(text);
  }
}

function copySurveyText(id) {
  const text = getSurveyText(id);
  if (!text) return;
  copyTextToClipboard(text);
}

function copyTextToClipboard(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).catch(() => {
      fallbackCopyText(text);
    });
  } else {
    fallbackCopyText(text);
  }
}

async function shareReportTextOnly(id) {
  const item = items.find(entry => entry.id === id) || supervisoes.find(s => s.id === id);
  if (!item) {
    alert('Registro não encontrado!');
    return;
  }
  const vehicleName = (item.plate || item.vehicle || '').trim();
  if (!vehicleName) {
    alert("Nome do veículo ou placa inválido!");
    return;
  }

  const isInspection = items.some(entry => entry.id === id);
  let reportText = isInspection ? getSurveyText(id) : formatSingleSupervisaoText(item);
  if (!reportText || !reportText.trim()) {
    reportText = `Vistoria do veículo: ${vehicleName}`;
  }

  if (window.AndroidInterface && typeof window.AndroidInterface.shareText === 'function') {
    window.AndroidInterface.shareText(`Relatório: ${vehicleName}`, reportText);
    return;
  }

  if (navigator.share) {
    try {
      await navigator.share({ title: 'Relatório: ' + vehicleName, text: reportText });
      return;
    } catch (err) {
      if (err.name === 'AbortError') return;
      console.warn('navigator.share falhou:', err);
    }
  }

  copyTextToClipboard(reportText);
  try {
    const encodedText = encodeURIComponent(reportText);
    const waUrl = `https://api.whatsapp.com/send?text=${encodedText}`;
    window.open(waUrl, '_blank');
  } catch (e) {
    alert('Relatório copiado para a área de transferência!');
  }
}
window.shareReportTextOnly = shareReportTextOnly;

function handleAction(action, id) {
  if (action === 'open-report') {
    openReportModal(id);
    return;
  }
  if (action === 'open-folder') {
    openInspectionFolderForId(id);
    return;
  }
  if (action === 'photos') {
    openPhotoManagerForId(id);
    return;
  }
  if (action === 'parts') {
    openVehiclePartsForVistoriaId(id);
    return;
  }
  if (action === 'share-whatsapp-sequence' || action === 'share-whatsapp-all' || action === 'share-whatsapp' || action === 'share-vistoria' || action === 'share-text' || action === 'share-report-text') {
    shareVistoriaWhatsAppSequence(id);
    return;
  }
  if (action === 'share-whatsapp-text') {
    shareVistoriaWhatsApp(id, 'text');
    return;
  }
  if (action === 'share-whatsapp-media') {
    shareVistoriaWhatsApp(id, 'media');
    return;
  }
  if (action === 'delete') {
    const item = items.find((entry) => String(entry.id) === String(id));
    if (window.confirm('Deseja excluir este registro de vistoria?')) {
      if (item) {
        const vehicleName = item.plate || item.vehicle || '';
        if (vehicleName) {
          deleteVehicleFolderAndMedia(vehicleName);
        }
        if (item.vehicle && item.vehicle !== vehicleName) {
          deleteVehicleFolderAndMedia(item.vehicle);
        }
        const cleanP = vehicleName.replace(/[^a-zA-Z0-9]/g, '');
        const plateMatch = cleanP.match(/[a-zA-Z]{3}[0-9][a-zA-Z0-9][0-9]{2}/);
        if (plateMatch && plateMatch[0] && plateMatch[0] !== vehicleName && plateMatch[0] !== item.vehicle) {
          deleteVehicleFolderAndMedia(plateMatch[0]);
        }
      }
      recordDeletedEntity(STORAGE_KEY, id);
      items = items.filter((entry) => String(entry.id) !== String(id));
      saveItems();
      render();
    }
    return;
  }

  const item = items.find((entry) => entry.id === id);
  if (!item) return;

  editingId = item.id;
  plateInput.value = item.plate || '';
  providerSelect.value = item.providerId || '';
  selectedType = item.type || 'Inicial';
  if (typeInput) typeInput.value = selectedType;
  valueInput.value = isNoCostVistoriaType(selectedType) ? '0.00' : (item.value || '');

  const isWeekdayBeforeEdit = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta'].includes(selectedDay);
  if (!isWeekdayBeforeEdit) {
    selectedDay = item.day || 'Segunda';
    updateDayTabs();
    if (welcomeScreen) welcomeScreen.hidden = true;
    if (homeSummaryCard) homeSummaryCard.hidden = true;
    if (appHeader) appHeader.style.display = 'none';
    if (appContent) appContent.hidden = false;
  }

  if (item.companyId) {
    selectCompany(item.companyId);
  }
  if (formCard) formCard.hidden = false;
  syncSurveyValueFieldVisibility(selectedType);
  renderVistoriaTypeTabs();
  
  if (vistoriaTypeTabs) {
    vistoriaTypeTabs.querySelectorAll('.tab-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.type === selectedType);
    });
  }
  
  updateVistoriaFormTitle();
  
  // Render dynamic fields before populating them
  renderDynamicSurveyFields();

  if (item.oficinaId) {
    const oficinaSelect = document.getElementById('itemOficinaSelect');
    if (oficinaSelect) oficinaSelect.value = item.oficinaId;
    const oficinaInput = document.getElementById('itemOficinaComboboxInput');
    const ofObj = oficinas.find(o => o.id === item.oficinaId);
    if (oficinaInput && ofObj) {
      oficinaInput.value = ofObj.name;
      const clearBtn = document.getElementById('itemOficinaComboboxClearBtn');
      if (clearBtn) clearBtn.style.display = 'block';
    }
  }

  if (item.details) {
    Object.keys(item.details).forEach((key) => {
      const input = dynamicFieldsContainer.querySelector(`[name="${key}"]`);
      if (input) {
        const rawDetailVal = item.details[key];
        const effectiveDetailVal = (key === 'radio' && rawDetailVal === 'Outra') ? 'Marca' : rawDetailVal;
        input.value = effectiveDetailVal;
        
        const container = input.id ? dynamicFieldsContainer.querySelector(`.type-buttons-container[data-input-id="${input.id}"]`) : null;
        if (container) {
          container.querySelectorAll('.type-btn').forEach((b) => {
            b.classList.toggle('active', b.dataset.value === effectiveDetailVal);
          });
        }
        
        if (key === 'radio') {
          const brandInput = document.getElementById('input_radio_brand');
          if (brandInput) {
            const showBrand = isRadioBrandMode(effectiveDetailVal);
            brandInput.style.display = showBrand ? 'block' : 'none';
            brandInput.required = showBrand;
          }
        }

        if (key === 'vestigioCor') {
          const corInput = document.getElementById('input_cor_vestigio');
          if (corInput) {
            corInput.style.display = item.details[key] === 'Sim' ? 'block' : 'none';
          }
        }

        if (key === 'ressalvas') {
          const ressalvaBox = document.getElementById('containerPecasRessalva');
          if (ressalvaBox) {
            ressalvaBox.style.display = item.details[key] === 'Sim' ? 'block' : 'none';
          }
          if (item.details[key] === 'Sim') {
            const pecas = item.details.pecasRessalva || '';
            const pInput = document.getElementById('input_pecas_ressalva');
            if (pInput) pInput.value = pecas;
            if (typeof renderPecasRessalvaBadges === 'function') {
              renderPecasRessalvaBadges(pecas);
            }
          }
        }

        if (key === 'bateria') {
          const batContainer = input ? input.closest('.form-toggle-field') : null;
          if (typeof updateBateriaButtonsUI === 'function') {
            updateBateriaButtonsUI(batContainer, item.details[key]);
          }
          const btnBat = document.getElementById('btnToggleBateriaAusente');
          if (btnBat) {
            const isAus = item.details[key] === 'Ausente' || item.details[key] === 'Sem';
            btnBat.style.background = isAus ? '#fee2e2' : '#f1f5f9';
            btnBat.style.color = isAus ? '#dc2626' : '#475569';
            btnBat.textContent = isAus ? '✓ Sem' : '❌ Sem';
          }
        }

        if (container && container.dataset.obsId) {
          const obsInput = document.getElementById(container.dataset.obsId);
          if (obsInput) {
            obsInput.style.display = (item.details[key] === 'Obs' || (item.details[obsInput.name] && item.details[obsInput.name].trim())) ? 'block' : 'none';
          }
        }
      }
    });

    if (selectedType === 'Pós entrega') {
      const recInput = dynamicFieldsContainer.querySelector('[name="reclamacao"]');
      if (recInput && !recInput.value) {
        recInput.value = item.details.reclamacao || item.details.obs || item.details.conteudoLivre || '';
      }
    }

    if (selectedType === 'Complemento') {
      const obsInput = dynamicFieldsContainer.querySelector('[name="obs"]');
      if (obsInput && !obsInput.value && item.details.conteudoLivre) {
        obsInput.value = item.details.conteudoLivre;
      }
      const trocasInput = dynamicFieldsContainer.querySelector('[name="trocas"]');
      if (trocasInput && !trocasInput.value && item.trocas) {
        trocasInput.value = item.trocas;
      }
      const reparosInput = dynamicFieldsContainer.querySelector('[name="reparos"]');
      if (reparosInput && !reparosInput.value && item.reparos) {
        reparosInput.value = item.reparos;
      }
    }
  }

  updateTypeButtonsHighlight();
  updateInsurerButtonsHighlight();
  updateFormState();

  if (formCard) {
    formCard.hidden = false;
    triggerSmoothReveal(formCard, 'smooth-tab-enter', 520);
    formCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function updateDayTabs() {
  dayTabs.querySelectorAll('.tab-btn').forEach((button) => {
    button.classList.toggle('active', button.dataset.day === selectedDay);
  });
  updateFormDisplay();
}

function updatePageTitleHeader() {
  const elem = document.getElementById('currentPageTitle');
  if (!elem) return;
  let titleText = `${selectedDay}-feira`;
  if (selectedDay === 'Sábado') titleText = 'Sábado';
  else if (selectedDay === 'Seguradoras') titleText = 'Seguradoras';
  else if (selectedDay === 'Oficinas') titleText = 'Oficinas';
  else if (selectedDay === 'Total da semana') titleText = 'Total da Semana';
  else if (selectedDay === 'Todas as vistorias') titleText = 'Todas as Vistorias';
  else if (selectedDay === 'Supervisão') titleText = 'Supervisão';
  else if (selectedDay === 'Valor KM') titleText = 'Valor KM';

  elem.innerHTML = titleText;
  elem.textContent = titleText;
}

function updateFormDisplay() {
  const currentDate = new Date();
  const dateValue = getTodayDateValue();
  const currentDay = getSelectedSaveDay();
  const isInsurerPane = selectedDay === 'Seguradoras';
  const isOficinaPane = selectedDay === 'Oficinas';

  if (currentDateLabel) {
    currentDateLabel.textContent = formatDateForDisplay(currentDate);
  }
  if (currentDayLabel) {
    currentDayLabel.textContent = currentDay;
  }
  if (dateInput) {
    dateInput.value = dateValue;
  }
  if (dayInput) {
    dayInput.value = currentDay;
  }

  updatePageTitleHeader();

  updateVistoriaFormTitle();
  
  if (insurerForm) insurerForm.hidden = selectedDay !== 'Seguradoras';
  if (insurerCard) insurerCard.hidden = selectedDay !== 'Seguradoras';
  if (noInsurersNote) noInsurersNote.hidden = selectedDay !== 'Seguradoras';
  
  if (oficinaForm) oficinaForm.hidden = selectedDay !== 'Oficinas';
  if (oficinaCard) oficinaCard.hidden = selectedDay !== 'Oficinas';

  const isWeekday = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta'].includes(selectedDay);
  const hasSelectedType = Boolean(selectedType);
  if (formCard) formCard.hidden = !(isWeekday && hasSelectedType);
  syncSurveyValueFieldVisibility(selectedType);
  if (recordsCard) recordsCard.hidden = !isWeekday && selectedDay !== 'Todas as vistorias';
  if (reportCard) reportCard.hidden = selectedDay !== 'Total da semana';
  
  const weekdayTabsCardEl = document.getElementById('weekdayTabsCard');
  if (weekdayTabsCardEl) {
    weekdayTabsCardEl.style.display = 'none';
  }

  if (vistoriaTypeTabsCard) {
    vistoriaTypeTabsCard.style.display = isWeekday ? 'block' : 'none';
  }
  
  if (supervisaoFormCard) supervisaoFormCard.hidden = !(selectedDay === 'Supervisão' && isSupervisaoFormOpen);
  if (supervisaoRecordsCard) supervisaoRecordsCard.hidden = selectedDay !== 'Supervisão';
  const valorKmCardEl = document.getElementById('valorKmCard');
  if (valorKmCardEl) valorKmCardEl.hidden = selectedDay !== 'Valor KM';

  if (clearWeekButton && clearMonthButton) {
    if (selectedDay === 'Todas as vistorias') {
      clearWeekButton.style.display = 'none';
      clearMonthButton.style.display = 'inline-block';
    } else if (['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Total da semana'].includes(selectedDay)) {
      clearWeekButton.style.display = 'inline-block';
      clearMonthButton.style.display = 'none';
    } else {
      clearWeekButton.style.display = 'none';
      clearMonthButton.style.display = 'none';
    }
  }

  if (isWeekday && hasSelectedType) {
    renderDynamicSurveyFields();
  } else if (dynamicFieldsContainer) {
    dynamicFieldsContainer.innerHTML = '';
  }

  if (selectedDay === 'Supervisão') {
    populateSupervisaoOficinaSelect();
    populateSupervisaoOficinaFilter();
    populateSupervisaoStageSelect();
    renderSupervisaoReport();
  }

  populateProviderSelect();
  updateInsurerButtonsHighlight();
}

function populateProviderSelect() {
  if (!insurerButtonsContainer) return;

  insurerButtonsContainer.innerHTML = '';
  if (!insurers.length) {
    noInsurersNote.hidden = false;
    if (providerSelect) providerSelect.value = '';
    return;
  }

  noInsurersNote.hidden = true;

  insurers.forEach((insurer) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'insurer-btn';
    btn.dataset.id = insurer.id;
    btn.title = `${insurer.name} - R$ ${insurer.price.toFixed(2).replace('.', ',')}`;

    let icon = '🛡️';
    const nameLower = (insurer.name || '').toLowerCase();
    if (nameLower.includes('porto')) icon = '⚓';
    else if (nameLower.includes('tokio') || nameLower.includes('marinha')) icon = '🗼';
    else if (nameLower.includes('bradesco')) icon = '🏦';
    else if (nameLower.includes('sulamerica')) icon = '🔷';
    else if (nameLower.includes('allianz')) icon = '🌐';
    else if (nameLower.includes('mapfre')) icon = '🔴';
    else if (nameLower.includes('azul')) icon = '🔷';
    else if (nameLower.includes('ben')) icon = '🛡️';
    else if (nameLower.includes('hdi')) icon = '🔰';
    else if (nameLower.includes('santander') || nameLower.includes('itau')) icon = '🏦';
    else if (nameLower.includes('suhai')) icon = '🏍️';
    else if (nameLower.includes('liberty') || nameLower.includes('yelum')) icon = '🗽';
    else if (nameLower.includes('sompo')) icon = '🎌';
    else if (nameLower.includes('zurich')) icon = '⛰️';
    else if (nameLower.includes('aliro') || nameLower.includes('alfa')) icon = '⭐';
    else if (nameLower.includes('clube')) icon = '⭐';

    btn.innerHTML = `
      <div class="insurer-btn-icon-box">${icon}</div>
      <span class="insurer-btn-label">${escapeHtml(insurer.name)}</span>
    `;

    btn.addEventListener('click', () => {
      selectInsurer(insurer);
    });
    insurerButtonsContainer.appendChild(btn);
  });
}

function selectInsurer(insurer) {
  if (providerSelect) {
    providerSelect.value = insurer.id;
  }
  if (valueInput) {
    valueInput.value = isNoCostVistoriaType(selectedType) ? '0.00' : insurer.price.toFixed(2);
  }
  syncSurveyValueFieldVisibility(selectedType);
  updateInsurerButtonsHighlight();
}

function updateInsurerButtonsHighlight() {
  if (!insurerButtonsContainer || !providerSelect) return;
  const selectedId = providerSelect.value;
  insurerButtonsContainer.querySelectorAll('.insurer-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.id === selectedId);
  });
}

function renderInsurers() {
  if (!insurerList) return;

  insurerList.innerHTML = insurers.length
    ? insurers.map((insurer) => `
      <li class="item-card">
        <header>
          <div>
            <strong>${escapeHtml(insurer.name)}</strong>
            <div class="meta">R$ ${insurer.price.toFixed(2).replace('.', ',')}</div>
          </div>
          <div class="actions">
            <button class="action-btn" type="button" data-action="edit-insurer" data-id="${insurer.id}">Editar</button>
            <button class="action-btn" type="button" data-action="delete-insurer" data-id="${insurer.id}">Excluir</button>
          </div>
        </header>
      </li>
    `).join('')
    : '<li class="empty">Nenhuma seguradora cadastrada.</li>';

  insurerList.querySelectorAll('[data-action]').forEach((button) => {
    button.addEventListener('click', () => handleInsurerAction(button.dataset.action, button.dataset.id));
  });
}

function handleInsurerAction(action, id) {
  if (action === 'delete-insurer') {
    recordDeletedEntity('web-system-insurers-v1', id);
    insurers = insurers.filter((insurer) => insurer.id !== id);
    saveInsurers();
    renderInsurers();
    populateProviderSelect();
    return;
  }

  const insurer = insurers.find((entry) => entry.id === id);
  if (!insurer) return;

  editingInsurerId = insurer.id;
  insurerNameInput.value = insurer.name;
  insurerValueInput.value = insurer.price.toFixed(2);
  cancelInsurerEditButton.hidden = false;
}

function loadOficinas() {
  const arr = getSafeStorage('web-system-oficinas-v1', []);
  return (Array.isArray(arr) ? arr : []).sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR', { sensitivity: 'base' }));
}

function saveOficinas() {
  oficinas.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR', { sensitivity: 'base' }));
  setSafeStorage('web-system-oficinas-v1', oficinas);
}

function getResponsaveisFromForm() {
  if (!oficinaResponsaveisContainer) return [];
  const inputs = oficinaResponsaveisContainer.querySelectorAll('.oficina-responsavel-input');
  const responsaveis = [];
  inputs.forEach((input) => {
    const val = input.value.trim();
    if (val) responsaveis.push(val);
  });
  return responsaveis;
}

function addResponsavelRow(value) {
  if (!oficinaResponsaveisContainer) return;
  const row = document.createElement('div');
  row.className = 'responsavel-row';
  row.style.cssText = 'display: flex; gap: 6px; align-items: center; width: 100%;';
  row.innerHTML = `
    <input class="oficina-responsavel-input" type="text" placeholder="Nome do responsável" style="flex: 1; min-width: 0; width: 100%;" value="${value ? escapeHtml(value) : ''}" />
    <button type="button" class="remove-responsavel-btn" style="padding: 6px 10px; font-size: 0.85rem; color: #ef4444; border: 1px solid #fca5a5; border-radius: 8px; background: #fef2f2; min-width: auto; flex-shrink: 0; cursor: pointer;" onclick="this.parentElement.remove(); updateRemoveButtons()">✕</button>
  `;
  oficinaResponsaveisContainer.appendChild(row);
  const inp = row.querySelector('.oficina-responsavel-input');
  if (inp) inp.focus();
  updateRemoveButtonsVisibility();
}

window.updateRemoveButtons = function() {
  if (typeof updateRemoveButtonsVisibility === 'function') updateRemoveButtonsVisibility();
};

function updateRemoveButtonsVisibility() {
  if (!oficinaResponsaveisContainer) return;
  const rows = oficinaResponsaveisContainer.querySelectorAll('.responsavel-row');
  rows.forEach((row) => {
    const removeBtn = row.querySelector('.remove-responsavel-btn');
    if (removeBtn) {
      removeBtn.style.display = rows.length > 1 ? 'inline-block' : 'none';
    }
  });
}

function setResponsaveisForm(responsaveis) {
  if (!oficinaResponsaveisContainer) return;
  oficinaResponsaveisContainer.innerHTML = '';
  if (!responsaveis || responsaveis.length === 0) {
    addResponsavelRow('');
  } else {
    responsaveis.forEach((r) => addResponsavelRow(r));
  }
  updateRemoveButtonsVisibility();
}

function saveOficina(event) {
  event.preventDefault();

  const name = oficinaNameInput.value.trim();
  if (!name) return;

  const phoneInput = document.getElementById('oficinaPhoneInput');
  const emailInput = document.getElementById('oficinaEmailInput');
  const phone = phoneInput ? phoneInput.value.trim() : '';
  const email = emailInput ? emailInput.value.trim() : '';
  const responsaveis = getResponsaveisFromForm();

  if (editingOficinaId) {
    oficinas = oficinas.map((oficina) => oficina.id === editingOficinaId ? { ...oficina, name, responsaveis, phone, email } : oficina);
  } else {
    oficinas.push({
      id: Date.now().toString(),
      name,
      responsaveis,
      phone,
      email
    });
  }

  saveOficinas();
  oficinaForm.reset();
  if (phoneInput) phoneInput.value = '';
  if (emailInput) emailInput.value = '';
  setResponsaveisForm([]);
  editingOficinaId = null;
  cancelOficinaEditButton.hidden = true;
  renderOficinas();
  
  if (selectedDay === 'Supervisão') {
    populateSupervisaoOficinaSelect();
    populateSupervisaoOficinaFilter();
  }
  
  selectedDay = 'Oficinas';
  updateDayTabs();
}

function cancelOficinaEdit() {
  editingOficinaId = null;
  oficinaForm.reset();
  const phoneInput = document.getElementById('oficinaPhoneInput');
  const emailInput = document.getElementById('oficinaEmailInput');
  if (phoneInput) phoneInput.value = '';
  if (emailInput) emailInput.value = '';
  setResponsaveisForm([]);
  cancelOficinaEditButton.hidden = true;
}

function renderOficinas() {
  if (!oficinaList) return;
  setupOficinaSearch();

  const ofSearchEl = document.getElementById('oficinaSearchInput');
  const ofClearEl = document.getElementById('oficinaSearchClearBtn');
  const ofQuery = normalizeSearchText(ofSearchEl ? ofSearchEl.value : '');
  if (ofClearEl) {
    ofClearEl.style.display = (ofSearchEl && ofSearchEl.value.trim()) ? 'flex' : 'none';
  }

  const filteredOficinas = ofQuery
    ? oficinas.filter((oficina) => normalizeSearchText(oficina.name).includes(ofQuery))
    : oficinas;

  oficinaList.innerHTML = filteredOficinas.length
    ? filteredOficinas.map((oficina) => {
      const responsaveisArr = oficina.responsaveis || [];
      const responsaveisHtml = responsaveisArr.length
        ? `<div style="margin-top: 4px; font-size: 0.8rem; color: #4b5563;">Responsáveis: ${responsaveisArr.map(r => escapeHtml(r)).join(', ')}</div>`
        : '<div style="margin-top: 4px; font-size: 0.8rem; color: #9ca3af; font-style: italic;">Nenhum responsável cadastrado</div>';
      
      const contactParts = [];
      if (oficina.phone || oficina.telefone) contactParts.push(`📞 ${escapeHtml(oficina.phone || oficina.telefone)}`);
      if (oficina.email) contactParts.push(`✉️ ${escapeHtml(oficina.email)}`);
      const contactHtml = contactParts.length
        ? `<div style="margin-top: 3px; font-size: 0.78rem; color: #2563eb; font-weight: 600;">${contactParts.join(' &nbsp;|&nbsp; ')}</div>`
        : '';

      return `
      <li class="item-card">
        <header>
          <div>
            <strong>${escapeHtml(oficina.name)}</strong>
            ${responsaveisHtml}
            ${contactHtml}
          </div>
          <div class="actions">
            <button class="action-btn" type="button" data-action="edit-oficina" data-id="${oficina.id}">Editar</button>
            <button class="action-btn" type="button" data-action="delete-oficina" data-id="${oficina.id}">Excluir</button>
          </div>
        </header>
      </li>
    `;
    }).join('')
    : `<li class="empty">${oficinas.length ? 'Nenhuma oficina encontrada com esse nome.' : 'Nenhuma oficina cadastrada.'}</li>`;

  oficinaList.querySelectorAll('[data-action]').forEach((button) => {
    button.addEventListener('click', () => handleOficinaAction(button.dataset.action, button.dataset.id));
  });
}

function handleOficinaAction(action, id) {
  if (action === 'delete-oficina') {
    if (window.confirm('Deseja excluir esta oficina?')) {
      recordDeletedEntity('web-system-oficinas-v1', id);
      oficinas = oficinas.filter((oficina) => oficina.id !== id);
      saveOficinas();
      renderOficinas();
    }
    return;
  }

  const oficina = oficinas.find((entry) => entry.id === id);
  if (!oficina) return;

  editingOficinaId = oficina.id;
  oficinaNameInput.value = oficina.name;
  const phoneInput = document.getElementById('oficinaPhoneInput');
  const emailInput = document.getElementById('oficinaEmailInput');
  if (phoneInput) phoneInput.value = oficina.phone || oficina.telefone || '';
  if (emailInput) emailInput.value = oficina.email || '';
  setResponsaveisForm(oficina.responsaveis || []);
  cancelOficinaEditButton.hidden = false;
  oficinaNameInput.focus();
}

function renderDynamicSurveyFields() {
  if (!dynamicFieldsContainer) return;
  if (!selectedType) {
    dynamicFieldsContainer.innerHTML = '';
    return;
  }

  const officeDropdownHtml = `
    <div style="width: 100%; max-width: 100%; box-sizing: border-box; position: relative;">
      <div style="display: flex; justify-content: space-between; align-items: center; width: 100%; margin-bottom: 4px;">
        <span style="font-size: 0.9rem; font-weight: 600; color: #374151;">🏢 Oficina</span>
        <a href="#" id="quickAddOficina" style="color: #2563eb; font-size: 0.8rem; font-weight: 700; text-decoration: none;">+ Cadastrar Nova</a>
      </div>
      
      <!-- Select nativo em segundo plano para manter integridade de submit e required -->
      <select id="itemOficinaSelect" name="oficinaId" required style="position: absolute; opacity: 0; pointer-events: none; width: 1px; height: 1px; bottom: 0; left: 0;">
        <option value="" disabled selected>${oficinas.length ? 'Selecione a oficina...' : 'Nenhuma oficina cadastrada'}</option>
        ${oficinas.map(o => `<option value="${o.id}">${escapeHtml(o.name)}</option>`).join('')}
      </select>

      <div class="oficina-combobox-wrapper" style="position: relative; width: 100%;">
        <div style="position: relative; display: flex; align-items: center; width: 100%;">
          <input id="itemOficinaComboboxInput" type="text" placeholder="${oficinas.length ? '🔍 Digite para buscar ou clique para selecionar...' : 'Nenhuma oficina cadastrada'}" autocomplete="off" style="width: 100% !important; box-sizing: border-box; padding: 11px 40px 11px 14px; border-radius: 10px; border: 1.5px solid #cbd5e1; font-size: 0.90rem; font-weight: 600; outline: none; background: #ffffff; color: #0f172a; cursor: pointer;" />
          <button id="itemOficinaComboboxClearBtn" type="button" style="display: none; position: absolute; right: 28px; top: 50%; transform: translateY(-50%); background: none; border: none; font-size: 1rem; color: #94a3b8; cursor: pointer; padding: 4px; line-height: 1;">✕</button>
          <button id="itemOficinaComboboxToggleBtn" type="button" style="position: absolute; right: 8px; top: 50%; transform: translateY(-50%); background: none; border: none; font-size: 0.8rem; color: #64748b; cursor: pointer; padding: 4px; line-height: 1;">▼</button>
        </div>
        <ul id="itemOficinaComboboxList" class="oficina-combobox-dropdown" style="display: none; position: absolute; top: calc(100% + 4px); left: 0; right: 0; max-height: 220px; overflow-y: auto; background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 12px; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1); z-index: 70; padding: 4px 0; margin: 0; list-style: none;"></ul>
      </div>
      ${!oficinas.length ? '<span style="color:#ef4444; font-size:0.75rem; margin-top:4px; display:block;">Cadastre uma oficina no menu antes de prosseguir.</span>' : ''}
    </div>
  `;

  let fieldsHtml = '';

  const commonChecklistHtml = `
    <div class="form-toggle-field">
      <span class="status-label">Rebocado?</span>
      <div class="type-buttons-container" data-input-id="input_rebocado">
        <button type="button" class="type-btn" data-value="Sim">Sim</button>
        <button type="button" class="type-btn active" data-value="Não">Não</button>
        <button type="button" class="type-btn" data-value="N/I">N/I</button>
      </div>
      <input type="hidden" id="input_rebocado" name="rebocado" value="Não" />
    </div>

    <div class="form-toggle-field">
      <span class="status-label">Veículo com chave?</span>
      <div class="type-buttons-container" data-input-id="input_chave_veiculo">
        <button type="button" class="type-btn" data-value="Sim">Sim</button>
        <button type="button" class="type-btn" data-value="Não">Não</button>
        <button type="button" class="type-btn active" data-value="N/I">N/I</button>
      </div>
      <input type="hidden" id="input_chave_veiculo" name="chaveVeiculo" value="N/I" />
    </div>

    <div class="form-toggle-field">
      <span class="status-label">Motor funciona?</span>
      <div class="type-buttons-container" data-input-id="input_motor">
        <button type="button" class="type-btn" data-value="Sim">Sim</button>
        <button type="button" class="type-btn active" data-value="Não">Não</button>
        <button type="button" class="type-btn" data-value="N/I">N/I</button>
      </div>
      <input type="hidden" id="input_motor" name="motorFunciona" value="Não" />
    </div>
  `;

  const arCondicionadoHtml = `
    <div class="form-toggle-field">
      <span class="status-label">Ar Condicionado?</span>
      <div class="type-buttons-container" data-input-id="input_ar_condicionado">
        <button type="button" class="type-btn" data-value="Sim">Sim</button>
        <button type="button" class="type-btn" data-value="Não">Não</button>
        <button type="button" class="type-btn active" data-value="N/I">N/I</button>
      </div>
      <input type="hidden" id="input_ar_condicionado" name="arCondicionado" value="N/I" />
    </div>
  `;

  const vehicleExtraChecklistHtml = `
    <div class="form-toggle-field">
      <span class="status-label">Veículo com estepe?</span>
      <div class="type-buttons-container" data-input-id="input_estepe">
        <button type="button" class="type-btn" data-value="Sim">Sim</button>
        <button type="button" class="type-btn active" data-value="Não">Não</button>
        <button type="button" class="type-btn" data-value="N/I">N/I</button>
      </div>
      <input type="hidden" id="input_estepe" name="estepe" value="Não" />
    </div>

    <div class="form-toggle-field">
      <span class="status-label">Macaco?</span>
      <div class="type-buttons-container" data-input-id="input_macaco">
        <button type="button" class="type-btn" data-value="Sim">Sim</button>
        <button type="button" class="type-btn active" data-value="Não">Não</button>
        <button type="button" class="type-btn" data-value="N/I">N/I</button>
      </div>
      <input type="hidden" id="input_macaco" name="macaco" value="Não" />
    </div>

    <div class="form-toggle-field">
      <span class="status-label">Triângulo?</span>
      <div class="type-buttons-container" data-input-id="input_triangulo">
        <button type="button" class="type-btn" data-value="Sim">Sim</button>
        <button type="button" class="type-btn active" data-value="Não">Não</button>
        <button type="button" class="type-btn" data-value="N/I">N/I</button>
      </div>
      <input type="hidden" id="input_triangulo" name="triangulo" value="Não" />
    </div>

    <div class="form-toggle-field">
      <span class="status-label">Chave de roda?</span>
      <div class="type-buttons-container" data-input-id="input_chave">
        <button type="button" class="type-btn" data-value="Sim">Sim</button>
        <button type="button" class="type-btn active" data-value="Não">Não</button>
        <button type="button" class="type-btn" data-value="N/I">N/I</button>
      </div>
      <input type="hidden" id="input_chave" name="chaveRoda" value="Não" />
    </div>

    ${renderRadioFieldHtml()}

    <div class="form-toggle-field">
      <span class="status-label">Parabrisa</span>
      <div class="type-buttons-container" data-input-id="input_parabrisa">
        <button type="button" class="type-btn active" data-value="Bom">Bom</button>
        <button type="button" class="type-btn" data-value="Ruim">Ruim</button>
        <button type="button" class="type-btn" data-value="N/I">N/I</button>
      </div>
      <input type="hidden" id="input_parabrisa" name="parabrisa" value="Bom" />
    </div>

    ${renderBateriaFieldHtml({ fullWidth: true })}

    <div class="form-toggle-field" style="grid-column: 1 / -1;">
      <span class="status-label">Número do Motor?</span>
      <div class="type-buttons-container" data-input-id="input_numero_motor">
        <button type="button" class="type-btn active" data-value="Sim">Sim</button>
        <button type="button" class="type-btn" data-value="Não">Não</button>
      </div>
      <input type="hidden" id="input_numero_motor" name="numeroMotor" value="Sim" />
    </div>
  `;

  const obsHtml = `
    <label style="grid-column: 1 / -1;">
      Observações (Obs.)
      <textarea name="obs" rows="3" placeholder="Ex: tinta tricoat"></textarea>
    </label>
  `;

  const extraFieldsHtml = obsHtml;

  const isDetailed = isDetailedVistoriaEligible(selectedType) && (getCompanyReportTemplate(activeCompanyId) === 'detalhado');

  if (isDetailed) {
    const contactBoxHtml = `
      <div class="detailed-report-contact-box" style="grid-column: 1 / -1; background: #f8fafc; border: 1.5px solid #cbd5e1; border-radius: 12px; padding: 12px; display: grid; gap: 10px; margin-top: 4px;">
        <div style="font-size: 0.84rem; font-weight: 800; color: #1e3a8a; display: flex; align-items: center; gap: 6px;">
          <span>🏢</span> Informações de Contato da Oficina
        </div>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px;">
          <div>
            <label style="font-size: 0.78rem; font-weight: 700; color: #475569; margin-bottom: 3px; display: block;">Contato da Oficina (Responsável)</label>
            <input type="text" id="input_contato_oficina" name="contatoOficina" placeholder="Nome do responsável" style="width: 100%; box-sizing: border-box; padding: 9px 12px; border-radius: 8px; border: 1.5px solid #cbd5e1; font-size: 0.85rem;" />
          </div>
          <div>
            <label style="font-size: 0.78rem; font-weight: 700; color: #475569; margin-bottom: 3px; display: block;">Telefone da Oficina</label>
            <input type="tel" inputmode="numeric" id="input_telefone_oficina" name="telefoneOficina" placeholder="DDD + Telefone" style="width: 100%; box-sizing: border-box; padding: 9px 12px; border-radius: 8px; border: 1.5px solid #cbd5e1; font-size: 0.85rem;" />
          </div>
          <div>
            <label style="font-size: 0.78rem; font-weight: 700; color: #475569; margin-bottom: 3px; display: block;">Email da Oficina</label>
            <input type="email" id="input_email_oficina" name="emailOficina" placeholder="email@oficina.com" style="width: 100%; box-sizing: border-box; padding: 9px 12px; border-radius: 8px; border: 1.5px solid #cbd5e1; font-size: 0.85rem;" />
          </div>
        </div>
      </div>
    `;

    const renderTireRow = (label, prefix, isLast = false) => `
      <div class="tire-row-item compact-suggest-scope" style="position: relative; display: flex; align-items: center; gap: 4px; padding: 6px 0; ${isLast ? '' : 'border-bottom: 1px solid #f1f5f9;'} width: 100%; box-sizing: border-box;">
        <span style="font-size: 0.75rem; font-weight: 800; color: #334155; width: 68px; min-width: 68px; flex: 0 0 68px; white-space: nowrap; text-overflow: ellipsis; overflow: hidden;" title="${label}">${label}:</span>
        <input type="text" name="${prefix}_marca" id="input_${prefix}_marca" data-suggest-type="pneuMarca" autocomplete="off" onfocus="onCompactSuggestionFocus(this)" onclick="onCompactSuggestionFocus(this)" oninput="onCompactSuggestionInputChanged(this)" onkeydown="onCompactSuggestionKeydown(event, this)" placeholder="Marca" style="flex: 2; min-width: 85px; padding: 7px 6px; border-radius: 6px; border: 1.5px solid #cbd5e1; font-size: 0.82rem;" />
        <input type="text" inputmode="numeric" name="${prefix}_medida" id="input_${prefix}_medida" data-suggest-type="pneuMedida" autocomplete="off" onfocus="onCompactSuggestionFocus(this)" onclick="onCompactSuggestionFocus(this)" oninput="onCompactSuggestionInputChanged(this)" onkeydown="onCompactSuggestionKeydown(event, this)" class="tire-size-mask" placeholder="Medida" style="width: 68px; min-width: 68px; flex: 0 0 68px; padding: 7px 3px; border-radius: 6px; border: 1.5px solid #cbd5e1; font-size: 0.80rem; text-align: center; font-weight: 800; color: #0f172a;" />
        <button 
          type="button" 
          onclick="vpCopyTireToSingle('${prefix}')" 
          title="Copiar marca e medida para este pneu" 
          style="padding: 6px 7px; border-radius: 6px; border: 1.5px solid #cbd5e1; background: #f8fafc; color: #2563eb; font-size: 0.78rem; font-weight: 800; cursor: pointer; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center; touch-action: manipulation;"
          onmouseover="this.style.background='#eff6ff'; this.style.borderColor='#93c5fd';" 
          onmouseout="this.style.background='#f8fafc'; this.style.borderColor='#cbd5e1';"
        >
          📋
        </button>
        <div class="type-buttons-container" data-input-id="input_${prefix}_estado" style="display: inline-flex; gap: 2px; flex: 0 0 auto;">
          <button type="button" class="type-btn active" data-value="Bom" style="padding: 7px 8px; font-size: 0.72rem; min-width: 35px; line-height: 1;">Bom</button>
          <button type="button" class="type-btn" data-value="Ruim" style="padding: 7px 8px; font-size: 0.72rem; min-width: 35px; line-height: 1;">Ruim</button>
        </div>
        <input type="hidden" id="input_${prefix}_estado" name="${prefix}_estado" value="Bom" />
        <div class="compact-suggestions-dropdown" onmousedown="event.preventDefault()" style="display: none;"></div>
      </div>
    `;

    const detailedTiresHtml = `
      <div style="grid-column: 1 / -1; background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 12px; padding: 12px 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.03);">
        <div style="font-size: 0.85rem; font-weight: 800; color: #0f172a; margin-bottom: 6px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 6px;">
          <div style="display: flex; align-items: center; gap: 6px;">
            <span>🛞</span> Condições e Medidas dos Pneus
          </div>
          <button 
            type="button" 
            onclick="vpCopyTireToAll()" 
            title="Copiar a marca e medida de referência para todos os 5 pneus"
            style="background: #eff6ff; color: #1e40af; border: 1.5px solid #bfdbfe; border-radius: 6px; padding: 4px 8px; font-size: 0.74rem; font-weight: 800; cursor: pointer; display: flex; align-items: center; gap: 4px; touch-action: manipulation;"
          >
            <span>📋</span> Copiar p/ Todos os Pneus
          </button>
        </div>
        <div style="display: flex; flex-direction: column;">
          ${renderTireRow('PNEU D.D.', 'pneu_dd')}
          ${renderTireRow('PNEU D.E.', 'pneu_de')}
          ${renderTireRow('PNEU T.D.', 'pneu_td')}
          ${renderTireRow('PNEU T.E.', 'pneu_te')}
          ${renderTireRow('ESTEPE', 'estepe', true)}
        </div>
      </div>
    `;

    const detailedImpactAndColorHtml = `
      <div class="form-toggle-field">
        <span class="status-label">Altura do ponto de impacto</span>
        <div style="position: relative; display: flex; align-items: center;">
          <input type="text" inputmode="numeric" id="input_altura_impacto" name="alturaImpacto" placeholder="Ex: 60" style="width: 100%; box-sizing: border-box; padding: 9px 40px 9px 12px; border-radius: 8px; border: 1.5px solid #cbd5e1; font-size: 0.85rem;" />
          <span style="position: absolute; right: 12px; font-weight: 800; color: #64748b; font-size: 0.85rem; pointer-events: none;">cm</span>
        </div>
      </div>

      <div class="form-toggle-field">
        <span class="status-label">Há vestígio de cor nas partes afetadas?</span>
        <div class="type-buttons-container" data-input-id="input_vestigio_cor" style="margin-bottom: 6px;">
          <button type="button" class="type-btn" data-value="Sim">Sim</button>
          <button type="button" class="type-btn active" data-value="Não">Não</button>
        </div>
        <input type="hidden" id="input_vestigio_cor" name="vestigioCor" value="Não" />
        <input type="text" id="input_cor_vestigio" name="corVestigio" placeholder="Digite a cor observada..." style="display: none; width: 100%; box-sizing: border-box; padding: 8px 12px; border-radius: 8px; border: 1.5px solid #cbd5e1; font-size: 0.85rem;" />
      </div>
    `;

    const detailedFluidsHtml = `
      <div style="grid-column: 1 / -1; background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 12px; padding: 10px; box-sizing: border-box;">
        <span class="status-label" style="display: block; font-weight: 800; color: #1e3a8a; margin-bottom: 6px; font-size: 0.82rem;">💧 Níveis de Fluídos</span>
        <div style="display: grid; grid-template-columns: 1.15fr 0.9fr 0.95fr; gap: 4px; align-items: start; width: 100%; box-sizing: border-box;">
          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 6px 4px; text-align: center;">
            <span style="font-size: 0.72rem; font-weight: 800; color: #334155; display: block; margin-bottom: 3px; white-space: nowrap;">Nível Óleo</span>
            <div class="type-buttons-container" data-input-id="input_fluido_oleo" style="display: flex; gap: 2px;">
              <button type="button" class="type-btn active" data-value="OK" style="flex: 1; min-width: 0; padding: 5px 2px; font-size: 0.70rem; line-height: 1;">OK</button>
              <button type="button" class="type-btn" data-value="Baixo" style="flex: 1.2; min-width: 0; padding: 5px 2px; font-size: 0.68rem; line-height: 1;">Baixo</button>
              <button type="button" class="type-btn" data-value="Sem" style="flex: 1; min-width: 0; padding: 5px 2px; font-size: 0.70rem; line-height: 1;">Sem</button>
            </div>
            <input type="hidden" id="input_fluido_oleo" name="fluidoOleo" value="OK" />
          </div>

          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 6px 4px; text-align: center;">
            <span style="font-size: 0.72rem; font-weight: 800; color: #334155; display: block; margin-bottom: 3px; white-space: nowrap;">Arrefec.</span>
            <div class="type-buttons-container" data-input-id="input_fluido_arrefecimento" style="display: flex; gap: 2px;">
              <button type="button" class="type-btn active" data-value="OK" style="flex: 1; min-width: 0; padding: 5px 2px; font-size: 0.70rem; line-height: 1;">OK</button>
              <button type="button" class="type-btn" data-value="SEM" style="flex: 1; min-width: 0; padding: 5px 2px; font-size: 0.70rem; line-height: 1;">SEM</button>
            </div>
            <input type="hidden" id="input_fluido_arrefecimento" name="fluidoArrefecimento" value="OK" />
          </div>

          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 6px 4px; text-align: center;">
            <span style="font-size: 0.72rem; font-weight: 800; color: #334155; display: block; margin-bottom: 3px; white-space: nowrap;">Hidráulico</span>
            <div class="type-buttons-container" data-input-id="input_fluido_hidraulico" style="display: flex; gap: 2px;">
              <button type="button" class="type-btn active" data-value="OK" style="flex: 1; min-width: 0; padding: 5px 2px; font-size: 0.70rem; line-height: 1;">OK</button>
              <button type="button" class="type-btn" data-value="SEM" style="flex: 1; min-width: 0; padding: 5px 2px; font-size: 0.70rem; line-height: 1;">SEM</button>
            </div>
            <input type="hidden" id="input_fluido_hidraulico" name="fluidoHidraulico" value="OK" />
          </div>
        </div>
      </div>
    `;

    const detailedPlacaChassiHtml = `
      <div class="form-toggle-field">
        <span class="status-label">Placa / Chassi</span>
        <div class="type-buttons-container" data-input-id="input_placa_chassi">
          <button type="button" class="type-btn active" data-value="Confere">Confere</button>
          <button type="button" class="type-btn" data-value="Não confere">Não confere</button>
        </div>
        <input type="hidden" id="input_placa_chassi" name="placaChassi" value="Confere" />
      </div>

      ${renderBateriaFieldHtml({ id: 'input_bateria' })}
    `;

    const detailedRessalvasAndEstimateHtml = `
      <div class="form-toggle-field" style="grid-column: 1 / -1;">
        <span class="status-label">Ressalvas?</span>
        <div class="type-buttons-container" data-input-id="input_ressalvas" style="margin-bottom: 6px;">
          <button type="button" class="type-btn" data-value="Sim">Sim</button>
          <button type="button" class="type-btn active" data-value="Não">Não</button>
        </div>
        <input type="hidden" id="input_ressalvas" name="ressalvas" value="Não" />
        
        <div id="containerPecasRessalva" style="display: none; margin-top: 8px; background: #fff7ed; border: 1.5px solid #fdba74; border-radius: 10px; padding: 10px; box-sizing: border-box;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; flex-wrap: wrap; gap: 6px;">
            <label style="font-size: 0.82rem; font-weight: 800; color: #c2410c; margin: 0; display: flex; align-items: center; gap: 4px;">
              <span>⚠️</span> PEÇAS DE RESSALVA (<span id="countPecasRessalva">0</span>)
            </label>
            <div style="display: flex; gap: 6px;">
              <button type="button" onclick="openVehiclePartsForRessalvas()" style="background: #ea580c; color: white; border: none; font-size: 0.76rem; font-weight: 800; padding: 6px 12px; border-radius: 6px; cursor: pointer; display: flex; align-items: center; gap: 4px; box-shadow: 0 2px 4px rgba(234,88,12,0.3);">
                🚗 Selecionar Peças
              </button>
              <button type="button" id="btnLimparRessalvas" onclick="limparPecasRessalva()" style="background: #ffffff; color: #991b1b; border: 1px solid #fca5a5; font-size: 0.72rem; font-weight: 700; padding: 5px 8px; border-radius: 6px; cursor: pointer; display: none;">
                🗑️ Limpar
              </button>
            </div>
          </div>
          <div id="listaPecasRessalvaBadges" style="display: flex; flex-wrap: wrap; gap: 4px; min-height: 24px;">
            <span style="font-size: 0.76rem; color: #9a3412; font-style: italic;">Nenhuma peça selecionada ainda. Toque em "Selecionar Peças" acima.</span>
          </div>
          <input type="hidden" id="input_pecas_ressalva" name="pecasRessalva" value="" />
        </div>
      </div>

      <div class="form-toggle-field" style="grid-column: 1 / -1;">
        <span class="status-label">Estimativa de Tempo de Serviço</span>
        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
          <input type="number" inputmode="numeric" id="input_estimativa_servico" name="estimativaServico" placeholder="0" min="0" style="width: 80px; padding: 9px 12px; border-radius: 8px; border: 1.5px solid #cbd5e1; font-size: 0.90rem; font-weight: 700; text-align: center;" />
          <span style="font-size: 0.85rem; font-weight: 700; color: #334155;">dias úteis após chegada de peças</span>
        </div>
      </div>
    `;

    const detailedEquipmentsHtml = `
      <div class="form-toggle-field">
        <span class="status-label">Macaco?</span>
        <div class="type-buttons-container" data-input-id="input_macaco">
          <button type="button" class="type-btn" data-value="Sim">Sim</button>
          <button type="button" class="type-btn active" data-value="Não">Não</button>
          <button type="button" class="type-btn" data-value="N/I">N/I</button>
        </div>
        <input type="hidden" id="input_macaco" name="macaco" value="Não" />
      </div>

      <div class="form-toggle-field">
        <span class="status-label">Triângulo?</span>
        <div class="type-buttons-container" data-input-id="input_triangulo">
          <button type="button" class="type-btn" data-value="Sim">Sim</button>
          <button type="button" class="type-btn active" data-value="Não">Não</button>
          <button type="button" class="type-btn" data-value="N/I">N/I</button>
        </div>
        <input type="hidden" id="input_triangulo" name="triangulo" value="Não" />
      </div>

      <div class="form-toggle-field">
        <span class="status-label">Chave de roda?</span>
        <div class="type-buttons-container" data-input-id="input_chave">
          <button type="button" class="type-btn" data-value="Sim">Sim</button>
          <button type="button" class="type-btn active" data-value="Não">Não</button>
          <button type="button" class="type-btn" data-value="N/I">N/I</button>
        </div>
        <input type="hidden" id="input_chave" name="chaveRoda" value="Não" />
      </div>

      ${renderRadioFieldHtml()}

      <div class="form-toggle-field">
        <span class="status-label">Parabrisa</span>
        <div class="type-buttons-container" data-input-id="input_parabrisa">
          <button type="button" class="type-btn active" data-value="Bom">Bom</button>
          <button type="button" class="type-btn" data-value="Quebrado">Quebrado</button>
        </div>
        <input type="hidden" id="input_parabrisa" name="parabrisa" value="Bom" />
      </div>
    `;

    fieldsHtml = contactBoxHtml + commonChecklistHtml + detailedTiresHtml + detailedEquipmentsHtml + detailedPlacaChassiHtml + detailedImpactAndColorHtml + detailedFluidsHtml + obsHtml + detailedRessalvasAndEstimateHtml;
  } else if (selectedType === 'Inicial') {
    fieldsHtml = commonChecklistHtml + arCondicionadoHtml + vehicleExtraChecklistHtml + extraFieldsHtml;
  } else if (selectedType === 'Moto') {
    fieldsHtml = commonChecklistHtml + extraFieldsHtml;
  } else if (selectedType === 'Roubo Recuperado') {
    fieldsHtml = commonChecklistHtml + arCondicionadoHtml + vehicleExtraChecklistHtml + extraFieldsHtml;
  } else if (selectedType === 'Incêndio') {
    fieldsHtml = commonChecklistHtml + arCondicionadoHtml + vehicleExtraChecklistHtml + `
      <label style="grid-column: 1 / -1;">
        Ponto de Origem do Incêndio
        <input type="text" name="origemIncendio" placeholder="Ex: Compartimento do motor" />
      </label>
      
      <div class="form-toggle-field" style="grid-column: 1 / -1;">
        <span class="status-label">Avaliação do Sistema de Combustível e Fluidos</span>
        <div class="type-buttons-container inc-toggle-obs" data-input-id="input_sistema_combustivel" data-obs-id="input_obs_sistema_combustivel">
          <button type="button" class="type-btn active" data-value="Ok">Ok</button>
          <button type="button" class="type-btn" data-value="Parcialmente Avariado">Parcialmente Avariado</button>
          <button type="button" class="type-btn" data-value="Totalmente Avariado">Totalmente Avariado</button>
          <button type="button" class="type-btn" data-value="Obs">Obs</button>
        </div>
        <input type="hidden" id="input_sistema_combustivel" name="sistemaCombustivel" value="Ok" />
        <input type="text" id="input_obs_sistema_combustivel" name="obsSistemaCombustivel" placeholder="Digite a observação do sistema de combustível..." style="display: none; margin-top: 6px; width: 100%; box-sizing: border-box;" />
      </div>

      <div class="form-toggle-field" style="grid-column: 1 / -1;">
        <span class="status-label">Avaliação do Sistema Elétrico</span>
        <div class="type-buttons-container inc-toggle-obs" data-input-id="input_sistema_eletrico" data-obs-id="input_obs_sistema_eletrico">
          <button type="button" class="type-btn active" data-value="Ok">Ok</button>
          <button type="button" class="type-btn" data-value="Parcialmente Avariado">Parcialmente Avariado</button>
          <button type="button" class="type-btn" data-value="Totalmente Avariado">Totalmente Avariado</button>
          <button type="button" class="type-btn" data-value="Obs">Obs</button>
        </div>
        <input type="hidden" id="input_sistema_eletrico" name="sistemaEletrico" value="Ok" />
        <input type="text" id="input_obs_sistema_eletrico" name="obsSistemaEletrico" placeholder="Digite a observação do sistema elétrico..." style="display: none; margin-top: 6px; width: 100%; box-sizing: border-box;" />
      </div>

      <div class="form-toggle-field" style="grid-column: 1 / -1;">
        <span class="status-label">Resíduos de Extinção do Incêndio?</span>
        <div class="type-buttons-container inc-toggle-obs" data-input-id="input_residuos" data-obs-id="input_obs_residuos">
          <button type="button" class="type-btn" data-value="Sim">Sim</button>
          <button type="button" class="type-btn active" data-value="Não">Não</button>
          <button type="button" class="type-btn" data-value="Obs">Obs</button>
        </div>
        <input type="hidden" id="input_residuos" name="residuosExtincao" value="Não" />
        <input type="text" id="input_obs_residuos" name="obsResiduosExtincao" placeholder="Digite a observação dos resíduos de extinção..." style="display: none; margin-top: 6px; width: 100%; box-sizing: border-box;" />
      </div>

      <div class="form-toggle-field">
        <span class="status-label">Tanque de combustível foi afetado?</span>
        <div class="type-buttons-container" data-input-id="input_tanque">
          <button type="button" class="type-btn" data-value="Sim">Sim</button>
          <button type="button" class="type-btn active" data-value="Não">Não</button>
          <button type="button" class="type-btn" data-value="N/I">N/I</button>
        </div>
        <input type="hidden" id="input_tanque" name="tanqueAfetado" value="Não" />
      </div>
    ` + extraFieldsHtml;
  } else if (selectedType === 'Enchente') {
    fieldsHtml = commonChecklistHtml + arCondicionadoHtml + vehicleExtraChecklistHtml + `
      <div class="form-toggle-field">
        <span class="status-label">Vestígios de água no óleo do motor?</span>
        <div class="type-buttons-container" data-input-id="input_oleo">
          <button type="button" class="type-btn" data-value="Sim">Sim</button>
          <button type="button" class="type-btn active" data-value="Não">Não</button>
          <button type="button" class="type-btn" data-value="N/I">N/I</button>
        </div>
        <input type="hidden" id="input_oleo" name="aguaOleo" value="Não" />
      </div>

      <div class="form-toggle-field">
        <span class="status-label">Vestígios de água nas velas?</span>
        <div class="type-buttons-container" data-input-id="input_velas">
          <button type="button" class="type-btn" data-value="Sim">Sim</button>
          <button type="button" class="type-btn active" data-value="Não">Não</button>
          <button type="button" class="type-btn" data-value="N/I">N/I</button>
        </div>
        <input type="hidden" id="input_velas" name="aguaVelas" value="Não" />
      </div>

      <div class="form-toggle-field">
        <span class="status-label">Vestígios de água nos faróis?</span>
        <div class="type-buttons-container" data-input-id="input_farois">
          <button type="button" class="type-btn" data-value="Sim">Sim</button>
          <button type="button" class="type-btn active" data-value="Não">Não</button>
          <button type="button" class="type-btn" data-value="N/I">N/I</button>
        </div>
        <input type="hidden" id="input_farois" name="aguaFarois" value="Não" />
      </div>

      <div class="form-toggle-field">
        <span class="status-label">Vestígios de água nas lanternas?</span>
        <div class="type-buttons-container" data-input-id="input_lanternas">
          <button type="button" class="type-btn" data-value="Sim">Sim</button>
          <button type="button" class="type-btn active" data-value="Não">Não</button>
          <button type="button" class="type-btn" data-value="N/I">N/I</button>
        </div>
        <input type="hidden" id="input_lanternas" name="aguaLanternas" value="Não" />
      </div>

      <div class="form-toggle-field">
        <span class="status-label">Vestígios de água no filtro?</span>
        <div class="type-buttons-container" data-input-id="input_filtro">
          <button type="button" class="type-btn" data-value="Sim">Sim</button>
          <button type="button" class="type-btn active" data-value="Não">Não</button>
          <button type="button" class="type-btn" data-value="N/I">N/I</button>
        </div>
        <input type="hidden" id="input_filtro" name="aguaFiltro" value="Não" />
      </div>

      <div class="form-toggle-field">
        <span class="status-label">Motor travado?</span>
        <div class="type-buttons-container" data-input-id="input_travado">
          <button type="button" class="type-btn" data-value="Sim">Sim</button>
          <button type="button" class="type-btn active" data-value="Não">Não</button>
          <button type="button" class="type-btn" data-value="N/I">N/I</button>
        </div>
        <input type="hidden" id="input_travado" name="motorTravado" value="Não" />
      </div>

      <label>
        Altura da água
        <input type="text" name="alturaAgua" placeholder="Ex: Acima dos bancos" />
      </label>
    ` + extraFieldsHtml;
  } else if (selectedType === 'Vistoria Rio log') {
    const avariasHtml = `
      <label style="grid-column: 1 / -1;">
        Avarias (uma por linha)
        <textarea name="avarias" rows="4" placeholder="Ex:&#10;Para-choque dianteiro avariado&#10;Farol LE quebrado"></textarea>
      </label>
    `;
    fieldsHtml = commonChecklistHtml + vehicleExtraChecklistHtml + obsHtml + avariasHtml;
  } else if (selectedType === 'Complemento') {
    const complementoHtml = `
      <div class="complemento-columns-row" style="grid-column: 1 / -1; display: grid; grid-template-columns: 1fr 1fr; gap: 10px; width: 100%; box-sizing: border-box;">
        <div style="display: flex; flex-direction: column; width: 100%;">
          <label style="margin-bottom: 6px; font-weight: 700; color: #1e293b; font-size: 0.9rem; display: flex; align-items: center; gap: 4px;">
            <span>🔁 Trocas</span>
          </label>
          <textarea name="trocas" rows="6" placeholder="Digite as trocas (uma por linha)..." style="width: 100%; box-sizing: border-box; resize: vertical; border-radius: 12px; padding: 10px;"></textarea>
        </div>
        <div style="display: flex; flex-direction: column; width: 100%;">
          <label style="margin-bottom: 6px; font-weight: 700; color: #1e293b; font-size: 0.9rem; display: flex; align-items: center; gap: 4px;">
            <span>🔧 Reparos</span>
          </label>
          <textarea name="reparos" rows="6" placeholder="Digite os reparos (um por linha)..." style="width: 100%; box-sizing: border-box; resize: vertical; border-radius: 12px; padding: 10px;"></textarea>
        </div>
      </div>
      <label style="grid-column: 1 / -1; width: 100%;">
        <span class="status-label" style="margin-bottom: 6px; font-weight: 700; color: #1e293b;">Obs.:</span>
        <textarea name="obs" rows="4" placeholder="Campo livre para digitar com quebra de linha..." style="width: 100%; box-sizing: border-box; resize: vertical; border-radius: 12px; padding: 10px;"></textarea>
      </label>
    `;
    fieldsHtml = complementoHtml;
  } else if (selectedType === 'Pós entrega') {
    const reclamacaoHtml = `
      <label style="grid-column: 1 / -1;">
        Reclamação
        <textarea name="reclamacao" rows="4" placeholder="Digite a reclamação..."></textarea>
      </label>
    `;
    fieldsHtml = reclamacaoHtml + obsHtml;
  } else if (selectedType === '+ Fotos') {
    fieldsHtml = obsHtml;
  } else if (selectedType === 'Vistoria final') {
    const finalChecklistHtml = `
      <div class="form-toggle-field">
        <span class="status-label">Veículo com chave?</span>
        <div class="type-buttons-container" data-input-id="input_chave_veiculo">
          <button type="button" class="type-btn active" data-value="Sim">Sim</button>
          <button type="button" class="type-btn" data-value="Não">Não</button>
          <button type="button" class="type-btn" data-value="N/I">N/I</button>
        </div>
        <input type="hidden" id="input_chave_veiculo" name="chaveVeiculo" value="Sim" />
      </div>

      <div class="form-toggle-field">
        <span class="status-label">Motor funciona?</span>
        <div class="type-buttons-container" data-input-id="input_motor">
          <button type="button" class="type-btn active" data-value="Sim">Sim</button>
          <button type="button" class="type-btn" data-value="Não">Não</button>
          <button type="button" class="type-btn" data-value="N/I">N/I</button>
        </div>
        <input type="hidden" id="input_motor" name="motorFunciona" value="Sim" />
      </div>

      <div class="form-toggle-field">
        <span class="status-label">Ar Condicionado?</span>
        <div class="type-buttons-container" data-input-id="input_ar_condicionado">
          <button type="button" class="type-btn active" data-value="Sim">Sim</button>
          <button type="button" class="type-btn" data-value="Não">Não</button>
          <button type="button" class="type-btn" data-value="N/I">N/I</button>
        </div>
        <input type="hidden" id="input_ar_condicionado" name="arCondicionado" value="Sim" />
      </div>
    `;

    const avaliacaoHtml = `
      <div class="avaliacao-box" style="grid-column: 1 / -1;">
        <label style="margin-bottom: 6px; font-weight: 600; color: #1e293b;">Adicionar item na Avaliação</label>
        <div class="avaliacao-input-row">
          <input type="text" id="avaliacaoItemInput" placeholder="Ex: Acabamento LE do para-lama está quebrado..." />
          <button type="button" id="btnSalvarAvaliacao" class="btn-salvar-avaliacao">💾 Salvar Avaliação</button>
        </div>
        <label style="margin-top: 10px; font-weight: 600; color: #1e293b;">
          Avaliação (Itens Salvos)
          <textarea id="avaliacaoTextarea" name="avaliacao" rows="5" placeholder="1- Item de avaliação&#10;2- Outro item..."></textarea>
        </label>
      </div>
    `;

    fieldsHtml = finalChecklistHtml + avaliacaoHtml + obsHtml;
  }

  dynamicFieldsContainer.innerHTML = officeDropdownHtml + fieldsHtml;

  // Selecionar automaticamente a oficina "Rio Log" para "Vistoria Rio log"
  if (selectedType === 'Vistoria Rio log') {
    let rioLogOficina = oficinas.find(o => o.name.toLowerCase() === 'rio log');
    if (!rioLogOficina) {
      rioLogOficina = {
        id: Date.now().toString(),
        name: 'Rio Log'
      };
      oficinas.push(rioLogOficina);
      saveOficinas();
      renderOficinas();
      renderDynamicSurveyFields();
      return;
    }
    const selectEl = document.getElementById('itemOficinaSelect');
    if (selectEl) {
      selectEl.value = rioLogOficina.id;
      const inputEl = document.getElementById('itemOficinaComboboxInput');
      if (inputEl) inputEl.value = rioLogOficina.name;
      const clearBtn = document.getElementById('itemOficinaComboboxClearBtn');
      if (clearBtn) clearBtn.style.display = 'block';
    }
  }

  const quickAdd = dynamicFieldsContainer.querySelector('#quickAddOficina');
  if (quickAdd) {
    quickAdd.addEventListener('click', (e) => {
      e.preventDefault();
      openQuickAddOficinaModal('vistoria');
    });
  }

  // Bind events for dynamic elements
  dynamicFieldsContainer.querySelectorAll('.type-buttons-container .type-btn').forEach((btn) => {
    btn.addEventListener('click', (event) => {
      const container = btn.closest('.type-buttons-container');
      const inputId = container.dataset.inputId;
      const input = document.getElementById(inputId);
      const value = btn.dataset.value;

      if (input) input.value = value;

      container.querySelectorAll('.type-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.value === value);
      });

      if (container.classList.contains('radio-toggle')) {
        const brandInput = document.getElementById('input_radio_brand');
        if (brandInput) {
          const showBrand = isRadioBrandMode(value);
          brandInput.style.display = showBrand ? 'block' : 'none';
          brandInput.required = showBrand;
          if (showBrand) {
            setTimeout(() => {
              brandInput.focus();
              renderCompactSuggestions(brandInput, 'focus');
            }, 50);
          } else {
            closeCompactSuggestions(brandInput);
          }
        }
      }

      if (container.dataset.obsId) {
        const obsInput = document.getElementById(container.dataset.obsId);
        if (obsInput) {
          obsInput.style.display = value === 'Obs' ? 'block' : 'none';
          if (value === 'Obs') {
            setTimeout(() => obsInput.focus(), 50);
          }
        }
      }

      if (inputId === 'input_vestigio_cor') {
        const corInput = document.getElementById('input_cor_vestigio');
        if (corInput) {
          corInput.style.display = value === 'Sim' ? 'block' : 'none';
          if (value === 'Sim') setTimeout(() => corInput.focus(), 50);
        }
      }

      if (inputId === 'input_ressalvas') {
        const containerPecas = document.getElementById('containerPecasRessalva');
        if (containerPecas) {
          containerPecas.style.display = value === 'Sim' ? 'block' : 'none';
          if (value === 'Sim') {
            if (typeof renderPecasRessalvaBadges === 'function') {
              renderPecasRessalvaBadges();
            }
            const pInput = document.getElementById('input_pecas_ressalva');
            if (!pInput || !pInput.value || !pInput.value.trim()) {
              setTimeout(() => {
                if (typeof openVehiclePartsForRessalvas === 'function') {
                  openVehiclePartsForRessalvas();
                }
              }, 120);
            }
          } else {
            if (typeof limparPecasRessalva === 'function') {
              limparPecasRessalva(true);
            }
          }
        }
      }

      // Custom rule 1: If motor doesn't work, set arCondicionado to "Não"
      if (inputId === 'input_motor' && value === 'Não') {
        const arInput = document.getElementById('input_ar_condicionado');
        if (arInput) {
          arInput.value = 'Não';
          const arContainer = dynamicFieldsContainer.querySelector('.type-buttons-container[data-input-id="input_ar_condicionado"]');
          if (arContainer) {
            arContainer.querySelectorAll('.type-btn').forEach((b) => {
              b.classList.toggle('active', b.dataset.value === 'Não');
            });
          }
        }
      }

      // Custom rule 2: If numeroMotor is "Não", add default text to obs field
      if (inputId === 'input_numero_motor') {
        const obsTextarea = dynamicFieldsContainer.querySelector('textarea[name="obs"]');
        if (obsTextarea) {
          const msg = "Número do motor Inacessível, devido a natureza do evento conforme mostra em vídeo enviado.";
          if (value === 'Não') {
            if (!obsTextarea.value.includes(msg)) {
              if (obsTextarea.value.trim() === '') {
                obsTextarea.value = msg;
              } else {
                obsTextarea.value += "\n" + msg;
              }
            }
          } else if (value === 'Sim') {
            obsTextarea.value = obsTextarea.value.replace(msg, "").replace(/\n+/g, "\n").trim();
          }
        }
      }
    });
  });

  // Configuração do botão "Salvar Avaliação" para Vistoria Final
  const btnSalvar = dynamicFieldsContainer.querySelector('#btnSalvarAvaliacao');
  const inputAvaliacao = dynamicFieldsContainer.querySelector('#avaliacaoItemInput');
  const textareaAvaliacao = dynamicFieldsContainer.querySelector('#avaliacaoTextarea');

  if (btnSalvar && inputAvaliacao && textareaAvaliacao) {
    const handleSalvarAvaliacao = () => {
      let val = inputAvaliacao.value.trim();
      if (!val) return;

      // Remove numeração manual se o usuário já tiver digitado (ex: "1- ", "1. ")
      val = val.replace(/^[0-9]+[\s\.\-]+/, '').trim();
      if (!val) return;

      const lines = textareaAvaliacao.value.split('\n').map(l => l.trim()).filter(Boolean);
      const nextNum = lines.length + 1;
      const newLine = `${nextNum}- ${val}`;

      if (textareaAvaliacao.value.trim().length > 0) {
        textareaAvaliacao.value = textareaAvaliacao.value.trim() + '\n' + newLine;
      } else {
        textareaAvaliacao.value = newLine;
      }

      inputAvaliacao.value = '';
      inputAvaliacao.focus();
    };

    btnSalvar.addEventListener('click', (e) => {
      e.preventDefault();
      handleSalvarAvaliacao();
    });

    inputAvaliacao.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSalvarAvaliacao();
      }
    });
  }

  // Máscara dinâmica para campos de medida dos pneus (xxx/xx-xx)
  dynamicFieldsContainer.querySelectorAll('.tire-size-mask').forEach(inp => {
    inp.addEventListener('input', (e) => {
      e.target.value = formatTireSize(e.target.value);
    });
  });

  // Initialize searchable combobox in the dynamic fields form
  setupItemFormOficinaCombobox();
}

function formatTireSize(val) {
  if (!val) return '';
  const digits = String(val).replace(/\D/g, '').slice(0, 7);
  if (digits.length <= 3) return digits;
  if (digits.length <= 5) return digits.slice(0, 3) + '/' + digits.slice(3);
  return digits.slice(0, 3) + '/' + digits.slice(3, 5) + '-' + digits.slice(5);
}
window.formatTireSize = formatTireSize;

window.renderPecasRessalvaBadges = function(customText = null) {
  const inputEl = document.getElementById('input_pecas_ressalva');
  const badgesContainer = document.getElementById('listaPecasRessalvaBadges');
  const countEl = document.getElementById('countPecasRessalva');
  const btnLimpar = document.getElementById('btnLimparRessalvas');
  if (!badgesContainer) return;

  const text = customText !== null ? customText : (inputEl ? inputEl.value : '');
  const pieces = (text || '').split('\n').map(p => p.trim()).filter(Boolean);

  if (countEl) countEl.textContent = pieces.length;
  if (btnLimpar) btnLimpar.style.display = pieces.length > 0 ? 'inline-block' : 'none';

  if (pieces.length === 0) {
    badgesContainer.innerHTML = '<span style="font-size: 0.76rem; color: #9a3412; font-style: italic;">Nenhuma peça selecionada ainda. Toque em "Selecionar Peças" acima.</span>';
    return;
  }

  badgesContainer.innerHTML = pieces.map(name => `
    <span style="display: inline-flex; align-items: center; gap: 4px; background: #ffffff; border: 1.5px solid #fdba74; color: #c2410c; font-size: 0.76rem; font-weight: 700; padding: 4px 8px; border-radius: 6px; box-shadow: 0 1px 2px rgba(0,0,0,0.04);">
      <span>⚠️ ${escapeHtml(name)}</span>
      <button type="button" onclick="removerPecaRessalva('${escapeHtml(name)}')" title="Remover esta peça" style="background: none; border: none; color: #ea580c; font-weight: 900; font-size: 0.80rem; cursor: pointer; padding: 0 2px; line-height: 1;">✕</button>
    </span>
  `).join('');
};

window.removerPecaRessalva = function(nameToRemove) {
  const inputEl = document.getElementById('input_pecas_ressalva');
  if (!inputEl) return;
  const pieces = inputEl.value.split('\n').map(p => p.trim()).filter(Boolean);
  const filtered = pieces.filter(p => p.toLowerCase() !== (nameToRemove || '').toLowerCase());
  inputEl.value = filtered.join('\n');
  renderPecasRessalvaBadges();
};

window.limparPecasRessalva = function(silent = false) {
  const inputEl = document.getElementById('input_pecas_ressalva');
  if (inputEl) inputEl.value = '';
  renderPecasRessalvaBadges();
};

const IGNORED_COMMON_SUGGESTION_VALUES = new Set([
  '',
  'sem',
  'ausente',
  'n/i',
  'ni',
  'nao informado',
  's/n',
  'nao',
  '-'
]);

const IGNORED_RADIO_SUGGESTION_VALUES = new Set([
  ...IGNORED_COMMON_SUGGESTION_VALUES,
  'outra',
  'outro',
  'original',
  'marca'
]);

function makeTextSuggestionConfig(fieldLabel, defaults, extractValues, ignoredValues = IGNORED_COMMON_SUGGESTION_VALUES) {
  return {
    fieldLabel,
    defaults,
    ignoredValues,
    extractValues,
    normalizeKey: (val) => normalizeSearchText(val),
    formatLabel: (val) => String(val || '').trim(),
    normalizeQuery: (raw) => normalizeSearchText(raw),
    matchCandidate: (entry, query) => normalizeSearchText(entry.label).includes(query),
    startsCandidate: (entry, query) => normalizeSearchText(entry.label).startsWith(query),
    minLength: 2,
    maxItems: 10
  };
}

function isRadioBrandMode(value) {
  return value === 'Marca' || value === 'Outra';
}

const SUGGESTION_FIELD_CONFIGS = {
  bateria: makeTextSuggestionConfig(
    'Bateria',
    [
      'Moura', 'Heliar', 'Tudor', 'Zetta', 'Cral', 'Bosch',
      'ACDelco', 'Freedom', 'Pioneiro', 'Kondor', 'Baterax',
      'Route', 'Erbs', 'Reifor', 'Exide'
    ],
    (details) => [details.bateria]
  ),
  pneuMarca: makeTextSuggestionConfig(
    'Marca do Pneu',
    [
      'Pirelli', 'Goodyear', 'Michelin', 'Bridgestone', 'Firestone',
      'Continental', 'Dunlop', 'Hankook', 'Yokohama', 'Kumho',
      'Westlake', 'Linglong', 'Xbri', 'Formula', 'Fate'
    ],
    (details) => [
      details.pneu_dd_marca,
      details.pneu_de_marca,
      details.pneu_td_marca,
      details.pneu_te_marca,
      details.estepe_marca
    ]
  ),
  pneuMedida: {
    fieldLabel: 'Medida do Pneu',
    defaults: [
      '175/70-14', '175/65-14', '185/65-15', '185/60-15', '195/55-15',
      '195/65-15', '205/55-16', '205/60-16', '215/65-16', '225/45-17',
      '165/70-14', '185/70-14', '195/60-15', '215/55-17', '235/60-18'
    ],
    ignoredValues: IGNORED_COMMON_SUGGESTION_VALUES,
    extractValues: (details) => [
      details.pneu_dd_medida,
      details.pneu_de_medida,
      details.pneu_td_medida,
      details.pneu_te_medida,
      details.estepe_medida
    ],
    normalizeKey: (val) => {
      const digits = String(val || '').replace(/\D/g, '').slice(0, 7);
      return digits.length >= 4 ? digits : '';
    },
    formatLabel: (val) => {
      const digits = String(val || '').replace(/\D/g, '').slice(0, 7);
      return digits.length >= 4 ? formatTireSize(digits) : '';
    },
    normalizeQuery: (raw) => String(raw || '').replace(/\D/g, '').slice(0, 7),
    matchCandidate: (entry, query) => entry.key.includes(query),
    startsCandidate: (entry, query) => entry.key.startsWith(query),
    minLength: 4,
    maxItems: 10
  },
  radioBrand: makeTextSuggestionConfig(
    'Marca do Rádio',
    [
      'Pioneer', 'Pósitron', 'Multilaser', 'Sony', 'Kenwood', 'Alpine',
      'JVC', 'Roadstar', 'First Option', 'H-Buster', 'Clarion',
      'Napoli', 'Philco', 'Lenoxx', 'Taramps'
    ],
    (details) => {
      if (!details || details.radio === 'Original' || details.radio === 'N/I') return [];
      return [details.radioBrand];
    },
    IGNORED_RADIO_SUGGESTION_VALUES
  ),
  vkAddress: {
    ...makeTextSuggestionConfig('Endereços', [], () => [], IGNORED_COMMON_SUGGESTION_VALUES),
    isVerticalList: true,
    minLength: 2,
    maxItems: 5,
    matchCandidate: (entry, query) => matchesUnifiedQuery(query, [entry.label]),
    getDynamicItems: () => (typeof getValorKmAddressCandidates === 'function' ? getValorKmAddressCandidates() : [])
  }
};

function renderRadioFieldHtml() {
  return `
    <div class="form-toggle-field" style="grid-column: 1 / -1;">
      <span class="status-label">Rádio / Marca</span>
      <div class="type-buttons-container radio-toggle" data-input-id="input_radio" style="margin-bottom: 8px;">
        <button type="button" class="type-btn active" data-value="Original">Original</button>
        <button type="button" class="type-btn" data-value="Marca">Marca</button>
        <button type="button" class="type-btn" data-value="N/I">N/I</button>
      </div>
      <input type="hidden" id="input_radio" name="radio" value="Original" />
      <div class="compact-suggest-scope">
        <input type="text" id="input_radio_brand" name="radioBrand" data-suggest-type="radioBrand" autocomplete="off" onfocus="onCompactSuggestionFocus(this)" onclick="onCompactSuggestionFocus(this)" oninput="onCompactSuggestionInputChanged(this)" onkeydown="onCompactSuggestionKeydown(event, this)" placeholder="Digite a marca do rádio" style="display: none; width: 100%; box-sizing: border-box;" />
        <div class="compact-suggestions-dropdown" onmousedown="event.preventDefault()" style="display: none;"></div>
      </div>
    </div>
  `;
}

function renderBateriaFieldHtml(options = {}) {
  const idAttr = options.id ? `id="${escapeHtml(options.id)}" ` : '';
  const fieldStyle = options.fullWidth ? ' style="grid-column: 1 / -1;"' : '';
  return `
    <div class="form-toggle-field"${fieldStyle}>
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; flex-wrap: wrap; gap: 4px;">
        <span class="status-label" style="margin: 0;">Bateria / Marca</span>
        <div class="bateria-quick-options" style="display: inline-flex; gap: 4px;">
          <button type="button" class="btn-bat-opt btn-bat-sem" onclick="setBateriaOption(this, 'Sem')" style="background: #f1f5f9; border: 1.5px solid #cbd5e1; color: #475569; font-size: 0.74rem; font-weight: 700; padding: 3px 10px; border-radius: 6px; cursor: pointer; transition: all 0.15s ease;">
            Sem
          </button>
          <button type="button" class="btn-bat-opt btn-bat-ni" onclick="setBateriaOption(this, 'N/I')" style="background: #f1f5f9; border: 1.5px solid #cbd5e1; color: #475569; font-size: 0.74rem; font-weight: 700; padding: 3px 10px; border-radius: 6px; cursor: pointer; transition: all 0.15s ease;">
            N/I
          </button>
        </div>
      </div>
      <div class="compact-suggest-scope">
        <input type="text" ${idAttr}name="bateria" data-suggest-type="bateria" autocomplete="off" onfocus="onCompactSuggestionFocus(this)" onclick="onCompactSuggestionFocus(this)" oninput="onCompactSuggestionInputChanged(this)" onkeydown="onCompactSuggestionKeydown(event, this)" placeholder="Marca da bateria (ou selecione Sem / N/I)" style="width: 100%; box-sizing: border-box; padding: 9px 12px; border-radius: 8px; border: 1.5px solid #cbd5e1; font-size: 0.85rem;" />
        <div class="compact-suggestions-dropdown" onmousedown="event.preventDefault()" style="display: none;"></div>
      </div>
    </div>
  `;
}

function getCompactFieldSuggestions(fieldType, rawQuery = '', mode = 'input') {
  const cfg = SUGGESTION_FIELD_CONFIGS[fieldType];
  if (!cfg) return [];

  const statsMap = new Map();

  cfg.defaults.forEach((itemVal, index) => {
    const key = cfg.normalizeKey(itemVal);
    if (!key) return;
    statsMap.set(key, {
      key,
      label: itemVal,
      count: 0,
      defaultOrder: index,
      isDefault: true
    });
  });

  if (typeof cfg.getDynamicItems === 'function') {
    cfg.getDynamicItems().forEach((dynItem, dynIdx) => {
      const label = dynItem && dynItem.label ? String(dynItem.label).trim() : '';
      const key = cfg.normalizeKey(label);
      if (!key || !label || key.length < (cfg.minLength || 2)) return;
      if (!statsMap.has(key)) {
        statsMap.set(key, {
          key,
          label,
          count: dynItem.count || 1,
          defaultOrder: dynIdx,
          isDefault: false
        });
      }
    });
  }

  if (Array.isArray(items)) {
    items.forEach((item) => {
      const details = item && item.details ? item.details : null;
      if (!details) return;
      const extracted = cfg.extractValues(details);
      extracted.forEach((rawVal) => {
        const rawStr = rawVal ? String(rawVal).trim() : '';
        const rawNorm = normalizeSearchText(rawStr);
        if (!rawStr || cfg.ignoredValues.has(rawNorm)) return;

        const key = cfg.normalizeKey(rawStr);
        const label = cfg.formatLabel(rawStr);
        if (!key || !label || key.length < (cfg.minLength || 2)) return;

        if (statsMap.has(key)) {
          const entry = statsMap.get(key);
          entry.count += 1;
          if (!entry.isDefault && /[A-ZÀ-Ü]/.test(label) && !/[A-ZÀ-Ü]/.test(entry.label)) {
            entry.label = label;
          }
        } else {
          statsMap.set(key, {
            key,
            label,
            count: 1,
            defaultOrder: cfg.defaults.length + statsMap.size,
            isDefault: false
          });
        }
      });
    });
  }

  const sortAndFilter = (qVal) => {
    const list = Array.from(statsMap.values()).filter((entry) => {
      if (!qVal) return true;
      return cfg.matchCandidate(entry, qVal);
    });

    list.sort((a, b) => {
      if (qVal) {
        const aStarts = cfg.startsCandidate(a, qVal);
        const bStarts = cfg.startsCandidate(b, qVal);
        if (aStarts !== bStarts) return aStarts ? -1 : 1;
      }
      if (b.count !== a.count) return b.count - a.count;
      if (a.defaultOrder !== b.defaultOrder) return a.defaultOrder - b.defaultOrder;
      return a.label.localeCompare(b.label, 'pt-BR');
    });

    return list.slice(0, cfg.maxItems || 10);
  };

  const rawNorm = normalizeSearchText(rawQuery);
  const query = cfg.ignoredValues.has(rawNorm) ? '' : cfg.normalizeQuery(rawQuery);
  let results = sortAndFilter(query);

  if (mode === 'focus' && query && results.length === 1 && results[0].key === cfg.normalizeKey(rawQuery)) {
    results = sortAndFilter('');
  }

  return results;
}

function closeCompactSuggestions(targetEl, event) {
  if (event) event.stopPropagation();
  const scope = targetEl && targetEl.closest
    ? (targetEl.closest('.compact-suggest-scope') || targetEl.closest('.form-toggle-field'))
    : null;
  const dropdown = scope ? scope.querySelector('.compact-suggestions-dropdown') : null;
  if (dropdown) {
    dropdown.style.display = 'none';
  }
}
window.closeCompactSuggestions = closeCompactSuggestions;
window.closeBateriaSuggestions = closeCompactSuggestions;

function closeAllCompactSuggestions(exceptScope = null) {
  document.querySelectorAll('.compact-suggestions-dropdown').forEach((el) => {
    if (exceptScope && el.closest('.compact-suggest-scope') === exceptScope) return;
    el.style.display = 'none';
  });
}
window.closeAllCompactSuggestions = closeAllCompactSuggestions;
window.closeAllBateriaSuggestions = closeAllCompactSuggestions;

function renderCompactSuggestions(input, mode = 'input') {
  if (!input) return;
  const fieldType = input.dataset.suggestType || (input.name === 'bateria' ? 'bateria' : '');
  const cfg = SUGGESTION_FIELD_CONFIGS[fieldType];
  if (!cfg) return;

  const scope = input.closest('.compact-suggest-scope');
  const dropdown = scope ? scope.querySelector('.compact-suggestions-dropdown') : null;
  if (!dropdown) return;

  closeAllCompactSuggestions(scope);

  if (fieldType === 'vkAddress') {
    const savedSuggestions = getCompactFieldSuggestions(fieldType, input.value, mode);
    const rawTrim = String(input.value || '').trim();
    const normQuery = normalizeSearchText(rawTrim);
    const cachedOnline = (typeof vkLiveAddrSuggestionsCache !== 'undefined' && normQuery)
      ? (vkLiveAddrSuggestionsCache.get(normQuery) || null)
      : null;
    const canSearchOnline = rawTrim.length >= 3 && !(mode === 'focus' && typeof vkGeocodeCache !== 'undefined' && vkGeocodeCache.has(normQuery));
    const needsOnline = canSearchOnline && cachedOnline === null;

    if (typeof renderValorKmAddressDropdown === 'function') {
      renderValorKmAddressDropdown(input, savedSuggestions, cachedOnline || [], needsOnline);
    }
    if (needsOnline && typeof scheduleLiveValorKmAddressSearch === 'function') {
      scheduleLiveValorKmAddressSearch(input, rawTrim);
    }
    return;
  }

  const suggestions = getCompactFieldSuggestions(fieldType, input.value, mode);
  const curKey = cfg.normalizeKey(input.value || '');

  if (
    !suggestions.length ||
    (mode === 'input' && suggestions.length === 1 && suggestions[0].key === curKey)
  ) {
    dropdown.style.display = 'none';
    dropdown.innerHTML = '';
    return;
  }

  const hasFrequent = suggestions.some((s) => s.count > 0);
  const headerLabel = hasFrequent ? `Mais usadas · ${cfg.fieldLabel}` : `Sugestões · ${cfg.fieldLabel}`;

  dropdown.dataset.suggestType = fieldType;
  dropdown.dataset.targetInputId = input.id || '';
  dropdown.dataset.targetInputName = input.name || '';

  const chipsHtml = suggestions.map((s) => {
    const isSel = Boolean(curKey && s.key === curKey);
    const classes = [
      'compact-suggestion-chip',
      s.count > 0 ? 'is-frequent' : '',
      isSel ? 'is-selected' : ''
    ].filter(Boolean).join(' ');
    return `<button type="button" class="${classes}" data-value="${escapeHtml(s.label)}" onclick="selectCompactSuggestion(this)">${escapeHtml(s.label)}</button>`;
  }).join('');

  dropdown.innerHTML = `
    <div class="compact-suggestions-header">
      <span>${escapeHtml(headerLabel)}</span>
      <button type="button" class="compact-suggestions-close" onclick="closeCompactSuggestions(this, event)" aria-label="Fechar sugestões">✕</button>
    </div>
    <div class="compact-suggestions-chips">${chipsHtml}</div>
  `;
  dropdown.style.display = 'block';
}
window.renderCompactSuggestions = renderCompactSuggestions;
window.renderBateriaSuggestions = (input) => renderCompactSuggestions(input, 'input');

function onCompactSuggestionFocus(input) {
  renderCompactSuggestions(input, 'focus');
}
window.onCompactSuggestionFocus = onCompactSuggestionFocus;

function selectCompactSuggestion(btn) {
  if (!btn) return;
  const val = btn.dataset.value || '';
  const dropdown = btn.closest('.compact-suggestions-dropdown');
  const scope = btn.closest('.compact-suggest-scope');
  if (!dropdown || !scope) return;

  const targetId = dropdown.dataset.targetInputId || '';
  const targetName = dropdown.dataset.targetInputName || '';
  const input = (targetId ? document.getElementById(targetId) : null) ||
    (targetName ? scope.querySelector(`input[name="${targetName}"]`) : null) ||
    scope.querySelector('input[data-suggest-type]');
  if (!input) return;

  const finalVal = (input.dataset.suggestType === 'pneuMedida' && typeof formatTireSize === 'function')
    ? formatTireSize(val)
    : val;
  input.value = finalVal;

  if (input.dataset.suggestType === 'bateria') {
    updateBateriaButtonsUI(input.closest('.form-toggle-field'), finalVal);
  } else if (input.dataset.suggestType === 'vkAddress') {
    if (btn.dataset.lat && btn.dataset.lon && typeof vkGeocodeCache !== 'undefined') {
      const latNum = Number(btn.dataset.lat);
      const lonNum = Number(btn.dataset.lon);
      if (Number.isFinite(latNum) && Number.isFinite(lonNum)) {
        vkGeocodeCache.set(normalizeSearchText(finalVal), {
          lat: latNum,
          lon: lonNum,
          displayLabel: finalVal,
          precision: btn.dataset.precision || 'exact'
        });
      }
    }
    const vkAddressMap = {
      vkIdaSaida: 'idaSaida',
      vkIdaChegada: 'idaChegada',
      vkVoltaSaida: 'voltaSaida',
      vkVoltaChegada: 'voltaChegada'
    };
    const stateKey = vkAddressMap[input.id];
    if (stateKey && typeof onValorKmAddressOrKmInput === 'function') {
      onValorKmAddressOrKmInput(stateKey, finalVal);
    }
  }

  closeCompactSuggestions(scope);
}
window.selectCompactSuggestion = selectCompactSuggestion;

function onCompactSuggestionKeydown(event, input) {
  if (!event) return;
  if (event.key === 'Escape') {
    closeCompactSuggestions(input);
  }
}
window.onCompactSuggestionKeydown = onCompactSuggestionKeydown;

function onCompactSuggestionInputChanged(input) {
  if (!input) return;
  const fieldType = input.dataset.suggestType || '';
  if (fieldType === 'pneuMedida' && typeof formatTireSize === 'function') {
    input.value = formatTireSize(input.value);
  } else if (fieldType === 'bateria') {
    updateBateriaButtonsUI(input.closest('.form-toggle-field'), input.value);
  }
  renderCompactSuggestions(input, 'input');
}
window.onCompactSuggestionInputChanged = onCompactSuggestionInputChanged;

if (!window._compactAutocompleteListenersBound) {
  window._compactAutocompleteListenersBound = true;
  const handleOutsideCompactSuggestion = (event) => {
    const t = event && event.target && event.target.closest ? event.target : null;
    if (!t) {
      closeAllCompactSuggestions();
      return;
    }
    if (
      !t.closest('.compact-suggestions-dropdown') &&
      !t.closest('[data-suggest-type]') &&
      !t.closest('.bateria-quick-options')
    ) {
      closeAllCompactSuggestions();
    }
  };
  document.addEventListener('click', handleOutsideCompactSuggestion);
  document.addEventListener('focusin', handleOutsideCompactSuggestion);
}

function setBateriaOption(btn, optValue) {
  const container = btn ? btn.closest('.form-toggle-field') : null;
  const input = container ? container.querySelector('input[name="bateria"]') : (document.getElementById('input_bateria') || document.querySelector('input[name="bateria"]'));
  if (!input) return;

  const currentVal = (input.value || '').trim();
  const isCurrentlySelected = currentVal.toLowerCase() === optValue.toLowerCase() || (optValue === 'Sem' && currentVal.toLowerCase() === 'ausente');

  if (isCurrentlySelected) {
    // Desmarcar se clicado novamente
    input.value = '';
    updateBateriaButtonsUI(container, '');
    input.focus();
  } else {
    input.value = optValue;
    updateBateriaButtonsUI(container, optValue);
    closeCompactSuggestions(container);
  }
}
window.setBateriaOption = setBateriaOption;

function onBateriaInputChanged(input) {
  onCompactSuggestionInputChanged(input);
}
window.onBateriaInputChanged = onBateriaInputChanged;

function updateBateriaButtonsUI(container, val) {
  const target = container || document;
  const semBtn = target.querySelector('.btn-bat-sem') || document.querySelector('.btn-bat-sem');
  const niBtn = target.querySelector('.btn-bat-ni') || document.querySelector('.btn-bat-ni');
  const v = (val || '').trim().toLowerCase();

  const isSem = v === 'sem' || v === 'ausente';
  const isNi = v === 'n/i' || v === 'ni' || v === 'não informado' || v === 'nao informado';

  if (semBtn) {
    if (isSem) {
      semBtn.style.background = '#fee2e2';
      semBtn.style.borderColor = '#ef4444';
      semBtn.style.color = '#dc2626';
      semBtn.style.fontWeight = '800';
      semBtn.textContent = '✓ Sem';
    } else {
      semBtn.style.background = '#f1f5f9';
      semBtn.style.borderColor = '#cbd5e1';
      semBtn.style.color = '#475569';
      semBtn.style.fontWeight = '700';
      semBtn.textContent = 'Sem';
    }
  }

  if (niBtn) {
    if (isNi) {
      niBtn.style.background = '#e0f2fe';
      niBtn.style.borderColor = '#0284c7';
      niBtn.style.color = '#0284c7';
      niBtn.style.fontWeight = '800';
      niBtn.textContent = '✓ N/I';
    } else {
      niBtn.style.background = '#f1f5f9';
      niBtn.style.borderColor = '#cbd5e1';
      niBtn.style.color = '#475569';
      niBtn.style.fontWeight = '700';
      niBtn.textContent = 'N/I';
    }
  }
}
window.updateBateriaButtonsUI = updateBateriaButtonsUI;

function toggleBateriaAusente() {
  const btn = document.querySelector('.btn-bat-sem') || document.getElementById('btnToggleBateriaAusente');
  if (btn) {
    setBateriaOption(btn, 'Sem');
  }
}
window.toggleBateriaAusente = toggleBateriaAusente;

function applyOficinaAutoFill(oficinaId) {
  if (!oficinaId) return;
  const curOficina = oficinas.find(o => o.id === oficinaId);
  if (!curOficina) return;

  const contatoInp = document.getElementById('input_contato_oficina');
  const telInp = document.getElementById('input_telefone_oficina');
  const emailInp = document.getElementById('input_email_oficina');

  if (contatoInp) {
    if (curOficina.responsaveis && curOficina.responsaveis.length > 0) {
      if (!contatoInp.value || curOficina.responsaveis.includes(contatoInp.value)) {
        contatoInp.value = curOficina.responsaveis[0];
      }
    }
  }

  if (telInp) {
    const phoneVal = curOficina.phone || curOficina.telefone || '';
    if (phoneVal) {
      if (!telInp.value || telInp.value === phoneVal) {
        telInp.value = phoneVal;
      }
    }
  }

  if (emailInp) {
    if (curOficina.email) {
      if (!emailInp.value || emailInp.value === curOficina.email) {
        emailInp.value = curOficina.email;
      }
    }
  }
}
window.applyOficinaAutoFill = applyOficinaAutoFill;

let quickAddOficinaSource = 'vistoria';

function openQuickAddOficinaModal(source = 'vistoria') {
  quickAddOficinaSource = source;
  const modal = document.getElementById('quickAddOficinaModal');
  const nameInput = document.getElementById('quickAddOficinaNameInput');
  const respInput = document.getElementById('quickAddOficinaResponsavelInput');
  const telInput = document.getElementById('quickAddOficinaTelefoneInput');
  const emailInput = document.getElementById('quickAddOficinaEmailInput');
  if (nameInput) nameInput.value = '';
  if (respInput) respInput.value = '';
  if (telInput) telInput.value = '';
  if (emailInput) emailInput.value = '';
  if (modal) modal.style.display = 'flex';
  if (nameInput) setTimeout(() => nameInput.focus(), 100);
}
window.openQuickAddOficinaModal = openQuickAddOficinaModal;

function closeQuickAddOficinaModal() {
  const modal = document.getElementById('quickAddOficinaModal');
  if (modal) modal.style.display = 'none';
}
window.closeQuickAddOficinaModal = closeQuickAddOficinaModal;

function handleQuickAddOficinaSubmit(e) {
  if (e) e.preventDefault();
  const nameInput = document.getElementById('quickAddOficinaNameInput');
  const respInput = document.getElementById('quickAddOficinaResponsavelInput');
  const telInput = document.getElementById('quickAddOficinaTelefoneInput');
  const emailInput = document.getElementById('quickAddOficinaEmailInput');
  const rawEnteredName = nameInput ? nameInput.value.trim() : '';
  const name = vpCleanPartDashes(rawEnteredName);
  const resp = respInput ? respInput.value.trim() : '';
  const phone = telInput ? telInput.value.trim() : '';
  const email = emailInput ? emailInput.value.trim() : '';

  if (!name) return;

  const exists = oficinas.some(o => o.name.toLowerCase() === name.toLowerCase());
  if (exists) {
    alert('Esta oficina já está cadastrada!');
    return;
  }

  const newOficina = {
    id: Date.now().toString(),
    name: name,
    responsaveis: resp ? [resp] : [],
    phone: phone,
    email: email
  };

  oficinas.push(newOficina);
  saveOficinas();
  renderOficinas();
  closeQuickAddOficinaModal();

  if (quickAddOficinaSource === 'supervisao') {
    populateSupervisaoOficinaSelect();
    if (supervisaoOficinaSelect) {
      supervisaoOficinaSelect.value = newOficina.id;
    }
    const supInputEl = document.getElementById('supervisaoFormOficinaComboboxInput');
    const supClearBtn = document.getElementById('supervisaoFormOficinaComboboxClearBtn');
    if (supInputEl) supInputEl.value = newOficina.name;
    if (supClearBtn) supClearBtn.style.display = 'block';
    populateSupervisaoAttendedSelect();
    if (supervisaoAttendedInput && resp) {
      supervisaoAttendedInput.value = resp;
    }
  } else {
    renderDynamicSurveyFields();
    const selectEl = document.getElementById('itemOficinaSelect');
    const inputEl = document.getElementById('itemOficinaComboboxInput');
    const clearBtn = document.getElementById('itemOficinaComboboxClearBtn');
    if (selectEl) selectEl.value = newOficina.id;
    if (inputEl) inputEl.value = newOficina.name;
    if (clearBtn) clearBtn.style.display = 'block';
    applyOficinaAutoFill(newOficina.id);
  }
}
window.handleQuickAddOficinaSubmit = handleQuickAddOficinaSubmit;

function setupItemFormOficinaCombobox() {
  const inputEl = document.getElementById('itemOficinaComboboxInput');
  const clearBtn = document.getElementById('itemOficinaComboboxClearBtn');
  const toggleBtn = document.getElementById('itemOficinaComboboxToggleBtn');
  const listEl = document.getElementById('itemOficinaComboboxList');
  const selectEl = document.getElementById('itemOficinaSelect');

  if (!inputEl || !listEl || !selectEl) return;

  function renderDropdown(filterText = '') {
    const q = normalizeSearchText(filterText);
    const matchingOficinas = q
      ? oficinas.filter(o => normalizeSearchText(o.name).includes(q) || (o.responsaveis && o.responsaveis.some(r => normalizeSearchText(r).includes(q))))
      : oficinas;

    if (matchingOficinas.length === 0) {
      listEl.innerHTML = `<li style="padding: 12px 14px; font-size: 0.85rem; color: #94a3b8; text-align: center;">Nenhuma oficina encontrada</li>`;
    } else {
      listEl.innerHTML = matchingOficinas.map(oficina => {
        const isSel = selectEl.value === oficina.id;
        const respText = (oficina.responsaveis && oficina.responsaveis.length)
          ? `<div style="font-size: 0.74rem; color: #64748b; margin-top: 2px;">👤 Resp: ${escapeHtml(oficina.responsaveis.join(', '))}</div>`
          : '';
        return `
          <li data-oficina-id="${oficina.id}" data-name="${escapeHtml(oficina.name)}" style="padding: 10px 14px; font-size: 0.88rem; font-weight: 600; color: ${isSel ? '#16a34a' : '#0f172a'}; cursor: pointer; border-bottom: 1px solid #f8fafc; background: ${isSel ? '#f0fdf4' : 'transparent'};">
            <div>${escapeHtml(oficina.name)}</div>
            ${respText}
          </li>
        `;
      }).join('');
    }
  }

  function openDropdown() {
    renderDropdown(inputEl.value);
    listEl.style.display = 'block';
  }

  function closeDropdown() {
    listEl.style.display = 'none';
  }

  function selectOficina(oficinaId, oficinaName) {
    selectEl.value = oficinaId;
    inputEl.value = oficinaName;
    if (clearBtn) clearBtn.style.display = 'block';
    closeDropdown();
    applyOficinaAutoFill(oficinaId);
  }

  if (selectEl.value) {
    const cur = oficinas.find(o => o.id === selectEl.value);
    if (cur) {
      inputEl.value = cur.name;
      if (clearBtn) clearBtn.style.display = 'block';
    }
  }

  inputEl.addEventListener('focus', () => {
    openDropdown();
  });

  inputEl.addEventListener('input', (e) => {
    const val = e.target.value;
    if (clearBtn) clearBtn.style.display = val ? 'block' : 'none';
    renderDropdown(val);
    listEl.style.display = 'block';

    const matchExact = oficinas.find(o => o.name.toLowerCase() === val.trim().toLowerCase());
    if (matchExact) {
      selectEl.value = matchExact.id;
    } else {
      selectEl.value = '';
    }
  });

  if (toggleBtn) {
    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (listEl.style.display === 'block') {
        closeDropdown();
      } else {
        openDropdown();
        inputEl.focus();
      }
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      selectEl.value = '';
      inputEl.value = '';
      clearBtn.style.display = 'none';
      closeDropdown();
    });
  }

  listEl.addEventListener('click', (e) => {
    const li = e.target.closest('li[data-oficina-id]');
    if (!li) return;
    selectOficina(li.dataset.oficinaId, li.dataset.name);
  });

  document.addEventListener('click', (e) => {
    if (!inputEl.contains(e.target) && !listEl.contains(e.target) && (!toggleBtn || !toggleBtn.contains(e.target))) {
      closeDropdown();
    }
  });
}
window.setupItemFormOficinaCombobox = setupItemFormOficinaCombobox;

function setupSupervisaoFormOficinaCombobox() {
  const inputEl = document.getElementById('supervisaoFormOficinaComboboxInput');
  const clearBtn = document.getElementById('supervisaoFormOficinaComboboxClearBtn');
  const toggleBtn = document.getElementById('supervisaoFormOficinaComboboxToggleBtn');
  const listEl = document.getElementById('supervisaoFormOficinaComboboxList');
  const selectEl = document.getElementById('supervisaoOficinaSelect');

  if (!inputEl || !listEl || !selectEl) return;

  function renderDropdown(filterText = '') {
    const q = normalizeSearchText(filterText);
    const matchingOficinas = q
      ? oficinas.filter(o => normalizeSearchText(o.name).includes(q) || (o.responsaveis && o.responsaveis.some(r => normalizeSearchText(r).includes(q))))
      : oficinas;

    if (matchingOficinas.length === 0) {
      listEl.innerHTML = `<li style="padding: 12px 14px; font-size: 0.85rem; color: #94a3b8; text-align: center;">Nenhuma oficina encontrada</li>`;
    } else {
      listEl.innerHTML = matchingOficinas.map(oficina => {
        const isSel = selectEl.value === oficina.id;
        const respText = (oficina.responsaveis && oficina.responsaveis.length)
          ? `<div style="font-size: 0.74rem; color: #64748b; margin-top: 2px;">👤 Resp: ${escapeHtml(oficina.responsaveis.join(', '))}</div>`
          : '';
        return `
          <li data-oficina-id="${oficina.id}" data-name="${escapeHtml(oficina.name)}" style="padding: 10px 14px; font-size: 0.88rem; font-weight: 600; color: ${isSel ? '#16a34a' : '#0f172a'}; cursor: pointer; border-bottom: 1px solid #f8fafc; background: ${isSel ? '#f0fdf4' : 'transparent'};">
            <div>${escapeHtml(oficina.name)}</div>
            ${respText}
          </li>
        `;
      }).join('');
    }
  }

  function openDropdown() {
    renderDropdown(inputEl.value);
    listEl.style.display = 'block';
  }

  function closeDropdown() {
    listEl.style.display = 'none';
  }

  function selectOficina(oficinaId, oficinaName) {
    selectEl.value = oficinaId;
    inputEl.value = oficinaName;
    if (clearBtn) clearBtn.style.display = 'block';
    closeDropdown();
    populateSupervisaoAttendedSelect();
  }

  if (selectEl.value) {
    const cur = oficinas.find(o => o.id === selectEl.value);
    if (cur) {
      inputEl.value = cur.name;
      if (clearBtn) clearBtn.style.display = 'block';
    }
  }

  inputEl.addEventListener('focus', () => {
    openDropdown();
  });

  inputEl.addEventListener('input', (e) => {
    const val = e.target.value;
    if (clearBtn) clearBtn.style.display = val ? 'block' : 'none';
    renderDropdown(val);
    listEl.style.display = 'block';

    const matchExact = oficinas.find(o => o.name.toLowerCase() === val.trim().toLowerCase());
    if (matchExact) {
      selectEl.value = matchExact.id;
    } else {
      selectEl.value = '';
    }
    populateSupervisaoAttendedSelect();
  });

  if (toggleBtn) {
    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (listEl.style.display === 'block') {
        closeDropdown();
      } else {
        openDropdown();
        inputEl.focus();
      }
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      selectEl.value = '';
      inputEl.value = '';
      clearBtn.style.display = 'none';
      closeDropdown();
      populateSupervisaoAttendedSelect();
    });
  }

  listEl.addEventListener('click', (e) => {
    const li = e.target.closest('li[data-oficina-id]');
    if (!li) return;
    selectOficina(li.dataset.oficinaId, li.dataset.name);
  });

  document.addEventListener('click', (e) => {
    if (!inputEl.contains(e.target) && !listEl.contains(e.target) && (!toggleBtn || !toggleBtn.contains(e.target))) {
      closeDropdown();
    }
  });
}
window.setupSupervisaoFormOficinaCombobox = setupSupervisaoFormOficinaCombobox;

function populateSupervisaoOficinaSelect() {
  if (!supervisaoOficinaSelect) return;
  const currentVal = supervisaoOficinaSelect.value;
  const options = oficinas.map(o => `<option value="${o.id}">${escapeHtml(o.name)}</option>`).join('');
  supervisaoOficinaSelect.innerHTML = `<option value="" disabled selected>${oficinas.length ? 'Selecione a oficina...' : 'Nenhuma oficina cadastrada'}</option>` + options;
  if (currentVal && oficinas.some(o => o.id === currentVal)) {
    supervisaoOficinaSelect.value = currentVal;
  }
  const supInputEl = document.getElementById('supervisaoFormOficinaComboboxInput');
  const supClearBtn = document.getElementById('supervisaoFormOficinaComboboxClearBtn');
  if (supInputEl) {
    const cur = oficinas.find(o => o.id === supervisaoOficinaSelect.value);
    supInputEl.value = cur ? cur.name : '';
    if (supClearBtn) supClearBtn.style.display = cur ? 'block' : 'none';
  }
  populateSupervisaoAttendedSelect();
}

function populateSupervisaoAttendedSelect(preserveValue) {
  if (!supervisaoAttendedInput) return;
  const readonlyInput = document.getElementById('supervisaoAttendedReadonly');
  const oficinaId = supervisaoOficinaSelect ? supervisaoOficinaSelect.value : '';
  const selectedOficina = oficinas.find(o => o.id === oficinaId);
  const responsaveis = selectedOficina ? (selectedOficina.responsaveis || []) : [];
  const currentVal = preserveValue || supervisaoAttendedInput.value;

  // === 1 responsavel: preenche automaticamente, sem select ===
  if (responsaveis.length === 1) {
    supervisaoAttendedInput.style.display = 'none';
    supervisaoAttendedInput.removeAttribute('required');
    if (readonlyInput) {
      readonlyInput.style.display = '';
      readonlyInput.value = responsaveis[0];
    }
    return;
  }

  // === 2+ responsaveis ou nenhum: exibe o select ===
  supervisaoAttendedInput.style.display = '';
  supervisaoAttendedInput.setAttribute('required', '');
  if (readonlyInput) {
    readonlyInput.style.display = 'none';
    readonlyInput.value = '';
  }

  if (responsaveis.length > 1) {
    const options = responsaveis.map(r => `<option value="${escapeHtml(r)}">${escapeHtml(r)}</option>`).join('');
    supervisaoAttendedInput.innerHTML = `<option value="" disabled selected>Selecione o responsável...</option>` + options + `<option value="__outro__">Outro (digitar)</option>`;
    if (currentVal && responsaveis.includes(currentVal)) {
      supervisaoAttendedInput.value = currentVal;
    } else if (currentVal && currentVal !== '' && currentVal !== '__outro__') {
      supervisaoAttendedInput.innerHTML = `<option value="" disabled>Selecione o responsável...</option>` + `<option value="${escapeHtml(currentVal)}" selected>${escapeHtml(currentVal)}</option>` + options + `<option value="__outro__">Outro (digitar)</option>`;
    }
  } else {
    // Nenhum responsavel cadastrado
    supervisaoAttendedInput.innerHTML = `<option value="" disabled selected>${oficinaId ? 'Nenhum responsável cadastrado' : 'Selecione a oficina primeiro...'}</option><option value="__outro__">Outro (digitar)</option>`;
  }

  // Handle "Outro" option: prompt for free text
  supervisaoAttendedInput.onchange = function() {
    if (supervisaoAttendedInput.value === '__outro__') {
      const customName = window.prompt('Digite o nome de quem atendeu:');
      if (customName && customName.trim()) {
        const trimmed = customName.trim();
        const opt = document.createElement('option');
        opt.value = trimmed;
        opt.textContent = trimmed;
        opt.selected = true;
        supervisaoAttendedInput.insertBefore(opt, supervisaoAttendedInput.querySelector('option[value="__outro__"]'));
      } else {
        supervisaoAttendedInput.value = '';
      }
    }
  };
}

function populateSupervisaoOficinaFilter() {
  // O combobox unificado de oficina renderiza e gerencia a lista dinamicamente
}

function populateSupervisaoStageSelect() {
  if (!supervisaoStageInput) return;
  const currentVal = supervisaoStageInput.value;
  const options = stages.map(st => `<option value="${st}">${escapeHtml(st)}</option>`).join('');
  supervisaoStageInput.innerHTML = `<option value="" disabled selected>Selecione a etapa...</option>` + options;
  if (currentVal && stages.includes(currentVal)) {
    supervisaoStageInput.value = currentVal;
  }
}


function updateFormState() {
  if (editingId) {
    cancelEditButton.hidden = false;
    form.querySelector('button[type="submit"]').textContent = 'Atualizar';
  } else {
    cancelEditButton.hidden = true;
    form.querySelector('button[type="submit"]').textContent = 'Salvar';
  }
}

async function startSync() {
  await loadServerData();
  if (syncIntervalId) return;
  syncIntervalId = setInterval(loadServerData, SYNC_POLL_MS);
}

async function loadServerData() {
  try {
    const response = await fetch('/api/data', { cache: 'no-store' });
    if (!response.ok) throw new Error('Servidor local não disponível');
    const data = await response.json();
    if (Array.isArray(data.items) && Array.isArray(data.insurers)) {
      items = data.items;
      insurers = data.insurers;
      saveItems();
      saveInsurers();
      serverSync = true;
      updateSyncStatus('Sincronizado com servidor local');
      render();
      renderInsurers();
      populateProviderSelect();
      return;
    }
    throw new Error('Dados do servidor inválidos');
  } catch (error) {
    serverSync = false;
    updateSyncStatus('Serviço local indisponível; usando dados locais');
  }
}

async function syncDataToServer() {
  try {
    await fetch('/api/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items, insurers })
    });
    updateSyncStatus('Dados enviados para servidor local');
  } catch (error) {
    serverSync = false;
    updateSyncStatus('Falha na sincronização local');
  }
}

function formatDateForDisplay(dateStr) {
  return formatDateString(dateStr);
}

function getTodayDateValue() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getWeekdayFromDateString(dateStr) {
  if (!dateStr) return null;
  const parts = String(dateStr).split('-');
  if (parts.length === 3) {
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    if (!isNaN(year) && !isNaN(month) && !isNaN(day)) {
      const d = new Date(year, month, day);
      const weekdayNames = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
      return weekdayNames[d.getDay()];
    }
  }
  return null;
}

function getWeekdayName(date) {
  if (!date) date = new Date();
  const weekdayNames = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  return weekdayNames[date.getDay()];
}

function getSelectedSaveDay(targetDateStr) {
  const dateStr = targetDateStr || getTodayDateValue();
  const realDay = getWeekdayFromDateString(dateStr);
  const weekdays = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  if (selectedDay && weekdays.includes(selectedDay)) {
    return selectedDay;
  }
  return realDay || getWeekdayName(new Date());
}

function formatDateString(dateStr) {
  if (!dateStr) return '';
  const parts = String(dateStr).split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
}

function safeParseJson(raw, fallback) {
  try {
    return JSON.parse(raw);
  } catch (error) {
    console.warn('Falha ao analisar JSON do localStorage:', error);
    return fallback;
  }
}

function autoFixItemDays(rawItems) {
  if (!Array.isArray(rawItems)) return [];
  let changed = false;
  let fixed = rawItems.map(item => {
    let updated = item;
    if (item.date) {
      const realDay = getWeekdayFromDateString(item.date);
      if (realDay && realDay !== item.day) {
        changed = true;
        updated = { ...updated, day: realDay };
      }

      // Regra de isolamento de semana ativa:
      // Apenas vistorias estritamente anteriores a 12/10/2026 recebem clearedFromWeek = true.
      // Qualquer vistoria da semana corrente (>= 12/10/2026) NUNCA fica com clearedFromWeek = true.
      const dStr = String(item.date).trim();
      let isPastWeek = false;
      let isCurrentWeekOrNewer = false;

      if (dStr.includes('/')) {
        const parts = dStr.split('/');
        if (parts.length === 3) {
          const d = parseInt(parts[0], 10);
          const m = parseInt(parts[1], 10);
          const y = parseInt(parts[2], 10);
          if (y < 2026 || (y === 2026 && m < 10) || (y === 2026 && m === 10 && d < 12)) {
            isPastWeek = true;
          } else if (y === 2026 && m === 10 && d >= 12) {
            isCurrentWeekOrNewer = true;
          }
        }
      } else if (dStr.includes('-')) {
        const parts = dStr.split('-');
        if (parts.length === 3) {
          const y = parseInt(parts[0], 10);
          const m = parseInt(parts[1], 10);
          const d = parseInt(parts[2], 10);
          if (y < 2026 || (y === 2026 && m < 10) || (y === 2026 && m === 10 && d < 12)) {
            isPastWeek = true;
          } else if (y === 2026 && m === 10 && d >= 12) {
            isCurrentWeekOrNewer = true;
          }
        }
      }

      const pUpper = (updated.plate || '').toUpperCase();
      const isLegacyLonPalio = updated.id === 'vistoria_lon2i83_1510' ||
        ((pUpper.includes('LON-2I83') || pUpper.includes('LON2I83')) && (dStr === '2026-10-15' || dStr === '15/10/2026'));

      if ((isPastWeek || isLegacyLonPalio) && updated.clearedFromWeek !== true) {
        const now = Date.now();
        updated = {
          ...updated,
          clearedFromWeek: true,
          weekClearedAt: now,
          updatedAtTime: Math.max(toNumericTimestamp(updated.updatedAtTime), now)
        };
        changed = true;
      }
    }
    return updated;
  });

  if (changed) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fixed));
      if (window.AndroidInterface && typeof window.AndroidInterface.saveNativeData === 'function') {
        window.AndroidInterface.saveNativeData(STORAGE_KEY, JSON.stringify(fixed));
      }
    } catch(e) {}
  }
  return fixed;
}

function loadItems() {
  const parsed = getSafeStorage(STORAGE_KEY, []);
  return autoFixItemDays(Array.isArray(parsed) ? parsed : []);
}

function saveItems() {
  setSafeStorage(STORAGE_KEY, items);
}

function loadInsurers() {
  const parsed = getSafeStorage('web-system-insurers-v1', []);
  return Array.isArray(parsed) ? parsed : [];
}

function saveInsurers() {
  setSafeStorage('web-system-insurers-v1', insurers);
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function updateTypeButtonsHighlight() {
  if (vistoriaTypeTabs) {
    vistoriaTypeTabs.querySelectorAll('.tab-btn').forEach((b) => {
      b.classList.toggle('active', Boolean(selectedType) && b.dataset.type === selectedType);
    });
  }
}

function isSupervisaoSentToday(s) {
  if (!s || !s.sent) return false;
  const today = getTodayDateValue();
  if (s.sentDate) {
    return s.sentDate === today;
  }
  if (s.sentAt) {
    try {
      const d = new Date(s.sentAt);
      if (!isNaN(d.getTime())) {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}` === today;
      }
    } catch (e) {}
  }
  if (s.date && s.date === today) {
    return true;
  }
  return false;
}

function checkAndResetSupervisoesDaily(list = supervisoes) {
  if (!Array.isArray(list)) return false;
  let changed = false;
  list.forEach((s) => {
    if (s.sent && !isSupervisaoSentToday(s)) {
      s.sent = false;
      changed = true;
    }
  });
  return changed;
}

function loadSupervisoes() {
  const parsed = getSafeStorage('web-system-supervisoes-v1', []);
  const list = Array.isArray(parsed) ? parsed : [];
  if (checkAndResetSupervisoesDaily(list)) {
    setSafeStorage('web-system-supervisoes-v1', list);
  }
  return list;
}

function saveSupervisoes() {
  setSafeStorage('web-system-supervisoes-v1', supervisoes);
}

function saveSupervisao(event) {
  event.preventDefault();

  const vehicle = supervisaoVehicleInput.value.trim();
  const plate = vehicle; // unified vehicle & plate
  // Lê do campo correto: readonly (1 responsavel) ou select (2+ ou nenhum)
  const readonlyAttended = document.getElementById('supervisaoAttendedReadonly');
  const attended = (readonlyAttended && readonlyAttended.style.display !== 'none')
    ? readonlyAttended.value.trim()
    : supervisaoAttendedInput.value.trim();
  const stage = supervisaoStageInput.value;
  const partsPending = supervisaoPartsPendingInput.value;
  const parts = partsPending === 'Sim' ? supervisaoPartsInput.value.trim() : '';
  const arrival = partsPending === 'Sim' ? supervisaoArrivalInput.value.trim() : '';
  const other = supervisaoOtherInput.value.trim();
  const finish = supervisaoFinishInput.value.trim();

  // Read oficina
  const oficinaId = supervisaoOficinaSelect.value;
  const selectedOficina = oficinas.find(o => o.id === oficinaId);
  const oficinaName = selectedOficina ? selectedOficina.name : '';

  if (!vehicle || !attended || !stage || !oficinaId) {
    alert('Por favor, preencha todos os campos obrigatórios.');
    return;
  }

  if (editingSupervisaoId) {
    supervisoes = supervisoes.map((s) => s.id === editingSupervisaoId ? { 
      ...s, 
      date: getTodayDateValue(),
      day: getWeekdayName(new Date()),
      vehicle, plate, attended, stage, partsPending, parts, arrival, other, finish, oficinaId, oficinaName,
      updatedAt: new Date().toLocaleString('pt-BR'),
      updatedAtTime: Date.now()
    } : s);
  } else {
    supervisoes.unshift({
      id: Date.now().toString(),
      date: getTodayDateValue(),
      day: getWeekdayName(new Date()),
      vehicle,
      plate,
      attended,
      stage,
      partsPending,
      parts,
      arrival,
      other,
      finish,
      oficinaId,
      oficinaName,
      createdAt: new Date().toLocaleString('pt-BR'),
      updatedAt: new Date().toLocaleString('pt-BR'),
      updatedAtTime: Date.now()
    });
  }

  saveSupervisoes();
  supervisaoForm.reset();
  const supOficinaInput = document.getElementById('supervisaoFormOficinaComboboxInput');
  const supOficinaClearBtn = document.getElementById('supervisaoFormOficinaComboboxClearBtn');
  if (supOficinaInput) supOficinaInput.value = '';
  if (supOficinaClearBtn) supOficinaClearBtn.style.display = 'none';
  if (supervisaoPartsPendingInput) supervisaoPartsPendingInput.value = 'Não';
  if (supervisaoPartsPendingButtons) {
    supervisaoPartsPendingButtons.querySelectorAll('.type-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.value === 'Não');
    });
  }
  if (supervisaoPartsDetailsContainer) supervisaoPartsDetailsContainer.style.display = 'none';
  
  editingSupervisaoId = null;
  isSupervisaoFormOpen = false;
  if (supervisaoOficinaSelect) supervisaoOficinaSelect.value = '';
  const formTitleEl = document.getElementById('supervisaoFormTitle');
  if (formTitleEl) formTitleEl.textContent = 'Novo Registro de Supervisão';
  if (cancelSupervisaoEditButton) cancelSupervisaoEditButton.hidden = true;
  if (saveSupervisaoButton) saveSupervisaoButton.textContent = 'Salvar';
  
  updateFormDisplay();
  renderSupervisaoReport();
  render();
}

function cancelSupervisaoEdit() {
  editingSupervisaoId = null;
  isSupervisaoFormOpen = false;
  supervisaoForm.reset();
  const supOficinaInput = document.getElementById('supervisaoFormOficinaComboboxInput');
  const supOficinaClearBtn = document.getElementById('supervisaoFormOficinaComboboxClearBtn');
  if (supOficinaInput) supOficinaInput.value = '';
  if (supOficinaClearBtn) supOficinaClearBtn.style.display = 'none';
  if (supervisaoOficinaSelect) supervisaoOficinaSelect.value = '';
  populateSupervisaoAttendedSelect();
  if (supervisaoPartsPendingInput) supervisaoPartsPendingInput.value = 'Não';
  if (supervisaoPartsPendingButtons) {
    supervisaoPartsPendingButtons.querySelectorAll('.type-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.value === 'Não');
    });
  }
  if (supervisaoPartsDetailsContainer) supervisaoPartsDetailsContainer.style.display = 'none';
  const formTitleEl = document.getElementById('supervisaoFormTitle');
  if (formTitleEl) formTitleEl.textContent = 'Novo Registro de Supervisão';
  if (cancelSupervisaoEditButton) cancelSupervisaoEditButton.hidden = true;
  if (saveSupervisaoButton) saveSupervisaoButton.textContent = 'Salvar';
  updateFormDisplay();
}

function renderSupervisaoReport() {
  if (!supervisaoReportContent) return;
  if (typeof checkAndResetSupervisoesDaily === 'function' && checkAndResetSupervisoesDaily(supervisoes)) {
    saveSupervisoes();
  }

  const filtered = getFilteredSupervisoes();

  const countEl = document.getElementById('supervisaoOficinaFilterCount');
  if (countEl) {
    countEl.textContent = `Total: ${filtered.length}`;
  }

  if (!filtered.length) {
    const plateInputEl = document.getElementById('supervisaoPlateSearchInput');
    const hasSearchQuery = Boolean(plateInputEl && plateInputEl.value.trim());
    supervisaoReportContent.innerHTML = `<tr><td colspan="7" class="empty">${hasSearchQuery ? 'Nenhum registro de supervisão encontrado.' : 'Nenhuma supervisão registrada hoje.'}</td></tr>`;
    return;
  }

  supervisaoReportContent.innerHTML = filtered.map((s) => {
    let partsPendingHtml = '';
    if (s.partsPending === 'Sim') {
      partsPendingHtml = `<span class="badge-roubo">Sim: ${escapeHtml(s.parts || '—')}</span>`;
    } else {
      partsPendingHtml = `<span class="badge-pos">Não</span>`;
    }

    const stageClasses = {
      'Aguardando peças fora de serviço': 'badge-roubo',
      'Em posse do proprietário': 'badge-inicial',
      'Em lanternagem': 'badge-incendio',
      'Em funilaria': 'badge-incendio',
      'Em preparação de pintura': 'badge-enchente',
      'Em pintura': 'badge-enchente',
      'Em montagem': 'badge-moto',
      'Testes finais': 'badge-moto',
      'Finalizado e entregue': 'badge-pos',
      'Finalizado': 'badge-pos'
    };
    const stageClass = stageClasses[s.stage] || 'badge-inicial';

    let prevEst = `Finalização: ${escapeHtml(s.finish || '—')}`;
    if (s.partsPending === 'Sim') {
      prevEst += `<br><small style="color:#6b7280;">Peças: ${escapeHtml(s.arrival || '—')}</small>`;
    }

    const dataUnica = s.updatedAt || s.createdAt || (s.date ? formatDateString(s.date) : '—');

    return `
      <tr>
        <td data-label="Veículo" style="font-weight: 600;">
          <div class="plate-badge compact-plate-badge clickable-plate-link" data-super-action="open-report" data-id="${s.id}" title="Clique para abrir o relatório" style="cursor: pointer; display: inline-flex; margin-bottom: 4px;">
            <span class="plate-badge-text">🚗 ${escapeHtml(s.vehicle || s.plate || 'Supervisão')}</span>
          </div>
          <div style="font-size: 0.72rem; color: #64748b; font-weight: normal; margin-top: 2px;">
            🕒 ${escapeHtml(dataUnica)}
          </div>
        </td>
        <td data-label="Oficina" style="font-weight: 500;">${escapeHtml(getRecordOficinaDisplayName(s) || 'Sem oficina')}</td>
        <td data-label="Atendido por">${escapeHtml(s.attended)}</td>
        <td data-label="Status">
          <span class="${stageClass}">${escapeHtml(s.stage)}</span>
        </td>
        <td data-label="Pendência Peças">${partsPendingHtml}</td>
        <td data-label="Previsão/Estimativa">${prevEst}</td>
        <td data-label="Ações">
          <div class="actions card-actions-grid">
            <div class="btn-row">
              <button class="action-btn" type="button" data-super-action="photos" data-id="${s.id}">📸 Fotos</button>
              <button class="action-btn" type="button" data-super-action="open-folder" data-id="${s.id}">📂 Pasta</button>
              <button class="action-btn" type="button" data-super-action="edit" data-id="${s.id}">Editar</button>
              <button class="action-btn" type="button" data-super-action="delete" data-id="${s.id}">Excluir</button>
            </div>
            <div class="btn-row" style="margin-top: 4px; display: flex; gap: 6px;">
              <button class="action-btn" type="button" data-super-action="share-whatsapp-sequence" data-id="${s.id}" style="font-weight: 800; font-size: 0.82rem !important; padding: 10px 8px !important; background: ${s.sent ? '#059669' : '#16a34a'}; color: #ffffff; border: none; border-radius: 10px; flex: 2; display: flex; align-items: center; justify-content: center; gap: 6px; box-shadow: ${s.sent ? '0 2px 4px rgba(5,150,105,0.35)' : '0 2px 4px rgba(22,163,74,0.2)'};">
                ${s.sent ? '✅ Enviado' : '📲 Enviar Supervisão'}
              </button>
              <button class="action-btn" type="button" data-super-action="share-whatsapp-text" data-id="${s.id}" style="font-weight: 700; font-size: 0.80rem !important; padding: 10px 6px !important; background: #f0fdf4; color: #166534; border: 1px solid #bbf7d0; border-radius: 10px; flex: 1; display: flex; align-items: center; justify-content: center; gap: 4px;">
                💬 Só Texto
              </button>
            </div>
          </div>
        </td>
      </tr>
    `;
  }).join('');

  supervisaoReportContent.querySelectorAll('[data-super-action]').forEach((button) => {
    button.addEventListener('click', (e) => {
      if (button.tagName.toLowerCase() === 'a') {
        e.preventDefault();
      }
      handleSupervisaoAction(button.dataset.superAction, button.dataset.id);
    });
  });
}

function handleSupervisaoAction(action, id) {
  if (action === 'open-report') {
    openReportModal(id);
    return;
  }
  if (action === 'open-folder') {
    openInspectionFolderForId(id);
    return;
  }
  if (action === 'share-whatsapp-sequence' || action === 'share-whatsapp-all' || action === 'share-whatsapp' || action === 'share-vistoria' || action === 'share-report-text') {
    shareVistoriaWhatsAppSequence(id);
    return;
  }
  if (action === 'share-whatsapp-text') {
    shareVistoriaWhatsApp(id, 'text');
    return;
  }
  if (action === 'share-whatsapp-media' || action === 'share-photos') {
    shareVistoriaWhatsApp(id, 'media');
    return;
  }
  if (action === 'photos') {
    openPhotoManagerForId(id);
    return;
  }
  if (action === 'delete') {
    const s = supervisoes.find((entry) => String(entry.id) === String(id));
    if (window.confirm('Deseja excluir este registro de supervisão?')) {
      if (s) {
        const vehicleName = s.vehicle || s.plate || '';
        if (vehicleName) {
          deleteVehicleFolderAndMedia(vehicleName);
        }
        if (s.plate && s.plate !== vehicleName) {
          deleteVehicleFolderAndMedia(s.plate);
        }
        const cleanV = vehicleName.replace(/[^a-zA-Z0-9]/g, '');
        const plateMatch = cleanV.match(/[a-zA-Z]{3}[0-9][a-zA-Z0-9][0-9]{2}/);
        if (plateMatch && plateMatch[0] && plateMatch[0] !== vehicleName && plateMatch[0] !== s.plate) {
          deleteVehicleFolderAndMedia(plateMatch[0]);
        }
      }
      recordDeletedEntity('web-system-supervisoes-v1', id);
      supervisoes = supervisoes.filter((entry) => String(entry.id) !== String(id));
      saveSupervisoes();
      renderSupervisaoReport();
      render();
    }
    return;
  }

  const s = supervisoes.find((entry) => entry.id === id);
  if (!s) return;

  if (action === 'share-text') {
    const text = formatSingleSupervisaoText(s);
    shareSupervisaoText(text, `Supervisão - ${s.vehicle || ''}`);
    return;
  }

  isSupervisaoFormOpen = true;
  const switchedTabForSupEdit = selectedDay !== 'Supervisão';
  if (switchedTabForSupEdit) {
    selectedDay = 'Supervisão';
    updateDayTabs();
    if (welcomeScreen) welcomeScreen.hidden = true;
    if (homeSummaryCard) homeSummaryCard.hidden = true;
    if (appContent) {
      appContent.hidden = false;
    }
  } else {
    updateFormDisplay();
  }

  // Ensure select options are generated in the DOM
  populateSupervisaoOficinaSelect();
  populateSupervisaoStageSelect();

  editingSupervisaoId = s.id;
  supervisaoVehicleInput.value = s.vehicle || '';
  if (supervisaoOficinaSelect) supervisaoOficinaSelect.value = s.oficinaId || '';
  const supOficinaInput = document.getElementById('supervisaoFormOficinaComboboxInput');
  const supOficinaClearBtn = document.getElementById('supervisaoFormOficinaComboboxClearBtn');
  const curOficina = oficinas.find(o => o.id === s.oficinaId);
  if (supOficinaInput) supOficinaInput.value = curOficina ? curOficina.name : (s.oficinaName || '');
  if (supOficinaClearBtn) supOficinaClearBtn.style.display = (s.oficinaId || s.oficinaName) ? 'block' : 'none';
  populateSupervisaoAttendedSelect(s.attended || '');
  if (supervisaoAttendedInput) supervisaoAttendedInput.value = s.attended || '';
  if (supervisaoStageInput) supervisaoStageInput.value = s.stage || '';
  
  const pending = s.partsPending || 'Não';
  if (supervisaoPartsPendingInput) supervisaoPartsPendingInput.value = pending;
  if (supervisaoPartsPendingButtons) {
    supervisaoPartsPendingButtons.querySelectorAll('.type-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.value === pending);
    });
  }

  if (supervisaoPartsDetailsContainer) {
    supervisaoPartsDetailsContainer.style.display = pending === 'Sim' ? 'block' : 'none';
  }
  supervisaoPartsInput.value = s.parts || '';
  supervisaoArrivalInput.value = s.arrival || '';
  supervisaoOtherInput.value = s.other || '';
  supervisaoFinishInput.value = s.finish || '';

  const formTitleEl = document.getElementById('supervisaoFormTitle');
  if (formTitleEl) formTitleEl.textContent = 'Editar Registro de Supervisão';
  if (cancelSupervisaoEditButton) cancelSupervisaoEditButton.hidden = false;
  if (saveSupervisaoButton) saveSupervisaoButton.textContent = 'Atualizar';

  if (switchedTabForSupEdit && appContent) {
    triggerSmoothReveal(appContent, 'smooth-tab-enter', 520);
  } else if (supervisaoFormCard) {
    triggerSmoothReveal(supervisaoFormCard, 'smooth-tab-enter', 520);
  }
  if (supervisaoFormCard && typeof supervisaoFormCard.scrollIntoView === 'function') {
    supervisaoFormCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function formatSingleSupervisaoText(s) {
  let sections = ['Supervisão'];

  if (s.vehicle && s.vehicle.trim()) {
    sections.push(`Veículo: ${s.vehicle.trim()}`);
  }

  let details = [];

  const dateVal = s.date || getTodayDateValue();
  if (dateVal && dateVal.trim()) {
    details.push(`Data: ${formatDateString(dateVal.trim())}`);
  }

  if (s.oficinaName && s.oficinaName.trim()) {
    details.push(`Oficina: ${s.oficinaName.trim()}`);
  }

  if (s.attended && s.attended.trim()) {
    details.push(`Atendido por : ${s.attended.trim()}`);
  }

  if (s.stage && s.stage.trim()) {
    details.push(`Em que parte do serviço esta?: ${s.stage.trim()}`);
  }

  if (s.partsPending && s.partsPending.trim()) {
    const isPending = s.partsPending === 'Sim';
    const partsPendingText = isPending ? 'Sim' : 'Não';
    details.push(`Pendências de peças?: ${partsPendingText}`);

    if (isPending) {
      if (s.parts && s.parts.trim()) {
        details.push(`Quais?: ${s.parts.trim()}`);
      }
      if (s.arrival && s.arrival.trim()) {
        details.push(`Previsão de chegada?: ${s.arrival.trim()}`);
      }
    }
  }

  if (s.other && s.other.trim()) {
    details.push(`Alguma outra pendência?: ${s.other.trim()}`);
  }

  if (s.obs && s.obs.trim()) {
    details.push(`Obs.: ${s.obs.trim()}`);
  }

  if (details.length > 0) {
    sections.push(details.join('\n'));
  }

  if (s.finish && s.finish.trim()) {
    sections.push(`Estimativa de finalização do veículo?: ${s.finish.trim()}`);
  }

  return sections.join('\n\n');
}

function isSupervisaoFromToday(s) {
  if (!s) return false;
  const todayYmd = getTodayDateValue();
  if (s.date && String(s.date).trim() === todayYmd) return true;
  const todayBr = new Date().toLocaleDateString('pt-BR');
  if (s.date && String(s.date).trim() === todayBr) return true;
  if (s.createdAt && String(s.createdAt).includes(todayBr)) return true;
  if (s.updatedAt && String(s.updatedAt).includes(todayBr)) return true;
  return false;
}

function getFilteredSupervisoes() {
  const plateInputEl = document.getElementById('supervisaoPlateSearchInput');
  const searchRaw = plateInputEl ? plateInputEl.value : '';
  const hasSearchQuery = Boolean(searchRaw && searchRaw.trim());

  const filtered = supervisoes.filter((s) => {
    if (selectedSupervisaoStage !== 'Todos' && s.stage !== selectedSupervisaoStage) return false;
    if (hasSearchQuery) {
      const ofSearch = getRecordOficinaSearchText(s);
      return matchesUnifiedQuery(
        searchRaw,
        [s.plate, s.vehicle, ofSearch, s.other, s.attended, s.stage],
        [s.plate, s.vehicle]
      );
    }
    return isSupervisaoFromToday(s);
  });
  filtered.sort((a, b) => {
    const timeA = a.updatedAtTime || Number(a.id) || 0;
    const timeB = b.updatedAtTime || Number(b.id) || 0;
    return timeB - timeA;
  });
  return filtered;
}

function formatAllSupervisoesText(filteredList) {
  if (!filteredList || filteredList.length === 0) {
    return 'Nenhum registro de supervisão encontrado.';
  }
  return filteredList.map((s) => formatSingleSupervisaoText(s)).join('\n\n----------------------------------------\n\n');
}

async function shareSupervisaoText(text, title = 'Relatório de Supervisão') {
  if (window.AndroidInterface && typeof window.AndroidInterface.shareText === 'function') {
    window.AndroidInterface.shareText(title, text);
    return;
  }
  if (navigator.share) {
    try {
      await navigator.share({
        title: title,
        text: text
      });
      return;
    } catch (err) {
      if (err.name === 'AbortError') return;
      console.warn('Erro ao compartilhar via navigator.share:', err);
    }
  }
  copySupervisaoTextToClipboard(text);
}

function copySupervisaoTextToClipboard(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).catch(() => {
      fallbackCopyText(text);
    });
  } else {
    fallbackCopyText(text);
  }
}

function fallbackCopyText(text) {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  try {
    document.execCommand('copy');
  } catch (e) {
    console.warn('Não foi possível copiar o texto:', e);
  }
  document.body.removeChild(textarea);
}

function generateSupervisaoReportPDF() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF('landscape');

  const pageWidth = doc.internal.pageSize.width || doc.internal.pageSize.getWidth();

  // Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(37, 99, 235); // #2563eb
  doc.text("Gestão de Vistoria - Relatório de Supervisão", pageWidth / 2, 20, { align: "center" });

  // Subtitle
  doc.setFont("helvetica", "normal");
  doc.setFontSize(12);
  doc.setTextColor(75, 93, 118); // #4b5d76
  const todayStr = new Date().toLocaleDateString('pt-BR');
  const plateInputEl = document.getElementById('supervisaoPlateSearchInput');
  const searchFilterLabel = plateInputEl && plateInputEl.value.trim() ? plateInputEl.value.trim() : 'Todos';
  doc.text(`Gerado em ${todayStr} | Status: ${selectedSupervisaoStage} | Pesquisa: ${searchFilterLabel}`, pageWidth / 2, 28, { align: "center" });

  // Draw line
  doc.setDrawColor(215, 226, 240);
  doc.setLineWidth(0.5);
  doc.line(14, 34, pageWidth - 14, 34);

  // Filter and sort items
  const filtered = getFilteredSupervisoes();

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(16, 37, 66);
  doc.text(`Total de Veículos em Supervisão: ${filtered.length}`, 14, 42);

  // Prepare table data
  const tableRows = filtered.map((s) => {
    let pendingPartsText = s.partsPending === 'Sim' ? `Sim: ${s.parts || '—'}` : 'Não';
    let prevEstText = `Finalização: ${s.finish || '—'}`;
    if (s.partsPending === 'Sim') {
      prevEstText += `\nChegada Peças: ${s.arrival || '—'}`;
    }
    return [
      s.vehicle,
      getRecordOficinaDisplayName(s) || 'Sem oficina',
      s.attended,
      s.stage,
      pendingPartsText,
      prevEstText,
      s.other || '—'
    ];
  });

  // Generate Table using jsPDF-AutoTable
  doc.autoTable({
    startY: 48,
    head: [['Veículo', 'Oficina', 'Atendido por', 'Status', 'Pendência Peças', 'Previsão/Estimativa', 'Outras Pendências']],
    body: tableRows,
    theme: 'striped',
    headStyles: {
      fillColor: [37, 99, 235],
      textColor: [255, 255, 255],
      fontStyle: 'bold'
    },
    styles: {
      font: 'helvetica',
      fontSize: 9,
      cellPadding: 4
    }
  });

  const filename = `relatorio_supervisao_${new Date().toISOString().slice(0, 10)}.pdf`;
  try {
    if (window.AndroidInterface && typeof window.AndroidInterface.sharePdf === 'function') {
      const base64Pdf = doc.output('datauristring').split(',')[1];
      window.AndroidInterface.sharePdf(filename, base64Pdf);
    } else {
      const pdfBlob = doc.output('blob');
      const file = new File([pdfBlob], filename, { type: 'application/pdf' });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({
          files: [file],
          title: 'Relatório de Supervisão de Vistorias',
          text: 'Segue em anexo o relatório de supervisão.'
        }).catch(err => {
          console.warn('Erro ao abrir diálogo de compartilhamento:', err);
          doc.save(filename);
        });
      } else {
        doc.save(filename);
      }
    }
  } catch (error) {
    console.error('Falha ao compartilhar PDF:', error);
    if (!(window.AndroidInterface && typeof window.AndroidInterface.sharePdf === 'function')) {
      doc.save(filename);
    }
  }
}

function generateWeeklyReportPDF() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF('portrait');

  const pageWidth = doc.internal.pageSize.width || doc.internal.pageSize.getWidth();

  const selectedComp = companies.find(c => c.id === selectedReportCompanyId);
  const companyTitle = selectedComp ? ` - ${selectedComp.name}` : '';

  // Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(37, 99, 235);
  doc.text(`Gestão de Vistorias - Relatório Semanal${companyTitle}`, pageWidth / 2, 20, { align: "center" });

  // Subtitle
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(75, 93, 118);
  const todayStr = new Date().toLocaleDateString('pt-BR');
  doc.text(`Gerado em ${todayStr}${selectedComp ? ` | Empresa: ${selectedComp.name}` : ' | Todas as Empresas'}`, pageWidth / 2, 27, { align: "center" });

  // Line
  doc.setDrawColor(215, 226, 240);
  doc.setLineWidth(0.5);
  doc.line(14, 32, pageWidth - 14, 32);

  const days = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  
  let grandTotalVisits = 0;
  let grandTotalValue = 0;

  const tableRows = [];
  days.forEach((day) => {
    // Get items for this day filtered by company
    const itemsForDay = items.filter((item) => {
      if (item.day !== day) return false;
      if (item.clearedFromWeek === true) return false;
      if (getEffectiveVistoriaValue(item) <= 0) return false;
      if (selectedReportCompanyId !== 'Todas') {
        const cId = item.companyId || 'empresa-1';
        if (cId !== selectedReportCompanyId) return false;
      }
      return true;
    });
    
    // Only include day if there is at least one registry
    if (itemsForDay.length === 0) {
      return;
    }

    // Sort in ascending order by id/creation time
    itemsForDay.sort((a, b) => a.id.localeCompare(b.id));

    grandTotalVisits += itemsForDay.length;
    const dayValue = itemsForDay.reduce((sum, item) => sum + getEffectiveVistoriaValue(item), 0);
    grandTotalValue += dayValue;

    // Format vistorias on numbered lines in ascending order: "1. ABC-1234", "2. DEF-5678", ...
    let numberedPlatesText = '—';
    if (itemsForDay.length > 0) {
      numberedPlatesText = itemsForDay.map((item, index) => {
        const compTag = (selectedReportCompanyId === 'Todas' && item.companyName) ? ` [${item.companyName}]` : '';
        return `${index + 1}. ${item.plate}${item.type ? ` (${item.type})` : ''}${compTag}`;
      }).join('\n');
    }

    const dayDisplayName = day === 'Sábado' ? 'Sábado' : `${day}-feira`;

    tableRows.push([
      dayDisplayName,
      itemsForDay.length.toString(),
      numberedPlatesText,
      `R$ ${dayValue.toFixed(2).replace('.', ',')}`
    ]);
  });

  // Add Totals row
  tableRows.push([
    'Totais',
    grandTotalVisits.toString(),
    '—',
    `R$ ${grandTotalValue.toFixed(2).replace('.', ',')}`
  ]);

  // Generate Table using jsPDF-AutoTable
  doc.autoTable({
    startY: 38,
    head: [['Dia', 'Vistorias', 'Placas (Ordenadas)', 'Total Valor']],
    body: tableRows,
    theme: 'striped',
    headStyles: {
      fillColor: [37, 99, 235],
      textColor: [255, 255, 255],
      fontStyle: 'bold'
    },
    styles: {
      font: 'helvetica',
      fontSize: 9.5,
      cellPadding: 5
    },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 35 },
      1: { halign: 'center', cellWidth: 25 },
      2: { cellWidth: 'auto' },
      3: { fontStyle: 'bold', halign: 'right', cellWidth: 35 }
    }
  });

  const compSlug = selectedComp ? `_${selectedComp.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}` : '';
  const filename = `relatorio_semanal${compSlug}_${new Date().toISOString().slice(0, 10)}.pdf`;
  try {
    if (window.AndroidInterface && typeof window.AndroidInterface.sharePdf === 'function') {
      const base64Pdf = doc.output('datauristring').split(',')[1];
      window.AndroidInterface.sharePdf(filename, base64Pdf);
    } else {
      const pdfBlob = doc.output('blob');
      const file = new File([pdfBlob], filename, { type: 'application/pdf' });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({
          files: [file],
          title: 'Relatório Semanal de Vistorias',
          text: 'Segue em anexo o relatório semanal de vistorias em PDF.'
        }).catch(err => {
          if (err.name === 'AbortError') return;
          console.warn('Erro ao abrir diálogo de compartilhamento:', err);
          doc.save(filename);
        });
      } else {
        doc.save(filename);
      }
    }
  } catch (error) {
    console.error('Falha ao gerar/compartilhar PDF:', error);
    if (!(window.AndroidInterface && typeof window.AndroidInterface.sharePdf === 'function')) {
      doc.save(filename);
    }
  }
}


// ==========================================
// PHOTO SYSTEM IMPLEMENTATION
// ==========================================

let activePhotoVehicleName = ''; 
let activePhotoId = '';          
let db = null;
let dbRequest = null;
if (typeof window !== 'undefined' && 'indexedDB' in window && window.indexedDB) {
  try {
    dbRequest = window.indexedDB.open('PhotoSystemDB', 1);
    dbRequest.onupgradeneeded = function(e) {
      const localDb = e.target.result;
      if (!localDb.objectStoreNames.contains('directories')) {
        localDb.createObjectStore('directories');
      }
      if (!localDb.objectStoreNames.contains('photos')) {
        localDb.createObjectStore('photos', { keyPath: 'id' });
      }
    };
    dbRequest.onsuccess = function(e) {
      db = e.target.result;
      loadStoredDirectoryHandle();
      
      // Clear any leftovers on startup to prevent camera loop
      localStorage.removeItem('active_photo_id');
      localStorage.removeItem('active_photo_vehicle_name');
      localStorage.removeItem('waiting_camera_return');
    };
  } catch (err) {
    console.warn('indexedDB não disponível neste ambiente:', err);
  }
}

async function loadStoredDirectoryHandle() {
  if (!db) return;
  const tx = db.transaction('directories', 'readonly');
  const store = tx.objectStore('directories');
  const getReq = store.get('root_handle');
  getReq.onsuccess = async function() {
    if (getReq.result) {
      directoryHandle = getReq.result;
      console.log('Restored directory handle from IndexedDB');
      updateDesktopPathUI();
    }
  };
}

function saveDirectoryHandle(handle) {
  if (!db) return;
  const tx = db.transaction('directories', 'readwrite');
  const store = tx.objectStore('directories');
  store.put(handle, 'root_handle');
}

const systemSettingsModal = document.getElementById('systemSettingsModal');
const photoManagerModal = document.getElementById('photoManagerModal');
const selectDesktopDirButton = document.getElementById('selectDesktopDirButton');
const selectedDesktopPathLabel = document.getElementById('selectedDesktopPathLabel');
const closeSystemSettingsBtn = document.getElementById('closeSystemSettingsBtn');
const systemSettingsBtn = document.getElementById('systemSettingsBtn');
const selectStorageFolderBtn = document.getElementById('selectStorageFolderBtn');
const selectedFolderLabel = document.getElementById('selectedFolderLabel');
const capturePhotoButton = document.getElementById('capturePhotoButton');
const exportPhotosZipButton = document.getElementById('exportPhotosZipButton');
const openPhotoSettingsBtn = document.getElementById('openPhotoSettingsBtn');
const photoGridContainer = document.getElementById('photoGridContainer');
const closePhotoManagerButton = document.getElementById('closePhotoManagerButton');
const photoSystemFileInput = document.getElementById('photoSystemFileInput');
const photoSystemCameraInput = document.getElementById('photoSystemCameraInput');
const desktopDirPickerContainer = document.getElementById('desktopDirPickerContainer');

if ('showDirectoryPicker' in window) {
  if (desktopDirPickerContainer) desktopDirPickerContainer.style.display = 'block';
}

function updateDesktopPathUI() {
  if (selectedDesktopPathLabel && directoryHandle) {
    selectedDesktopPathLabel.textContent = `Pasta vinculada: ${directoryHandle.name}`;
  }
}

if (selectDesktopDirButton) {
  selectDesktopDirButton.addEventListener('click', async () => {
    try {
      const handle = await window.showDirectoryPicker({ mode: 'readwrite' });
      directoryHandle = handle;
      saveDirectoryHandle(handle);
      updateDesktopPathUI();
    } catch (err) {
      console.error('Directory picker cancelled or failed:', err);
    }
  });
}

function updateFolderLabelUI() {
  let friendlyName = localStorage.getItem('photo_folder_name_friendly');
  if (window.AndroidInterface && typeof window.AndroidInterface.getSelectedFolderName === 'function') {
    const androidFolder = window.AndroidInterface.getSelectedFolderName();
    if (androidFolder && androidFolder !== 'Pictures/Vistorias (Padrão)' && androidFolder !== 'Pasta Selecionada') {
      friendlyName = androidFolder;
      localStorage.setItem('photo_folder_name_friendly', androidFolder);
    }
  }
  if (selectedFolderLabel) {
    if (friendlyName && friendlyName !== 'Pictures/Vistorias (Padrão)' && friendlyName !== 'Pasta Selecionada') {
      selectedFolderLabel.textContent = `Pasta selecionada: ${friendlyName}`;
    } else {
      selectedFolderLabel.textContent = 'Pasta selecionada: Pictures/Vistorias (Padrão)';
    }
  }
}


window.baixarApkAtualizado = function(e) {
  if (e && e.preventDefault) e.preventDefault();
  const currentVer = typeof CURRENT_APP_VERSION !== 'undefined' ? CURRENT_APP_VERSION : 'v2.53.2';
  const targetUrl = 'https://github.com/albinokira-crypto/inicialsistema/releases/latest/download/VistoriaInicial.apk';

  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(targetUrl).catch(() => {});
    }
  } catch(err) {}

  // 1. Se a interface nativa tiver openExternalUrl (novo APK)
  if (window.AndroidInterface && typeof window.AndroidInterface.openExternalUrl === 'function') {
    try {
      window.AndroidInterface.openExternalUrl(targetUrl);
      return;
    } catch(err) {
      console.warn('Erro ao chamar openExternalUrl:', err);
    }
  }

  // 2. Se estiver no APK atual instalado: dispara o chooser para o Chrome/navegador
  if (window.AndroidInterface && typeof window.AndroidInterface.shareText === 'function') {
    try {
      if (typeof showToastNotification === 'function') {
        showToastNotification('Escolha o Chrome para iniciar o download do APK', 3500);
      }
      window.AndroidInterface.shareText('Baixar APK Atualizado (' + currentVer + ')', targetUrl);
      return;
    } catch(err) {
      console.warn('Erro ao chamar shareText:', err);
    }
  }

  // 3. Fallback Web
  window.open(targetUrl, '_blank');
};

window.baixarOpenCamera2Apk = function(e) {
  if (e && e.preventDefault) e.preventDefault();
  const targetUrl = 'https://github.com/albinokira-crypto/inicialsistema/releases/download/v2.42.3/OpenCamera2.apk';

  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(targetUrl).catch(() => {});
    }
  } catch(err) {}

  if (window.AndroidInterface && typeof window.AndroidInterface.openExternalUrl === 'function') {
    try {
      window.AndroidInterface.openExternalUrl(targetUrl);
      return;
    } catch(err) {}
  }

  if (window.AndroidInterface && typeof window.AndroidInterface.shareText === 'function') {
    try {
      if (typeof showToastNotification === 'function') {
        showToastNotification('Escolha o Chrome para baixar o Open Camera 2', 3500);
      }
      window.AndroidInterface.shareText('Baixar Open Camera 2 APK', targetUrl);
      return;
    } catch(err) {}
  }

  window.open(targetUrl, '_blank');
};

function openSystemSettings() {
  try {
    const folderSection = document.getElementById('folderSettingsSection');
    if (folderSection) folderSection.style.setProperty('display', 'none', 'important');
    const cameraSection = document.getElementById('cameraSettingsSection');
    if (cameraSection) cameraSection.style.setProperty('display', 'none', 'important');

    const versionDisplay = document.getElementById('systemAppVersionDisplay') || document.getElementById('systemVersionText');
    if (versionDisplay) versionDisplay.textContent = CURRENT_APP_VERSION;
    const serverJsonEl = document.getElementById('serverVersionJsonDisplay');
    if (serverJsonEl) serverJsonEl.textContent = CURRENT_APP_VERSION;
    const dlBtnSettings = document.getElementById('downloadApkBtn');
    if (dlBtnSettings) dlBtnSettings.innerHTML = '📥 Baixar APK Atualizado (' + CURRENT_APP_VERSION + ')';

    if (typeof updateFolderLabelUI === 'function') updateFolderLabelUI();
    if (typeof updatePreferredCameraUI === 'function') updatePreferredCameraUI();
    const modal = document.getElementById('systemSettingsModal') || (typeof systemSettingsModal !== 'undefined' ? systemSettingsModal : null);
    if (modal) modal.style.display = 'flex';
    if (typeof checkForSystemUpdates === 'function') checkForSystemUpdates(false);
  } catch (err) {
    console.error('Erro ao abrir configurações:', err);
    const modal = document.getElementById('systemSettingsModal');
    if (modal) modal.style.display = 'flex';
  }
}
window.openSystemSettings = openSystemSettings;

function closeSystemSettings() {
  const modal = document.getElementById('systemSettingsModal') || (typeof systemSettingsModal !== 'undefined' ? systemSettingsModal : null);
  if (modal) modal.style.display = 'none';
}
window.closeSystemSettings = closeSystemSettings;

async function forceAppRefresh(targetVer = null) {
  const btn = document.getElementById('forceRefreshAppBtn');
  if (btn) {
    btn.disabled = true;
    btn.textContent = '⏳ Sincronizando nova versão...';
  }

  // 1. Limpa todas as caches locais
  if ('caches' in window) {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map(k => caches.delete(k)));
    } catch(e) {}
  }

  // 2. Limpa Service Workers
  if ('serviceWorker' in navigator) {
    try {
      const regs = await navigator.serviceWorker.getRegistrations();
      for (const reg of regs) {
        await reg.unregister();
      }
    } catch(e) {}
  }

  // 3. Limpa travas de sessionStorage
  try {
    sessionStorage.removeItem('last_auto_update_target');
  } catch(e) {}

  if (window.AndroidInterface && typeof window.AndroidInterface.clearAppCache === 'function') {
    window.AndroidInterface.clearAppCache();
    return;
  }

  // 4. Redireciona com cache-busting completo
  const verParam = targetVer ? encodeURIComponent(String(targetVer).replace(/^v/i, '')) : '211';
  const cleanPath = (window.location.pathname.split('?')[0] || '/dashboard.html');
  const targetPath = cleanPath.startsWith('/') ? cleanPath : '/' + cleanPath;
  const targetUrl = `https://inicialsistema.pages.dev${targetPath}?v=${verParam}&_t=${Date.now()}`;

  setTimeout(() => {
    window.location.replace(targetUrl);
  }, 200);
}
window.forceAppRefresh = forceAppRefresh;

function updatePreferredCameraUI() {
  const preferredCameraLabel = document.getElementById('preferredCameraLabel');
  const clearCameraBtn = document.getElementById('clearCameraBtn');
  if (!preferredCameraLabel) return;

  let label = 'Nenhuma';
  const saved = localStorage.getItem('preferred_camera_label');

  if (window.AndroidInterface && typeof window.AndroidInterface.getPreferredCameraLabel === 'function') {
    const androidLabel = window.AndroidInterface.getPreferredCameraLabel();
    if (androidLabel && androidLabel !== 'Nenhuma') {
      label = androidLabel;
      localStorage.setItem('preferred_camera_label', androidLabel);
    } else if (saved && saved !== 'Nenhuma') {
      label = saved;
    }
  } else {
    if (saved) label = saved;
  }

  preferredCameraLabel.textContent = "Câmera preferida: " + label;
  preferredCameraLabel.style.display = 'none';
  if (clearCameraBtn) {
    clearCameraBtn.style.display = 'none';
  }
}

const selectCameraBtn = document.getElementById('selectCameraBtn');
if (selectCameraBtn) {
  selectCameraBtn.addEventListener('click', () => {
    if (window.AndroidInterface && typeof window.AndroidInterface.selectPreferredCamera === 'function') {
      window.AndroidInterface.selectPreferredCamera();
    } else {
      alert("A seleção de câmera preferida está disponível no app Android.");
    }
  });
}

const clearCameraBtn = document.getElementById('clearCameraBtn');
if (clearCameraBtn) {
  clearCameraBtn.addEventListener('click', () => {
    localStorage.removeItem('preferred_camera_label');
    if (window.AndroidInterface && typeof window.AndroidInterface.clearPreferredCamera === 'function') {
      window.AndroidInterface.clearPreferredCamera();
    }
    updatePreferredCameraUI();
  });
}

// MULTI-EMPRESA & CÂMERA POR EMPRESA FUNCTIONS
function renderCompanyButtons() {
  const container = document.getElementById('companyButtonsContainer');
  if (!container) return;

  if (!companies.find(c => c.id === activeCompanyId)) {
    activeCompanyId = companies[0] ? companies[0].id : 'empresa-1';
    localStorage.setItem('active_company_id', activeCompanyId);
  }

  container.innerHTML = companies.map(c => {
    const isActive = c.id === activeCompanyId;
    return `
      <button type="button" class="company-toggle-btn ${isActive ? 'active' : ''}" onclick="selectCompany('${c.id}')" data-company-id="${c.id}">
        <span style="font-size: 1rem;">🏢</span>
        <span>${escapeHtml(c.name)}</span>
        ${isActive ? '<span style="font-weight: 900; margin-left: 2px;">✓</span>' : ''}
      </button>
    `;
  }).join('');

  updateCompanyCameraUI();
  updateCompanyReportTemplateUI();
}
window.renderCompanyButtons = renderCompanyButtons;

function selectCompany(companyId) {
  const preservedDraft = {};
  let preservedOficinaText = '';
  if (dynamicFieldsContainer) {
    dynamicFieldsContainer.querySelectorAll('input[name], select[name], textarea[name]').forEach((el) => {
      if (el.name) preservedDraft[el.name] = el.value;
    });
    const ofComboInput = document.getElementById('itemOficinaComboboxInput');
    if (ofComboInput) preservedOficinaText = ofComboInput.value;
  }

  activeCompanyId = companyId;
  localStorage.setItem('active_company_id', companyId);
  renderCompanyButtons();
  updateCompanyReportTemplateUI();
  renderDynamicSurveyFields();

  if (dynamicFieldsContainer && Object.keys(preservedDraft).length > 0) {
    Object.keys(preservedDraft).forEach((fieldName) => {
      const targetEl = dynamicFieldsContainer.querySelector(`[name="${fieldName}"]`);
      if (targetEl && preservedDraft[fieldName] !== undefined) {
        targetEl.value = preservedDraft[fieldName];
      }
    });
    const ofComboInput = document.getElementById('itemOficinaComboboxInput');
    const ofClearBtn = document.getElementById('itemOficinaComboboxClearBtn');
    if (ofComboInput && preservedOficinaText) {
      ofComboInput.value = preservedOficinaText;
      if (ofClearBtn) ofClearBtn.style.display = 'block';
    }
  }
}
window.selectCompany = selectCompany;

function updateCompanyCameraUI() {
  const labelEl = document.getElementById('companyCameraLabelText');
  if (!labelEl) return;

  let label = 'Padrão do Sistema';
  if (window.AndroidInterface && typeof window.AndroidInterface.getPreferredCameraLabelForCompany === 'function') {
    const androidLabel = window.AndroidInterface.getPreferredCameraLabelForCompany(activeCompanyId);
    if (androidLabel && androidLabel !== 'Nenhuma') {
      label = androidLabel;
      localStorage.setItem('preferred_camera_label_' + activeCompanyId, androidLabel);
    }
  } else {
    const saved = localStorage.getItem('preferred_camera_label_' + activeCompanyId);
    if (saved) label = saved;
  }

  labelEl.textContent = label;
}
window.updateCompanyCameraUI = updateCompanyCameraUI;

function openSelectCameraModal(companyId = null) {
  const targetId = companyId || activeCompanyId;
  const comp = companies.find(c => c.id === targetId) || { name: 'Empresa Ativa' };
  const modal = document.getElementById('selectCameraModal');
  const subtitle = document.getElementById('selectCameraModalSubtitle');
  if (subtitle) subtitle.textContent = `Escolha o app de fotos para: ${comp.name}`;
  if (modal) {
    modal.dataset.companyId = targetId;
    modal.style.display = 'flex';
  }
}
window.openSelectCameraModal = openSelectCameraModal;

function closeSelectCameraModal() {
  const modal = document.getElementById('selectCameraModal');
  if (modal) modal.style.display = 'none';
}
window.closeSelectCameraModal = closeSelectCameraModal;

function confirmSelectCamera(pkg, label) {
  const modal = document.getElementById('selectCameraModal');
  const targetId = (modal && modal.dataset.companyId) || activeCompanyId;
  
  localStorage.setItem('preferred_camera_package_' + targetId, pkg);
  localStorage.setItem('preferred_camera_label_' + targetId, label);
  localStorage.setItem('preferred_camera_package', pkg);
  localStorage.setItem('preferred_camera_label', label);

  if (window.AndroidInterface && typeof window.AndroidInterface.saveNativeData === 'function') {
    try {
      window.AndroidInterface.saveNativeData('preferred_camera_package_' + targetId, pkg);
      window.AndroidInterface.saveNativeData('preferred_camera_label_' + targetId, label);
      window.AndroidInterface.saveNativeData('preferred_camera_package', pkg);
      window.AndroidInterface.saveNativeData('preferred_camera_label', label);
    } catch (e) {}
  }

  updateCompanyCameraUI();
  if (typeof renderManageCompaniesList === 'function') renderManageCompaniesList();
  closeSelectCameraModal();
}
window.confirmSelectCamera = confirmSelectCamera;

function chooseOtherNativeApp() {
  const modal = document.getElementById('selectCameraModal');
  const targetId = (modal && modal.dataset.companyId) || activeCompanyId;
  closeSelectCameraModal();
  if (window.AndroidInterface && typeof window.AndroidInterface.selectPreferredCameraForCompany === 'function') {
    window.AndroidInterface.selectPreferredCameraForCompany(targetId);
  } else {
    const c = companies.find(comp => comp.id === targetId) || { name: 'esta empresa' };
    const current = localStorage.getItem('preferred_camera_label_' + targetId) || '';
    const newName = prompt(`Informe o nome ou app de câmera para ${c.name}:`, current);
    if (newName !== null) {
      localStorage.setItem('preferred_camera_label_' + targetId, newName.trim() || 'Padrão do Sistema');
      if (typeof renderManageCompaniesList === 'function') renderManageCompaniesList();
      updateCompanyCameraUI();
    }
  }
}
window.chooseOtherNativeApp = chooseOtherNativeApp;

function handleChangeCompanyCamera() {
  openSelectCameraModal(activeCompanyId);
}
window.handleChangeCompanyCamera = handleChangeCompanyCamera;

function openManageCompaniesModal() {
  const m = document.getElementById('manageCompaniesModal');
  if (m) {
    m.style.display = 'flex';
    renderManageCompaniesList();
  }
}
window.openManageCompaniesModal = openManageCompaniesModal;

function openManageCompaniesModalFromSettings() {
  const settingsModal = document.getElementById('systemSettingsModal');
  if (settingsModal) settingsModal.style.display = 'none';
  openManageCompaniesModal();
}
window.openManageCompaniesModalFromSettings = openManageCompaniesModalFromSettings;

function closeManageCompaniesModal() {
  const m = document.getElementById('manageCompaniesModal');
  if (m) m.style.display = 'none';
}
window.closeManageCompaniesModal = closeManageCompaniesModal;

function renderManageCompaniesList() {
  const container = document.getElementById('companiesListContainer');
  if (!container) return;

  container.innerHTML = companies.map(c => {
    let camLabel = 'Padrão';
    if (window.AndroidInterface && typeof window.AndroidInterface.getPreferredCameraLabelForCompany === 'function') {
      camLabel = window.AndroidInterface.getPreferredCameraLabelForCompany(c.id);
    } else {
      camLabel = localStorage.getItem('preferred_camera_label_' + c.id) || 'Padrão';
    }

    return `
      <div style="display: flex; justify-content: space-between; align-items: center; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px 12px;">
        <div>
          <div style="font-weight: 700; color: #1e3a8a; font-size: 0.9rem;">🏢 ${escapeHtml(c.name)}</div>
          <div style="font-size: 0.75rem; color: #64748b; margin-top: 2px;">📷 Câmera: <strong>${escapeHtml(camLabel)}</strong></div>
        </div>
        <div style="display: flex; gap: 6px;">
          <button type="button" class="ghost-btn" onclick="handleRenameCompany('${c.id}')" style="font-size: 0.75rem; padding: 4px 8px; border-radius: 6px; border: 1px solid #cbd5e1; background: white; cursor: pointer;">Renomear</button>
          <button type="button" class="ghost-btn" onclick="handleSelectCameraForSpecificCompany('${c.id}')" style="font-size: 0.75rem; padding: 4px 8px; border-radius: 6px; border: 1px solid #bfdbfe; background: #eff6ff; color: #1e40af; cursor: pointer;">Câmera</button>
          ${companies.length > 1 ? `<button type="button" class="ghost-btn" onclick="handleDeleteCompany('${c.id}')" style="font-size: 0.75rem; padding: 4px 8px; border-radius: 6px; border: 1px solid #fecaca; background: #fef2f2; color: #dc2626; cursor: pointer;">Excluir</button>` : ''}
        </div>
      </div>
    `;
  }).join('');
}

function handleAddCompanySubmit(e) {
  e.preventDefault();
  const input = document.getElementById('newCompanyNameInput');
  if (!input) return;
  const name = input.value.trim();
  if (!name) return;

  const newId = 'empresa-' + Date.now();
  companies.push({ id: newId, name, color: '#2563eb' });
  saveCompanies();
  input.value = '';
  renderManageCompaniesList();
  renderCompanyButtons();
}
window.handleAddCompanySubmit = handleAddCompanySubmit;

function handleRenameCompany(id) {
  const c = companies.find(comp => comp.id === id);
  if (!c) return;
  const newName = prompt('Novo nome para a empresa:', c.name);
  if (newName && newName.trim()) {
    c.name = newName.trim();
    saveCompanies();
    renderManageCompaniesList();
    renderCompanyButtons();
  }
}
window.handleRenameCompany = handleRenameCompany;

function handleSelectCameraForSpecificCompany(id) {
  openSelectCameraModal(id);
}
window.handleSelectCameraForSpecificCompany = handleSelectCameraForSpecificCompany;

function handleDeleteCompany(id) {
  if (companies.length <= 1) {
    alert('O sistema precisa ter pelo menos uma empresa cadastrada.');
    return;
  }
  const c = companies.find(comp => comp.id === id);
  if (confirm(`Deseja realmente remover a empresa "${c ? c.name : id}"?`)) {
    recordDeletedEntity(COMPANIES_STORAGE_KEY, id);
    companies = companies.filter(comp => comp.id !== id);
    if (activeCompanyId === id) {
      activeCompanyId = companies[0].id;
      localStorage.setItem('active_company_id', activeCompanyId);
    }
    saveCompanies();
    renderManageCompaniesList();
    renderCompanyButtons();
  }
}
window.handleDeleteCompany = handleDeleteCompany;

if (systemSettingsBtn) {
  systemSettingsBtn.addEventListener('click', openSystemSettings);
}
if (openPhotoSettingsBtn) {
  openPhotoSettingsBtn.addEventListener('click', openSystemSettings);
}

if (closeSystemSettingsBtn && systemSettingsModal) {
  closeSystemSettingsBtn.addEventListener('click', () => {
    systemSettingsModal.style.display = 'none';
  });
}

if (selectStorageFolderBtn) {
  if (window.AndroidInterface && typeof window.AndroidInterface.selectStorageFolder === 'function') {
    selectStorageFolderBtn.style.display = 'block';
    selectStorageFolderBtn.addEventListener('click', () => {
      window.AndroidInterface.selectStorageFolder();
    });
  } else {
    selectStorageFolderBtn.style.display = 'none';
  }
}

window.onStorageFolderSelected = function(folderName) {
  if (selectedFolderLabel) {
    selectedFolderLabel.textContent = `Pasta selecionada: ${folderName}`;
  }
  localStorage.setItem('photo_folder_name_friendly', folderName);
};

if (closePhotoManagerButton) {
  closePhotoManagerButton.addEventListener('click', () => {
    // Close the modal without deleting stored photos from IndexedDB
    if (photoManagerModal) photoManagerModal.style.display = 'none';
    activePhotoVehicleName = '';
    activePhotoId = '';
    localStorage.removeItem('active_photo_id');
    localStorage.removeItem('active_photo_vehicle_name');
    if (photoGridContainer) photoGridContainer.innerHTML = '';
  });
}

async function deleteVehicleFolderAndMedia(vehicleName) {
  if (!vehicleName || !vehicleName.trim()) return;
  const cleanName = vehicleName.trim();

  // 1. Exclusão física no Android via interface nativa
  if (window.AndroidInterface && typeof window.AndroidInterface.deleteInspectionFolder === 'function') {
    try {
      window.AndroidInterface.deleteInspectionFolder(cleanName);
    } catch (err) {
      console.error('Erro ao excluir pasta no Android:', err);
    }
  }

  // 2. Exclusão de fotos no IndexedDB local
  try {
    const localDb = await getDb();
    if (localDb) {
      await new Promise((resolve) => {
        const tx = localDb.transaction('photos', 'readwrite');
        const store = tx.objectStore('photos');
        const req = store.openCursor();
        req.onsuccess = function(e) {
          const cursor = e.target.result;
          if (cursor) {
            const val = cursor.value;
            if (val.visitId === cleanName || (val.id && val.id.startsWith(cleanName + '_'))) {
              cursor.delete();
            }
            cursor.continue();
          } else {
            resolve();
          }
        };
        req.onerror = function() {
          resolve();
        };
      });
    }
  } catch (err) {
    console.error('Erro ao excluir fotos do IndexedDB:', err);
  }

  // 3. Limpeza de chaves no localStorage e sessionStorage
  try {
    const key = cleanName.toLowerCase().replace(/[^a-z0-9]/g, '');
    localStorage.removeItem('has_photos_' + key);
    sessionStorage.removeItem('has_photos_' + key);
    if (typeof activePhotoVehicleName !== 'undefined' && activePhotoVehicleName === cleanName) {
      activePhotoId = null;
      activePhotoVehicleName = '';
      localStorage.removeItem('active_photo_id');
      localStorage.removeItem('active_photo_vehicle_name');
    }
  } catch (err) {
    console.error('Erro ao limpar flags de fotos:', err);
  }
}
window.deleteVehicleFolderAndMedia = deleteVehicleFolderAndMedia;

function openInspectionFolderForId(id) {
  const item = items.find(entry => entry.id === id) || supervisoes.find(s => s.id === id);
  if (!item) {
    alert('Erro: Registro não encontrado!');
    return;
  }
  const vehicleName = item.plate || item.vehicle;
  if (!vehicleName || !vehicleName.trim()) {
    alert('Nome do veículo ou placa inválido!');
    return;
  }
  if (window.AndroidInterface && typeof window.AndroidInterface.openInspectionFolder === 'function') {
    window.AndroidInterface.openInspectionFolder(vehicleName.trim());
  } else {
    alert("Esta funcionalidade de acessar a pasta só está disponível no aplicativo Android.");
  }
}

function openPhotoManagerForId(id) {
  const item = items.find(entry => entry.id === id) || supervisoes.find(s => s.id === id);
  if (!item) {
    alert('Erro: Registro não encontrado!');
    return;
  }
  const vehicleName = item.plate || item.vehicle;
  if (!vehicleName || !vehicleName.trim()) {
    alert('Por favor, preencha o campo "Veículo (Modelo e Placa)" antes de acessar as fotos.');
    return;
  }
  openPhotoManagerForVehicle(id, vehicleName.trim());
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result.split(',')[1];
      resolve(base64String);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function base64ToBlob(base64, mimeType = 'image/jpeg') {
  const cleanBase64 = base64.includes(',') ? base64.split(',')[1] : base64;
  const byteCharacters = atob(cleanBase64);
  const byteArrays = [];
  for (let offset = 0; offset < byteCharacters.length; offset += 512) {
    const slice = byteCharacters.slice(offset, offset + 512);
    const byteNumbers = new Array(slice.length);
    for (let i = 0; i < slice.length; i++) {
      byteNumbers[i] = slice.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    byteArrays.push(byteArray);
  }
  return new Blob(byteArrays, { type: mimeType });
}

let pendingSequenceShare = null;
let isCheckingSequenceShare = false;

function showToastNotification(message, duration = 3000) {
  let toast = document.getElementById('appToastNotification');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'appToastNotification';
    toast.style.cssText = `
      position: fixed;
      top: 24px;
      left: 50%;
      transform: translateX(-50%) translateY(-20px);
      background: #0f172a;
      color: #ffffff;
      padding: 13px 22px;
      border-radius: 14px;
      font-size: 0.90rem;
      font-weight: 700;
      box-shadow: 0 12px 35px -5px rgba(0,0,0,0.45);
      z-index: 999999;
      opacity: 0;
      transition: opacity 0.3s cubic-bezier(0.16, 1, 0.3, 1), transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
      text-align: center;
      max-width: 90%;
      pointer-events: none;
      border: 1.5px solid #22c55e;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
    `;
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.style.opacity = '1';
  toast.style.transform = 'translateX(-50%) translateY(0)';
  
  if (window._toastTimeout) clearTimeout(window._toastTimeout);
  window._toastTimeout = setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(-50%) translateY(-20px)';
  }, duration);
}

function showCenteredSuccessModal(message, duration = 3000, callback = null) {
  let overlay = document.getElementById('appCenteredSuccessOverlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'appCenteredSuccessOverlay';
    overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(15, 23, 42, 0.65);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 9999999;
      opacity: 0;
      transition: opacity 0.25s ease;
      padding: 20px;
      box-sizing: border-box;
    `;

    const card = document.createElement('div');
    card.id = 'appCenteredSuccessCard';
    card.style.cssText = `
      background: #ffffff;
      color: #0f172a;
      padding: 26px 28px;
      border-radius: 20px;
      box-shadow: 0 20px 45px -10px rgba(0,0,0,0.5);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      max-width: 360px;
      width: 100%;
      text-align: center;
      transform: scale(0.9);
      transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1);
      border: 2px solid #22c55e;
    `;

    card.innerHTML = `
      <div style="width: 58px; height: 58px; border-radius: 50%; background: #dcfce7; color: #16a34a; display: flex; align-items: center; justify-content: center; font-size: 1.9rem; font-weight: 900; box-shadow: 0 4px 14px rgba(34,197,94,0.3);">
        ✓
      </div>
      <div id="appCenteredSuccessMsg" style="font-size: 1.08rem; font-weight: 800; color: #0f172a; line-height: 1.35; margin-top: 4px;">
        ${message}
      </div>
      <div style="font-size: 0.78rem; font-weight: 700; color: #16a34a; background: #f0fdf4; padding: 4px 14px; border-radius: 999px; border: 1px solid #bbf7d0; margin-top: 2px;">
        Retornando à vistoria em instantes...
      </div>
    `;

    overlay.appendChild(card);
    document.body.appendChild(overlay);
  } else {
    const msgEl = document.getElementById('appCenteredSuccessMsg');
    if (msgEl) msgEl.textContent = message;
  }

  const card = document.getElementById('appCenteredSuccessCard');
  overlay.style.display = 'flex';
  requestAnimationFrame(() => {
    overlay.style.opacity = '1';
    if (card) card.style.transform = 'scale(1)';
  });

  if (window._centeredSuccessTimeout) clearTimeout(window._centeredSuccessTimeout);
  window._centeredSuccessTimeout = setTimeout(() => {
    overlay.style.opacity = '0';
    if (card) card.style.transform = 'scale(0.9)';
    setTimeout(() => {
      overlay.style.display = 'none';
      if (typeof callback === 'function') callback();
    }, 250);
  }, duration);
}

// Verifica se existem fotos ou vídeos associados ao veículo/supervisão
async function checkHasMediaForVehicle(vehicleName, isSupervisao) {
  if (!vehicleName || !vehicleName.trim()) return false;
  const cleanName = vehicleName.trim();
  const key = cleanName.toLowerCase().replace(/[^a-z0-9]/g, '');

  // Vistorias sempre possuem fotos e devem sempre executar o fluxo completo
  if (!isSupervisao) {
    return true;
  }

  // 1. Se estiver no app Android e a função nativa existir, consulta o armazenamento do celular em tempo real
  if (window.AndroidInterface && typeof window.AndroidInterface.hasMediaForVehicle === 'function') {
    try {
      return window.AndroidInterface.hasMediaForVehicle(cleanName, true);
    } catch (e) {
      console.warn('Erro ao consultar hasMediaForVehicle no Android:', e);
    }
  }

  // 2. Consulta registro de fotos tiradas para esta supervisão
  const supItem = supervisoes.find(s => (s.vehicle && s.vehicle.trim().toLowerCase().replace(/[^a-z0-9]/g, '') === key) || (s.plate && s.plate.trim().toLowerCase().replace(/[^a-z0-9]/g, '') === key));
  if (supItem && supItem.hasPhotos === true) {
    return true;
  }

  if (localStorage.getItem('has_photos_' + key) === 'true' || sessionStorage.getItem('has_photos_' + key) === 'true') {
    return true;
  }

  // 3. Consulta fotos/vídeos armazenados no IndexedDB
  try {
    const stored = await getStoredPhotosForVehicle(cleanName);
    if (stored && stored.length > 0) {
      return true;
    }
  } catch (e) {
    console.warn('Erro ao consultar fotos no IndexedDB:', e);
  }

  return false;
}
window.checkHasMediaForVehicle = checkHasMediaForVehicle;

function markAsSent(id) {
  if (!id) return;
  const strId = String(id);
  let changed = false;
  const insp = items.find(entry => String(entry.id) === strId);
  if (insp) {
    insp.sent = true;
    insp.sentAt = new Date().toISOString();
    saveItems();
    changed = true;
  }
  const sup = supervisoes.find(s => String(s.id) === strId);
  if (sup) {
    sup.sent = true;
    sup.sentAt = new Date().toISOString();
    sup.sentDate = getTodayDateValue();
    saveSupervisoes();
    changed = true;
  }

  // Atualiza imediatamente todos os botões de envio do registro na interface
  document.querySelectorAll(`[data-id="${id}"][data-action="share-whatsapp-sequence"], [data-id="${id}"][data-super-action="share-whatsapp-sequence"], [data-id="${strId}"][data-action="share-whatsapp-sequence"], [data-id="${strId}"][data-super-action="share-whatsapp-sequence"]`).forEach(btn => {
    btn.innerHTML = '✅ Enviado';
    btn.style.background = '#059669';
    btn.style.boxShadow = '0 2px 4px rgba(5,150,105,0.35)';
  });
}
window.markAsSent = markAsSent;

// Compartilhamento Sequencial Automático (1 clique: Texto primeiro, depois Mídias no retorno)
async function shareVistoriaWhatsAppSequence(id) {
  markAsSent(id);
  const item = items.find(entry => entry.id === id) || supervisoes.find(s => s.id === id);
  if (!item) {
    alert('Registro não encontrado!');
    return;
  }
  const vehicleName = (item.plate || item.vehicle || '').trim();
  if (!vehicleName) {
    alert('Nome do veículo ou placa inválido!');
    return;
  }

  const isSupervisao = !items.some(entry => entry.id === id);

  // Prepara o estado do segundo passo (fotos)
  pendingSequenceShare = {
    id: id,
    vehicleName: vehicleName,
    isSupervisao: isSupervisao,
    step: 'media',
    timestamp: Date.now()
  };
  try {
    sessionStorage.setItem('pending_sequence_share', JSON.stringify(pendingSequenceShare));
  } catch(e) {}

  showToastNotification('Passo 1/2: Enviando texto no WhatsApp. Ao voltar ao app, as fotos serão enviadas automaticamente!', 5000);

  // Passo 1: Dispara o envio do texto para o WhatsApp
  shareVistoriaWhatsApp(id, 'text');
}
window.shareVistoriaWhatsAppSequence = shareVistoriaWhatsAppSequence;

async function checkPendingSequenceShare() {
  if (isCheckingSequenceShare) return;
  let pending = pendingSequenceShare;
  if (!pending) {
    try {
      const raw = sessionStorage.getItem('pending_sequence_share');
      if (raw) pending = JSON.parse(raw);
    } catch(e) {}
  }

  if (pending && pending.step === 'media') {
    const elapsed = Date.now() - (pending.timestamp || 0);
    // Dispara somente se o envio do texto ocorreu entre 800ms e 10 minutos atrás
    if (elapsed > 800 && elapsed < 10 * 60 * 1000) {
      isCheckingSequenceShare = true;
      if (pending.id) markAsSent(pending.id);
      pendingSequenceShare = null;
      try {
        sessionStorage.removeItem('pending_sequence_share');
      } catch(e) {}

      setTimeout(() => {
        showToastNotification('Passo 2/2: Abrindo fotos no WhatsApp para o mesmo contato...', 4000);
        shareVistoriaWhatsApp(pending.id, 'media');
        setTimeout(() => {
          isCheckingSequenceShare = false;
        }, 1500);
      }, 600);
    }
  }
}

window.addEventListener('focus', checkPendingSequenceShare);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    checkPendingSequenceShare();
  }
});

// Compartilha fotos + relatório. Se não há fotos, compartilha só o relatório.
async function shareVistoriaWhatsApp(id, shareMode) {
  markAsSent(id);
  const item = items.find(entry => entry.id === id) || supervisoes.find(s => s.id === id);
  if (!item) {
    alert('Registro não encontrado!');
    return;
  }
  const vehicleName = (item.plate || item.vehicle || '').trim();
  if (!vehicleName) {
    alert("Nome do veículo ou placa inválido!");
    return;
  }

  const isInspection = items.some(entry => entry.id === id);
  let reportText = isInspection ? getSurveyText(id) : formatSingleSupervisaoText(item);
  if (!reportText || !reportText.trim()) {
    reportText = `Vistoria do veículo: ${vehicleName}`;
  }

  copyTextToClipboard(reportText);

  const isWhatsAppMedia = (filename) => {
    if (!filename) return false;
    const l = filename.toLowerCase();
    return l.includes('whatsapp') || l.includes('telegram') ||
           l.includes('screenshots') || l.includes('download') ||
           /[-_.]wa\d+/i.test(l) ||
           /^wa\d+/i.test(l) ||
           /whatsapp\s*(image|video|document)/i.test(l) ||
           /^(img|vid|photo|foto)[-_]\d{4,8}[-_]wa\d+/i.test(l) ||
           l.startsWith('ptt-') || l.startsWith('stk-') ||
           /^aud[-_]\d+/i.test(l) || /^doc[-_]\d+/i.test(l);
  };

  if (window.AndroidInterface) {
    // Sincroniza fotos apenas se não for compartilhamento exclusivo de texto
    if (shareMode !== 'text') {
      try {
        const storedPhotos = await getStoredPhotosForVehicle(vehicleName);
        if (storedPhotos && storedPhotos.length > 0) {
          for (const p of storedPhotos) {
            if (isWhatsAppMedia(p.name)) continue;
            if (p.rawBlob) {
              const base64 = await blobToBase64(p.rawBlob);
              if (base64) {
                const rawData = base64.includes(',') ? base64.split(',')[1] : base64;
                if (typeof window.AndroidInterface.savePhotoSync === 'function') {
                  window.AndroidInterface.savePhotoSync(vehicleName, p.name, rawData);
                } else if (typeof window.AndroidInterface.savePhoto === 'function') {
                  window.AndroidInterface.savePhoto(vehicleName, p.name, rawData);
                }
              }
            }
          }
        }
      } catch (e) {
        console.warn("Erro ao sincronizar fotos web para Android antes do envio WhatsApp:", e);
      }
    }

    if (shareMode === 'text') {
      if (typeof window.AndroidInterface.shareVistoriaWhatsAppText === 'function') {
        window.AndroidInterface.shareVistoriaWhatsAppText(vehicleName, reportText);
        return;
      } else if (typeof window.AndroidInterface.shareText === 'function') {
        window.AndroidInterface.shareText(`Relatório: ${vehicleName}`, reportText);
        return;
      } else {
        const encodedText = encodeURIComponent(reportText);
        window.open(`https://api.whatsapp.com/send?text=${encodedText}`, '_blank');
        return;
      }
    } else if (shareMode === 'media') {
      if (typeof window.AndroidInterface.shareVistoriaWhatsAppMedia === 'function') {
        window.AndroidInterface.shareVistoriaWhatsAppMedia(vehicleName, reportText);
        return;
      } else if (typeof window.AndroidInterface.shareVistoriaWhatsApp === 'function') {
        window.AndroidInterface.shareVistoriaWhatsApp(vehicleName, reportText);
        return;
      } else if (typeof window.AndroidInterface.startShareWithDate === 'function') {
        window.AndroidInterface.startShareWithDate(vehicleName, reportText, '');
        return;
      }
    }
  }

  try {
    const storedPhotos = await getStoredPhotosForVehicle(vehicleName);
    let filesToShare = [];
    if (storedPhotos && storedPhotos.length > 0) {
      for (const p of storedPhotos) {
        if (isWhatsAppMedia(p.name)) continue;
        if (p.rawBlob) {
          let mimeType = p.rawBlob.type;
          if (!mimeType || mimeType === 'application/octet-stream') {
            const isVid = /\.(mp4|3gp|mov|mkv|webm)$/i.test(p.name);
            mimeType = isVid ? 'video/mp4' : 'image/jpeg';
          }
          filesToShare.push(new File([p.rawBlob], p.name, { type: mimeType }));
        }
      }
    }

    if (shareMode === 'media' && filesToShare.length === 0) {
      console.log('Nenhuma mídia encontrada para compartilhamento.');
      return;
    }

    if (navigator.share) {
      if (filesToShare.length > 0 && navigator.canShare && navigator.canShare({ files: filesToShare })) {
        // Envia todas as fotos em lote 100% único sem texto atrelado para evitar divisão em 3 lotes no WhatsApp
        await navigator.share({
          title: 'Vistoria: ' + vehicleName,
          files: filesToShare
        });
        return;
      } else if (shareMode !== 'media') {
        await navigator.share({
          title: 'Vistoria: ' + vehicleName,
          text: reportText
        });
        return;
      }
    }
  } catch (err) {
    if (err.name === 'AbortError') return;
    console.warn('navigator.share falhou, utilizando fallback de texto/WhatsApp:', err);
  }

  if (shareMode === 'media') {
    return;
  }

  try {
    const encodedText = encodeURIComponent(reportText);
    const waUrl = `https://api.whatsapp.com/send?text=${encodedText}`;
    window.open(waUrl, '_blank');
  } catch (e) {
    alert('Relatório copiado para a área de transferência!');
  }
}

// Mantido para compatibilidade interna
async function sharePhotosForSurvey(id) {
  shareVistoria(id);
}

function openPhotoManagerForVehicle(id, vehicleName) {
  activePhotoId = id;
  activePhotoVehicleName = vehicleName;
  localStorage.setItem('active_photo_id', id);
  localStorage.setItem('active_photo_vehicle_name', vehicleName);

  if (vehicleName) {
    const key = vehicleName.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    localStorage.setItem('has_photos_' + key, 'true');
    sessionStorage.setItem('has_photos_' + key, 'true');
    const sup = supervisoes.find(s => s.id === id || (s.vehicle && s.vehicle.trim().toLowerCase().replace(/[^a-z0-9]/g, '') === key));
    if (sup) {
      sup.hasPhotos = true;
      saveSupervisoes();
    }
  }

  let targetCompanyId = activeCompanyId;
  const targetItem = items.find(it => it.id === id || (it.plate && it.plate === vehicleName));
  if (targetItem && targetItem.companyId) {
    targetCompanyId = targetItem.companyId;
  }

  if (window.AndroidInterface && typeof window.AndroidInterface.launchCameraCaptureForCompany === 'function') {
    window.AndroidInterface.launchCameraCaptureForCompany(vehicleName, targetCompanyId);
  } else if (window.AndroidInterface && typeof window.AndroidInterface.launchCameraCapture === 'function') {
    window.AndroidInterface.launchCameraCapture(vehicleName);
  } else if (photoSystemCameraInput) {
    photoSystemCameraInput.click();
  } else {
    const titleEl = document.getElementById('photoManagerTitle');
    if (titleEl) titleEl.textContent = `Fotos - ${vehicleName}`;
    if (photoManagerModal) photoManagerModal.style.display = 'flex';
    loadPhotosForActiveVehicle();
  }
}

async function loadPhotosForActiveVehicle() {
  if (photoGridContainer) {
    photoGridContainer.innerHTML = '<div class="empty-photos">Carregando fotos...</div>';
  }
  
  const photos = await getStoredPhotosForVehicle(activePhotoVehicleName);
  renderPhotoGrid(photos);
}

function isVideoFile(filename, rawBlob) {
  if (rawBlob && rawBlob.type && rawBlob.type.startsWith('video/')) return true;
  if (filename) {
    const lower = filename.toLowerCase();
    return lower.endsWith('.mp4') || lower.endsWith('.3gp') || lower.endsWith('.mov') || lower.endsWith('.mkv') || lower.endsWith('.webm');
  }
  return false;
}

function renderPhotoGrid(photos) {
  if (!photoGridContainer) return;
  
  if (!photos || photos.length === 0) {
    photoGridContainer.innerHTML = '<div class="empty-photos">Nenhuma foto adicionada para esta vistoria.</div>';
    return;
  }
  
  photoGridContainer.innerHTML = photos.map(photo => {
    const isVid = isVideoFile(photo.name, photo.rawBlob);
    if (isVid) {
      return `
        <div class="photo-item" style="position: relative;">
          <video src="${photo.url}" controls style="width: 100%; height: 100px; object-fit: cover; border-radius: 8px;"></video>
          <button class="delete-photo" onclick="deletePhotoEvent('${photo.name}')" type="button">×</button>
        </div>
      `;
    }
    return `
      <div class="photo-item">
        <img src="${photo.url}" alt="Vistoria" onclick="viewFullImage('${photo.url}', false)" style="cursor: pointer;" />
        <button class="delete-photo" onclick="deletePhotoEvent('${photo.name}')" type="button">×</button>
      </div>
    `;
  }).join('');
}

function viewFullImage(url, isVid) {
  const overlay = document.createElement('div');
  overlay.className = 'photo-modal-overlay';
  overlay.dataset.dynamicLightbox = '1';
  overlay.style.zIndex = '10050';
  overlay.style.cursor = 'pointer';
  overlay.onclick = () => {
    if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
  };
  
  if (isVid) {
    const vid = document.createElement('video');
    vid.src = url;
    vid.controls = true;
    vid.autoplay = true;
    vid.style.maxWidth = '95%';
    vid.style.maxHeight = '95%';
    vid.style.borderRadius = '16px';
    overlay.appendChild(vid);
  } else {
    const img = document.createElement('img');
    img.src = url;
    img.style.maxWidth = '95%';
    img.style.maxHeight = '95%';
    img.style.borderRadius = '16px';
    img.style.boxShadow = '0 25px 50px -12px rgba(0,0,0,0.5)';
    overlay.appendChild(img);
  }
  
  document.body.appendChild(overlay);
}

function getDb() {
  return new Promise((resolve) => {
    if (db) return resolve(db);
    const check = setInterval(() => {
      if (db) {
        clearInterval(check);
        resolve(db);
      }
    }, 50);
  });
}

async function getStoredPhotosForVehicle(vehicleName) {
  const localDb = await getDb();
  return new Promise((resolve) => {
    const tx = localDb.transaction('photos', 'readonly');
    const store = tx.objectStore('photos');
    const index = store.openCursor();
    const results = [];
    index.onsuccess = function(e) {
      const cursor = e.target.result;
      if (cursor) {
        const val = cursor.value;
        if (val.visitId === vehicleName) {
          if (!isWhatsAppMedia(val.name)) {
            const url = URL.createObjectURL(val.blob);
            results.push({ name: val.name, url: url, rawBlob: val.blob });
          }
        }
        cursor.continue();
      } else {
        resolve(results);
      }
    };
    index.onerror = function() {
      resolve([]);
    };
  });
}

async function savePhotoToDb(vehicleName, name, blob) {
  const localDb = await getDb();
  return new Promise((resolve) => {
    const tx = localDb.transaction('photos', 'readwrite');
    const store = tx.objectStore('photos');
    const id = `${vehicleName}_${name}`;
    store.put({ id: id, visitId: vehicleName, name: name, blob: blob });
    tx.oncomplete = () => resolve();
  });
}

async function removePhotoFromDb(vehicleName, name) {
  const localDb = await getDb();
  return new Promise((resolve) => {
    const tx = localDb.transaction('photos', 'readwrite');
    const store = tx.objectStore('photos');
    const id = `${vehicleName}_${name}`;
    store.delete(id);
    tx.oncomplete = () => resolve();
  });
}

if (capturePhotoButton) {
  capturePhotoButton.addEventListener('click', () => {
    let targetCompanyId = activeCompanyId;
    const targetItem = items.find(it => it.id === activePhotoId || (it.plate && it.plate === activePhotoVehicleName));
    if (targetItem && targetItem.companyId) {
      targetCompanyId = targetItem.companyId;
    }
    if (window.AndroidInterface && typeof window.AndroidInterface.launchCameraCaptureForCompany === 'function') {
      window.AndroidInterface.launchCameraCaptureForCompany(activePhotoVehicleName, targetCompanyId);
    } else if (window.AndroidInterface && typeof window.AndroidInterface.launchCameraCapture === 'function') {
      window.AndroidInterface.launchCameraCapture(activePhotoVehicleName);
    } else if (photoSystemCameraInput) {
      photoSystemCameraInput.click();
    }
  });
}

window.onPhotoCapturedFromAndroid = async function(vehicleName, filename, base64Data) {
  try {
    if (filename && isWhatsAppMedia(filename)) {
      console.warn("Bloqueada mídia de WhatsApp recebida do Android:", filename);
      return;
    }
    if (vehicleName) {
      activePhotoVehicleName = vehicleName;
      localStorage.setItem('active_photo_vehicle_name', vehicleName);
      const key = vehicleName.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
      localStorage.setItem('has_photos_' + key, 'true');
      sessionStorage.setItem('has_photos_' + key, 'true');
      const sup = supervisoes.find(s => (s.vehicle && s.vehicle.trim().toLowerCase().replace(/[^a-z0-9]/g, '') === key));
      if (sup) {
        sup.hasPhotos = true;
        saveSupervisoes();
      }
    }
    
    if (filename && vehicleName) {
      const isVid = /\.(mp4|3gp|mov|mkv|webm)$/i.test(filename);
      if (base64Data) {
        try {
          const blob = base64ToBlob(base64Data, isVid ? 'video/mp4' : 'image/jpeg');
          await savePhotoToDb(vehicleName, filename, blob);
        } catch (err) {
          console.warn("Erro ao registrar mídia capturada no IndexedDB:", err);
        }
      }
    }

    if (typeof loadPhotosForActiveVehicle === 'function') {
      loadPhotosForActiveVehicle();
    }

    if (localStorage.getItem('waiting_camera_return') === 'true') {
      localStorage.removeItem('waiting_camera_return');
    }
  } catch (e) {
    console.error("Erro ao processar mídia capturada do Android:", e);
  }
};

window.onPhotoSaveFailed = function(errorMsg) {
  alert("Erro ao salvar foto no celular: " + errorMsg);
};

if (photoSystemFileInput) {
  photoSystemFileInput.addEventListener('change', (e) => handlePhotoFilesSelected(e.target.files));
}
if (photoSystemCameraInput) {
  photoSystemCameraInput.addEventListener('change', (e) => handlePhotoFilesSelected(e.target.files));
}

async function handlePhotoFilesSelected(files) {
  if (!files || files.length === 0) return;
  if (!activePhotoVehicleName) {
    activePhotoVehicleName = localStorage.getItem('active_photo_vehicle_name') || 'Veículo';
  }
  
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const timestamp = Date.now();
    const isVid = file.type.startsWith('video/') || /\.(mp4|3gp|mov|mkv|webm)$/i.test(file.name);
    let ext = 'jpg';
    if (isVid) {
      const parts = file.name.split('.');
      ext = parts.length > 1 ? parts.pop().toLowerCase() : 'mp4';
    }
    const prefix = isVid ? 'video' : 'foto';
    const filename = `${prefix}_${timestamp}_${i}.${ext}`;
    
    await savePhotoToDb(activePhotoVehicleName, filename, file);
    
    // Salvar no Android se disponível na WebView (evitando crash OOM em vídeos grandes)
    if (window.AndroidInterface && typeof window.AndroidInterface.savePhoto === 'function') {
      try {
        if (!isVid || file.size < 5 * 1024 * 1024) {
          const base64Data = await readBlobAsBase64(file);
          window.AndroidInterface.savePhoto(activePhotoVehicleName, filename, base64Data, "Vistorias");
        }
      } catch (err) {
        console.error('Error saving file to Android via interface:', err);
      }
    }
    
    if (directoryHandle) {
      try {
        const config = getPhotoConfig();
        const baseFolder = await directoryHandle.getDirectoryHandle(config.folderName || 'Vistorias', { create: true });
        const vehicleFolder = await baseFolder.getDirectoryHandle(activePhotoVehicleName, { create: true });
        const fileHandle = await vehicleFolder.getFileHandle(filename, { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(file);
        await writable.close();
        console.log(`Saved ${filename} to local filesystem.`);
      } catch (err) {
        console.error('Failed to write to local directory handle:', err);
      }
    }
  }
  
  loadPhotosForActiveVehicle();
}

window.deletePhotoEvent = async function(name) {
  if (confirm('Deseja realmente excluir esta foto?')) {
    await removePhotoFromDb(activePhotoVehicleName, name);
    loadPhotosForActiveVehicle();
  }
};

function readBlobAsBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = (e) => reject(e);
    reader.readAsDataURL(blob);
  });
}

const savePhotosToFolderBtn = document.getElementById('savePhotosToFolderBtn');
if (savePhotosToFolderBtn) {
  savePhotosToFolderBtn.addEventListener('click', async () => {
    const photos = await getStoredPhotosForVehicle(activePhotoVehicleName);
    if (!photos || photos.length === 0) {
      alert('Nenhuma foto para salvar nesta vistoria.');
      return;
    }
    
    if (window.AndroidInterface && typeof window.AndroidInterface.savePhoto === 'function') {
      let savedCount = 0;
      for (const photo of photos) {
        try {
          const base64Data = await readBlobAsBase64(photo.rawBlob);
          window.AndroidInterface.savePhoto(activePhotoVehicleName, photo.name, base64Data, "Vistorias");
          savedCount++;
        } catch (e) {
          console.error("Erro ao ler foto para base64:", e);
        }
      }
    } else {
      alert('Dispositivo Android não detectado ou recurso indisponível.');
    }
  });
}

// Attach listener to Inclusion Form photos button
const formPhotosBtn = document.getElementById('formPhotosButton');
if (formPhotosBtn) {
  formPhotosBtn.addEventListener('click', () => {
    const plateValue = plateInput.value.trim();
    if (!plateValue) {
      alert('Por favor, preencha o campo "Veículo (Modelo e Placa)" antes de tirar fotos.');
      return;
    }
    openPhotoManagerForVehicle(editingId || 'new_form_item', plateValue);
  });
}

// Attach listener to Supervision Form photos button
const supervisaoFormPhotosBtn = document.getElementById('supervisaoFormPhotosButton');
if (supervisaoFormPhotosBtn) {
  supervisaoFormPhotosBtn.addEventListener('click', () => {
    const vehicleValue = supervisaoVehicleInput.value.trim();
    if (!vehicleValue) {
      alert('Por favor, preencha o campo "Veículo (Modelo e Placa)" antes de tirar fotos.');
      return;
    }
    openPhotoManagerForVehicle(editingSupervisaoId || 'new_supervisao_item', vehicleValue);
  });
}

// ==========================================
// SYSTEM BACKUP & RESTORE IMPLEMENTATION
// ==========================================

function downloadJsonFile(filename, jsonString) {
  if (window.AndroidInterface && typeof window.AndroidInterface.exportBackup === 'function') {
    window.AndroidInterface.exportBackup(filename, jsonString);
    return;
  }

  if ('showSaveFilePicker' in window) {
    window.showSaveFilePicker({
      suggestedName: filename,
      types: [{
        description: 'Arquivo JSON de Backup',
        accept: { 'application/json': ['.json'] }
      }]
    }).then(async (handle) => {
      const writable = await handle.createWritable();
      await writable.write(jsonString);
      await writable.close();
      alert('Backup salvo com sucesso no local escolhido!');
    }).catch((err) => {
      if (err.name === 'AbortError') return; // usuário cancelou
      console.warn('showSaveFilePicker falhou, utilizando fallback:', err);
      fallbackDownloadJson(filename, jsonString);
    });
    return;
  }

  fallbackDownloadJson(filename, jsonString);
}

function fallbackDownloadJson(filename, jsonString) {
  try {
    if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      setTimeout(() => {
        try {
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
        } catch (e) {}
      }, 1500);
      return;
    }
  } catch (e) {
    console.warn('createObjectURL falhou, usando fallback Data URI:', e);
  }

  try {
    const encodedData = encodeURIComponent(jsonString);
    const dataUrl = 'data:application/json;charset=utf-8,' + encodedData;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    link.target = '_blank';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      try { document.body.removeChild(link); } catch (e) {}
    }, 1000);
  } catch (err) {
    alert('Erro ao gerar arquivo de backup: ' + err.message);
  }
}

let currentBackupJsonString = '';
let currentBackupFilename = '';

async function triggerExportBackup() {
  try {
    const backup = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      backup[key] = localStorage.getItem(key);
    }
    
    currentBackupJsonString = JSON.stringify(backup, null, 2);
    currentBackupFilename = `backup_sistema_vistoria_${new Date().toISOString().slice(0, 10)}.json`;

    const backupExportModal = document.getElementById('backupExportModal');
    const backupTextarea = document.getElementById('backupTextarea');
    if (backupExportModal && backupTextarea) {
      backupTextarea.value = currentBackupJsonString;
      backupExportModal.style.display = 'flex';
    } else {
      downloadJsonFile(currentBackupFilename, currentBackupJsonString);
    }
  } catch (err) {
    alert('Erro ao exportar backup: ' + err.message);
  }
}

function closeBackupExportModal() {
  const backupExportModal = document.getElementById('backupExportModal');
  if (backupExportModal) backupExportModal.style.display = 'none';
}

function openPasteImportModal() {
  const backupPasteImportModal = document.getElementById('backupPasteImportModal');
  const pasteBackupTextarea = document.getElementById('pasteBackupTextarea');
  if (pasteBackupTextarea) pasteBackupTextarea.value = '';
  if (backupPasteImportModal) backupPasteImportModal.style.display = 'flex';
}

function closePasteImportModal() {
  const backupPasteImportModal = document.getElementById('backupPasteImportModal');
  if (backupPasteImportModal) backupPasteImportModal.style.display = 'none';
}

function repairTruncatedJson(str) {
  if (!str) throw new Error('O texto de backup informado está vazio.');
  str = str.trim();
  try {
    const directParse = JSON.parse(str);
    if (directParse && typeof directParse === 'object') return directParse;
  } catch (e) {
    console.warn('JSON.parse direto falhou, iniciando reparo automático...', e);
  }

  let fixedStr = str;
  // Se houver aspas não fechadas, fecha aspas no final
  let quoteCount = 0;
  for (let i = 0; i < fixedStr.length; i++) {
    if (fixedStr[i] === '"' && (i === 0 || fixedStr[i-1] !== '\\')) {
      quoteCount++;
    }
  }
  if (quoteCount % 2 !== 0) {
    fixedStr += '"';
  }

  // Remove pontuações truncadas no final
  fixedStr = fixedStr.replace(/[,:]\s*"?$/, '');

  // Conta chaves e colchetes abertos
  let openBraces = 0;
  let openBrackets = 0;
  let inString = false;
  for (let i = 0; i < fixedStr.length; i++) {
    const ch = fixedStr[i];
    if (ch === '"' && (i === 0 || fixedStr[i-1] !== '\\')) {
      inString = !inString;
    }
    if (!inString) {
      if (ch === '{') openBraces++;
      if (ch === '}') openBraces--;
      if (ch === '[') openBrackets++;
      if (ch === ']') openBrackets--;
    }
  }

  while (openBrackets > 0) {
    fixedStr += ']';
    openBrackets--;
  }
  while (openBraces > 0) {
    fixedStr += '}';
    openBraces--;
  }

  try {
    const parsed = JSON.parse(fixedStr);
    if (parsed && typeof parsed === 'object') return parsed;
  } catch (e) {
    console.warn('Reparo automático de estrutura falhou, extraindo chaves via expressões regulares...', e);
  }

  // Extrator por Regex para resgatar o máximo de chaves do localStorage salvas
  const result = {};
  const kvRegex = /"([^"\\]+)"\s*:\s*("(?:[^"\\]|\\.)*"|true|false|null|-?\d+(?:\.\d+)?)/g;
  let match;
  while ((match = kvRegex.exec(str)) !== null) {
    try {
      const k = match[1];
      const v = JSON.parse(match[2]);
      result[k] = v;
    } catch(err) {}
  }

  if (Object.keys(result).length > 0) {
    return result;
  }

  throw new Error('Não foi possível ler o código do backup. Certifique-se de colar o código completo.');
}

function restoreBackupFromJsonString(jsonString) {
  if (!jsonString || !jsonString.trim()) {
    alert('Por favor, cole o código do backup no campo de texto.');
    return;
  }
  try {
    const data = repairTruncatedJson(jsonString);
    if (confirm('Deseja realmente restaurar este backup? Isso substituirá os dados atuais do sistema.')) {
      let restoredKeys = 0;
      localStorage.clear();
      Object.keys(data).forEach(key => {
        const val = typeof data[key] === 'string' ? data[key] : JSON.stringify(data[key]);
        localStorage.setItem(key, val);
        if (window.AndroidInterface && typeof window.AndroidInterface.saveNativeData === 'function') {
          try { window.AndroidInterface.saveNativeData(key, val); } catch(e) {}
        }
        restoredKeys++;
      });
      alert(`✅ Backup importado com sucesso! (${restoredKeys} chaves restauradas). O sistema será recarregado.`);
      window.location.reload();
    }
  } catch (err) {
    alert('Erro ao restaurar backup: ' + err.message);
  }
}

function triggerImportBackup() {
  const dashboardBackupFileInput = document.getElementById('dashboardBackupFileInput');
  if (dashboardBackupFileInput) {
    dashboardBackupFileInput.click();
  }
}

window.triggerExportBackup = triggerExportBackup;
window.triggerImportBackup = triggerImportBackup;
window.exportBackup = triggerExportBackup;
window.importBackup = triggerImportBackup;
window.closeBackupExportModal = closeBackupExportModal;
window.openPasteImportModal = openPasteImportModal;
window.closePasteImportModal = closePasteImportModal;

const exportBackupBtn = document.getElementById('exportBackupBtn');
const importBackupBtn = document.getElementById('importBackupBtn');
const dashboardBackupFileInput = document.getElementById('dashboardBackupFileInput');
const copyBackupTextBtn = document.getElementById('copyBackupTextBtn');
const downloadBackupFileBtn = document.getElementById('downloadBackupFileBtn');
const shareBackupTextBtn = document.getElementById('shareBackupTextBtn');
const submitPasteBackupBtn = document.getElementById('submitPasteBackupBtn');

if (exportBackupBtn) {
  exportBackupBtn.addEventListener('click', triggerExportBackup);
}

if (copyBackupTextBtn) {
  copyBackupTextBtn.addEventListener('click', () => {
    if (!currentBackupJsonString) return;
    copyTextToClipboard(currentBackupJsonString);
    alert('✅ Código do backup copiado com sucesso! Você pode colar no WhatsApp, bloco de notas ou e-mail.');
  });
}

if (downloadBackupFileBtn) {
  downloadBackupFileBtn.addEventListener('click', () => {
    if (!currentBackupJsonString || !currentBackupFilename) return;
    downloadJsonFile(currentBackupFilename, currentBackupJsonString);
  });
}

if (shareBackupTextBtn) {
  shareBackupTextBtn.addEventListener('click', async () => {
    if (!currentBackupJsonString) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Backup do Sistema de Vistoria',
          text: currentBackupJsonString
        });
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
    }
    copyTextToClipboard(currentBackupJsonString);
    try {
      const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(currentBackupJsonString)}`;
      window.open(waUrl, '_blank');
    } catch (e) {
      alert('Código do backup copiado para a área de transferência!');
    }
  });
}

if (submitPasteBackupBtn) {
  submitPasteBackupBtn.addEventListener('click', () => {
    const pasteBackupTextarea = document.getElementById('pasteBackupTextarea');
    if (pasteBackupTextarea) {
      restoreBackupFromJsonString(pasteBackupTextarea.value);
    }
  });
}

if (importBackupBtn && dashboardBackupFileInput) {
  importBackupBtn.addEventListener('click', triggerImportBackup);

  dashboardBackupFileInput.addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (confirm('Deseja realmente importar o backup? Isso substituirá todas as informações atuais do sistema.')) {
      const reader = new FileReader();
      reader.onload = function(e) {
        restoreBackupFromJsonString(e.target.result);
      };
      reader.readAsText(file);
    }
  });
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    if (window.AndroidInterface && typeof window.AndroidInterface.onPageLoaded === 'function') {
      window.AndroidInterface.onPageLoaded();
    }
    // Não limpa active_photo_vehicle_name para não perder contexto
    // caso o usuário feche a câmera sem tirar foto.
  }
});

(function initVistoriasModalScrollLockAndBack() {
  const MODAL_SELECTOR = '.photo-modal-overlay, [data-focus-modal="true"]';

  function isOverlayVisible(el) {
    if (!el || el.hidden) return false;
    const cs = window.getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden';
  }

  function getVisibleModals() {
    const list = Array.from(document.querySelectorAll(MODAL_SELECTOR)).filter(isOverlayVisible);
    return list.sort((a, b) => {
      const za = parseInt(window.getComputedStyle(a).zIndex, 10) || 0;
      const zb = parseInt(window.getComputedStyle(b).zIndex, 10) || 0;
      return za - zb;
    });
  }

  function syncBodyScrollLock() {
    const hasModal = getVisibleModals().length > 0;
    document.documentElement.classList.toggle('modal-scroll-locked', hasModal);
    document.body.classList.toggle('modal-scroll-locked', hasModal);
  }

  if (typeof MutationObserver !== 'undefined') {
    new MutationObserver(syncBodyScrollLock).observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class', 'hidden']
    });
  }
  syncBodyScrollLock();

  let touchStartY = 0;
  let touchStartX = 0;

  document.addEventListener('touchstart', (e) => {
    if (e.touches && e.touches.length === 1) {
      touchStartY = e.touches[0].clientY;
      touchStartX = e.touches[0].clientX;
    }
  }, { passive: true });

  function isTouchInteractiveTarget(target) {
    if (!(target instanceof Element)) return false;
    return Boolean(target.closest('input[type="range"], canvas, select, [data-allow-touch]'));
  }

  function findScrollableAncestor(target, boundary, dx, dy) {
    let cur = target instanceof Element ? target : target?.parentElement;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      const cs = window.getComputedStyle(cur);
      const canScrollX = (cs.overflowX === 'auto' || cs.overflowX === 'scroll') && cur.scrollWidth > cur.clientWidth + 1;
      const canScrollY = (cs.overflowY === 'auto' || cs.overflowY === 'scroll') && cur.scrollHeight > cur.clientHeight + 1;

      if (canScrollX && Math.abs(dx) > Math.abs(dy)) {
        return { el: cur, axis: 'x' };
      }
      if (canScrollY && Math.abs(dy) >= Math.abs(dx)) {
        const atTop = cur.scrollTop <= 0;
        const atBottom = cur.scrollTop + cur.clientHeight >= cur.scrollHeight - 1;
        if ((dy < 0 && !atTop) || (dy > 0 && !atBottom) || dy === 0) {
          return { el: cur, axis: 'y' };
        }
      }
      if (cur === boundary) break;
      cur = cur.parentElement;
    }
    return null;
  }

  document.addEventListener('touchmove', (e) => {
    const visible = getVisibleModals();
    if (visible.length === 0) return;
    if (e.touches && e.touches.length > 1) return;

    const topModal = visible[visible.length - 1];
    const target = e.target;
    if (!(target instanceof Node) || !topModal.contains(target)) {
      e.preventDefault();
      return;
    }

    if (isTouchInteractiveTarget(target)) return;

    const currentY = e.touches && e.touches[0] ? e.touches[0].clientY : touchStartY;
    const currentX = e.touches && e.touches[0] ? e.touches[0].clientX : touchStartX;
    const dy = touchStartY - currentY;
    const dx = touchStartX - currentX;

    const match = findScrollableAncestor(target, topModal, dx, dy);
    if (!match) {
      e.preventDefault();
    }
  }, { passive: false });

  document.addEventListener('wheel', (e) => {
    const visible = getVisibleModals();
    if (visible.length === 0) return;

    const topModal = visible[visible.length - 1];
    const target = e.target;
    if (!(target instanceof Node) || !topModal.contains(target)) {
      e.preventDefault();
      return;
    }

    const match = findScrollableAncestor(target, topModal, e.deltaX || 0, e.deltaY || 0);
    if (!match) {
      e.preventDefault();
    }
  }, { passive: false });

  function hideEl(id) {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  }

  const CLOSE_HANDLERS = {
    webExitConfirmModal: () => closeWebExitConfirmModal(false),
    vpZonesGridModal: () => typeof window.vpCloseZonesGridModal === 'function' ? window.vpCloseZonesGridModal() : hideEl('vpZonesGridModal'),
    vpEditPartModal: () => typeof window.vpCloseEditPartModal === 'function' ? window.vpCloseEditPartModal() : hideEl('vpEditPartModal'),
    vpQuickTransferModal: () => typeof window.vpCloseQuickTransferModal === 'function' ? window.vpCloseQuickTransferModal() : hideEl('vpQuickTransferModal'),
    vpReorderPositionModal: () => typeof window.vpCloseReorderPositionModal === 'function' ? window.vpCloseReorderPositionModal() : hideEl('vpReorderPositionModal'),
    vpAddCustomModal: () => typeof window.vpCloseAddCustomModal === 'function' ? window.vpCloseAddCustomModal() : hideEl('vpAddCustomModal'),
    vpTireCopyModal: () => typeof window.vpCloseTireCopyModal === 'function' ? window.vpCloseTireCopyModal() : hideEl('vpTireCopyModal'),
    vpCopyPartsModal: () => typeof window.vpCloseCopyPartsModal === 'function' ? window.vpCloseCopyPartsModal() : hideEl('vpCopyPartsModal'),
    vpCreateCustomTabModal: () => typeof window.vpCloseCreateCustomTabModal === 'function' ? window.vpCloseCreateCustomTabModal() : hideEl('vpCreateCustomTabModal'),
    photoManagerModal: () => {
      const btn = document.getElementById('closePhotoManagerButton');
      if (btn) btn.click();
      else hideEl('photoManagerModal');
    },
    vpSearchModal: () => typeof window.vpCloseSearchModal === 'function' ? window.vpCloseSearchModal() : hideEl('vpSearchModal'),
    vpReviewSheetModal: () => typeof window.vpCloseReviewSheet === 'function' ? window.vpCloseReviewSheet() : hideEl('vpReviewSheetModal'),
    vehiclePartsModal: () => typeof window.closeVehiclePartsModal === 'function' ? window.closeVehiclePartsModal() : hideEl('vehiclePartsModal'),
    stageManagerModal: () => typeof window.closeStageManagerModal === 'function' ? window.closeStageManagerModal() : hideEl('stageManagerModal'),
    reportPreviewModal: () => typeof window.closeReportPreviewModal === 'function' ? window.closeReportPreviewModal() : hideEl('reportPreviewModal'),
    manageCompaniesModal: () => typeof window.closeManageCompaniesModal === 'function' ? window.closeManageCompaniesModal() : hideEl('manageCompaniesModal'),
    selectCameraModal: () => typeof window.closeSelectCameraModal === 'function' ? window.closeSelectCameraModal() : hideEl('selectCameraModal'),
    agendarVistoriaModal: () => typeof window.closeAgendarModal === 'function' ? window.closeAgendarModal() : hideEl('agendarVistoriaModal'),
    backupPasteImportModal: () => typeof window.closePasteImportModal === 'function' ? window.closePasteImportModal() : hideEl('backupPasteImportModal'),
    backupExportModal: () => typeof window.closeBackupExportModal === 'function' ? window.closeBackupExportModal() : hideEl('backupExportModal'),
    quickAddOficinaModal: () => typeof window.closeQuickAddOficinaModal === 'function' ? window.closeQuickAddOficinaModal() : hideEl('quickAddOficinaModal'),
    systemSettingsModal: () => typeof window.closeSystemSettings === 'function' ? window.closeSystemSettings() : hideEl('systemSettingsModal')
  };

  function closeTopmostModal() {
    const visible = getVisibleModals();
    if (visible.length === 0) return false;
    const top = visible[visible.length - 1];

    if (top.dataset && top.dataset.dynamicLightbox === '1') {
      if (top.parentNode) top.parentNode.removeChild(top);
      return true;
    }

    if (top.id && CLOSE_HANDLERS[top.id]) {
      CLOSE_HANDLERS[top.id]();
      return true;
    }

    const cancelBtn = top.querySelector('.cancel-btn, .photo-modal-close, [data-close-modal]');
    if (cancelBtn instanceof HTMLElement) {
      cancelBtn.click();
      return true;
    }

    top.style.display = 'none';
    return true;
  }

  function navigateBackWithinApp() {
    const appContentEl = document.getElementById('appContent');
    if (!appContentEl || appContentEl.style.display === 'none' || appContentEl.hidden) {
      return false;
    }

    if (selectedDay === 'Todas as vistorias') {
      if (selectedOficinaForTodasVistorias) {
        if (appNavStack.length > 0 && appNavStack[appNavStack.length - 1].oficina === null) {
          appNavStack.pop();
        }
        selectedOficinaForTodasVistorias = null;
        showOficinasInTodasVistorias = true;
        render();
        return true;
      }
      if (showOficinasInTodasVistorias) {
        showOficinasInTodasVistorias = false;
        render();
        return true;
      }
    }

    if (appNavStack.length > 0) {
      const prev = appNavStack.pop();
      selectedDay = prev.day;
      showOficinasInTodasVistorias = Boolean(prev.showOficinas);
      selectedOficinaForTodasVistorias = prev.oficina || null;
      updateDayTabs();
      render();
      updatePageTitleHeader();
      triggerSmoothReveal(appContentEl, 'smooth-tab-enter', 520);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return true;
    }

    window.backToHomeMenu();
    return true;
  }

  window.onAndroidBackButtonPressed = function() {
    if (closeTopmostModal()) return true;
    if (navigateBackWithinApp()) return true;
    return false;
  };

  let webExitAllowed = false;

  function ensureExitConfirmModal() {
    let modal = document.getElementById('webExitConfirmModal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'webExitConfirmModal';
    modal.className = 'photo-modal-overlay';
    modal.style.cssText = 'display: none; z-index: 10090; background: rgba(15, 23, 42, 0.72);';
    modal.innerHTML = `
      <div class="photo-modal" style="max-width: 360px; padding: 22px; text-align: center; gap: 14px;">
        <h3 style="margin: 0; font-size: 1.1rem; color: #0f172a;">Sair do aplicativo?</h3>
        <p style="margin: 0; font-size: 0.9rem; color: #475569; line-height: 1.45;">
          Deseja realmente sair do Gestão de Vistorias?
        </p>
        <div class="photo-modal-actions" style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 6px;">
          <button type="button" id="webExitStayBtn" class="cancel-btn" style="margin: 0; width: 100%;">Ficar</button>
          <button type="button" id="webExitLeaveBtn" class="save-btn" style="margin: 0; width: 100%; background: #dc2626; border-color: #dc2626;">Sair</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    document.getElementById('webExitStayBtn')?.addEventListener('click', () => closeWebExitConfirmModal(false));
    document.getElementById('webExitLeaveBtn')?.addEventListener('click', () => {
      webExitAllowed = true;
      modal.style.display = 'none';
      try {
        window.history.back();
        setTimeout(() => { try { window.close(); } catch (e) {} }, 120);
      } catch (e) {}
    });
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeWebExitConfirmModal(false);
    });
    return modal;
  }

  function closeWebExitConfirmModal(shouldLeave) {
    const modal = document.getElementById('webExitConfirmModal');
    if (modal) modal.style.display = 'none';
    if (!shouldLeave && !window.AndroidInterface) {
      ensureActiveHistoryState();
    }
  }

  function ensureActiveHistoryState() {
    if (window.AndroidInterface) return;
    try {
      if (!window.history.state || !window.history.state.__vgGuard) {
        window.history.replaceState({ __vgGuard: 'root' }, '', window.location.href);
        window.history.pushState({ __vgGuard: 'active' }, '', window.location.href);
      } else if (window.history.state.__vgGuard === 'root') {
        window.history.pushState({ __vgGuard: 'active' }, '', window.location.href);
      }
    } catch (e) {}
  }

  window._vistoriasEnsureWebHistory = ensureActiveHistoryState;

  if (!window.AndroidInterface) {
    ensureActiveHistoryState();
    document.addEventListener('pointerdown', ensureActiveHistoryState, { passive: true });
    window.addEventListener('popstate', () => {
      if (webExitAllowed) return;

      if (closeTopmostModal()) {
        ensureActiveHistoryState();
        return;
      }

      if (navigateBackWithinApp()) {
        ensureActiveHistoryState();
        return;
      }

      const exitModal = ensureExitConfirmModal();
      exitModal.style.display = 'flex';
    });
  }
})();


window.gerarPastaNova = function() {
  const plateInput = document.getElementById('plateInput');
  const vehicleName = plateInput ? plateInput.value : '';
  if (!vehicleName || !vehicleName.trim()) {
    alert('Por favor, preencha o Modelo e Placa do veículo primeiro.');
    return;
  }
  if (window.AndroidInterface && typeof window.AndroidInterface.createInspectionFolder === 'function') {
    window.AndroidInterface.createInspectionFolder(vehicleName.trim());
  } else {
    alert('Esta funcionalidade de gerar a pasta só está disponível no aplicativo Android.');
  }
};

window.gerarPastaNovaSupervisao = function() {
  const input = document.getElementById('supervisaoVehicleInput');
  const vehicleName = input ? input.value : '';
  if (!vehicleName || !vehicleName.trim()) {
    alert('Por favor, preencha o Modelo e Placa do veículo primeiro.');
    return;
  }
  if (window.AndroidInterface && typeof window.AndroidInterface.createInspectionFolder === 'function') {
    window.AndroidInterface.createInspectionFolder(vehicleName.trim());
  } else {
    alert('Esta funcionalidade de gerar a pasta só está disponível no aplicativo Android.');
  }
};

/* ==========================================================================
   INTEGRAÇÃO MÓDULO DE PARTES DE VEÍCULOS (ZONAS & ORÇAMENTAÇÃO)
   ========================================================================== */

const VP_BASE_ZONES_CAR = [
  {
    id: 'dianteira',
    name: 'Diant.',
    icon: '🚗',
    parts: [
      'Capô do motor',
      'Capô frontal / tampa basculante',
      'Para choque Diant.',
      'Para choque Diant. central',
      'Ponteira do para choque Diant. LD',
      'Ponteira do para choque Diant. LE',
      'Grade Diant.',
      'Grade frontal superior',
      'Grade frontal inferior',
      'Grade inferior do para choque',
      'Alma do para choque Diant.',
      'Farol Diant. LD',
      'Farol Diant. LE',
      'Farol de milha LD',
      'Farol de milha LE',
      'Farol auxiliar / DRL LD',
      'Farol auxiliar / DRL LE',
      'Lanterna de seta Diant. LD',
      'Lanterna de seta Diant. LE',
      'Para lama Diant. LD',
      'Para lama Diant. LE',
      'Extensão do para lama LD',
      'Extensão do para lama LE',
      'Para barro Diant. LD',
      'Para barro Diant. LE',
      'Painel frontal / mini frente',
      'Suporte do radiador',
      'Defletor do radiador',
      'Radiador de água',
      'Radiador Intercooler',
      'Condensador do ar condicionado',
      'Eletroventilador / ventoinha',
      'Guia do para choque Diant. LD',
      'Guia do para choque Diant. LE',
      'Emblema frontal da montadora',
      'Trava / fecho do capô',
      'Trava do capô',
      'Vareta / amortecedor do capô',
      'Buzina / suporte da buzina',
      'Reservatório do limpador do para brisa',
      'Reservatório de expansão do radiador',
      'Motor do limpador de para brisa',
      'Braço e palheta do limpador Diant. LD',
      'Braço e palheta do limpador Diant. LE',
      'Quebra sol externo (tapa sol teto)'
    ]
  },
  {
    id: 'traseira',
    name: 'Tras.',
    icon: '🚗',
    parts: [
      'Tampa do porta malas',
      'Para choque Tras.',
      'Para choque Tras. homologado',
      'Faixas refletivas de segurança',
      'Alma do para choque Tras.',
      'Guia do para choque Tras. LD',
      'Guia do para choque Tras. LE',
      'Lanterna Tras. LD',
      'Lanterna Tras. LE',
      'Lanterna Tras. canto LD',
      'Lanterna Tras. canto LE',
      'Lanterna Tras. tampa LD',
      'Lanterna Tras. tampa LE',
      'Lanterna de neblina Tras.',
      'Luz de freio elevada (Brake light)',
      'Luz de placa Tras.',
      'Para barro Tras. LD',
      'Para barro Tras. LE',
      'Para barro de borracha Tras. LD',
      'Para barro de borracha Tras. LE',
      'Painel Tras. (saia traseira)',
      'Assoalho do porta malas',
      'Bacia do estepe',
      'Fechadura da tampa Tras.',
      'Amortecedor / mola da tampa Tras.',
      'Emblema traseiro / letreiro do modelo',
      'Engate de reboque Tras.',
      'Sensor de estacionamento Tras.',
      'Câmera de ré traseira',
      'Difusor / saia do para choque Tras.',
      'Ponteira do escapamento'
    ]
  },
  {
    id: 'lateral_dir',
    name: 'Lat. Dir.',
    icon: '🚗',
    parts: [
      'Porta Diant. LD',
      'Porta Tras. LD',
      'Lateral externa Tras. LD',
      'Estribo lateral LD',
      'Degraus / estribo de acesso LD',
      'Moldura / alargador de para lama LD',
      'Retrovisor externo LD',
      'Retrovisor de rampa LD',
      'Braço do retrovisor LD',
      'Capa do retrovisor LD',
      'Pisca / seta do retrovisor LD',
      'Espelho do retrovisor LD',
      'Maçaneta externa Diant. LD',
      'Maçaneta externa Tras. LD',
      'Vidro da porta Diant. LD',
      'Vidro da porta Tras. LD',
      'Vidro vigia lateral Tras. LD',
      'Canaleta / borracha da porta Diant. LD',
      'Canaleta / borracha da porta Tras. LD',
      'Pestana externa Diant. LD',
      'Pestana externa Tras. LD',
      'Limitador da porta Diant. LD',
      'Limitador da porta Tras. LD',
      'Dobradiça da porta Diant. LD',
      'Dobradiça da porta Tras. LD',
      'Friso lateral da porta Diant. LD',
      'Friso lateral da porta Tras. LD',
      'Caixa de ar / soleira externa LD',
      'Coluna A (dianteira) LD',
      'Coluna B (central) LD',
      'Coluna C (traseira) LD',
      'Arco do teto LD',
      'Spoiler / saia lateral LD',
      'Protetor lateral ciclista LD',
      'Portinhola do tanque de combustível'
    ]
  },
  {
    id: 'lateral_esq',
    name: 'Lat. Esq.',
    icon: '🚗',
    parts: [
      'Porta Diant. LE (motorista)',
      'Porta Tras. LE',
      'Lateral externa Tras. LE',
      'Estribo lateral LE',
      'Degraus / estribo de acesso LE',
      'Moldura / alargador de para lama LE',
      'Retrovisor externo LE',
      'Braço do retrovisor LE',
      'Capa do retrovisor LE',
      'Pisca / seta do retrovisor LE',
      'Espelho do retrovisor LE',
      'Maçaneta externa Diant. LE',
      'Maçaneta externa Tras. LE',
      'Vidro da porta Diant. LE',
      'Vidro da porta Tras. LE',
      'Vidro vigia lateral Tras. LE',
      'Canaleta / borracha da porta Diant. LE',
      'Canaleta / borracha da porta Tras. LE',
      'Pestana externa Diant. LE',
      'Pestana externa Tras. LE',
      'Limitador da porta Diant. LE',
      'Limitador da porta Tras. LE',
      'Dobradiça da porta Diant. LE',
      'Dobradiça da porta Tras. LE',
      'Friso lateral da porta Diant. LE',
      'Friso lateral da porta Tras. LE',
      'Caixa de ar / soleira externa LE',
      'Coluna A (dianteira) LE',
      'Coluna B (central) LE',
      'Coluna C (traseira) LE',
      'Arco do teto LE',
      'Spoiler / saia lateral LE',
      'Protetor lateral ciclista LE'
    ]
  },
  {
    id: 'estrutura_teto',
    name: 'Teto & Estrutura',
    icon: '🚗',
    parts: [
      'Painel do teto',
      'Painel do teto da cabine',
      'Painel Tras. da cabine / leito',
      'Defletor de ar do teto (aerofólio)',
      'Defletor de ar lateral da cabine LD',
      'Defletor de ar lateral da cabine LE',
      'Teto solar panorâmico',
      'Vidro do teto solar',
      'Cortina retrátil do teto solar',
      'Rack de teto / longarina LD',
      'Rack de teto / longarina LE',
      'Travessa de teto',
      'Friso do teto LD',
      'Friso do teto LE',
      'Antena do teto',
      'Aerofólio / spoiler traseiro',
      'Longarina Diant. LD',
      'Longarina Diant. LE',
      'Longarina Tras. LD',
      'Longarina Tras. LE',
      'Longarina do chassi LD',
      'Longarina do chassi LE',
      'Travessa do chassi',
      'Torre do amortecedor Diant. LD',
      'Torre do amortecedor Diant. LE',
      'Painel corta fogo',
      'Caixa de roda Diant. LD',
      'Caixa de roda Diant. LE',
      'Caixa de roda Tras. LD',
      'Caixa de roda Tras. LE'
    ]
  },
  {
    id: 'mecanica_susp',
    name: 'Mecânica & Suspensão',
    icon: '⚙️',
    parts: [
      'Amortecedor Diant. LD',
      'Amortecedor Diant. LE',
      'Amortecedor Tras. LD',
      'Amortecedor Tras. LE',
      'Mola helicoidal Diant. LD',
      'Mola helicoidal Diant. LE',
      'Mola helicoidal Tras. LD',
      'Mola helicoidal Tras. LE',
      'Feixe de molas Diant. LD',
      'Feixe de molas Diant. LE',
      'Feixe de molas Tras. LD',
      'Feixe de molas Tras. LE',
      'Bolsa de ar da suspensão',
      'Coxim do amortecedor Diant. LD',
      'Coxim do amortecedor Diant. LE',
      'Bandeja de suspensão Diant. LD',
      'Bandeja de suspensão Diant. LE',
      'Bandeja superior Diant. LD',
      'Bandeja superior Diant. LE',
      'Bandeja inferior Diant. LD',
      'Bandeja inferior Diant. LE',
      'Pivô da bandeja LD',
      'Pivô da bandeja LE',
      'Bieleta da barra estabilizadora LD',
      'Bieleta da barra estabilizadora LE',
      'Barra estabilizadora Diant.',
      'Barra estabilizadora Tras.',
      'Terminal de direção LD',
      'Terminal de direção LE',
      'Barra axial de direção LD',
      'Barra axial de direção LE',
      'Caixa de direção hidráulica / elétrica',
      'Eixo Diant. direcional',
      'Eixo Tras. de suspensão',
      'Eixo de tração (diferencial)',
      'Diferencial Tras. / cardan',
      'Terceiro eixo / Truck',
      'Manga de eixo Diant. LD',
      'Manga de eixo Diant. LE',
      'Cubo de roda Diant. LD com rolamento',
      'Cubo de roda Diant. LE com rolamento',
      'Cubo de roda Tras. LD com rolamento',
      'Cubo de roda Tras. LE com rolamento',
      'Semieixo homocinético Diant. LD',
      'Semieixo homocinético Diant. LE',
      'Disco de freio Diant. LD',
      'Disco de freio Diant. LE',
      'Disco/Tambor de freio Tras. LD',
      'Disco/Tambor de freio Tras. LE',
      'Pinça de freio Diant. LD',
      'Pinça de freio Diant. LE',
      'Pinça de freio Tras. LD',
      'Pinça de freio Tras. LE',
      'Protetor de cárter (peito de aço)',
      'Roda Diant. LD',
      'Roda Diant. LE',
      'Roda Tras. LD',
      'Roda Tras. LE',
      'Roda tração externa LD',
      'Roda tração interna LD',
      'Roda tração externa LE',
      'Roda tração interna LE',
      'Roda truck externa LD',
      'Roda truck interna LD',
      'Roda truck externa LE',
      'Roda truck interna LE',
      'Pneu Diant. LD',
      'Pneu Diant. LE',
      'Pneu Tras. LD',
      'Pneu Tras. LE',
      'Pneu tração externo LD',
      'Pneu tração interno LD',
      'Pneu tração externo LE',
      'Pneu tração interno LE',
      'Pneu truck externo LD',
      'Pneu truck interno LD',
      'Pneu truck externo LE',
      'Pneu truck interno LE',
      'Pneu de estepe',
      'Roda de estepe'
    ]
  },
  {
    id: 'vidros_interior',
    name: 'Vidros & Interior',
    icon: '🪟',
    parts: [
      'Vidro para brisa',
      'Vidro traseiro (vigia)',
      'Vidro Tras. da cabine / vigia',
      'Borracha / guarnição do para brisa',
      'Borracha / guarnição do vidro vigia',
      'Painel de instrumentos / tabelier',
      'Quadro de instrumentos digital/analógico',
      'Central multimídia / rádio original',
      'Volante de direção',
      'Bolsa do Airbag motorista (volante)',
      'Bolsa do Airbag passageiro (painel)',
      'Airbag lateral / cortina LD',
      'Airbag lateral / cortina LE',
      'Cinto de segurança Diant. LD',
      'Cinto de segurança Diant. LE',
      'Cinto de segurança Tras. LD',
      'Cinto de segurança Tras. LE',
      'Banco Diant. LD (passageiro)',
      'Banco Diant. LE (motorista)',
      'Banco traseiro completo',
      'Encosto de cabeça',
      'Console central com descansa braço',
      'Alavanca de câmbio / manopla',
      'Alavanca do freio de mão',
      'Forro da porta Diant. LD',
      'Forro da porta Diant. LE',
      'Forro da porta Tras. LD',
      'Forro da porta Tras. LE',
      'Forro de teto interno',
      'Quebra sol interno LD',
      'Quebra sol interno LE',
      'Retrovisor interno eletrocrômico/comum',
      'Climatizador de teto'
    ]
  },
  {
    id: 'cacamba_implemento',
    name: 'Caçamba & Implementos',
    icon: '🚛',
    parts: [
      'Tampa da caçamba Tras.',
      'Maçaneta da tampa Tras.',
      'Protetor de caçamba plástico',
      'Santo Antônio (barra de caçamba)',
      'Capota marítima / rígida',
      'Painel Tras. da cabine',
      'Assoalho da caçamba',
      'Estribo Tras. de acesso',
      'Fechadura da tampa da caçamba',
      'Limitador da tampa da caçamba LD',
      'Limitador da tampa da caçamba LE',
      'Lateral externa da caçamba LD',
      'Lateral externa da caçamba LE',
      'Assoalho da caçamba / baú / carroceria',
      'Tampa Tras. da caçamba / carroceria',
      'Portas Tras. do baú',
      'Lateral do baú / furgão LD',
      'Lateral do baú / furgão LE',
      'Mesa da quinta roda',
      'Quinta roda / engate cavalo mecânico',
      'Tanque de combustível principal',
      'Tanque de combustível suplementar',
      'Tanque de Arla 32',
      'Cinta / suporte do tanque de combustível',
      'Caixa de bateria com tampa',
      'Suporte do pneu de estepe',
      'Caixa de ferramentas / mantimentos'
    ]
  }
];

const VP_BASE_ZONES_PICAPE = VP_BASE_ZONES_CAR;
const VP_BASE_ZONES_CAMINHAO = VP_BASE_ZONES_CAR;

const VP_BASE_ZONES_MOTO = [
  {
    id: 'dianteira_moto',
    name: 'Diant. & Guidão',
    icon: '🏍️',
    parts: [
      'Farol Diant.',
      'Carenagem do farol / bolha',
      'Guidão',
      'Manete de freio LD',
      'Manete de embreagem LE',
      'Retrovisor LD',
      'Retrovisor LE',
      'Painel de instrumentos digital/analógico',
      'Para lama Diant.',
      'Garfo Diant. / bengala LD',
      'Garfo Diant. / bengala LE',
      'Mesa superior e inferior da direção',
      'Pisca Diant. LD',
      'Pisca Diant. LE'
    ]
  },
  {
    id: 'chassi_tanque',
    name: 'Tanque & Chassi',
    icon: '⛽',
    parts: [
      'Tanque de combustível',
      'Tampa do tanque',
      'Carenagem lateral LD do tanque',
      'Carenagem lateral LE do tanque',
      'Carenagem lateral / tampa lateral LD',
      'Carenagem lateral / tampa lateral LE',
      'Banco / assento',
      'Chassi / quadro principal',
      'Protetor de carenagem / motor',
      'Cavalete lateral / descanso',
      'Cavalete central'
    ]
  },
  {
    id: 'traseira_moto',
    name: 'Tras. & Escapamento',
    icon: '🛵',
    parts: [
      'Rabeta Tras. LD',
      'Rabeta Tras. LE',
      'Rabeta Tras. Central',
      'Lanterna Tras.',
      'Suporte de placa / para lama Tras.',
      'Pisca Tras. LD',
      'Pisca Tras. LE',
      'Escapamento / ponteira',
      'Protetor do escapamento',
      'Protetor do bico do escapamento',
      'Balança Tras.',
      'Amortecedor Tras. LD',
      'Amortecedor Tras. LE',
      'Amortecedor central (Monoshock)',
      'Alça Tras. do garupa LD',
      'Alça Tras. do garupa LE'
    ]
  },
  {
    id: 'mecanica_moto',
    name: 'Motor & Rodas',
    icon: '⚙️',
    parts: [
      'Tampa do motor lateral LD (embreagem)',
      'Tampa do motor lateral LE (estator)',
      'Pedal de câmbio / marcha',
      'Pedal de freio Tras.',
      'Pedaleira Diant. LD',
      'Pedaleira Diant. LE',
      'Pedaleira Tras. LD (garupa)',
      'Pedaleira Tras. LE (garupa)',
      'Roda Diant.',
      'Roda Tras.',
      'Disco de freio Diant.',
      'Disco/Tambor de freio Tras.',
      'Pinça de freio Diant.',
      'Pinça de freio Tras.',
      'Pneu Diant.',
      'Pneu Tras.',
      'Corrente / relação de transmissão',
      'Guia / capa de corrente'
    ]
  }
];


let vpActiveZones = VP_BASE_ZONES_CAR;
let vpActiveZoneId = 'dianteira';
let vpDetectedVehicleType = 'carro';
let vpCurrentVehicleModelName = '';
let vpViewAllZonesMode = false;

const VP_CLOUD_ENDPOINTS = [
  '/api/catalog',
  'https://inicialsistema.pages.dev/api/catalog'
];
function vpCleanPartDashes(name) {
  if (!name || typeof name !== 'string') return '';
  return name.replace(/\s*-\s*/g, ' ').replace(/\s+/g, ' ').trim();
}

let vpSelectedPartsMap = new Map(); // key = displayName -> { name, rawName, zoneId, zoneName, action: 'troca'|'reparo', obs: '' }
let vpCustomPartsList = [];
let vpCustomPartRenamesMap = {};
let vpPartZoneOverridesMap = {}; // key = rawName/effectiveName -> zoneId
let vpPartVehicleTypeMap = {}; // key = rawName/effectiveName -> 'carro'|'moto'|'picape'|'caminhao'|'all'
let vpDeletedPartsList = [];
let vpUsageStats = {}; // key: partName.toLowerCase() -> count
let vpIsSyncingCloud = false;
let vpNewlyAddedPartNames = new Set(); // Nomes de peças adicionadas na sessão ativa da aba (limpo ao fechar)
let vpCustomTabs = []; // Array de { id, name, icon, parts: string[] }
let vpActiveCustomTabId = null; // null = aba padrão "Peças do veículo", string = id da aba personalizada
let vpTempSelectedPartsInModal = new Set();

// GUARD DE IMUTABILIDADE DAS CONFIGURAÇÕES DO USUÁRIO
// Garante que qualquer peça configurada, reordenada ou transferida pelo usuário NUNCA seja sobrescrita por atualizações
let vpConfigGuard = {
  configuredParts: {}, // key: lowerName -> { vehicleType, userLocked: true, updatedAt }
  customOrders: {},
  updatedAt: Date.now()
};

function vpInferPartVehicleType(name) {
  if (!name || typeof name !== 'string') return 'carro';
  const clean = vpCleanPartDashes(name);
  const upper = clean.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  // 1. MOTO EXCLUSIVO (Guidão, manetes, bengalas, rabeta, monoshock, estator, alça do garupa, etc.)
  const isMotoStrict = /\b(GUIDAO|GUIDÃO|MESA SUPERIOR|MESA INFERIOR|BENGALA|BENGALAS|GARFO DIANT|TUBO DO GARFO|MANETE|MANETES|MANOPLA|MANOPLAS|CARENAGEM DO FAROL|BOLHA|RABETA|MONOSHOCK|AMORTECEDOR CENTRAL|CAVALETE CENTRAL|CAVALETE LATERAL|DESCANSO LATERAL|ALCA TRAS DO GARUPA|ALÇA TRAS DO GARUPA|ALÇA DO GARUPA|ALCA DO GARUPA|PEDALEIRA|PEDALEIRAS|PEDAL DE CAMBIO|PEDAL DE CÂMBIO|CORRENTE DE TRANSMISSAO|RELAÇÃO|RELACAO|TAMPA DO ESTATOR|TAMPA DA EMBREAGEM|PROTETOR DE CARENAGEM|BANCO DA MOTO|TAMPA DO MOTOR LATERAL|GUIA DE CORRENTE|CAPA DE CORRENTE)\b/i.test(upper);
  if (isMotoStrict) return 'moto';

  // 2. TODOS OS DEMAIS PERTENCEM A "VEÍCULOS" (Carros, Picapes, Caminhões, Vans, etc.)
  return 'carro';
}
window.vpInferPartVehicleType = vpInferPartVehicleType;

function vpSweepAndClassifyAllParts(silent = true) {
  let changedCount = 0;

  if (Array.isArray(vpCustomPartsList)) {
    vpCustomPartsList.forEach(p => {
      if (!p || !p.name) return;
      const clean = vpCleanPartDashes(p.name);
      p.name = clean;
      const lower = clean.toLowerCase();

      // Se o usuário travou/configurou manualmente, NUNCA mexe!
      if (vpConfigGuard && vpConfigGuard.configuredParts && vpConfigGuard.configuredParts[lower] && vpConfigGuard.configuredParts[lower].userLocked) {
        const lockedType = vpConfigGuard.configuredParts[lower].vehicleType;
        if (lockedType && p.vehicleType !== lockedType) {
          p.vehicleType = lockedType;
          vpPartVehicleTypeMap[clean] = lockedType;
          vpPartVehicleTypeMap[lower] = lockedType;
          changedCount++;
        }
        return;
      }

      // Se a peça tiver veículo explícito configurado pelo usuário no map
      const mapped = vpPartVehicleTypeMap[lower] || vpPartVehicleTypeMap[clean];
      if (mapped && mapped !== 'all') {
        if (p.vehicleType !== mapped) {
          p.vehicleType = mapped;
          changedCount++;
        }
        return;
      }

      // Classificação automática precisa
      const inferred = vpInferPartVehicleType(clean);
      if (inferred && p.vehicleType !== inferred) {
        p.vehicleType = inferred;
        vpPartVehicleTypeMap[clean] = inferred;
        vpPartVehicleTypeMap[lower] = inferred;
        changedCount++;
      }
    });
  }

  // Também sanitiza vpPartVehicleTypeMap
  if (vpPartVehicleTypeMap && typeof vpPartVehicleTypeMap === 'object') {
    Object.keys(vpPartVehicleTypeMap).forEach(key => {
      const lower = key.toLowerCase();
      if (vpConfigGuard && vpConfigGuard.configuredParts && vpConfigGuard.configuredParts[lower] && vpConfigGuard.configuredParts[lower].userLocked) {
        return;
      }
      const current = vpPartVehicleTypeMap[key];
      if (!current || current === 'all') {
        const inferred = vpInferPartVehicleType(key);
        vpPartVehicleTypeMap[key] = inferred;
        changedCount++;
      }
    });
  }

  if (changedCount > 0) {
    vpSaveState(true);
    vpAllVehicleParts = null;
    vpLoadAndSortVehicleParts();
  }

  if (!silent && typeof showToastNotification === 'function') {
    showToastNotification(`✓ Varredura concluída! Peças organizadas em suas respectivas abas (Carros e Motos) e protegidas contra alterações.`, 3500);
  }

  return changedCount;
}
window.vpSweepAndClassifyAllParts = vpSweepAndClassifyAllParts;

function vpUpdateCloudIndicator(status, text) {
  const iconEl = document.getElementById('vpCloudSyncIcon');
  const textEl = document.getElementById('vpCloudSyncText');
  const btnEl = document.getElementById('vpCloudSyncBtn');
  if (!iconEl && !textEl && !btnEl) return;

  if (status === 'syncing') {
    if (iconEl) iconEl.textContent = '🔄';
    if (textEl) textEl.textContent = text || 'Sincronizando...';
    if (btnEl) {
      btnEl.style.background = '#eff6ff';
      btnEl.style.borderColor = '#bfdbfe';
      btnEl.style.color = '#2563eb';
    }
  } else if (status === 'synced') {
    if (iconEl) iconEl.textContent = '☁️';
    if (textEl) textEl.textContent = text || 'Nuvem';
    if (btnEl) {
      btnEl.style.background = '#f0fdf4';
      btnEl.style.borderColor = '#bbf7d0';
      btnEl.style.color = '#16a34a';
    }
  } else {
    // Modo offline / standby
    if (iconEl) iconEl.textContent = '☁️';
    if (textEl) textEl.textContent = text || 'Nuvem';
    if (btnEl) {
      btnEl.style.background = '#f8fafc';
      btnEl.style.borderColor = '#cbd5e1';
      btnEl.style.color = '#64748b';
    }
  }
}

function vpLoadState() {
  try {
    // 1. Carrega Guard de Imutabilidade das Configurações do Usuário
    let savedGuard = getSafeStorage('mobile_user_config_guard', null);
    if (!savedGuard || typeof savedGuard !== 'object') {
      savedGuard = getSafeStorage('mobile_user_config_guard_backup', null) || {};
    }
    if (savedGuard && typeof savedGuard === 'object') {
      vpConfigGuard = Object.assign({ configuredParts: {}, customOrders: {}, updatedAt: Date.now() }, savedGuard);
    }

    const savedCustom = getSafeStorage('mobile_parts_custom', null);
    if (savedCustom && Array.isArray(savedCustom)) {
      vpCustomPartsList = savedCustom.map(p => {
        if (!p || !p.name) return p;
        return Object.assign({}, p, { name: vpCleanPartDashes(p.name) });
      });
    }
    const savedRenames = getSafeStorage('mobile_parts_renames', null);
    if (savedRenames && typeof savedRenames === 'object') {
      const cleanRenames = {};
      Object.entries(savedRenames).forEach(([k, v]) => {
        cleanRenames[vpCleanPartDashes(k)] = vpCleanPartDashes(v);
      });
      vpCustomPartRenamesMap = cleanRenames;
    }
    const savedZoneOverrides = getSafeStorage('mobile_parts_zone_overrides', null);
    if (savedZoneOverrides && typeof savedZoneOverrides === 'object') vpPartZoneOverridesMap = savedZoneOverrides;
    const savedVehicleTypeMap = getSafeStorage('mobile_parts_vehicle_type_map', null);
    if (savedVehicleTypeMap && typeof savedVehicleTypeMap === 'object') vpPartVehicleTypeMap = savedVehicleTypeMap;
    const savedDeleted = getSafeStorage('mobile_parts_deleted', null);
    if (savedDeleted && Array.isArray(savedDeleted)) {
      vpDeletedPartsList = savedDeleted.map(d => vpCleanPartDashes(d));
    }
    const savedStats = getSafeStorage('mobile_parts_usage_stats', null);
    if (savedStats && typeof savedStats === 'object') {
      const cleanStats = {};
      Object.entries(savedStats).forEach(([k, v]) => {
        cleanStats[vpCleanPartDashes(k)] = v;
      });
      vpUsageStats = cleanStats;
    }
    let savedTabs = getSafeStorage('mobile_custom_parts_tabs', null);
    if (!savedTabs || !Array.isArray(savedTabs) || savedTabs.length === 0) {
      savedTabs = getSafeStorage('mobile_custom_parts_tabs_backup', null) || getSafeStorage('mobile_custom_parts_tabs_emergency', null);
    }
    if (savedTabs && Array.isArray(savedTabs) && savedTabs.length > 0) {
      vpCustomTabs = savedTabs.map(tab => {
        if (!tab.vehicleType) {
          const nameLower = (tab.name || '').toLowerCase();
          if (nameLower.includes('moto')) tab.vehicleType = 'moto';
          else if (nameLower.includes('picape')) tab.vehicleType = 'picape';
          else if (nameLower.includes('caminhao') || nameLower.includes('caminhão')) tab.vehicleType = 'caminhao';
          else tab.vehicleType = 'all';
        }
        return tab;
      });
      // Salva redundância imediatamente
      setSafeStorage('mobile_custom_parts_tabs_backup', vpCustomTabs);
      setSafeStorage('mobile_custom_parts_tabs_emergency', vpCustomTabs);
    }

    // 1b. Migração automática de tipos legados ('picape', 'caminhao') para 'carro' (Veículos)
    if (vpConfigGuard && vpConfigGuard.configuredParts) {
      Object.keys(vpConfigGuard.configuredParts).forEach(k => {
        const ent = vpConfigGuard.configuredParts[k];
        if (ent && (ent.vehicleType === 'picape' || ent.vehicleType === 'caminhao')) {
          ent.vehicleType = 'carro';
        }
      });
    }
    if (vpPartVehicleTypeMap && typeof vpPartVehicleTypeMap === 'object') {
      Object.keys(vpPartVehicleTypeMap).forEach(k => {
        if (vpPartVehicleTypeMap[k] === 'picape' || vpPartVehicleTypeMap[k] === 'caminhao') {
          vpPartVehicleTypeMap[k] = 'carro';
        }
      });
    }
    if (Array.isArray(vpCustomPartsList)) {
      vpCustomPartsList.forEach(p => {
        if (p && (p.vehicleType === 'picape' || p.vehicleType === 'caminhao')) {
          p.vehicleType = 'carro';
        }
      });
    }

    // 2. Executa varredura e sanitização imediata das peças para garantir cada peça na sua aba
    vpSweepAndClassifyAllParts(true);

    // 3. Varre e incorpora com classificação segura todas as peças registradas nas vistorias
    setTimeout(() => {
      if (typeof vpScanAndHarvestPartsFromAllVistorias === 'function') {
        vpScanAndHarvestPartsFromAllVistorias(true);
      }
    }, 100);
  } catch(e) {}
}

// EXECUTA IMEDIATAMENTE NA INICIALIZAÇÃO
try { vpLoadState(); } catch(e) {}

function vpScanAndHarvestPartsFromAllVistorias(silent = false) {
  if (typeof items === 'undefined' || !Array.isArray(items) || items.length === 0) {
    return 0;
  }

  let newlyAdded = 0;
  const existingSet = new Set((vpCustomPartsList || []).map(p => (p.name || '').toLowerCase()));

  const harvestLines = (text, defaultTypeForVistoria) => {
    if (!text || typeof text !== 'string') return;
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    lines.forEach(line => {
      let name = vpCleanPartDashes(line);
      const match = line.match(/^(.*?)\s*\((.*?)\)$/);
      if (match) {
        name = vpCleanPartDashes(match[1].trim());
      }
      if (name && name.length >= 2) {
        const lower = name.toLowerCase();

        // Se o usuário travou/configurou manualmente, NUNCA sobrescreve!
        if (vpConfigGuard && vpConfigGuard.configuredParts && vpConfigGuard.configuredParts[lower] && vpConfigGuard.configuredParts[lower].userLocked) {
          return;
        }

        const inferred = vpInferPartVehicleType(name) || defaultTypeForVistoria || 'carro';
        if (!existingSet.has(lower)) {
          existingSet.add(lower);
          // Remove de deletedPartsList se estava excluída
          if (Array.isArray(vpDeletedPartsList)) {
            vpDeletedPartsList = vpDeletedPartsList.filter(d => (d || '').toLowerCase() !== lower);
          }
          if (Array.isArray(vpCustomPartsList)) {
            vpCustomPartsList.push({
              name: name,
              zoneId: 'geral',
              vehicleType: inferred // Classificado de acordo com o veículo e natureza da peça
            });
          }
          vpPartVehicleTypeMap[name] = inferred;
          vpPartVehicleTypeMap[lower] = inferred;
          newlyAdded++;
        }
      }
    });
  };

  const todayStr = (typeof getTodayDateValue === 'function') ? getTodayDateValue() : '';
  const todayItems = items.filter(i => i && (i.date === todayStr || (i.details && i.details.date === todayStr)));
  const otherItems = items.filter(i => i && !todayItems.includes(i));

  // 1. Processa com máxima prioridade as vistorias de hoje
  todayItems.forEach(item => {
    const vType = item.vehicleType || (item.type === 'Moto' ? 'moto' : vpDetectVehicleTypeFromText((item.plate || '') + ' ' + (item.brand || '') + ' ' + (item.model || '')));
    const trocas = (item.details && item.details.trocas) || item.trocas || '';
    const reparos = (item.details && item.details.reparos) || item.reparos || '';
    const avarias = (item.details && item.details.avarias) || item.avarias || '';
    harvestLines(trocas, vType);
    harvestLines(reparos, vType);
    harvestLines(avarias, vType);
  });

  // 2. Processa as demais vistorias cadastradas no sistema
  otherItems.forEach(item => {
    const vType = item.vehicleType || (item.type === 'Moto' ? 'moto' : vpDetectVehicleTypeFromText((item.plate || '') + ' ' + (item.brand || '') + ' ' + (item.model || '')));
    const trocas = (item.details && item.details.trocas) || item.trocas || '';
    const reparos = (item.details && item.details.reparos) || item.reparos || '';
    const avarias = (item.details && item.details.avarias) || item.avarias || '';
    harvestLines(trocas, vType);
    harvestLines(reparos, vType);
    harvestLines(avarias, vType);
  });

  if (newlyAdded > 0) {
    vpSaveState(true);
    vpAllVehicleParts = null;
    vpLoadAndSortVehicleParts();
    if (typeof vpRenderParts === 'function') {
      const searchVal = document.getElementById('vpSearchInput')?.value || '';
      vpRenderParts(searchVal);
    }
  }

  if (!silent && typeof showToastNotification === 'function') {
    showToastNotification(`Varredura concluída: ${newlyAdded} peça(s) catalogadas nas suas abas correspondentes!`, 3500);
  }

  return newlyAdded;
}
window.vpScanAndHarvestPartsFromAllVistorias = vpScanAndHarvestPartsFromAllVistorias;
window.vpHarvestPartsNow = () => {
  vpSweepAndClassifyAllParts(true);
  vpScanAndHarvestPartsFromAllVistorias(false);
};

function vpSaveState(syncToCloud = false) {
  try {
    setSafeStorage('mobile_parts_custom', vpCustomPartsList);
    setSafeStorage('mobile_parts_renames', vpCustomPartRenamesMap);
    setSafeStorage('mobile_parts_zone_overrides', vpPartZoneOverridesMap);
    setSafeStorage('mobile_parts_vehicle_type_map', vpPartVehicleTypeMap);
    setSafeStorage('mobile_parts_deleted', vpDeletedPartsList);
    setSafeStorage('mobile_parts_usage_stats', vpUsageStats);

    // Salva ConfigGuard com redundância
    if (vpConfigGuard && typeof vpConfigGuard === 'object') {
      setSafeStorage('mobile_user_config_guard', vpConfigGuard);
      setSafeStorage('mobile_user_config_guard_backup', vpConfigGuard);
    }

    // BLINDAGEM DAS ORDENS CUSTOMIZADAS: Salva todas em SafeStorage / SQLite do Android
    ['carro', 'moto', 'picape', 'caminhao'].forEach(type => {
      const key = 'vp_custom_order_' + type;
      let order = (vpConfigGuard && vpConfigGuard.customOrders && vpConfigGuard.customOrders[type]) || null;
      if (!order) {
        order = getSafeStorage(key, null);
      }
      if (!order) {
        try { order = JSON.parse(localStorage.getItem(key) || 'null'); } catch(e) {}
      }
      if (Array.isArray(order) && order.length > 0) {
        setSafeStorage(key, order);
        setSafeStorage(key + '_backup', order);
        setSafeStorage(key + '_permanent', order);
      }
    });

    // BLINDAGEM PERMANENTE: Se vpCustomTabs estiver preenchido, salva chaves normal e de redundância
    if (Array.isArray(vpCustomTabs) && vpCustomTabs.length > 0) {
      setSafeStorage('mobile_custom_parts_tabs', vpCustomTabs);
      setSafeStorage('mobile_custom_parts_tabs_backup', vpCustomTabs);
      setSafeStorage('mobile_custom_parts_tabs_emergency', vpCustomTabs);
    } else {
      const previousTabs = getSafeStorage('mobile_custom_parts_tabs', null) ||
                           getSafeStorage('mobile_custom_parts_tabs_backup', null) ||
                           getSafeStorage('mobile_custom_parts_tabs_emergency', null);
      if (Array.isArray(previousTabs) && previousTabs.length > 0) {
        vpCustomTabs = previousTabs;
      } else {
        setSafeStorage('mobile_custom_parts_tabs', vpCustomTabs);
      }
    }
  } catch(e) {}

  if (syncToCloud) {
    vpPushCatalogToCloud();
  }
}

function vpGetPartEffectiveZoneId(rawName, defaultZoneId) {
  if (rawName && vpPartZoneOverridesMap[rawName]) return vpPartZoneOverridesMap[rawName];
  const effective = vpGetEffectivePartName(rawName);
  if (effective && vpPartZoneOverridesMap[effective]) return vpPartZoneOverridesMap[effective];
  const custom = vpCustomPartsList.find(p => (p.name && p.name.toLowerCase() === (rawName || '').toLowerCase()) || (p.name && p.name.toLowerCase() === (effective || '').toLowerCase()));
  if (custom && custom.zoneId) return custom.zoneId;
  return defaultZoneId;
}

async function vpPushCatalogToCloud() {
  if (vpIsSyncingCloud) return;
  vpIsSyncingCloud = true;
  vpUpdateCloudIndicator('syncing', 'Salvando...');

  try {
    const ordersObj = {};
    ['carro', 'moto', 'picape', 'caminhao'].forEach(t => {
      const ord = getSafeStorage('vp_custom_order_' + t, null) || 
                  (vpConfigGuard && vpConfigGuard.customOrders && vpConfigGuard.customOrders[t]) || null;
      if (Array.isArray(ord) && ord.length > 0) ordersObj[t] = ord;
    });

    const payload = {
      data: {
        customParts: vpCustomPartsList,
        deletedParts: vpDeletedPartsList,
        renames: vpCustomPartRenamesMap,
        zoneOverrides: vpPartZoneOverridesMap,
        vehicleTypeMap: vpPartVehicleTypeMap,
        customOrders: ordersObj,
        configGuard: vpConfigGuard,
        usageStats: vpUsageStats,
        customTabs: vpCustomTabs,
        updatedAt: Date.now()
      }
    };

    let success = false;
    for (const endpoint of VP_CLOUD_ENDPOINTS) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3500);
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: controller.signal
        });
        clearTimeout(timeoutId);
        if (res.ok) {
          success = true;
          break;
        }
      } catch(e) {}
    }

    if (success) {
      vpUpdateCloudIndicator('synced', 'Salvo ✓');
      setTimeout(() => vpUpdateCloudIndicator('synced', 'Nuvem'), 2500);
    } else {
      vpUpdateCloudIndicator('idle', 'Nuvem');
    }
  } catch (err) {
    vpUpdateCloudIndicator('idle', 'Nuvem');
  } finally {
    vpIsSyncingCloud = false;
  }
}

window.vpSyncCatalogWithCloud = async function(showFeedback = false) {
  if (vpIsSyncingCloud) return;
  vpIsSyncingCloud = true;
  vpUpdateCloudIndicator('syncing', 'Sincronizando...');

  try {
    let cloudData = null;
    for (const endpoint of VP_CLOUD_ENDPOINTS) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3500);
        const res = await fetch(endpoint + '?t=' + Date.now(), {
          cache: 'no-store',
          signal: controller.signal
        });
        clearTimeout(timeoutId);
        if (res.ok) {
          const json = await res.json();
          if (json && (json.data || json.customParts)) {
            cloudData = json.data || json;
            break;
          }
        }
      } catch(e) {}
    }

    if (cloudData) {
      let hasChanges = false;

      // 0. Merge seguro do ConfigGuard (preserva trava do usuário)
      if (cloudData.configGuard && typeof cloudData.configGuard === 'object') {
        if (!vpConfigGuard.configuredParts) vpConfigGuard.configuredParts = {};
        if (cloudData.configGuard.configuredParts) {
          Object.keys(cloudData.configGuard.configuredParts).forEach(k => {
            if (!vpConfigGuard.configuredParts[k]) {
              vpConfigGuard.configuredParts[k] = cloudData.configGuard.configuredParts[k];
            }
          });
        }
      }

      // 0b. Merge de ordens customizadas salvas na nuvem
      if (cloudData.customOrders && typeof cloudData.customOrders === 'object') {
        Object.keys(cloudData.customOrders).forEach(t => {
          const cloudOrder = cloudData.customOrders[t];
          const localOrder = getSafeStorage('vp_custom_order_' + t, null);
          if (Array.isArray(cloudOrder) && cloudOrder.length > 0 && (!localOrder || !Array.isArray(localOrder) || localOrder.length === 0)) {
            setSafeStorage('vp_custom_order_' + t, cloudOrder);
            setSafeStorage('vp_custom_order_' + t + '_backup', cloudOrder);
            if (!vpConfigGuard.customOrders) vpConfigGuard.customOrders = {};
            vpConfigGuard.customOrders[t] = cloudOrder;
            hasChanges = true;
          }
        });
      }

      // 1. Merge de peças customizadas da nuvem com classificação precisa
      if (Array.isArray(cloudData.customParts) && cloudData.customParts.length > 0) {
        cloudData.customParts.forEach(cloudPart => {
          if (!cloudPart || !cloudPart.name) return;
          const cleanName = vpCleanPartDashes(cloudPart.name);
          const lower = cleanName.toLowerCase();

          // Determina o tipo seguro respeitando trava do usuário
          let correctType = (vpConfigGuard.configuredParts && vpConfigGuard.configuredParts[lower] && vpConfigGuard.configuredParts[lower].vehicleType) ||
                            (cloudPart.vehicleType && cloudPart.vehicleType !== 'all' ? cloudPart.vehicleType : vpInferPartVehicleType(cleanName));

          const existsLocally = vpCustomPartsList.some(p => p.name.toLowerCase() === lower);
          if (!existsLocally) {
            vpCustomPartsList.push({
              name: cleanName,
              zoneId: cloudPart.zoneId || 'geral',
              vehicleType: correctType
            });
            hasChanges = true;
          }
        });
      }

      // 2. Merge de renomeações
      if (cloudData.renames && typeof cloudData.renames === 'object') {
        Object.keys(cloudData.renames).forEach(orig => {
          if (!vpCustomPartRenamesMap[orig]) {
            vpCustomPartRenamesMap[orig] = cloudData.renames[orig];
            hasChanges = true;
          }
        });
      }

      // 3. Merge de alterações de zona
      if (cloudData.zoneOverrides && typeof cloudData.zoneOverrides === 'object') {
        Object.keys(cloudData.zoneOverrides).forEach(key => {
          if (!vpPartZoneOverridesMap[key]) {
            vpPartZoneOverridesMap[key] = cloudData.zoneOverrides[key];
            hasChanges = true;
          }
        });
      }

      // 4. Merge de alterações de tipo/seção de veículo (transferência de categoria)
      if (cloudData.vehicleTypeMap && typeof cloudData.vehicleTypeMap === 'object') {
        Object.keys(cloudData.vehicleTypeMap).forEach(key => {
          const lower = key.toLowerCase();
          // Não sobrescreve se o usuário travou no ConfigGuard
          if (vpConfigGuard.configuredParts && vpConfigGuard.configuredParts[lower] && vpConfigGuard.configuredParts[lower].userLocked) {
            return;
          }
          if (!vpPartVehicleTypeMap[key]) {
            vpPartVehicleTypeMap[key] = cloudData.vehicleTypeMap[key];
            hasChanges = true;
          }
        });
      }

      // 5. Merge de estatísticas de uso
      if (cloudData.usageStats && typeof cloudData.usageStats === 'object') {
        Object.keys(cloudData.usageStats).forEach(k => {
          const cloudVal = cloudData.usageStats[k] || 0;
          if ((vpUsageStats[k] || 0) < cloudVal) {
            vpUsageStats[k] = cloudVal;
            hasChanges = true;
          }
        });
      }

      // 6. Merge de abas personalizadas
      if (Array.isArray(cloudData.customTabs) && cloudData.customTabs.length > 0) {
        cloudData.customTabs.forEach(cloudTab => {
          if (!cloudTab || !cloudTab.id) return;
          if (!cloudTab.vehicleType) {
            const nameLower = (cloudTab.name || '').toLowerCase();
            if (nameLower.includes('moto')) cloudTab.vehicleType = 'moto';
            else if (nameLower.includes('picape')) cloudTab.vehicleType = 'picape';
            else if (nameLower.includes('caminhao') || nameLower.includes('caminhão')) cloudTab.vehicleType = 'caminhao';
            else cloudTab.vehicleType = 'carro';
          }
          const localTab = vpCustomTabs.find(t => t.id === cloudTab.id);
          if (!localTab) {
            vpCustomTabs.push(cloudTab);
            hasChanges = true;
          } else if (!localTab.vehicleType) {
            localTab.vehicleType = cloudTab.vehicleType;
            hasChanges = true;
          }
        });
      }

      // Limpeza de segurança: remove de vpDeletedPartsList qualquer peça que esteja presente nas customizadas
      if (vpDeletedPartsList && vpDeletedPartsList.length > 0) {
        const activeNames = new Set(vpCustomPartsList.map(p => (p.name || '').toLowerCase()));
        vpDeletedPartsList = vpDeletedPartsList.filter(d => d && !activeNames.has(d.toLowerCase()));
      }

      // Se temos peças locais que ainda não estavam na nuvem, faz push consolidado
      const localHasExtra = vpCustomPartsList.some(localP => {
        return !cloudData.customParts || !cloudData.customParts.some(cP => cP.name.toLowerCase() === localP.name.toLowerCase());
      });

      if (localHasExtra) {
        vpIsSyncingCloud = false;
        await vpPushCatalogToCloud();
      } else {
        vpSaveState(false);
        vpUpdateCloudIndicator('synced', 'Sincronizado ✓');
        setTimeout(() => vpUpdateCloudIndicator('synced', 'Nuvem'), 2500);
      }

      if (hasChanges) {
        if (typeof vpRenderTabsNavBar === 'function') vpRenderTabsNavBar();
        vpRenderParts(document.getElementById('vpSearchInput')?.value || '');
      }

      if (showFeedback) {
        alert('☁️ Catálogo online sincronizado com sucesso! Suas peças cadastradas estão salvas e seguras.');
      }
    } else {
      vpUpdateCloudIndicator('idle', 'Nuvem');
      if (showFeedback) {
        alert('Modo local ativo. Suas peças estão salvas neste aparelho.');
      }
    }
  } catch (err) {
    vpUpdateCloudIndicator('idle', 'Nuvem');
  } finally {
    vpIsSyncingCloud = false;
  }
};

function vpGetEffectivePartName(rawName) {
  if (!rawName || typeof rawName !== 'string') return '';
  const trimmed = rawName.trim();

  // 1. Match direto exato
  if (vpCustomPartRenamesMap && vpCustomPartRenamesMap[trimmed]) {
    return vpCustomPartRenamesMap[trimmed];
  }

  // 2. Match com traços limpos
  const cleaned = vpCleanPartDashes(trimmed);
  if (vpCustomPartRenamesMap && vpCustomPartRenamesMap[cleaned]) {
    return vpCustomPartRenamesMap[cleaned];
  }

  // 3. Match case-insensitive e normalizado
  if (vpCustomPartRenamesMap) {
    const cleanLower = cleaned.toLowerCase();
    for (const k of Object.keys(vpCustomPartRenamesMap)) {
      if (k) {
        const kClean = vpCleanPartDashes(k).toLowerCase();
        if (k.toLowerCase() === cleanLower || kClean === cleanLower) {
          return vpCustomPartRenamesMap[k];
        }
      }
    }
  }

  // 4. Abreviações padrão (dianteiro -> Diant., traseiro -> Tras.)
  return cleaned
    .replace(/\bdianteir[oa]s?\b/gi, 'Diant.')
    .replace(/\btraseir[oa]s?\b/gi, 'Tras.');
}

function vpIsPartDeleted(rawName, effectiveName) {
  const eName = effectiveName || vpGetEffectivePartName(rawName);
  const rLower = (rawName || '').toLowerCase();
  const eLower = (eName || '').toLowerCase();

  // Peças ativas na lista de customizadas do usuário NUNCA são consideradas excluídas!
  if (vpCustomPartsList && vpCustomPartsList.some(p => {
    const pLower = (p.name || '').toLowerCase();
    return pLower === rLower || pLower === eLower;
  })) {
    return false;
  }

  return vpDeletedPartsList.some(d => {
    const dLower = (d || '').toLowerCase();
    return dLower === rLower || dLower === eLower;
  });
}

window.vpSetVehicleType = function(type, forceRender = true, keepAllZonesMode = false) {
  const finalType = (type === 'moto') ? 'moto' : 'carro';
  vpDetectedVehicleType = finalType;

  const btnCarro = document.getElementById('vpTypeBtn_carro');
  const btnMoto = document.getElementById('vpTypeBtn_moto');
  const btnPicape = document.getElementById('vpTypeBtn_picape');
  const btnCaminhao = document.getElementById('vpTypeBtn_caminhao');

  [btnCarro, btnMoto, btnPicape, btnCaminhao].forEach(btn => {
    if (btn) btn.classList.remove('active');
  });

  const activeBtn = (finalType === 'moto') ? btnMoto : btnCarro;
  if (activeBtn) activeBtn.classList.add('active');

  const headerIcon = document.getElementById('vpVehicleHeaderIcon');
  const typeBadge = document.getElementById('vpVehicleBadge');

  if (finalType === 'moto') {
    vpActiveZones = VP_BASE_ZONES_MOTO;
    vpActiveZoneId = 'dianteira_moto';
    if (headerIcon) headerIcon.textContent = '🏍️';
    if (typeBadge) typeBadge.textContent = '🏍️ Motos';
  } else {
    vpActiveZones = VP_BASE_ZONES_CAR;
    vpActiveZoneId = 'dianteira';
    if (headerIcon) headerIcon.textContent = '🚗';
    if (typeBadge) typeBadge.textContent = '🚗 Veículos';
  }

  // RECONSTRÓI IMEDIATAMENTE O CATÁLOGO DE PEÇAS ESPECÍFICO DO TIPO DE VEÍCULO!
  vpAllVehicleParts = null;
  vpAllVehiclePartsType = null;
  if (typeof vpLoadAndSortVehicleParts === 'function') {
    vpLoadAndSortVehicleParts();
  }

  // Se estiver visualizando/editando uma vistoria existente, salva a alteração manual do tipo
  if (currentVistoriaIdForParts) {
    const activeItem = items.find(entry => entry.id === currentVistoriaIdForParts);
    if (activeItem) {
      activeItem.vehicleType = vpDetectedVehicleType;
      saveItems();
    }
  }

  if (!keepAllZonesMode) {
    vpViewAllZonesMode = false;
  }

  // Se a aba personalizada atualmente aberta não pertencer ao novo tipo de veículo, desseleciona para voltar ao catálogo principal
  if (vpActiveCustomTabId && Array.isArray(vpCustomTabs)) {
    const activeTab = vpCustomTabs.find(t => t.id === vpActiveCustomTabId);
    const tabVType = (activeTab && activeTab.vehicleType) ? activeTab.vehicleType : 'carro';
    if (tabVType !== vpDetectedVehicleType) {
      vpActiveCustomTabId = null;
    }
  }

  if (typeof vpRenderTabsNavBar === 'function') {
    vpRenderTabsNavBar();
  }

  if (forceRender) {
    vpUpdateTriggerButton();
    vpRenderParts(document.getElementById('vpSearchInput')?.value || '');
  }
};

function vpDetectVehicleTypeFromText(rawText) {
  if (!rawText || typeof rawText !== 'string') return 'carro';
  
  let rawUpper = rawText.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  
  // Extrai placas brasileiras (antigas e Mercosul) para evitar colisões com siglas curtas de motos
  const platePattern = /\b[A-Z]{3}[-\s]?[0-9][A-Z0-9][0-9]{2}\b|\b[A-Z]{3}[-\s]?[0-9]{4}\b/g;
  let textWithoutPlates = rawUpper.replace(platePattern, ' ');

  // Substitui qualquer caractere que não seja letra ou número por espaço (trata slashes como HONDA/CG, VOLVO/FH, etc.)
  const fullText = (' ' + textWithoutPlates.replace(/[^A-Z0-9]/g, ' ') + ' ').replace(/\s+/g, ' ');

  const hasWord = (term) => {
    const clean = (' ' + term.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') + ' ')
      .replace(/[^A-Z0-9]/g, ' ')
      .replace(/\s+/g, ' ');
    return fullText.includes(clean);
  };

  // 1. MOTOCICLETAS (Verificação de tokens e marcas)

  // 3. MOTOCICLETAS (Com termos precisos)
  const motoStrictTokens = [
    'MOTOCICLETA', 'MOTO', 'MOTONETA', 'SCOOTER', 'CICLOMOTOR', 'TRICICLO',
    'TITAN', 'FAN', 'START', 'BIZ', 'POP110', 'POP 110', 'POP100', 'POP 100',
    'BROS', 'NXR', 'XRE', 'XRE300', 'XRE 300', 'XRE190', 'XRE 190',
    'SAHARA', 'TORNADO', 'TWISTER', 'CB300', 'CB 300', 'CB 300F', 'CB300F',
    'CB500', 'CB 500', 'CB650', 'CB 650', 'CB1000', 'CB 1000', 'CBR', 'CBR600', 'CBR1000',
    'NC750', 'NC 750', 'NC700', 'TRANSALP', 'AFRICA TWIN', 'HORNET',
    'PCX', 'ADV150', 'ADV 150', 'ADV350', 'ADV 350', 'LEAD 110', 'SH150', 'SH 150', 'SH300', 'SH 300', 'FORZA', 'ELITE 125', 'ELITE',
    'CG160', 'CG 160', 'CG150', 'CG 150', 'CG125', 'CG 125', 'CG CARGO', 'CG', 'FALCON', 'NX4', 'SHADOW',
    'FAZER', 'FZ15', 'FZ 15', 'FZ25', 'FZ 25', 'FZ6', 'FAZER 250', 'FAZER 150',
    'FACTOR', 'FACTOR 150', 'FACTOR 125', 'LANDER', 'XTZ', 'XTZ 250', 'XTZ 150', 'CROSSER',
    'TENERE', 'TENERE 250', 'TENERE 700', 'T7', 'MT 03', 'MT 07', 'MT 09', 'MT 10', 'MT03', 'MT07', 'MT09', 'MT10',
    'YZF R3', 'YZF R15', 'YZF R1', 'NMAX', 'XMAX', 'FLUO', 'NEO 125', 'NEO', 'CRYPTON', 'YBR', 'VIRAGO', 'DRAGSTAR', 'MIDNIGHT STAR', 'RD 135', 'RD 350', 'DT 200',
    'BURGMAN', 'INTRUDER', 'YES 125', 'GSR 750', 'GSR 150', 'GSX S', 'GSX R', 'GSX', 'HAYABUSA', 'BANDIT', 'V STROM', 'VSTROM', 'BOULEVARD', 'INAZUMA', 'GLADIUS',
    'NINJA', 'NINJA 300', 'NINJA 400', 'NINJA 650', 'NINJA 1000', 'ZX 6R', 'ZX 10R', 'ZX6R', 'ZX10R', 'Z400', 'Z 400', 'Z650', 'Z 650', 'Z900', 'Z 900', 'Z1000',
    'VERSYS', 'VERSYS 300', 'VERSYS 650', 'VERSYS 1000', 'VULCAN', 'KLX', 'KAWASAKI', 'YAMAHA',
    'GS 1250', 'GS 1200', 'GS 1300', 'GS 850', 'GS 750', 'GS 310', 'G 310', 'G310GS', 'G310R', 'F850GS', 'F800GS', 'F750GS', 'F900R', 'F900XR', 'S1000RR', 'S1000R', 'R1250GS', 'R1200GS', 'R1300GS', 'R 1250 GS', 'R 1200 GS', 'R 1300 GS', 'R NINET',
    'TIGER', 'TIGER 900', 'TIGER 1200', 'TIGER 800', 'TIGER 660', 'BONNEVILLE', 'STREET TRIPLE', 'SPEED TRIPLE', 'TRIDENT', 'ROCKET 3',
    'HUNTER 350', 'METEOR 350', 'CLASSIC 350', 'HIMALAYAN', 'SCRAM 411', 'INTERCEPTOR 650', 'CONTINENTAL GT', 'SUPER METEOR', 'SHOTGUN 650',
    'PANIGALE', 'MULTISTRADA', 'DIAVEL', 'HYPERMOTARD', 'DESERTX', 'MONSTER 797', 'MONSTER 821', 'MONSTER 1200', 'STREETFIGHTER',
    'FAT BOY', 'HERITAGE', 'IRON 883', 'SPORTSTER', 'ROAD KING', 'STREET GLIDE', 'ULTRA LIMITED', 'BREAKOUT', 'NIGHTSTER', 'LOW RIDER', 'FAT BOB',
    'KTM DUKE', 'DUKE 200', 'DUKE 390', 'DUKE 790', 'ADVENTURE 390', 'ADVENTURE 890', 'ADVENTURE 1290',
    'DOMINAR', 'DOMINAR 400', 'DOMINAR 200', 'DOMINAR 160', 'PULSAR', 'CHETAK',
    'DR160', 'DR 160', 'CHOPPER ROAD', 'MASTER RIDE', 'DK150', 'DK 150', 'VR150', 'LINDY 125', 'NK150',
    'CITYCOM', 'MAXSYM', 'APACHE RTR', 'NH 190', 'NH 300', 'CRUISYM', 'HORIZON 150', 'HORIZON 250',
    'VOLTZ', 'EVS', 'EV1', 'WATTS W125', 'SUPER SOCO', 'MUVINX', 'JET 50', 'JET 125', 'PHOENIX 50', 'WORKER 125'
  ];

  const motoExclusiveBrands = [
    'TRIUMPH', 'DUCATI', 'ROYAL ENFIELD', 'HARLEY DAVIDSON', 'HARLEY',
    'BAJAJ', 'HAOJUE', 'DAFRA', 'SHINERAY', 'KASINSKI', 'SUNDOWN', 'TRAXX', 'VESPA', 'PIAGGIO',
    'MV AGUSTA', 'APRILIA', 'BENELLI', 'KTM', 'SUPER SOCO'
  ];

  if (motoStrictTokens.some(t => hasWord(t))) return 'moto';
  if (motoExclusiveBrands.some(b => hasWord(b))) return 'moto';

  // 4. PADRÃO É CARRO (cobre Duster, Onix, Gol, Corolla, BYD, GWM, etc.)
  return 'carro';
}
window.vpDetectVehicleTypeFromText = vpDetectVehicleTypeFromText;

function vpGetPartVehicleType(rawName) {
  if (!rawName) return null;
  const clean = vpCleanPartDashes(rawName);
  const eff = vpGetEffectivePartName(rawName);
  if (vpPartVehicleTypeMap[clean]) return vpPartVehicleTypeMap[clean];
  if (vpPartVehicleTypeMap[rawName]) return vpPartVehicleTypeMap[rawName];
  if (vpPartVehicleTypeMap[eff]) return vpPartVehicleTypeMap[eff];
  if (vpPartVehicleTypeMap[rawName.toLowerCase()]) return vpPartVehicleTypeMap[rawName.toLowerCase()];
  if (vpPartVehicleTypeMap[clean.toLowerCase()]) return vpPartVehicleTypeMap[clean.toLowerCase()];
  if (vpPartVehicleTypeMap[eff.toLowerCase()]) return vpPartVehicleTypeMap[eff.toLowerCase()];

  // Checa se está em vpCustomPartsList com vehicleType específico
  if (Array.isArray(vpCustomPartsList)) {
    const custom = vpCustomPartsList.find(p => 
      p && p.name && (p.name.toLowerCase() === rawName.toLowerCase() || p.name.toLowerCase() === eff.toLowerCase() || p.name.toLowerCase() === clean.toLowerCase())
    );
    if (custom && custom.vehicleType && custom.vehicleType !== 'all') {
      return custom.vehicleType;
    }
  }
  return null;
}
window.vpGetPartVehicleType = vpGetPartVehicleType;

window.vpCurrentTransferMode = 'move'; // 'move' | 'copy'

window.vpSetQuickTransferMode = function(mode) {
  window.vpCurrentTransferMode = mode === 'copy' ? 'copy' : 'move';
  const btnMove = document.getElementById('vpTransferModeBtn_move');
  const btnCopy = document.getElementById('vpTransferModeBtn_copy');
  const lblDest = document.getElementById('vpQuickTransferDestLabel');

  if (btnMove) {
    btnMove.style.border = (window.vpCurrentTransferMode === 'move') ? '2px solid #2563eb' : '1.5px solid #cbd5e1';
    btnMove.style.background = (window.vpCurrentTransferMode === 'move') ? '#eff6ff' : '#f8fafc';
    btnMove.style.color = (window.vpCurrentTransferMode === 'move') ? '#1d4ed8' : '#64748b';
  }
  if (btnCopy) {
    btnCopy.style.border = (window.vpCurrentTransferMode === 'copy') ? '2px solid #2563eb' : '1.5px solid #cbd5e1';
    btnCopy.style.background = (window.vpCurrentTransferMode === 'copy') ? '#eff6ff' : '#f8fafc';
    btnCopy.style.color = (window.vpCurrentTransferMode === 'copy') ? '#1d4ed8' : '#64748b';
  }
  if (lblDest) {
    lblDest.textContent = (window.vpCurrentTransferMode === 'copy') ? 'Copiar para qual Categoria de Veículo?' : 'Transferir para qual Categoria de Veículo?';
  }
};

window.vpOpenQuickTransferModal = function(partName) {
  if (!partName) return;
  const modal = document.getElementById('vpQuickTransferModal');
  const nameInput = document.getElementById('vpQuickTransferPartName');
  const titleEl = document.getElementById('vpQuickTransferPartTitle');
  const tabsListSection = document.getElementById('vpQuickTransferTabsListSection');
  const tabsList = document.getElementById('vpQuickTransferTabsList');

  const eff = vpGetEffectivePartName(partName);
  if (nameInput) nameInput.value = eff;
  if (titleEl) titleEl.textContent = eff;

  window.vpSetQuickTransferMode('copy');

  if (tabsListSection && tabsList) {
    if (Array.isArray(vpCustomTabs) && vpCustomTabs.length > 0) {
      tabsListSection.style.display = 'block';
      tabsList.innerHTML = vpCustomTabs.map(t => `
        <button type="button" class="vp-transfer-btn" onclick="vpApplyQuickTransferCustomTab('${t.id}')" style="width: 100%; text-align: left; padding: 8px 10px; border-radius: 8px; font-weight: 700; border: 1.5px solid #cbd5e1; background: #fff; cursor: pointer; display: flex; align-items: center; justify-content: space-between;">
          <span>${t.icon || '📁'} ${vpEscapeHtml(t.name)}</span>
          <span style="font-size: 0.70rem; color: #64748b; background: #f1f5f9; padding: 2px 6px; border-radius: 4px;">${Array.isArray(t.parts) ? t.parts.length : 0} peças</span>
        </button>
      `).join('');
    } else {
      tabsListSection.style.display = 'none';
      tabsList.innerHTML = '';
    }
  }

  if (modal) modal.style.display = 'flex';
};

window.vpCloseQuickTransferModal = function() {
  const modal = document.getElementById('vpQuickTransferModal');
  if (modal) modal.style.display = 'none';
};

window.vpApplyQuickTransferTarget = function(targetCat) {
  const nameInput = document.getElementById('vpQuickTransferPartName');
  const partName = nameInput ? nameInput.value : '';
  if (!partName) return;

  const eff = vpGetEffectivePartName(partName);
  const effLower = eff.toLowerCase();
  const isCopy = window.vpCurrentTransferMode === 'copy';

  if (isCopy) {
    if (!Array.isArray(vpCustomPartsList)) vpCustomPartsList = [];
    const already = vpCustomPartsList.some(p => p && p.vehicleType === targetCat && (p.name || '').toLowerCase() === effLower);
    if (!already) {
      vpCustomPartsList.push({ name: eff, zoneId: 'geral', vehicleType: targetCat, isCopied: true });
    }

    if (!vpConfigGuard.multiCategories) vpConfigGuard.multiCategories = {};
    if (!Array.isArray(vpConfigGuard.multiCategories[effLower])) {
      const origCat = vpGetPartVehicleType(partName) || vpDetectedVehicleType || 'carro';
      vpConfigGuard.multiCategories[effLower] = Array.from(new Set([origCat, targetCat]));
    } else if (!vpConfigGuard.multiCategories[effLower].includes(targetCat)) {
      vpConfigGuard.multiCategories[effLower].push(targetCat);
    }

    const orderKey = 'vp_custom_order_' + targetCat;
    let list = getSafeStorage(orderKey) || [];
    if (typeof list === 'string') {
      try { list = JSON.parse(list); } catch(e) { list = []; }
    }
    if (!Array.isArray(list)) list = [];
    if (!list.some(item => typeof item === 'string' && item.toLowerCase() === effLower)) {
      list.push(eff);
      setSafeStorage(orderKey, list);
    }
    if (!vpConfigGuard.customOrders) vpConfigGuard.customOrders = {};
    vpConfigGuard.customOrders[targetCat] = list;
  } else {
    window.vpTransferPartVehicleType(partName, targetCat, null);
  }

  if (typeof vpSaveCustomTabs === 'function') vpSaveCustomTabs();
  vpAllVehicleParts = null;
  vpLoadAndSortVehicleParts();
  vpSaveState(true);
  vpRenderParts(document.getElementById('vpSearchInput')?.value || '');
  vpRenderTabsNavBar();
  window.vpCloseQuickTransferModal();
  if (typeof window.vpOnModalSearchInput === 'function' && document.getElementById('vpSearchModal')?.style.display !== 'none') {
    window.vpOnModalSearchInput(document.getElementById('vpModalSearchInput')?.value || '');
  }

  if (typeof showToastNotification === 'function') {
    const catLabels = { carro: 'Carros', moto: 'Motos', picape: 'Picapes', caminhao: 'Caminhões' };
    const actionWord = isCopy ? 'copiada para' : 'transferida para';
    showToastNotification(`✓ Peça "${eff}" ${actionWord} a aba de ${catLabels[targetCat] || targetCat} com sucesso!`, 3000);
  }
};

window.vpApplyQuickTransferCustomTab = function(targetTabId) {
  const nameInput = document.getElementById('vpQuickTransferPartName');
  const partName = nameInput ? nameInput.value : '';
  if (!partName) return;

  const eff = vpGetEffectivePartName(partName);
  const isCopy = window.vpCurrentTransferMode === 'copy';
  const destTab = Array.isArray(vpCustomTabs) ? vpCustomTabs.find(t => t.id === targetTabId) : null;
  if (!destTab) return;

  if (!Array.isArray(destTab.parts)) destTab.parts = [];
  if (!destTab.parts.some(p => (vpGetEffectivePartName(p) || '').toLowerCase() === eff.toLowerCase())) {
    destTab.parts.push(eff);
  }

  if (!isCopy) {
    if (vpActiveCustomTabId && vpActiveCustomTabId !== targetTabId) {
      const srcTab = vpCustomTabs.find(t => t.id === vpActiveCustomTabId);
      if (srcTab && Array.isArray(srcTab.parts)) {
        srcTab.parts = srcTab.parts.filter(p => (vpGetEffectivePartName(p) || '').toLowerCase() !== eff.toLowerCase());
      }
    }
  }

  vpAllVehicleParts = null;
  vpLoadAndSortVehicleParts();
  vpSaveState(true);
  vpRenderParts(document.getElementById('vpSearchInput')?.value || '');
  vpRenderTabsNavBar();
  window.vpCloseQuickTransferModal();
  if (typeof window.vpOnModalSearchInput === 'function' && document.getElementById('vpSearchModal')?.style.display !== 'none') {
    window.vpOnModalSearchInput(document.getElementById('vpModalSearchInput')?.value || '');
  }

  if (typeof showToastNotification === 'function') {
    const actionWord = isCopy ? 'copiada para' : 'transferida para';
    showToastNotification(`✓ Peça "${eff}" ${actionWord} a aba personalizada "${destTab.name}" com sucesso!`, 3000);
  }
};

window.vpTransferPartVehicleType = function(rawName, targetType, targetCustomTabId = null) {
  if (!rawName) return;
  const clean = vpCleanPartDashes(rawName);
  const eff = vpGetEffectivePartName(rawName);
  const finalTargetType = targetType || (vpDetectedVehicleType || 'carro');

  const keys = [rawName, clean, eff, rawName.toLowerCase(), clean.toLowerCase(), eff.toLowerCase()];
  keys.forEach(k => {
    if (k) vpPartVehicleTypeMap[k] = finalTargetType;
  });

  if (!vpConfigGuard.configuredParts) vpConfigGuard.configuredParts = {};
  const guardRecord = {
    vehicleType: finalTargetType,
    displayName: eff,
    userLocked: true,
    customTabId: targetCustomTabId || null,
    updatedAt: Date.now()
  };
  vpConfigGuard.configuredParts[eff.toLowerCase()] = guardRecord;
  vpConfigGuard.configuredParts[clean.toLowerCase()] = guardRecord;
  vpConfigGuard.configuredParts[rawName.toLowerCase()] = guardRecord;

  if (Array.isArray(vpCustomPartsList)) {
    const customItem = vpCustomPartsList.find(p => 
      p && p.name && (
        p.name.toLowerCase() === rawName.toLowerCase() || 
        p.name.toLowerCase() === eff.toLowerCase() ||
        p.name.toLowerCase() === clean.toLowerCase()
      )
    );
    if (customItem) {
      customItem.vehicleType = finalTargetType;
    } else {
      vpCustomPartsList.push({ name: eff, zoneId: 'geral', vehicleType: finalTargetType });
    }
  }

  if (targetCustomTabId && Array.isArray(vpCustomTabs)) {
    const destTab = vpCustomTabs.find(t => t.id === targetCustomTabId);
    if (destTab) {
      if (!Array.isArray(destTab.parts)) destTab.parts = [];
      if (!destTab.parts.some(p => (vpGetEffectivePartName(p) || '').toLowerCase() === eff.toLowerCase())) {
        destTab.parts.push(eff);
      }
    }
  }

  // Remove da ordem de categorias que não sejam a de destino
  ['carro', 'moto', 'picape', 'caminhao'].forEach(type => {
    const orderKey = 'vp_custom_order_' + type;
    let list = getSafeStorage(orderKey) || [];
    if (typeof list === 'string') {
      try { list = JSON.parse(list); } catch(e) { list = []; }
    }
    if (Array.isArray(list) && list.length > 0) {
      if (type !== finalTargetType) {
        list = list.filter(item => {
          if (typeof item === 'string') {
            const itemLower = item.toLowerCase();
            return itemLower !== eff.toLowerCase() && itemLower !== clean.toLowerCase() && itemLower !== rawName.toLowerCase();
          }
          return true;
        });
      } else {
        const alreadyInList = list.some(item => typeof item === 'string' && item.toLowerCase() === eff.toLowerCase());
        if (!alreadyInList) {
          list.push(eff);
        }
      }
      setSafeStorage(orderKey, list);
      setSafeStorage(orderKey + '_backup', list);
      setSafeStorage(orderKey + '_permanent', list);
      if (!vpConfigGuard.customOrders) vpConfigGuard.customOrders = {};
      vpConfigGuard.customOrders[type] = list;
    }
  });

  vpAllVehicleParts = null;
  vpLoadAndSortVehicleParts();
  vpSaveState(true);
  vpRenderParts(document.getElementById('vpSearchInput')?.value || '');
  vpRenderTabsNavBar();
};

window.vpApplyQuickTransfer = function() {
  window.vpApplyQuickTransferTarget('carro');
};

// Filtro por categoria de veículo: qualquer veículo que não seja moto carrega todas as peças cadastradas
function vpPartMatchesVehicleType(partObjOrName, currentVehicleType) {
  const raw = typeof partObjOrName === 'string' ? partObjOrName : (partObjOrName?.name || partObjOrName?.rawName || '');
  let vType = currentVehicleType || vpDetectedVehicleType || 'carro';
  if (vType === 'picape' || vType === 'caminhao') vType = 'carro';

  const clean = vpCleanPartDashes(raw);
  const eff = vpGetEffectivePartName(raw);
  const lower = eff.toLowerCase();
  const name = (raw || '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  // 1. QUALQUER VEÍCULO QUE NÃO SEJA MOTO: puxa todas as peças cadastradas (exceto exclusivas de moto)
  if (vType !== 'moto') {
    const isMotoOnly = /\b(GUIDAO|GUIDÃO|BENGALA|BENGALAS|GARFO DIANT|MANETE DE|MANETE|MANETES|RABETA|MONOSHOCK|CAVALETE CENTRAL|CAVALETE LATERAL|ALCA TRAS DO GARUPA|ALÇA TRAS DO GARUPA|PEDALEIRA DIANT|PEDALEIRA TRAS|TAMPA DO MOTOR LATERAL|BOLHA DA MOTO|CARENAGEM DO FAROL)\b/i.test(name);
    if (isMotoOnly) return false;
    return true;
  }

  // 2. MOTOS: filtra peças exclusivas de veículos de 4 rodas / cabine
  if (vType === 'moto') {
    // Permite peças multi-categoria explicitamente liberadas
    if (Array.isArray(vpConfigGuard?.multiCategories?.[lower]) && vpConfigGuard.multiCategories[lower].includes('moto')) return true;
    const isCarOnly = /\b(PORTA DIANT|PORTA TRAS|PORTAS|CAPO DO MOTOR|CAPO|PORTA MALAS|PORTA-MALAS|PARA CHOQUE|PARACHOQUE|ALMA DO PARA|ALMA DO PARA-CHOQUE|GRADE DIANT|GRADE INFERIOR|CACAMBA|CAÇAMBA|PROTETOR DE CACAMBA|SANTO ANTONIO|CAPOTA MARITIMA|QUINTA RODA|TETO SOLAR|FORRO DO TETO|AIRBAG MOTORISTA|AIRBAG PASSAGEIRO|VIDRO PARA BRISA|VIDRO TRAS|VIDRO VIGIA|ESTRIBO LATERAL|CABINE|BANDEJA|PARABARRO|SOLEIRA)\b/i.test(name);
    if (isCarOnly) return false;
    return true;
  }

  return true;
}
window.vpPartMatchesVehicleType = vpPartMatchesVehicleType;

let currentVistoriaIdForParts = null;
let vpOpenObsPartNames = new Set();
let vpActiveCategory = 'PECAS'; // 'PECAS' | 'FAVORITOS'

window.vpSelectCategory = function(categoryKey) {
  vpActiveCategory = (categoryKey === 'FAVORITOS') ? 'FAVORITOS' : 'PECAS';
  vpRenderParts(document.getElementById('vpSearchInput')?.value || '');
};

function vpClassifyPartCategory(item) {
  const zoneId = (item.zoneId || '').toLowerCase();
  const nameUpper = (item.name || item.rawName || '').toUpperCase();

  // 1. ZONA EXPLÍCITA (Garante que se a peça foi salva/designada para a zona, ela fique na aba certa)
  if (zoneId === 'dianteira' || zoneId === 'dianteira_moto' || zoneId === 'cabine_dianteira') {
    return 'DIANTEIRA';
  }
  if (zoneId === 'traseira' || zoneId === 'traseira_moto' || zoneId === 'traseira_cacamba' || zoneId === 'traseira_implemento') {
    return 'TRASEIRA';
  }
  if (zoneId === 'lateral_dir' || zoneId === 'lateral_esq' || zoneId === 'portas_cabine') {
    return 'LATERAIS';
  }

  // 2. DIANTEIRA EXPLÍCITA POR PALAVRA-CHAVE
  const isDiantExplicit = /\b(CAPO|CAPÔ|GRADE|FRONTAL|FAROL|FAROIS|FARÓIS|MILHA|DRL|PARA-LAMA DIANT|PARALAMA DIANT|PARA-BARRO DIANT|PARABARRO DIANT|PAINEL FRONTAL|MINI-FRENTE|MINI FRENTE|RADIADOR|CONDENSADOR|ELETROVENTILADOR|VENTOINHA|QUEBRA-SOL|TAPA-SOL|DEFLETOR|GUIDAO|GUIDÃO|GARFO DIANT|BENGALA|MESA SUPERIOR|MESA INFERIOR|PISCA DIANT|PARA-BRISA|PARABRISA|BUZINA)\b/i.test(nameUpper);
  if (isDiantExplicit) {
    return 'DIANTEIRA';
  }

  // 3. TRASEIRA EXPLÍCITA POR PALAVRA-CHAVE
  const isTrasExplicit = /\b(PORTA-MALAS|PORTA MALAS|TAMPA TRAS|CAÇAMBA|CACAMBA|PARA-CHOQUE TRAS|PARACHOQUE TRAS|ALMA DO PARA-CHOQUE TRAS|ALMA DO PARACHOQUE TRAS|LANTERNA TRAS|LANTERNAS TRAS|LANTERNA TAMPA|REFLETOR TRAS|PAINEL TRAS|ASSOALHO DO PORTA-MALAS|ASSOALHO DA CACAMBA|ASSOALHO DA CAÇAMBA|PROTETOR DE CACAMBA|PROTETOR DE CAÇAMBA|SANTO ANTONIO|SANTO ANTÔNIO|CAPOTA MARITIMA|CAPOTA MARÍTIMA|ESTRIBO TRAS|RABETA|ESCAPAMENTO|PONTEIRA|PROTETOR DO ESCAPAMENTO|BALANCA|BALANÇA|ALCA TRAS|ALÇA TRAS|FAIXAS REFLETIVAS|PORTAS TRAS DO BAU|PORTAS TRAS DO BAÚ|ENGATE DE REBOQUE|VIGIA|VIDRO TRAS|SENSOR DE ESTACIONAMENTO|CÂMERA DE RÉ|CAMERA DE RE|AEROFÓLIO|BRAKE-LIGHT)\b/i.test(nameUpper);
  if (isTrasExplicit) {
    return 'TRASEIRA';
  }

  // 4. LATERAIS
  const isLateralKeyword = /\b(PORTA|PORTAS|RETROVISOR|RETROVISORES|ESPELHO|CAPA DO RETROVISOR|CAIXA DE AR|SOLEIRA|COLUNA A|COLUNA B|COLUNA C|LATERAL TRAS|LATERAL EXTERNA|FRISO DA PORTA|FRISO DE PORTA|MACANETA|MAÇANETA|FECHADURA|LIMITADOR|BORRACHA DA PORTA|PESTANA|ESTRIBO LATERAL|ESTRIBO DE ACESSO|MOLDURA \/ ALARGADOR|ALARGADOR DE PARA-LAMA|SPOILER|SAIA LATERAL|VIDRO DA PORTA|VIDRO PORTA|FORRO DE PORTA|CARENAGEM LATERAL|TAMPA LATERAL)\b/i.test(nameUpper);
  if (isLateralKeyword) {
    return 'LATERAIS';
  }

  // 5. CHECAGENS FINAIS
  if (/\b(DIANT|FRONTAL|DIANTEIR[OA])\b/i.test(nameUpper)) return 'DIANTEIRA';
  if (/\b(TRAS|TRASEIR[OA]|TRASEIRA)\b/i.test(nameUpper)) return 'TRASEIRA';
  if (/\b(LD|LE|LATERAL|LADO)\b/i.test(nameUpper) && !/\b(FAROL|LANTERNA|PARA-LAMA|AMORTECEDOR|MOLA|DISCO|PINÇA)\b/i.test(nameUpper)) return 'LATERAIS';

  // 6. DEMAIS PEÇAS (Teto, Estrutura, Mecânica, Suspensão, Interior, Rodas, etc.)
  return 'DEMAIS';
}

window.openVehiclePartsForVistoriaId = function(id) {
  const item = items.find(entry => entry.id === id);
  if (!item || item.type === 'Complemento') return;

  currentVistoriaIdForParts = id;
  vpViewAllZonesMode = true;
  vpActiveCategory = 'PECAS';
  vpOpenObsPartNames.clear();
  if (typeof vpNewlyAddedPartNames !== 'undefined' && vpNewlyAddedPartNames) {
    vpNewlyAddedPartNames.clear();
  }
  vpLoadState();
  if (typeof window.vpSyncCatalogWithCloud === 'function') {
    window.vpSyncCatalogWithCloud(false);
  }

  const vehicleTitle = item.plate ? item.plate.trim() : '';
  vpCurrentVehicleModelName = vehicleTitle;

  const titleDisplay = document.getElementById('vpVehicleTitle');
  const detectedType = item.vehicleType || (item.type === 'Moto' ? 'moto' : vpDetectVehicleTypeFromText(vehicleTitle));
  window.vpSetVehicleType(detectedType, false, true);
  vpViewAllZonesMode = true;

  if (titleDisplay) {
    titleDisplay.textContent = vehicleTitle || 'Partes do Veículo';
  }

  vpSelectedPartsMap.clear();

  const parseLines = (text, action) => {
    if (!text || typeof text !== 'string') return;
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    lines.forEach(line => {
      let name = vpCleanPartDashes(line);
      let obs = '';
      const match = line.match(/^(.*?)\s*\((.*?)\)$/);
      if (match) {
        name = match[1].trim();
        obs = match[2].trim();
      }
      if (name) {
        vpSelectedPartsMap.set(name, {
          name: name,
          rawName: name,
          zoneId: vpActiveZoneId,
          zoneName: 'Veículo',
          action: action,
          obs: obs
        });
      }
    });
  };

  if (item.type === 'Vistoria Rio log') {
    const avariasStr = (item.details && item.details.avarias) || item.avarias || '';
    parseLines(avariasStr, 'troca');
  } else {
    const trocasStr = (item.details && item.details.trocas) || item.trocas || '';
    const reparosStr = (item.details && item.details.reparos) || item.reparos || '';
    parseLines(trocasStr, 'troca');
    parseLines(reparosStr, 'reparo');
  }

  vpSetupSearch();
  vpUpdateTriggerButton();
  vpRenderTabsNavBar();
  vpRenderParts();
  vpUpdateDockAndSheet();

  const modal = document.getElementById('vehiclePartsModal');
  if (modal) modal.style.display = 'flex';
};
window.openVehiclePartsModalForId = window.openVehiclePartsForVistoriaId;

let vpIsSettingsMode = false;

window.openVehiclePartsModalFromSettings = function() {
  vpIsSettingsMode = true;

  // Fecha modal de configurações
  const settingsModal = document.getElementById('systemSettingsModal');
  if (settingsModal) settingsModal.style.display = 'none';

  currentVistoriaIdForParts = null;
  vpViewAllZonesMode = true;
  vpActiveCategory = 'PECAS';
  vpOpenObsPartNames.clear();
  if (typeof vpNewlyAddedPartNames !== 'undefined' && vpNewlyAddedPartNames) {
    vpNewlyAddedPartNames.clear();
  }
  vpLoadState();
  if (typeof window.vpSyncCatalogWithCloud === 'function') {
    window.vpSyncCatalogWithCloud(false);
  }

  vpCurrentVehicleModelName = 'Catálogo Geral de Peças';

  const titleDisplay = document.getElementById('vpVehicleTitle');
  if (titleDisplay) {
    titleDisplay.textContent = 'Editar Partes do Veículo';
  }

  const badgeDisplay = document.getElementById('vpVehicleBadge');
  if (badgeDisplay) {
    badgeDisplay.textContent = 'Modo Gerenciador Geral';
    badgeDisplay.style.background = '#dcfce7';
    badgeDisplay.style.color = '#166534';
  }

  // Categoria inicial: carro (ou a última selecionada)
  const defaultType = vpDetectedVehicleType || 'carro';
  window.vpSetVehicleType(defaultType, false, true);

  vpSelectedPartsMap.clear();
  vpSetupSearch();
  vpUpdateTriggerButton();
  vpRenderTabsNavBar();
  vpRenderParts();
  vpUpdateDockAndSheet();

  // Oculta botão de fotos no rodapé durante o modo gerenciador
  const dockCamBtn = document.getElementById('vpDockCameraButton');
  if (dockCamBtn) dockCamBtn.style.display = 'none';

  const finishBtns = document.querySelectorAll('button[onclick="vpApplyAndClose()"]');
  finishBtns.forEach(btn => {
    btn.textContent = '✓ Concluir Edição';
  });

  const modal = document.getElementById('vehiclePartsModal');
  if (modal) modal.style.display = 'flex';
};

window.openVehiclePartsModal = function() {
  if (typeof selectedType !== 'undefined' && selectedType === 'Complemento') return;
  vpIsSettingsMode = false;
  currentVistoriaIdForParts = null;
  vpViewAllZonesMode = true;
  vpActiveCategory = 'PECAS';
  vpOpenObsPartNames.clear();
  if (typeof vpNewlyAddedPartNames !== 'undefined' && vpNewlyAddedPartNames) {
    vpNewlyAddedPartNames.clear();
  }
  vpLoadState();
  if (typeof window.vpSyncCatalogWithCloud === 'function') {
    window.vpSyncCatalogWithCloud(false);
  }

  const dockCamBtn = document.getElementById('vpDockCameraButton');
  if (dockCamBtn) dockCamBtn.style.display = 'inline-flex';
  const finishBtns = document.querySelectorAll('button[onclick="vpApplyAndClose()"]');
  finishBtns.forEach(btn => {
    btn.textContent = '✓ Concluir';
  });

  const plateInput = document.getElementById('plateInput');
  const vehicleTitle = plateInput ? plateInput.value.trim() : '';
  vpCurrentVehicleModelName = vehicleTitle;

  const titleDisplay = document.getElementById('vpVehicleTitle');

  // Auto-detecção inteligente de tipo com catálogo completo de marcas e modelos
  const detectedType = (typeof selectedType !== 'undefined' && selectedType === 'Moto') ? 'moto' : vpDetectVehicleTypeFromText(vehicleTitle);

  // Aplica o tipo detectado e atualiza as abas
  window.vpSetVehicleType(detectedType, false, true);
  vpViewAllZonesMode = true;

  if (titleDisplay) {
    titleDisplay.textContent = vehicleTitle || 'Partes do Veículo';
  }

  // Lê os valores atuais dos textareas para sincronizar
  vpSelectedPartsMap.clear();

  const isRioLog = (typeof selectedType !== 'undefined' && selectedType === 'Vistoria Rio log');
  const avariasTextarea = document.querySelector('textarea[name="avarias"]');
  const trocasTextarea = document.querySelector('textarea[name="trocas"]');
  const reparosTextarea = document.querySelector('textarea[name="reparos"]');

  if (isRioLog && avariasTextarea && avariasTextarea.value) {
    const lines = avariasTextarea.value.split('\n');
    lines.forEach(line => {
      const trimmed = line.trim();
      if (!trimmed) return;
      const match = trimmed.match(/^(.*?)\s*\((.*?)\)$/);
      const name = vpCleanPartDashes(match ? match[1].trim() : trimmed);
      const obs = match ? match[2].trim() : '';
      vpSelectedPartsMap.set(name, {
        name: name,
        rawName: name,
        zoneId: vpActiveZoneId,
        zoneName: 'Veículo',
        action: 'troca',
        obs: obs
      });
    });
  } else {
    if (trocasTextarea && trocasTextarea.value) {
      const lines = trocasTextarea.value.split('\n');
      lines.forEach(line => {
        const trimmed = line.trim();
        if (!trimmed) return;
        const match = trimmed.match(/^(.*?)\s*\((.*?)\)$/);
        const name = vpCleanPartDashes(match ? match[1].trim() : trimmed);
        const obs = match ? match[2].trim() : '';
        vpSelectedPartsMap.set(name, {
          name: name,
          rawName: name,
          zoneId: vpActiveZoneId,
          zoneName: 'Veículo',
          action: 'troca',
          obs: obs
        });
      });
    }

    if (reparosTextarea && reparosTextarea.value) {
      const lines = reparosTextarea.value.split('\n');
      lines.forEach(line => {
        const trimmed = line.trim();
        if (!trimmed) return;
        const match = trimmed.match(/^(.*?)\s*\((.*?)\)$/);
        const name = vpCleanPartDashes(match ? match[1].trim() : trimmed);
        const obs = match ? match[2].trim() : '';
        vpSelectedPartsMap.set(name, {
          name: name,
          rawName: name,
          zoneId: vpActiveZoneId,
          zoneName: 'Veículo',
          action: 'reparo',
          obs: obs
        });
      });
    }
  }

  vpSetupSearch();
  vpUpdateTriggerButton();
  vpRenderTabsNavBar();
  vpRenderParts();
  vpUpdateDockAndSheet();

  const modal = document.getElementById('vehiclePartsModal');
  if (modal) modal.style.display = 'flex';
};

let vpIsRessalvaMode = false;
window.openVehiclePartsForRessalvas = function() {
  vpIsSettingsMode = false;
  vpIsRessalvaMode = true;
  currentVistoriaIdForParts = null;
  vpViewAllZonesMode = true;
  vpActiveCategory = 'PECAS';
  vpOpenObsPartNames.clear();
  if (typeof vpNewlyAddedPartNames !== 'undefined' && vpNewlyAddedPartNames) {
    vpNewlyAddedPartNames.clear();
  }
  vpLoadState();
  if (typeof window.vpSyncCatalogWithCloud === 'function') {
    window.vpSyncCatalogWithCloud(false);
  }

  const dockCamBtn = document.getElementById('vpDockCameraButton');
  if (dockCamBtn) dockCamBtn.style.display = 'none';

  const finishBtns = document.querySelectorAll('button[onclick="vpApplyAndClose()"]');
  finishBtns.forEach(btn => {
    btn.textContent = '✓ Concluir Ressalvas';
  });

  const plateInput = document.getElementById('plateInput');
  const vehicleTitle = plateInput ? plateInput.value.trim() : '';
  vpCurrentVehicleModelName = vehicleTitle;

  const titleDisplay = document.getElementById('vpVehicleTitle');
  if (titleDisplay) {
    titleDisplay.textContent = vehicleTitle ? `${vehicleTitle} • Peças de Ressalva` : 'Selecionar Peças de Ressalva';
  }

  const badgeDisplay = document.getElementById('vpVehicleBadge');
  if (badgeDisplay) {
    badgeDisplay.textContent = '⚠️ Modo Ressalvas';
    badgeDisplay.style.background = '#fff7ed';
    badgeDisplay.style.color = '#c2410c';
  }

  const dockStandard = document.getElementById('vpDockStandardCounts');
  const dockRessalva = document.getElementById('vpDockRessalvaIndicator');
  if (dockStandard) dockStandard.style.display = 'none';
  if (dockRessalva) dockRessalva.style.display = 'inline-flex';

  const detectedType = (typeof selectedType !== 'undefined' && selectedType === 'Moto') ? 'moto' : vpDetectVehicleTypeFromText(vehicleTitle);
  window.vpSetVehicleType(detectedType, false, true);
  vpViewAllZonesMode = true;

  // Carrega as peças de ressalva que já constam no input_pecas_ressalva
  vpSelectedPartsMap.clear();
  const inputEl = document.getElementById('input_pecas_ressalva');
  if (inputEl && inputEl.value) {
    const lines = inputEl.value.split('\n');
    lines.forEach(l => {
      const name = vpCleanPartDashes(l);
      if (name) {
        vpSelectedPartsMap.set(name, {
          name: name,
          rawName: name,
          zoneId: 'geral',
          zoneName: 'Ressalva',
          action: 'ressalva',
          obs: ''
        });
      }
    });
  }

  vpSetupSearch();
  vpUpdateTriggerButton();
  vpRenderTabsNavBar();
  vpRenderParts();
  vpUpdateDockAndSheet();

  const modal = document.getElementById('vehiclePartsModal');
  if (modal) modal.style.display = 'flex';
};

window.vpTogglePartRessalva = function(partName) {
  if (!partName) return;
  const clean = vpCleanPartDashes(partName);
  const eff = vpGetEffectivePartName(clean);
  const targetName = eff || clean;

  if (vpSelectedPartsMap.has(targetName)) {
    vpSelectedPartsMap.delete(targetName);
  } else {
    vpSelectedPartsMap.set(targetName, {
      name: targetName,
      rawName: clean,
      zoneId: 'geral',
      zoneName: 'Ressalva',
      action: 'ressalva',
      obs: ''
    });
  }

  const listEl = document.getElementById('vpPartsScrollContainer');
  const savedScroll = listEl ? listEl.scrollTop : 0;
  vpRenderParts(document.getElementById('vpSearchInput')?.value || '');
  if (listEl) listEl.scrollTop = savedScroll;
  vpUpdateDockAndSheet();
};

window.vpSaveSelectedParts = function() {
  if (typeof vpSelectedPartsMap === 'undefined' || !vpSelectedPartsMap) return false;

  const trocasList = [];
  const reparosList = [];
  const allPartsList = [];

  for (const part of vpSelectedPartsMap.values()) {
    const formatted = part.obs ? `${part.name} (${part.obs})` : part.name;
    allPartsList.push(formatted);
    if (part.action === 'troca') {
      trocasList.push(formatted);
      if (typeof vpIncrementPartUsage === 'function') vpIncrementPartUsage(part.name);
    } else if (part.action === 'reparo') {
      reparosList.push(formatted);
      if (typeof vpIncrementPartUsage === 'function') vpIncrementPartUsage(part.name);
    }

    // Garante que a peça selecionada nesta vistoria seja imediatamente salva no catálogo customizado permanente
    const cleanName = vpCleanPartDashes(part.name);
    if (cleanName && cleanName.length >= 2) {
      const lower = cleanName.toLowerCase();
      const exists = (vpCustomPartsList || []).some(p => (p.name || '').toLowerCase() === lower);
      if (!exists) {
        if (Array.isArray(vpDeletedPartsList)) {
          vpDeletedPartsList = vpDeletedPartsList.filter(d => (d || '').toLowerCase() !== lower);
        }
        if (Array.isArray(vpCustomPartsList)) {
          vpCustomPartsList.push({ name: cleanName, zoneId: part.zoneId || 'geral', vehicleType: 'all' });
        }
      }
    }
  }

  if (vpSelectedPartsMap.size > 0 && typeof vpSaveState === 'function') {
    vpSaveState(true);
  }

  if (currentVistoriaIdForParts && typeof items !== 'undefined' && Array.isArray(items)) {
    const item = items.find(entry => entry.id === currentVistoriaIdForParts);
    if (item) {
      if (!item.details) item.details = {};
      const isRioLogItem = (item.type === 'Vistoria Rio log');
      if (isRioLogItem) {
        item.details.avarias = allPartsList.join('\n');
      } else {
        item.details.trocas = trocasList.join('\n');
        item.details.reparos = reparosList.join('\n');
      }
      item.updatedAt = new Date().toLocaleString('pt-BR');
      item.updatedAtTime = Date.now();
      try {
        if (typeof saveItems === 'function') saveItems();
        if (typeof render === 'function') render();
        if (typeof updateLocalAndServerData === 'function') {
          updateLocalAndServerData();
        }
      } catch (err) {
        console.warn('Erro ao atualizar dados da vistoria:', err);
      }
    }
  }

  // Só atualiza os textareas do formulário aberto na tela se NÃO for edição direta de um card já salvo (currentVistoriaIdForParts)
  if (!currentVistoriaIdForParts) {
    const trocasTextarea = document.querySelector('textarea[name="trocas"]');
    const reparosTextarea = document.querySelector('textarea[name="reparos"]');
    const avariasTextarea = document.querySelector('textarea[name="avarias"]');
    const isRioLog = (typeof selectedType !== 'undefined' && selectedType === 'Vistoria Rio log') || Boolean(avariasTextarea && !trocasTextarea);

    if (isRioLog) {
      if (avariasTextarea) {
        avariasTextarea.value = allPartsList.join('\n');
        try { avariasTextarea.dispatchEvent(new Event('input', { bubbles: true })); } catch(e) {}
        try { avariasTextarea.dispatchEvent(new Event('change', { bubbles: true })); } catch(e) {}
      }
    } else {
      if (trocasTextarea) {
        trocasTextarea.value = trocasList.join('\n');
        try { trocasTextarea.dispatchEvent(new Event('input', { bubbles: true })); } catch(e) {}
        try { trocasTextarea.dispatchEvent(new Event('change', { bubbles: true })); } catch(e) {}
      }

      if (reparosTextarea) {
        reparosTextarea.value = reparosList.join('\n');
        try { reparosTextarea.dispatchEvent(new Event('input', { bubbles: true })); } catch(e) {}
        try { reparosTextarea.dispatchEvent(new Event('change', { bubbles: true })); } catch(e) {}
      }

      if (avariasTextarea && !trocasTextarea && !reparosTextarea) {
        avariasTextarea.value = allPartsList.join('\n');
        try { avariasTextarea.dispatchEvent(new Event('input', { bubbles: true })); } catch(e) {}
        try { avariasTextarea.dispatchEvent(new Event('change', { bubbles: true })); } catch(e) {}
      }
    }
  }

  return true;
};

window.closeVehiclePartsModal = function(skipSave = false) {
  if (typeof vpIsRessalvaMode !== 'undefined' && vpIsRessalvaMode) {
    if (!skipSave) {
      const ressalvasList = [];
      for (const part of vpSelectedPartsMap.values()) {
        if (part.action === 'ressalva') ressalvasList.push(part.name);
      }
      const inputEl = document.getElementById('input_pecas_ressalva');
      if (inputEl) inputEl.value = ressalvasList.join('\n');
      if (typeof renderPecasRessalvaBadges === 'function') {
        renderPecasRessalvaBadges(ressalvasList.join('\n'));
      }
    }
    vpIsRessalvaMode = false;
    const modal = document.getElementById('vehiclePartsModal');
    if (modal) modal.style.display = 'none';
    if (typeof window.vpCloseReviewSheet === 'function') {
      window.vpCloseReviewSheet();
    }
    const finishBtns = document.querySelectorAll('button[onclick="vpApplyAndClose()"]');
    finishBtns.forEach(btn => { btn.textContent = '✓ Concluir'; });
    const badgeDisplay = document.getElementById('vpVehicleBadge');
    if (badgeDisplay) {
      badgeDisplay.style.background = '#eff6ff';
      badgeDisplay.style.color = '#2563eb';
    }
    const dockCamBtn = document.getElementById('vpDockCameraButton');
    if (dockCamBtn) dockCamBtn.style.display = 'inline-flex';
    const dockStandard = document.getElementById('vpDockStandardCounts');
    const dockRessalva = document.getElementById('vpDockRessalvaIndicator');
    if (dockStandard) dockStandard.style.display = 'flex';
    if (dockRessalva) dockRessalva.style.display = 'none';
    return;
  }

  if (vpIsSettingsMode) {
    vpSaveState(true);
    vpIsSettingsMode = false;
    const modal = document.getElementById('vehiclePartsModal');
    if (modal) modal.style.display = 'none';
    if (typeof window.vpCloseReviewSheet === 'function') {
      window.vpCloseReviewSheet();
    }
    if (typeof vpNewlyAddedPartNames !== 'undefined' && vpNewlyAddedPartNames) {
      vpNewlyAddedPartNames.clear();
    }
    const dockCamBtn = document.getElementById('vpDockCameraButton');
    if (dockCamBtn) dockCamBtn.style.display = 'inline-flex';
    const finishBtns = document.querySelectorAll('button[onclick="vpApplyAndClose()"]');
    finishBtns.forEach(btn => {
      btn.textContent = '✓ Concluir';
    });
    const badgeDisplay = document.getElementById('vpVehicleBadge');
    if (badgeDisplay) {
      badgeDisplay.style.background = '#eff6ff';
      badgeDisplay.style.color = '#2563eb';
    }
    if (typeof showToastNotification === 'function') {
      showToastNotification('Catálogo de peças salvo com sucesso!', 2500);
    }
    return;
  }

  if (!skipSave && typeof vpSelectedPartsMap !== 'undefined' && vpSelectedPartsMap.size > 0) {
    window.vpSaveSelectedParts();
    if (typeof showToastNotification === 'function') {
      showToastNotification('Peças listadas salvas com sucesso!', 3000);
    }
  }
  if (currentVistoriaIdForParts) {
    if (typeof vpSelectedPartsMap !== 'undefined' && vpSelectedPartsMap) {
      vpSelectedPartsMap.clear();
    }
    currentVistoriaIdForParts = null;
  }
  const modal = document.getElementById('vehiclePartsModal');
  if (modal) modal.style.display = 'none';
  if (typeof window.vpCloseReviewSheet === 'function') {
    window.vpCloseReviewSheet();
  }
  // Limpa o status de "Nova" ao fechar a aba de peças
  if (typeof vpNewlyAddedPartNames !== 'undefined' && vpNewlyAddedPartNames) {
    vpNewlyAddedPartNames.clear();
  }
  const dockCamBtn = document.getElementById('vpDockCameraButton');
  if (dockCamBtn) dockCamBtn.style.display = 'inline-flex';
  const finishBtns = document.querySelectorAll('button[onclick="vpApplyAndClose()"]');
  finishBtns.forEach(btn => {
    btn.textContent = '✓ Concluir';
  });
};

window.vpOpenPhotosFromDock = function() {
  let vehicleName = '';
  const plateInput = document.getElementById('plateInput');
  if (plateInput && plateInput.value && plateInput.value.trim()) {
    vehicleName = plateInput.value.trim();
  }
  if (!vehicleName) {
    const superInput = document.getElementById('supervisaoVehicleInput');
    if (superInput && superInput.value && superInput.value.trim()) {
      vehicleName = superInput.value.trim();
    }
  }
  if (!vehicleName && currentVistoriaIdForParts && Array.isArray(window.vistorias)) {
    const vist = window.vistorias.find(v => v.id === currentVistoriaIdForParts);
    if (vist && vist.placa) vehicleName = vist.placa.trim();
    else if (vist && vist.veiculo) vehicleName = vist.veiculo.trim();
  }
  if (!vehicleName && typeof vpCurrentVehicleModelName === 'string' && vpCurrentVehicleModelName.trim()) {
    vehicleName = vpCurrentVehicleModelName.trim();
  }
  const targetId = currentVistoriaIdForParts || (typeof editingId !== 'undefined' ? editingId : null) || (typeof editingSupervisaoId !== 'undefined' ? editingSupervisaoId : null) || 'active_vehicle_parts';
  if (!vehicleName) {
    vehicleName = 'Veículo';
  }
  if (typeof openPhotoManagerForVehicle === 'function') {
    openPhotoManagerForVehicle(targetId, vehicleName);
  } else if (typeof openPhotoManagerForId === 'function') {
    openPhotoManagerForId(targetId);
  }
};

window.vpApplyAndClose = function() {
  if (typeof vpIsRessalvaMode !== 'undefined' && vpIsRessalvaMode) {
    const ressalvasList = [];
    for (const part of vpSelectedPartsMap.values()) {
      if (part.action === 'ressalva') {
        ressalvasList.push(part.name);
      }
    }
    const inputEl = document.getElementById('input_pecas_ressalva');
    if (inputEl) {
      inputEl.value = ressalvasList.join('\n');
    }
    if (typeof renderPecasRessalvaBadges === 'function') {
      renderPecasRessalvaBadges(ressalvasList.join('\n'));
    }
    window.closeVehiclePartsModal(true);
    if (typeof showToastNotification === 'function') {
      showToastNotification(`Peças de ressalva salvas (${ressalvasList.length} itens)`, 2500);
    }
    return;
  }

  if (vpIsSettingsMode) {
    vpSaveState(true);
    showCenteredSuccessModal('Alterações no catálogo salvas com sucesso!', 2000, () => {
      window.closeVehiclePartsModal(true);
      window.vpCloseReviewSheet();
    });
    return;
  }

  window.vpSaveSelectedParts();

  // Exibe a tela com a mensagem no centro da tela por 3 segundos e só depois volta para a tela de vistoria
  showCenteredSuccessModal('Partes do veículo salvas na vistoria!', 3000, () => {
    window.closeVehiclePartsModal(true);
    window.vpCloseReviewSheet();
  });
};

function vpUpdateTriggerButton() {
  const triggerIcon = document.getElementById('vpTriggerIcon');
  const triggerTitle = document.getElementById('vpTriggerTitle');
  const triggerBadge = document.getElementById('vpTriggerCountBadge');

  if (triggerIcon) triggerIcon.textContent = (vpActiveCategory === 'FAVORITOS') ? '⭐' : '🚗';
  if (triggerTitle) triggerTitle.textContent = (vpActiveCategory === 'FAVORITOS') ? 'Favoritas' : 'Peças do Veículo';
  if (triggerBadge) {
    triggerBadge.style.display = vpSelectedPartsMap.size > 0 ? 'inline-block' : 'none';
    triggerBadge.textContent = vpSelectedPartsMap.size;
  }
}

function vpGetZoneSelectedCount(zoneId) {
  let c = 0;
  for (const part of vpSelectedPartsMap.values()) {
    if (part.zoneId === zoneId) c++;
  }
  return c;
}

window.vpOpenZonesGridModal = function() {
  const modal = document.getElementById('vpZonesGridModal');
  const grid = document.getElementById('vpZonesGridContent');
  const btnAll = document.getElementById('vpViewAllBtnText');

  if (btnAll) {
    btnAll.textContent = '👁️ Ver Todas as Peças do Catálogo';
  }

  if (grid) {
    grid.innerHTML = `
      <button type="button" class="vp-zone-card ${vpActiveCategory === 'FAVORITOS' ? 'active' : ''}" onclick="vpSelectCategory('FAVORITOS'); vpCloseZonesGridModal();">
        <span class="vp-zone-icon">⭐</span>
        <div class="vp-zone-info">
          <strong>Favoritos</strong>
          <span>Peças mais usadas marcadas</span>
        </div>
      </button>
      <button type="button" class="vp-zone-card ${vpActiveCategory === 'DIANTEIRA' ? 'active' : ''}" onclick="vpSelectCategory('DIANTEIRA'); vpCloseZonesGridModal();">
        <span class="vp-zone-icon">🚗</span>
        <div class="vp-zone-info">
          <strong>Dianteira</strong>
          <span>Todas da frente (LD/LE)</span>
        </div>
      </button>
      <button type="button" class="vp-zone-card ${vpActiveCategory === 'TRASEIRA' ? 'active' : ''}" onclick="vpSelectCategory('TRASEIRA'); vpCloseZonesGridModal();">
        <span class="vp-zone-icon">🚘</span>
        <div class="vp-zone-info">
          <strong>Traseira</strong>
          <span>Todas de trás (LD/LE)</span>
        </div>
      </button>
      <button type="button" class="vp-zone-card ${vpActiveCategory === 'LATERAIS' ? 'active' : ''}" onclick="vpSelectCategory('LATERAIS'); vpCloseZonesGridModal();">
        <span class="vp-zone-icon">↔️</span>
        <div class="vp-zone-info">
          <strong>Laterais</strong>
          <span>Portas, espelhos, saias</span>
        </div>
      </button>
      <button type="button" class="vp-zone-card ${vpActiveCategory === 'DEMAIS' ? 'active' : ''}" onclick="vpSelectCategory('DEMAIS'); vpCloseZonesGridModal();">
        <span class="vp-zone-icon">⚙️</span>
        <div class="vp-zone-info">
          <strong>Demais Peças</strong>
          <span>Teto, mecânica, interior</span>
        </div>
      </button>
    `;
  }

  if (modal) modal.style.display = 'flex';
};

window.vpCloseZonesGridModal = function() {
  const modal = document.getElementById('vpZonesGridModal');
  if (modal) modal.style.display = 'none';
};

window.vpHandleZonesOverlayClick = function(e) {
  if (e.target.id === 'vpZonesGridModal') {
    window.vpCloseZonesGridModal();
  }
};

window.vpSelectZone = function(zoneId) {
  window.vpCloseZonesGridModal();
  vpUpdateTriggerButton();
  vpRenderParts();
};

window.vpToggleViewAllZones = function() {
  vpActiveCategory = 'TODAS';
  window.vpCloseZonesGridModal();
  vpUpdateTriggerButton();
  vpRenderParts();
};

const VP_DEFAULT_POPULAR_KEYWORDS = [
  'farol', 'para choque', 'parachoque', 'para-choque', 'para lama', 'paralama', 'para-lama', 'capô', 'capo',
  'porta dianteira', 'porta traseira', 'porta', 'retrovisor', 'lanterna', 'para-brisa',
  'para brisa', 'parabrisa', 'para-brisa', 'grade', 'tampa traseira', 'tampa do porta', 'painel frontal', 'alma do para',
  'radiador', 'amortecedor', 'balança', 'bandeja', 'bieleta', 'terminal', 'caixa de roda',
  'para barro', 'parabarro', 'para-barro', 'espelho', 'vidro'
];

function vpGetFavoriteParts() {
  try {
    const raw = localStorage.getItem('vp_favorite_parts');
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    const cleanedArr = (Array.isArray(arr) ? arr : []).map(p => vpCleanPartDashes(p));
    return new Set(cleanedArr);
  } catch(e) {
    return new Set();
  }
}

function vpSaveFavoriteParts(favSet) {
  try {
    localStorage.setItem('vp_favorite_parts', JSON.stringify(Array.from(favSet)));
  } catch(e) {}
}

function vpIsPartFavorite(partName) {
  if (!partName) return false;
  return vpGetFavoriteParts().has(partName);
}

function vpToggleFavoritePart(partName) {
  if (!partName) return;
  const favs = vpGetFavoriteParts();
  const wasFav = favs.has(partName);
  if (wasFav) {
    favs.delete(partName);
  } else {
    favs.add(partName);
  }
  vpSaveFavoriteParts(favs);
  vpRenderParts(document.getElementById('vpSearchInput')?.value || '');
}
window.vpToggleFavoritePart = vpToggleFavoritePart;

function vpGetPartUsageScore(partName, rawName = '') {
  let score = 0;
  const lower = ((partName || '') + ' ' + (rawName || '')).toLowerCase();
  
  // 0. Peças favoritadas recebem prioridade máxima
  if (vpIsPartFavorite(partName)) {
    score += 500;
  }

  // 1. Pontuação base por relevância/frequência de uso em vistorias automotivas
  for (let i = 0; i < VP_DEFAULT_POPULAR_KEYWORDS.length; i++) {
    if (lower.includes(VP_DEFAULT_POPULAR_KEYWORDS[i])) {
      score += (VP_DEFAULT_POPULAR_KEYWORDS.length - i) * 10;
      break;
    }
  }

  // 2. Pontuação adicional por histórico de uso real salvo no dispositivo
  try {
    const stats = JSON.parse(localStorage.getItem('vp_parts_usage_stats') || '{}');
    if (stats[partName]) {
      score += stats[partName] * 25;
    }
  } catch(e) {}

  return score;
}

function vpPrecomputeUsageScores(partsList) {
  const scoreMap = new Map();
  let stats = {};
  try {
    stats = JSON.parse(localStorage.getItem('vp_parts_usage_stats') || '{}');
  } catch(e) {}

  const partCounts = new Map();
  if (typeof items !== 'undefined' && Array.isArray(items)) {
    items.forEach(it => {
      const text = ((it.trocas || '') + ' ' + (it.reparos || '') + ' ' + 
                    ((it.details && it.details.trocas) || '') + ' ' + 
                    ((it.details && it.details.reparos) || '') + ' ' + 
                    (it.avarias || '')).toLowerCase();
      if (text) {
        partsList.forEach(p => {
          const n = (p.name || '').toLowerCase();
          if (n && text.includes(n)) {
            partCounts.set(p.name, (partCounts.get(p.name) || 0) + 2);
          }
        });
      }
    });
  }

  partsList.forEach(p => {
    const nLower = (p.name || '').toLowerCase();
    let score = (vpUsageStats[nLower] || 0);
    score += (stats[p.name] || 0) * 25;
    score += (partCounts.get(p.name) || 0);

    const combined = ((p.name || '') + ' ' + (p.rawName || '')).toLowerCase();
    if (typeof VP_DEFAULT_POPULAR_KEYWORDS !== 'undefined' && Array.isArray(VP_DEFAULT_POPULAR_KEYWORDS)) {
      for (let i = 0; i < VP_DEFAULT_POPULAR_KEYWORDS.length; i++) {
        if (combined.includes(VP_DEFAULT_POPULAR_KEYWORDS[i])) {
          score += (VP_DEFAULT_POPULAR_KEYWORDS.length - i) * 10;
          break;
        }
      }
    }
    scoreMap.set(p.name, score);
  });

  return scoreMap;
}

function vpLoadAndSortVehicleParts() {
  let allParts = [];
  const seenNames = new Set();

  if (Array.isArray(vpActiveZones)) {
    vpActiveZones.forEach(z => {
      if (Array.isArray(z.parts)) {
        z.parts.forEach(rawP => {
          const effective = vpGetEffectivePartName(rawP);
          const effLower = (effective || '').toLowerCase();
          if (effective && !vpIsPartDeleted(rawP, effective) && !seenNames.has(effLower)) {
            if (vpPartMatchesVehicleType(effective, vpDetectedVehicleType)) {
              seenNames.add(effLower);
              allParts.push({
                rawName: rawP,
                name: effective,
                zoneId: z.id || 'geral',
                zoneName: 'Peças do veículo',
                icon: z.icon || '🚗'
              });
            }
          }
        });
      }
    });
  }

  if (Array.isArray(vpCustomPartsList)) {
    vpCustomPartsList.forEach(p => {
      if (p && p.name) {
        const effective = vpGetEffectivePartName(p.name);
        const effLower = (effective || '').toLowerCase();
        if (effective && !vpIsPartDeleted(p.name, effective) && !seenNames.has(effLower)) {
          const isCompatible = (vpDetectedVehicleType === 'moto') 
            ? (p.vehicleType === 'moto' || vpPartMatchesVehicleType(p, 'moto')) 
            : vpPartMatchesVehicleType(p, 'carro');
          if (isCompatible) {
            seenNames.add(effLower);
            allParts.push({
              rawName: p.name,
              name: effective,
              zoneId: p.zoneId || 'geral',
              zoneName: 'Peças do veículo',
              icon: '✨'
            });
          }
        }
      }
    });
  }

  const scoreMap = vpPrecomputeUsageScores(allParts);

  const vType = (vpDetectedVehicleType === 'moto') ? 'moto' : 'carro';
  const orderKey = 'vp_custom_order_' + vType;
  let savedOrder = vpConfigGuard?.customOrders?.[vType] || getSafeStorage(orderKey) || getSafeStorage(orderKey + '_backup') || getSafeStorage(orderKey + '_permanent') || [];
  if (typeof savedOrder === 'string') {
    try {
      savedOrder = JSON.parse(savedOrder);
    } catch(e) {
      savedOrder = [];
    }
  }

  if (Array.isArray(savedOrder) && savedOrder.length > 0) {
    const orderMap = new Map();
    const orderMapCompact = new Map();
    savedOrder.forEach((name, idx) => {
      if (!name) return;
      const lower = String(name).toLowerCase().trim();
      orderMap.set(lower, idx);
      const clean = (typeof vpCleanPartDashes === 'function' ? vpCleanPartDashes(name) : name).toLowerCase().trim();
      orderMap.set(clean, idx);
      const eff = (typeof vpGetEffectivePartName === 'function' ? vpGetEffectivePartName(name) : name).toLowerCase().trim();
      orderMap.set(eff, idx);
      orderMapCompact.set(clean.replace(/[\s\-_]/g, ''), idx);
    });

    const getOrderIdx = (name) => {
      if (!name) return 999999;
      const lower = String(name).toLowerCase().trim();
      if (orderMap.has(lower)) return orderMap.get(lower);
      const clean = (typeof vpCleanPartDashes === 'function' ? vpCleanPartDashes(name) : name).toLowerCase().trim();
      if (orderMap.has(clean)) return orderMap.get(clean);
      const eff = (typeof vpGetEffectivePartName === 'function' ? vpGetEffectivePartName(name) : name).toLowerCase().trim();
      if (orderMap.has(eff)) return orderMap.get(eff);
      const compact = clean.replace(/[\s\-_]/g, '');
      if (orderMapCompact.has(compact)) return orderMapCompact.get(compact);
      return 999999;
    };

    allParts.sort((a, b) => {
      const idxA = getOrderIdx(a.name);
      const idxB = getOrderIdx(b.name);
      if (idxA !== idxB) return idxA - idxB;

      const scoreA = scoreMap.get(a.name) || 0;
      const scoreB = scoreMap.get(b.name) || 0;
      if (scoreB !== scoreA) return scoreB - scoreA;

      return (a.name || '').localeCompare(b.name || '', 'pt-BR');
    });
  } else {
    allParts.sort((a, b) => {
      const scoreA = scoreMap.get(a.name) || 0;
      const scoreB = scoreMap.get(b.name) || 0;
      if (scoreB !== scoreA) return scoreB - scoreA;
      return (a.name || '').localeCompare(b.name || '', 'pt-BR');
    });

    // Se NÃO havia ordem customizada salva ainda, grava a inicial
    const finalOrderedNames = allParts.map(p => p.name);
    if (finalOrderedNames.length > 0) {
      try { localStorage.setItem(orderKey, JSON.stringify(finalOrderedNames)); } catch(e) {}
      setSafeStorage(orderKey, finalOrderedNames);
      setSafeStorage(orderKey + '_backup', finalOrderedNames);
      setSafeStorage(orderKey + '_permanent', finalOrderedNames);
      if (!vpConfigGuard.customOrders) vpConfigGuard.customOrders = {};
      vpConfigGuard.customOrders[vType] = finalOrderedNames;
    }
  }

  vpAllVehicleParts = allParts;
  vpAllVehiclePartsType = vpDetectedVehicleType || 'carro';
  if (typeof vpInvalidateSearchCandidatesCache === 'function') {
    vpInvalidateSearchCandidatesCache();
  }
  return allParts;
}

// Suporte a Drag & Drop no Desktop
let vpDraggedIndex = null;

let vpDraggedPartName = null;

window.vpHandleDragStart = function(e, partName) {
  vpDraggedPartName = partName;
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', partName);
  const card = e.currentTarget;
  if (card) card.classList.add('is-dragging');
};

window.vpHandleDragOver = function(e, partName) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
};

window.vpHandleDragEnter = function(e, partName) {
  e.preventDefault();
  const card = e.currentTarget;
  if (card && partName !== vpDraggedPartName) {
    card.classList.add('drag-over');
  }
};

window.vpHandleDragLeave = function(e) {
  const card = e.currentTarget;
  if (card) card.classList.remove('drag-over');
};

window.vpHandleDrop = function(e, targetPartName) {
  e.preventDefault();
  e.stopPropagation();
  const card = e.currentTarget;
  if (card) card.classList.remove('drag-over');
  if (!vpDraggedPartName || vpDraggedPartName === targetPartName) return;

  vpMovePartByName(vpDraggedPartName, targetPartName);
  vpDraggedPartName = null;
};

window.vpHandleDragEnd = function(e) {
  vpDraggedPartName = null;
  document.querySelectorAll('.vp-part-card').forEach(c => {
    c.classList.remove('is-dragging', 'drag-over');
  });
};

// Suporte a Touch Drag no Celular / Mobile
let vpTouchDraggedPartName = null;
let vpTouchTargetPartName = null;
let vpTouchMoved = false;

window.vpHandleTouchStart = function(e, partName) {
  vpTouchDraggedPartName = partName;
  vpTouchTargetPartName = partName;
  vpTouchMoved = false;
  const card = e.currentTarget.closest('.vp-part-card');
  if (card) {
    card.classList.add('is-dragging');
  }
};

window.vpHandleTouchMove = function(e) {
  if (!vpTouchDraggedPartName) return;
  vpTouchMoved = true;
  const touch = e.touches[0];
  const targetEl = document.elementFromPoint(touch.clientX, touch.clientY);
  const targetCard = targetEl ? targetEl.closest('.vp-part-card') : null;

  document.querySelectorAll('.vp-part-card').forEach(c => c.classList.remove('drag-over'));

  if (targetCard && targetCard.dataset.partName) {
    const name = targetCard.dataset.partName;
    if (name !== vpTouchDraggedPartName) {
      vpTouchTargetPartName = name;
      targetCard.classList.add('drag-over');
    }
  }
};

window.vpHandleTouchEnd = function(e) {
  document.querySelectorAll('.vp-part-card').forEach(c => {
    c.classList.remove('is-dragging', 'drag-over');
  });

  const didMove = vpTouchMoved;
  if (vpTouchDraggedPartName && vpTouchTargetPartName && didMove && vpTouchDraggedPartName !== vpTouchTargetPartName) {
    vpMovePartByName(vpTouchDraggedPartName, vpTouchTargetPartName);
  }
  vpTouchDraggedPartName = null;
  vpTouchTargetPartName = null;
  vpTouchMoved = false;

  if (didMove && e && e.cancelable) {
    e.preventDefault();
  }
};

function vpMovePartByName(fromName, toName) {
  if (!Array.isArray(vpAllVehicleParts)) return;
  const fromIndex = vpAllVehicleParts.findIndex(p => (p.name || '').toLowerCase() === (fromName || '').toLowerCase());
  const toIndex = vpAllVehicleParts.findIndex(p => (p.name || '').toLowerCase() === (toName || '').toLowerCase());
  if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) return;

  const [moved] = vpAllVehicleParts.splice(fromIndex, 1);
  vpAllVehicleParts.splice(toIndex, 0, moved);

  const vType = vpDetectedVehicleType || 'carro';
  const orderKey = 'vp_custom_order_' + vType;
  const currentNames = vpAllVehicleParts.map(p => p.name);
  try {
    localStorage.setItem(orderKey, JSON.stringify(currentNames));
  } catch(e) {}
  setSafeStorage(orderKey, currentNames);
  setSafeStorage(orderKey + '_backup', currentNames);
  setSafeStorage(orderKey + '_permanent', currentNames);
  if (!vpConfigGuard.customOrders) vpConfigGuard.customOrders = {};
  vpConfigGuard.customOrders[vType] = currentNames;
  vpSaveState(true);

  vpRenderParts(document.getElementById('vpSearchInput')?.value || '');
}

window.vpOpenReorderPositionModal = function(partName) {
  if (vpTouchMoved) return;
  if (!partName) return;

  const modal = document.getElementById('vpReorderPositionModal');
  const partNameInput = document.getElementById('vpReorderPartName');
  const partTitle = document.getElementById('vpReorderPartTitle');
  const currentInfo = document.getElementById('vpReorderCurrentInfo');
  const posInput = document.getElementById('vpReorderPositionInput');
  const lastBtn = document.getElementById('vpReorderLastBtn');

  // Se estiver dentro de uma sub-aba personalizada, reordena dentro da aba
  if (vpActiveCustomTabId && Array.isArray(vpCustomTabs)) {
    const activeTab = vpCustomTabs.find(t => t.id === vpActiveCustomTabId);
    if (activeTab && Array.isArray(activeTab.parts)) {
      const currentIdx = activeTab.parts.findIndex(p => {
        const pName = typeof p === 'string' ? p : (p?.name || p?.rawName || '');
        return (pName || '').toLowerCase().trim() === (partName || '').toLowerCase().trim();
      });
      if (currentIdx === -1) return;

      const currentPos = currentIdx + 1;
      const totalParts = activeTab.parts.length;

      if (partNameInput) partNameInput.value = partName;
      if (partTitle) partTitle.textContent = partName;
      if (currentInfo) currentInfo.textContent = `Posição na aba "${activeTab.name}": #${currentPos} de ${totalParts} peças`;
      if (posInput) {
        posInput.max = totalParts;
        posInput.value = currentPos;
        setTimeout(() => {
          posInput.focus();
          posInput.select();
        }, 100);
      }
      if (lastBtn) lastBtn.textContent = `${totalParts}º (Último)`;
      if (modal) modal.style.display = 'flex';
      return;
    }
  }

  // Catálogo Geral
  if (!Array.isArray(vpAllVehicleParts)) return;
  const currentIdx = vpAllVehicleParts.findIndex(p => (p.name || '').toLowerCase() === (partName || '').toLowerCase());
  if (currentIdx === -1) return;

  const currentPos = currentIdx + 1;
  const totalParts = vpAllVehicleParts.length;

  if (partNameInput) partNameInput.value = partName;
  if (partTitle) partTitle.textContent = partName;
  if (currentInfo) currentInfo.textContent = `Posição atual no catálogo: #${currentPos} de ${totalParts} peças`;
  if (posInput) {
    posInput.max = totalParts;
    posInput.value = currentPos;
    setTimeout(() => {
      posInput.focus();
      posInput.select();
    }, 100);
  }
  if (lastBtn) lastBtn.textContent = `${totalParts}º (Último)`;
  if (modal) modal.style.display = 'flex';
};

window.vpCloseReorderPositionModal = function() {
  const modal = document.getElementById('vpReorderPositionModal');
  if (modal) modal.style.display = 'none';
};

window.vpSetReorderQuickPosition = function(val) {
  const posInput = document.getElementById('vpReorderPositionInput');
  if (!posInput) return;

  let totalParts = 0;
  if (vpActiveCustomTabId && Array.isArray(vpCustomTabs)) {
    const activeTab = vpCustomTabs.find(t => t.id === vpActiveCustomTabId);
    if (activeTab && Array.isArray(activeTab.parts)) {
      totalParts = activeTab.parts.length;
    }
  } else if (Array.isArray(vpAllVehicleParts)) {
    totalParts = vpAllVehicleParts.length;
  }

  if (totalParts === 0) return;

  if (val === 'last') {
    posInput.value = totalParts;
  } else {
    posInput.value = Math.min(Math.max(1, parseInt(val, 10)), totalParts);
  }
};

window.vpSaveReorderPosition = function(e) {
  if (e) e.preventDefault();
  const partName = document.getElementById('vpReorderPartName')?.value;
  const posInput = document.getElementById('vpReorderPositionInput');
  if (!partName || !posInput) return;

  let newPos = parseInt(posInput.value, 10);
  if (isNaN(newPos) || newPos < 1) newPos = 1;

  // 1. Se estiver dentro de uma sub-aba personalizada, reordena a posição numérica dentro da aba!
  if (vpActiveCustomTabId && Array.isArray(vpCustomTabs)) {
    const activeTab = vpCustomTabs.find(t => t.id === vpActiveCustomTabId);
    if (activeTab && Array.isArray(activeTab.parts)) {
      if (newPos > activeTab.parts.length) newPos = activeTab.parts.length;
      const currentIdx = activeTab.parts.findIndex(p => {
        const pName = typeof p === 'string' ? p : (p?.name || p?.rawName || '');
        return (pName || '').toLowerCase().trim() === (partName || '').toLowerCase().trim();
      });
      if (currentIdx !== -1) {
        const targetIdx = newPos - 1;
        if (currentIdx !== targetIdx) {
          const [moved] = activeTab.parts.splice(currentIdx, 1);
          activeTab.parts.splice(targetIdx, 0, moved);
          if (typeof window.vpSaveCustomTabs === 'function') window.vpSaveCustomTabs();
          vpSaveState(true);
        }
      }
      vpCloseReorderPositionModal();
      vpRenderParts(document.getElementById('vpSearchInput')?.value || '');
      return;
    }
  }

  // 2. Modo Catálogo Geral
  if (!Array.isArray(vpAllVehicleParts)) return;
  if (newPos > vpAllVehicleParts.length) newPos = vpAllVehicleParts.length;

  const currentIdx = vpAllVehicleParts.findIndex(p => (p.name || '').toLowerCase() === (partName || '').toLowerCase());
  if (currentIdx === -1) return;

  const targetIdx = newPos - 1;
  if (currentIdx !== targetIdx) {
    const [moved] = vpAllVehicleParts.splice(currentIdx, 1);
    vpAllVehicleParts.splice(targetIdx, 0, moved);

    const vType = (vpDetectedVehicleType === 'moto') ? 'moto' : 'carro';
    const orderKey = 'vp_custom_order_' + vType;
    const currentNames = vpAllVehicleParts.map(p => p.name);
    try {
      localStorage.setItem(orderKey, JSON.stringify(currentNames));
    } catch(err) {}
    setSafeStorage(orderKey, currentNames);
    setSafeStorage(orderKey + '_backup', currentNames);
    setSafeStorage(orderKey + '_permanent', currentNames);
    if (!vpConfigGuard.customOrders) vpConfigGuard.customOrders = {};
    vpConfigGuard.customOrders[vType] = currentNames;
    vpSaveState(true);
  }

  vpCloseReorderPositionModal();
  vpRenderParts(document.getElementById('vpSearchInput')?.value || '');
  if (typeof window.vpOnModalSearchInput === 'function' && document.getElementById('vpSearchModal')?.style.display !== 'none') {
    window.vpOnModalSearchInput(document.getElementById('vpModalSearchInput')?.value || '');
  }
};

function vpFindCardEl(name) {
  if (!name) return null;
  const cards = document.querySelectorAll('.vp-part-card');
  const target = String(name).trim().toLowerCase();
  for (let i = 0; i < cards.length; i++) {
    const cardName = cards[i].dataset.partName;
    if (cardName === name || (cardName && cardName.trim().toLowerCase() === target)) {
      return cards[i];
    }
  }
  return null;
}

// --- GERENCIAMENTO DE ABAS PERSONALIZADAS DE PEÇAS ---
function vpGetPartsForVehicleType(targetType) {
  const vType = targetType || 'carro';
  let zones = VP_BASE_ZONES_CAR;
  let defaultIcon = '🚗';
  if (vType === 'moto') {
    zones = VP_BASE_ZONES_MOTO;
    defaultIcon = '🏍️';
  } else if (vType === 'picape') {
    zones = VP_BASE_ZONES_PICAPE;
    defaultIcon = '🛻';
  } else if (vType === 'caminhao') {
    zones = VP_BASE_ZONES_CAMINHAO;
    defaultIcon = '🚛';
  }

  const allParts = [];
  const seenNames = new Set();

  if (Array.isArray(zones)) {
    zones.forEach(z => {
      if (Array.isArray(z.parts)) {
        z.parts.forEach(rawP => {
          const effective = vpGetEffectivePartName(rawP);
          const effLower = (effective || '').toLowerCase();
          if (effective && !vpIsPartDeleted(rawP, effective) && !seenNames.has(effLower)) {
            if (vpPartMatchesVehicleType(effective, vType)) {
              seenNames.add(effLower);
              allParts.push({
                rawName: rawP,
                name: effective,
                zoneId: z.id || 'geral',
                zoneName: z.name || 'Peças',
                icon: z.icon || defaultIcon
              });
            }
          }
        });
      }
    });
  }

  if (Array.isArray(vpCustomPartsList)) {
    vpCustomPartsList.forEach(p => {
      if (p && p.name) {
        const effective = vpGetEffectivePartName(p.name);
        const effLower = (effective || '').toLowerCase();
        if (effective && !vpIsPartDeleted(p.name, effective) && !seenNames.has(effLower)) {
          if (vpPartMatchesVehicleType(effective, vType)) {
            seenNames.add(effLower);
            allParts.push({
              rawName: p.name,
              name: effective,
              zoneId: p.zoneId || 'geral',
              zoneName: 'Peças personalizadas',
              icon: '✨'
            });
          }
        }
      }
    });
  }

  allParts.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  return allParts;
}
window.vpGetPartsForVehicleType = vpGetPartsForVehicleType;

function vpRenderTabsNavBar() {
  const container = document.getElementById('vpTabsNavBar');
  if (!container) return;

  const vTypeLabels = {
    moto: { title: 'Peças da moto', icon: '🏍️' },
    carro: { title: 'Peças do veículo', icon: '🚗' }
  };
  const mainTypeInfo = vTypeLabels[vpDetectedVehicleType] || vTypeLabels.carro;
  const isMainActive = (vpActiveCustomTabId === null);

  let html = `
    <button 
      type="button" 
      class="vp-custom-nav-tab ${isMainActive ? 'active' : ''}" 
      onclick="vpSelectCustomTab(null)"
      title="Catálogo principal de peças"
    >
      <span>${mainTypeInfo.icon}</span>
      <span>${mainTypeInfo.title}</span>
    </button>
  `;

  if (Array.isArray(vpCustomTabs) && vpCustomTabs.length > 0) {
    const currentVType = vpDetectedVehicleType || 'carro';
    vpCustomTabs.forEach(tab => {
      // Mapeia tipos legados ('picape', 'caminhao') para 'carro' (Veículos)
      let tabType = tab.vehicleType || 'carro';
      if (tabType === 'picape' || tabType === 'caminhao') tabType = 'carro';
      const nameLower = (tab.name || '').toLowerCase();
      if (nameLower.includes('scooter') || nameLower.includes('moto')) tabType = 'moto';

      // Deixa aparecendo a aba personalizada se for do tipo atual, 'all' ou compatível
      if (tabType !== 'all' && tabType !== currentVType) {
        return;
      }

      const isActive = (vpActiveCustomTabId === tab.id);
      const partsCount = Array.isArray(tab.parts) ? tab.parts.length : 0;
      html += `
        <button 
          type="button" 
          class="vp-custom-nav-tab is-custom ${isActive ? 'active' : ''}" 
          onclick="vpSelectCustomTab('${tab.id}')"
          title="Aba: ${vpEscapeHtml(tab.name)} (${partsCount} peças)"
        >
          <span>${tab.icon || '📁'}</span>
          <span>${vpEscapeHtml(tab.name)}</span>
          <span style="font-size: 0.65rem; padding: 1px 5px; border-radius: 999px; background: ${isActive ? '#ffffff' : '#f1f5f9'}; color: ${isActive ? '#0284c7' : '#64748b'}; font-weight: 800; margin-left: 2px;">
            ${partsCount}
          </span>
        </button>
      `;
    });
  }

  container.innerHTML = html;
}
window.vpRenderTabsNavBar = vpRenderTabsNavBar;

window.vpSelectCustomTab = function(tabId) {
  vpActiveCustomTabId = tabId;
  vpRenderTabsNavBar();
  const searchInput = document.getElementById('vpSearchInput');
  const query = searchInput ? searchInput.value : '';
  vpRenderParts(query);
};

let vpModalCustomTabVehicleType = 'carro';

window.vpSetCustomTabVehicleType = function(type) {
  const vType = type || 'carro';
  vpModalCustomTabVehicleType = vType;

  const hiddenInput = document.getElementById('vpCustomTabVehicleTypeInput');
  if (hiddenInput) hiddenInput.value = vType;

  ['carro', 'moto'].forEach(t => {
    const btn = document.getElementById(`vpCustomTabTypeBtn_${t}`);
    if (btn) {
      if (t === vType) {
        btn.classList.add('active');
        btn.style.background = '#2563eb';
        btn.style.color = '#ffffff';
        btn.style.boxShadow = '0 1px 4px rgba(37, 99, 235, 0.3)';
      } else {
        btn.classList.remove('active');
        btn.style.background = 'transparent';
        btn.style.color = '#64748b';
        btn.style.boxShadow = 'none';
      }
    }
  });

  // Atualiza automaticamente o ícone sugerido da aba se for um ícone padrão
  const iconInput = document.getElementById('vpCustomTabIconInput');
  const currentIcon = iconInput ? iconInput.value : '';
  const vehicleIcons = { carro: '🚗', moto: '🏍️', picape: '🛻', caminhao: '🚛' };
  if (!currentIcon || currentIcon === '📁' || Object.values(vehicleIcons).includes(currentIcon)) {
    if (vehicleIcons[vType]) {
      vpSelectTabIcon(vehicleIcons[vType]);
    }
  }

  // Atualiza instantaneamente a listagem de pesquisa com o catálogo do tipo de veículo selecionado
  const searchInput = document.getElementById('vpCustomTabPartSearch');
  if (searchInput && searchInput.value) {
    vpOnSearchCustomTabPartInput(searchInput.value);
  }
};

window.vpOpenCreateCustomTabModal = function(editTabId = null) {
  const modal = document.getElementById('vpCreateCustomTabModal');
  if (!modal) return;

  const titleEl = document.getElementById('vpCustomTabModalTitle');
  const editIdInput = document.getElementById('vpCustomTabEditId');
  const nameInput = document.getElementById('vpCustomTabNameInput');
  const searchInput = document.getElementById('vpCustomTabPartSearch');
  const suggestionsEl = document.getElementById('vpCustomTabSearchSuggestions');
  const clearBtn = document.getElementById('vpCustomTabClearSearchBtn');

  if (searchInput) searchInput.value = '';
  if (clearBtn) clearBtn.style.display = 'none';
  if (suggestionsEl) {
    suggestionsEl.style.display = 'none';
    suggestionsEl.innerHTML = '';
  }
  vpTempSelectedPartsInModal.clear();

  if (editTabId) {
    const tab = vpCustomTabs.find(t => t.id === editTabId);
    if (tab) {
      if (titleEl) titleEl.innerHTML = `<span>✏️</span> Editar Aba: ${vpEscapeHtml(tab.name)}`;
      if (editIdInput) editIdInput.value = tab.id;
      if (nameInput) nameInput.value = tab.name;
      const tType = tab.vehicleType || vpDetectedVehicleType || 'carro';
      vpSetCustomTabVehicleType(tType);
      vpSelectTabIcon(tab.icon || '📁');
      (tab.parts || []).forEach(p => {
        const eff = vpGetEffectivePartName(p);
        if (eff) vpTempSelectedPartsInModal.add(eff);
      });
    }
  } else {
    if (titleEl) titleEl.innerHTML = `<span>📁</span> Criar Aba Personalizada`;
    if (editIdInput) editIdInput.value = '';
    if (nameInput) nameInput.value = '';
    const initialType = vpDetectedVehicleType || 'carro';
    vpSetCustomTabVehicleType(initialType);
    const vehicleIcons = { carro: '🚗', moto: '🏍️', picape: '🛻', caminhao: '🚛' };
    vpSelectTabIcon(vehicleIcons[initialType] || '📁');
  }

  vpRenderCustomTabChips();
  modal.style.display = 'flex';
  if (nameInput) setTimeout(() => nameInput.focus(), 80);
};
window.vpOpenEditCustomTabModal = window.vpOpenCreateCustomTabModal;

window.vpCloseCreateCustomTabModal = function() {
  const modal = document.getElementById('vpCreateCustomTabModal');
  if (modal) modal.style.display = 'none';
  const clearBtn = document.getElementById('vpCustomTabClearSearchBtn');
  if (clearBtn) clearBtn.style.display = 'none';
  const suggestionsEl = document.getElementById('vpCustomTabSearchSuggestions');
  if (suggestionsEl) {
    suggestionsEl.style.display = 'none';
    suggestionsEl.innerHTML = '';
  }
  vpTempSelectedPartsInModal.clear();
};

window.vpSelectTabIcon = function(icon) {
  const iconInput = document.getElementById('vpCustomTabIconInput');
  if (iconInput) iconInput.value = icon;
  const container = document.getElementById('vpCustomTabIconsContainer');
  if (container) {
    const btns = container.querySelectorAll('.vp-tab-icon-btn');
    btns.forEach(btn => {
      if (btn.textContent.trim() === icon) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  }
};

window.vpOnSearchCustomTabPartInput = function(query) {
  const suggestionsEl = document.getElementById('vpCustomTabSearchSuggestions');
  const clearBtn = document.getElementById('vpCustomTabClearSearchBtn');
  if (!suggestionsEl) return;

  const q = (query || '').trim();
  if (clearBtn) {
    clearBtn.style.display = q ? 'block' : 'none';
  }

  if (!q) {
    suggestionsEl.style.display = 'none';
    suggestionsEl.innerHTML = '';
    return;
  }

  const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const qNorm = norm(q);

  // Obtém o catálogo de peças correspondente ao tipo de veículo selecionado no modal
  const activeCatalog = vpGetPartsForVehicleType(vpModalCustomTabVehicleType || vpDetectedVehicleType || 'carro');

  // Busca em todo o catálogo correspondente
  const matches = (activeCatalog || []).filter(p => {
    return window.vpPartMatchesQuery(p.name, p.rawName, q);
  });

  if (matches.length === 0) {
    suggestionsEl.innerHTML = `
      <div style="padding: 12px; font-size: 0.80rem; color: #64748b; text-align: center;">
        Nenhuma peça encontrada no catálogo para "${vpEscapeHtml(q)}".<br/>
        <span style="font-size: 0.72rem; color: #2563eb;">Verifique o tipo de veículo selecionado acima ou tente outro termo.</span>
      </div>
    `;
    suggestionsEl.style.display = 'block';
    return;
  }

  // Mantém a ordem original das peças encontradas para que a lista não salte sob o clique
  const displayMatches = matches.slice(0, 35);

  let html = '';
  displayMatches.forEach(p => {
    const eff = vpGetEffectivePartName(p.name);
    const isAdded = vpTempSelectedPartsInModal.has(eff) || vpTempSelectedPartsInModal.has(p.name);

    if (isAdded) {
      html += `
        <div 
          onmousedown="event.preventDefault();" 
          onpointerdown="event.preventDefault();"
          style="padding: 7px 12px; font-size: 0.82rem; font-weight: 700; color: #166534; background: #f0fdf4; border-bottom: 1px solid #e2e8f0; display: flex; align-items: center; justify-content: space-between;"
        >
          <span style="display: flex; align-items: center; gap: 6px;">
            <span style="color: #16a34a; font-size: 0.9rem;">✓</span>
            <span>${vpEscapeHtml(p.name)}</span>
          </span>
          <button 
            type="button" 
            onmousedown="event.preventDefault();" 
            onpointerdown="event.preventDefault();"
            onclick="event.stopPropagation(); vpRemoveChipPart('${vpEscapeHtml(eff)}')" 
            style="font-size: 0.70rem; color: #16a34a; font-weight: 800; background: #dcfce7; padding: 2px 8px; border-radius: 4px; border: 1px solid #86efac; cursor: pointer;"
            title="Clique para remover da aba"
          >
            ✓ Adicionada
          </button>
        </div>
      `;
    } else {
      html += `
        <div 
          onmousedown="event.preventDefault();" 
          onpointerdown="event.preventDefault();"
          onclick="vpSelectSuggestionPart('${vpEscapeHtml(p.name)}')" 
          style="padding: 7px 12px; font-size: 0.82rem; font-weight: 700; color: #1e293b; cursor: pointer; border-bottom: 1px solid #f1f5f9; display: flex; align-items: center; justify-content: space-between; transition: background 0.15s ease;"
          onmouseover="this.style.background='#eff6ff'" 
          onmouseout="this.style.background='#ffffff'"
        >
          <span>${vpEscapeHtml(p.name)}</span>
          <button 
            type="button" 
            onmousedown="event.preventDefault();" 
            onpointerdown="event.preventDefault();"
            onclick="event.stopPropagation(); vpSelectSuggestionPart('${vpEscapeHtml(p.name)}')" 
            style="font-size: 0.72rem; color: #2563eb; font-weight: 800; background: #eff6ff; padding: 3px 8px; border-radius: 5px; border: 1px solid #bfdbfe; cursor: pointer;"
          >
            + Adicionar
          </button>
        </div>
      `;
    }
  });

  suggestionsEl.innerHTML = html;
  suggestionsEl.style.display = 'block';
};

window.vpClearCustomTabSearch = function() {
  const searchInput = document.getElementById('vpCustomTabPartSearch');
  if (searchInput) {
    searchInput.value = '';
    searchInput.focus();
  }
  const clearBtn = document.getElementById('vpCustomTabClearSearchBtn');
  if (clearBtn) clearBtn.style.display = 'none';
  const suggestionsEl = document.getElementById('vpCustomTabSearchSuggestions');
  if (suggestionsEl) {
    suggestionsEl.style.display = 'none';
    suggestionsEl.innerHTML = '';
  }
};

window.vpOnSearchCustomTabPartKeydown = function(event) {
  if (event.key === 'Enter') {
    event.preventDefault();
    vpAddPartFromSearchInput();
  }
};

window.vpSelectSuggestionPart = function(partName) {
  if (!partName) return;
  const eff = vpGetEffectivePartName(partName);
  if (eff) {
    vpTempSelectedPartsInModal.add(eff);
    vpRenderCustomTabChips();
  }

  // Mantém a pesquisa aberta e garante que o campo mantenha o foco para o teclado do celular permanecer aberto
  const searchInput = document.getElementById('vpCustomTabPartSearch');
  if (searchInput) {
    try { searchInput.focus({ preventScroll: true }); } catch (e) { searchInput.focus(); }
    if (searchInput.value) {
      vpOnSearchCustomTabPartInput(searchInput.value);
    }
  }
};

window.vpAddPartFromSearchInput = function() {
  const searchInput = document.getElementById('vpCustomTabPartSearch');
  const rawVal = searchInput ? searchInput.value.trim() : '';
  if (!rawVal) return;

  const eff = vpGetEffectivePartName(rawVal);
  if (eff) {
    vpTempSelectedPartsInModal.add(eff);
    vpRenderCustomTabChips();
  }

  // Mantém a pesquisa ativa e garante foco para o teclado não fechar
  if (searchInput) {
    try { searchInput.focus({ preventScroll: true }); } catch (e) { searchInput.focus(); }
    if (searchInput.value) {
      vpOnSearchCustomTabPartInput(searchInput.value);
    }
  }
};

window.vpRemoveChipPart = function(partName) {
  vpTempSelectedPartsInModal.delete(partName);
  vpRenderCustomTabChips();

  // Atualiza as sugestões da pesquisa ativa caso a peça removida faça parte dela mantendo foco
  const searchInput = document.getElementById('vpCustomTabPartSearch');
  if (searchInput) {
    try { searchInput.focus({ preventScroll: true }); } catch (e) { searchInput.focus(); }
    if (searchInput.value) {
      vpOnSearchCustomTabPartInput(searchInput.value);
    }
  }
};

function vpRenderCustomTabChips() {
  const container = document.getElementById('vpCustomTabChipsContainer');
  const badge = document.getElementById('vpCustomTabSelectedCount');
  const count = vpTempSelectedPartsInModal.size;

  if (badge) {
    badge.textContent = `${count} na aba`;
  }

  if (!container) return;

  if (count === 0) {
    container.innerHTML = `
      <span id="vpCustomTabEmptyNotice" style="font-size: 0.75rem; color: #94a3b8; font-style: italic; width: 100%; text-align: center; padding: 8px 0;">
        Nenhuma peça adicionada ainda. Pesquise abaixo e adicione.
      </span>
    `;
    return;
  }

  let html = '';
  vpTempSelectedPartsInModal.forEach(name => {
    html += `
      <div class="vp-custom-tab-chip" style="display: inline-flex; align-items: center; gap: 6px; padding: 4px 9px; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 6px; font-size: 0.76rem; font-weight: 700; color: #1e40af;">
        <span>${vpEscapeHtml(name)}</span>
        <button 
          type="button" 
          onmousedown="event.preventDefault();" 
          onpointerdown="event.preventDefault();"
          onclick="vpRemoveChipPart('${vpEscapeHtml(name)}')" 
          style="background: none; border: none; font-size: 0.85rem; color: #64748b; cursor: pointer; padding: 0 2px; line-height: 1; font-weight: 800;"
          title="Remover"
          onmouseover="this.style.color='#ef4444'" 
          onmouseout="this.style.color='#64748b'"
        >
          ✕
        </button>
      </div>
    `;
  });

  container.innerHTML = html;
  container.scrollTop = container.scrollHeight;
}

window.vpSaveCustomTab = function(event) {
  if (event) event.preventDefault();

  const nameInput = document.getElementById('vpCustomTabNameInput');
  const name = nameInput ? nameInput.value.trim() : '';
  if (!name) {
    alert('Por favor, informe o nome da aba personalizada.');
    if (nameInput) nameInput.focus();
    return;
  }

  const iconInput = document.getElementById('vpCustomTabIconInput');
  const icon = (iconInput && iconInput.value) ? iconInput.value.trim() : '📁';
  const editIdInput = document.getElementById('vpCustomTabEditId');
  const editId = editIdInput ? editIdInput.value.trim() : '';
  const vehicleTypeInput = document.getElementById('vpCustomTabVehicleTypeInput');
  const vehicleType = vehicleTypeInput ? vehicleTypeInput.value.trim() : (vpModalCustomTabVehicleType || vpDetectedVehicleType || 'carro');

  const parts = Array.from(vpTempSelectedPartsInModal);

  if (editId) {
    const existing = vpCustomTabs.find(t => t.id === editId);
    if (existing) {
      existing.name = name;
      existing.icon = icon;
      existing.parts = parts;
      existing.vehicleType = vehicleType;
    }
    vpActiveCustomTabId = editId;
  } else {
    const newId = 'tab_' + Date.now();
    vpCustomTabs.push({
      id: newId,
      name: name,
      icon: icon,
      parts: parts,
      vehicleType: vehicleType
    });

    // Se a aba foi criada para um tipo de veículo diferente do atualmente exibido,
    // troca a tela para o tipo escolhido para a nova aba ficar visível imediatamente!
    if (vehicleType && vehicleType !== vpDetectedVehicleType && typeof window.vpSetVehicleType === 'function') {
      window.vpSetVehicleType(vehicleType, false, true);
    }
    vpActiveCustomTabId = newId;
  }

  vpSaveState(true);
  vpCloseCreateCustomTabModal();
  vpRenderTabsNavBar();
  vpRenderParts();

  if (typeof showToastNotification === 'function') {
    showToastNotification(`Aba "${name}" salva com ${parts.length} peças!`, 3000);
  }
};

window.vpDeleteCustomTab = function(tabId) {
  const tab = vpCustomTabs.find(t => t.id === tabId);
  const tabName = tab ? tab.name : 'esta aba';

  if (!confirm(`Deseja realmente excluir a aba "${tabName}"?\n(As peças continuarão existindo no catálogo principal)`)) {
    return;
  }

  vpCustomTabs = vpCustomTabs.filter(t => t.id !== tabId);
  if (vpActiveCustomTabId === tabId) {
    vpActiveCustomTabId = null;
  }

  vpSaveState(true);
  vpRenderTabsNavBar();
  vpRenderParts();

  if (typeof showToastNotification === 'function') {
    showToastNotification(`Aba "${tabName}" excluída.`, 2500);
  }
};

// --- COPIAR PEÇAS ENTRE SUB-ABAS PERSONALIZADAS ---
let vpCurrentCopyPartsList = [];

window.vpOpenCopyPartsModal = function(targetCustomTabId = null) {
  const modal = document.getElementById('vpCopyPartsModal');
  if (!modal) return;

  const targetSelect = document.getElementById('vpCopyTargetTabSelect');
  const sourceSelect = document.getElementById('vpCopySourceTabSelect');
  const filterInput = document.getElementById('vpCopyPartsFilterInput');
  if (filterInput) filterInput.value = '';

  // 1. Preenche as Abas de Destino (para onde copiar)
  if (targetSelect) {
    if (Array.isArray(vpCustomTabs) && vpCustomTabs.length > 0) {
      targetSelect.innerHTML = vpCustomTabs.map(t => {
        const selectedAttr = (t.id === targetCustomTabId) ? 'selected' : '';
        return `<option value="${t.id}" ${selectedAttr}>${t.icon || '📁'} ${vpEscapeHtml(t.name)} (${(t.parts || []).length} peças)</option>`;
      }).join('');
    } else {
      alert('Nenhuma aba personalizada encontrada. Crie uma aba tocando em "+ Nova Aba" primeiro.');
      return;
    }
  }

  // 2. Preenche as Abas de Origem (de onde copiar)
  if (sourceSelect) {
    let sourceOptions = `
      <optgroup label="Categorias Principais (Catálogo Geral)">
        <option value="cat_carro">🚗 Veículos (Catálogo Geral)</option>
        <option value="cat_moto">🏍️ Motos (Catálogo Geral)</option>
      </optgroup>
    `;

    if (Array.isArray(vpCustomTabs) && vpCustomTabs.length > 0) {
      sourceOptions += `
        <optgroup label="Outras Abas Personalizadas">
          ${vpCustomTabs.map(t => `<option value="tab_${t.id}">${t.icon || '📁'} ${vpEscapeHtml(t.name)} (${(t.parts || []).length} peças)</option>`).join('')}
        </optgroup>
      `;
    }
    sourceSelect.innerHTML = sourceOptions;

    // Seleciona por padrão a categoria ativa atual
    const currentVType = vpDetectedVehicleType || 'carro';
    sourceSelect.value = 'cat_' + currentVType;
  }

  // 3. Atualiza a lista de peças da origem
  window.vpOnCopySourceTabChange();

  modal.style.display = 'flex';
};

window.vpOnCopySourceTabChange = function() {
  const sourceSelect = document.getElementById('vpCopySourceTabSelect');
  const targetSelect = document.getElementById('vpCopyTargetTabSelect');
  const listContainer = document.getElementById('vpCopyPartsListContainer');
  if (!sourceSelect || !listContainer) return;

  const srcVal = sourceSelect.value || '';
  const targetId = targetSelect ? targetSelect.value : null;
  const targetTab = Array.isArray(vpCustomTabs) ? vpCustomTabs.find(t => t.id === targetId) : null;
  const targetPartsSet = new Set((targetTab?.parts || []).map(p => {
    const raw = typeof p === 'string' ? p : (p?.name || p?.rawName || '');
    return ((typeof vpGetEffectivePartName === 'function' ? vpGetEffectivePartName(raw) : '') || raw).toLowerCase();
  }));

  let rawList = [];
  if (srcVal.startsWith('cat_')) {
    const vType = srcVal.replace('cat_', '');
    const catalog = vpGetPartsForVehicleType(vType);
    rawList = (catalog || []).map(p => {
      const pName = typeof p === 'string' ? p : (p?.name || p?.rawName || '');
      const eff = (typeof vpGetEffectivePartName === 'function' ? vpGetEffectivePartName(pName) : '') || pName;
      return {
        name: eff || pName,
        rawName: p?.rawName || pName
      };
    });
  } else if (srcVal.startsWith('tab_')) {
    const tabId = srcVal.replace('tab_', '');
    const sTab = Array.isArray(vpCustomTabs) ? vpCustomTabs.find(t => t.id === tabId) : null;
    rawList = (sTab?.parts || []).map(rawP => {
      const pName = typeof rawP === 'string' ? rawP : (rawP?.name || rawP?.rawName || '');
      const eff = (typeof vpGetEffectivePartName === 'function' ? vpGetEffectivePartName(pName) : '') || pName;
      return {
        name: eff || pName,
        rawName: pName
      };
    });
  }

  // Desduplica
  const uniqueMap = new Map();
  rawList.forEach(item => {
    if (item) {
      const disp = (item.name || item.rawName || '').trim();
      if (!disp) return;
      const lower = disp.toLowerCase();
      if (!uniqueMap.has(lower) && !vpIsPartDeleted(item.rawName || disp, disp)) {
        uniqueMap.set(lower, {
          name: disp,
          rawName: item.rawName || disp,
          alreadyInTarget: targetPartsSet.has(lower)
        });
      }
    }
  });

  vpCurrentCopyPartsList = Array.from(uniqueMap.values());
  window.vpFilterCopyPartsList(document.getElementById('vpCopyPartsFilterInput')?.value || '');
};

window.vpNormalizeSearch = function(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-_\/.]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

window.vpPartMatchesQuery = function(partName, rawPartName, query) {
  if (!query) return true;
  const qNorm = window.vpNormalizeSearch(query);
  if (!qNorm) return true;

  const nNorm = window.vpNormalizeSearch(partName);
  const rNorm = window.vpNormalizeSearch(rawPartName);

  // Match compacto (sem espaços)
  const qCompact = qNorm.replace(/\s+/g, '');
  const nCompact = nNorm.replace(/\s+/g, '');
  const rCompact = rNorm.replace(/\s+/g, '');

  if (qCompact && (nCompact.includes(qCompact) || rCompact.includes(qCompact))) {
    return true;
  }

  // Match por todas as palavras/tokens (ex: 'farol le', 'parachoque tras')
  const qTokens = qNorm.split(' ').filter(Boolean);
  if (qTokens.length > 0 && qTokens.every(tok => nNorm.includes(tok) || rNorm.includes(tok))) {
    return true;
  }

  return false;
};

window.vpToggleCopyPartCheck = function(cardEl, event) {
  if (event && event.target && event.target.tagName === 'INPUT') return;
  const chk = cardEl.querySelector('.vp-copy-part-check');
  if (chk && !chk.disabled) {
    chk.checked = !chk.checked;
  }
};

window.vpFilterCopyPartsList = function(filterQuery = '') {
  const listContainer = document.getElementById('vpCopyPartsListContainer');
  const countLabel = document.getElementById('vpCopyPartsCountLabel');
  if (!listContainer) return;

  const q = (filterQuery || '').trim();
  const filtered = !q ? vpCurrentCopyPartsList : vpCurrentCopyPartsList.filter(item => {
    return window.vpPartMatchesQuery(item.name, item.rawName, q);
  });

  if (countLabel) {
    countLabel.textContent = `Peças encontradas (${filtered.length}):`;
  }

  if (filtered.length === 0) {
    listContainer.innerHTML = '<div style="padding: 14px; text-align: center; color: #64748b; font-size: 0.8rem;">Nenhuma peça disponível para copiar com esse filtro.</div>';
    return;
  }

  listContainer.innerHTML = filtered.map(item => {
    const displayName = (item.name || item.rawName || '').trim();
    const isAlready = Boolean(item.alreadyInTarget);
    return `
      <div 
        class="vp-copy-part-card ${isAlready ? 'is-already' : ''}" 
        onclick="vpToggleCopyPartCheck(this, event)"
        style="display: flex !important; flex-direction: row !important; align-items: center !important; justify-content: flex-start !important; gap: 12px !important; width: 100% !important; box-sizing: border-box !important; padding: 10px 14px !important; background: ${isAlready ? '#f1f5f9' : '#ffffff'} !important; border-radius: 8px !important; border: 1.5px solid ${isAlready ? '#e2e8f0' : '#cbd5e1'} !important; cursor: ${isAlready ? 'default' : 'pointer'} !important; user-select: none !important; margin-bottom: 6px !important;"
      >
        <input 
          type="checkbox" 
          class="vp-copy-part-check" 
          value="${vpEscapeHtml(displayName)}" 
          ${isAlready ? 'disabled' : ''} 
          onclick="event.stopPropagation()"
          style="width: 20px !important; min-width: 20px !important; max-width: 20px !important; height: 20px !important; min-height: 20px !important; max-height: 20px !important; margin: 0 !important; padding: 0 !important; accent-color: #2563eb !important; flex-shrink: 0 !important; cursor: pointer !important; display: block !important;" 
        />
        <span 
          class="vp-copy-part-name" 
          style="flex: 1 1 auto !important; min-width: 0 !important; font-size: 0.90rem !important; font-weight: 700 !important; color: ${isAlready ? '#94a3b8' : '#0f172a'} !important; text-align: left !important; line-height: 1.3 !important; display: block !important; word-break: break-word !important; white-space: normal !important; margin: 0 !important; padding: 0 !important;"
        >${vpEscapeHtml(displayName)}</span>
        ${isAlready ? '<span class="vp-copy-part-badge" style="font-size: 0.70rem !important; font-weight: 700 !important; color: #64748b !important; background: #e2e8f0 !important; padding: 2px 8px !important; border-radius: 4px !important; flex-shrink: 0 !important; margin-left: auto !important; white-space: nowrap !important;">Já na aba</span>' : ''}
      </div>
    `;
  }).join('');
};

window.vpCloseCopyPartsModal = function() {
  const modal = document.getElementById('vpCopyPartsModal');
  if (modal) modal.style.display = 'none';
};

window.vpCopySelectAll = function(select) {
  const checks = document.querySelectorAll('.vp-copy-part-check:not(:disabled)');
  checks.forEach(c => c.checked = Boolean(select));
};

window.vpConfirmCopyParts = function() {
  const targetId = document.getElementById('vpCopyTargetTabSelect')?.value;
  if (!targetId) {
    alert('Selecione uma aba de destino válida.');
    return;
  }
  const targetTab = Array.isArray(vpCustomTabs) ? vpCustomTabs.find(t => t.id === targetId) : null;
  if (!targetTab) {
    alert('Aba de destino não encontrada.');
    return;
  }

  const checkedEls = document.querySelectorAll('.vp-copy-part-check:checked:not(:disabled)');
  if (checkedEls.length === 0) {
    alert('Selecione pelo menos uma peça para copiar.');
    return;
  }

  if (!Array.isArray(targetTab.parts)) targetTab.parts = [];
  const targetPartsSet = new Set(targetTab.parts.map(p => (vpGetEffectivePartName(p) || '').toLowerCase()));
  let copiedCount = 0;

  checkedEls.forEach(el => {
    const partName = el.value.trim();
    if (partName && !targetPartsSet.has(partName.toLowerCase())) {
      targetTab.parts.push(partName);
      targetPartsSet.add(partName.toLowerCase());
      copiedCount++;
    }
  });

  if (typeof vpSaveCustomTabs === 'function') vpSaveCustomTabs();
  vpSaveState(true);
  window.vpCloseCopyPartsModal();
  vpRenderTabsNavBar();
  if (vpActiveCustomTabId === targetId) {
    vpRenderParts(document.getElementById('vpSearchInput')?.value || '');
  }

  if (typeof showToastNotification === 'function') {
    showToastNotification(`✓ ${copiedCount} peça(s) copiada(s) para a aba "${targetTab.name}" com sucesso!`, 3000);
  }
};

window.vpRemovePartFromCustomTab = function(partName, tabId) {
  const targetId = tabId || vpActiveCustomTabId;
  const tab = vpCustomTabs.find(t => t.id === targetId);
  if (!tab) return;

  const effName = vpGetEffectivePartName(partName).toLowerCase();
  tab.parts = (tab.parts || []).filter(p => {
    const pEff = vpGetEffectivePartName(p).toLowerCase();
    return pEff !== effName && p.toLowerCase() !== partName.toLowerCase();
  });

  vpSaveState(true);
  vpRenderTabsNavBar();
  vpRenderParts(document.getElementById('vpSearchInput')?.value || '');

  if (typeof showToastNotification === 'function') {
    showToastNotification(`"${partName}" removida da aba "${tab.name}".`, 2000);
  }
};

window.vpAddAllPartsFromCurrentTab = function() {
  const tab = vpCustomTabs.find(t => t.id === vpActiveCustomTabId);
  if (!tab || !Array.isArray(tab.parts) || tab.parts.length === 0) {
    alert('Esta aba não possui peças para adicionar à vistoria.\nToque em "Editar Aba" para selecionar peças.');
    return;
  }

  // Verifica com segurança se a vistoria atual é Rio Log
  const activeItem = (currentVistoriaIdForParts && typeof items !== 'undefined' && Array.isArray(items)) 
    ? items.find(entry => entry.id === currentVistoriaIdForParts) 
    : null;
  const isRioLog = (activeItem && activeItem.type === 'Vistoria Rio log') || 
                   (typeof selectedType !== 'undefined' && selectedType === 'Vistoria Rio log') ||
                   Boolean(document.querySelector('textarea[name="avarias"]') && !document.querySelector('textarea[name="trocas"]'));

  let count = 0;
  tab.parts.forEach(rawP => {
    const effective = vpGetEffectivePartName(rawP);
    if (effective) {
      const existing = vpSelectedPartsMap.get(effective);
      vpSelectedPartsMap.set(effective, {
        name: effective,
        rawName: rawP,
        zoneId: existing?.zoneId || 'geral',
        zoneName: existing?.zoneName || tab.name,
        action: 'troca',
        obs: existing?.obs || ''
      });
      count++;
    }
  });

  // Salva automaticamente o estado e grava na vistoria (em trocas ou avarias no Rio Log)
  vpSaveState(true);
  if (typeof window.vpSaveSelectedParts === 'function') {
    try {
      window.vpSaveSelectedParts();
    } catch (err) {
      console.warn('Erro ao salvar partes na vistoria:', err);
    }
  }
  vpUpdateTriggerButton();
  vpRenderParts(document.getElementById('vpSearchInput')?.value || '');
  vpUpdateDockAndSheet();

  if (typeof showToastNotification === 'function') {
    const msg = isRioLog
      ? `✓ ${count} peças da aba "${tab.name}" adicionadas às Avarias da Vistoria Rio Log!`
      : `✓ ${count} peças da aba "${tab.name}" adicionadas como TROCA padrão! Você pode alterar para Reparar a qualquer momento.`;
    showToastNotification(msg, 3500);
  }
};

function vpGetSelectedPart(partName) {
  if (!partName || typeof vpSelectedPartsMap === 'undefined' || !vpSelectedPartsMap || vpSelectedPartsMap.size === 0) return null;
  if (vpSelectedPartsMap.has(partName)) return vpSelectedPartsMap.get(partName);
  const norm = String(partName).trim().toLowerCase();
  for (const [k, v] of vpSelectedPartsMap.entries()) {
    if (String(k).trim().toLowerCase() === norm) return v;
  }
  return null;
}
window.vpGetSelectedPart = vpGetSelectedPart;

function vpIsPartSelected(partName) {
  return Boolean(vpGetSelectedPart(partName));
}
window.vpIsPartSelected = vpIsPartSelected;

function vpRenderParts(filterQuery = '') {
  const listEl = document.getElementById('vpPartsScrollContainer');
  if (!listEl) return;

  if (!vpAllVehicleParts || vpAllVehicleParts.length === 0 || vpAllVehiclePartsType !== (vpDetectedVehicleType || 'carro')) {
    vpLoadAndSortVehicleParts();
  }

  // MODO ABA PERSONALIZADA
  if (vpActiveCustomTabId) {
    const activeTab = vpCustomTabs.find(t => t.id === vpActiveCustomTabId);
    const currentVType = vpDetectedVehicleType || 'carro';
    const tabVType = activeTab?.vehicleType || 'all';

    if (!activeTab || (tabVType !== 'all' && tabVType !== currentVType)) {
      vpActiveCustomTabId = null;
      vpRenderTabsNavBar();
    } else {
      const tabPartNames = Array.isArray(activeTab.parts) ? activeTab.parts : [];
      const tabItems = [];

      tabPartNames.forEach((rawName, tIdx) => {
        const effective = vpGetEffectivePartName(rawName);
        let found = (vpAllVehicleParts || []).find(p => (p.name || '').toLowerCase() === effective.toLowerCase() || (p.rawName || '').toLowerCase() === rawName.toLowerCase());
        if (found) {
          tabItems.push({
            ...found,
            tabOrderIdx: tIdx // Posição numérica exata em que o usuário colocou a peça na aba (0 = 1º, 1 = 2º...)
          });
        } else {
          tabItems.push({
            name: effective,
            rawName: rawName,
            zoneId: 'geral',
            zoneName: activeTab.name,
            vehicleType: 'all',
            isCustom: true,
            tabOrderIdx: tIdx
          });
        }
      });

      // MANTÉM A ORDEM NUMÉRICA EM QUE O USUÁRIO COLOCOU AS PEÇAS NA ABA (SEM SORT ALFABÉTICO)
      let displayParts = tabItems;
      let otherMatchingParts = [];
      const isSearching = Boolean(filterQuery && filterQuery.trim());

      if (isSearching) {
        const rawQ = filterQuery.trim();
        displayParts = tabItems.filter(p => window.vpPartMatchesQuery(p.name, p.rawName, rawQ));

        // Se o usuário estiver pesquisando, busca também no catálogo geral para que ele possa adicionar qualquer peça à vistoria
        const tabPartNamesSet = new Set(tabItems.map(p => (p.name || '').toLowerCase()));
        otherMatchingParts = (vpAllVehicleParts || []).filter(p => !tabPartNamesSet.has((p.name || '').toLowerCase()) && window.vpPartMatchesQuery(p.name, p.rawName, rawQ));
      }

      // Peças selecionadas no topo preservando ordem numérica
      const selectedParts = [];
      const unselectedParts = [];
      for (let i = 0; i < displayParts.length; i++) {
        const p = displayParts[i];
        if (vpIsPartSelected(p.name) || (p.rawName && vpIsPartSelected(p.rawName))) {
          selectedParts.push(p);
        } else {
          unselectedParts.push(p);
        }
      }
      // Garante que todas as peças marcadas na vistoria apareçam no topo
      const renderedNamesSet = new Set(selectedParts.map(p => (p.name || '').toLowerCase().trim()));
      for (const [selName, selData] of vpSelectedPartsMap.entries()) {
        const normKey = (selName || '').toLowerCase().trim();
        if (!renderedNamesSet.has(normKey)) {
          renderedNamesSet.add(normKey);
          selectedParts.unshift({
            rawName: selData.rawName || selName,
            name: selData.name || selName,
            zoneId: selData.zoneId || 'geral',
            zoneName: selData.zoneName || 'Peças do veículo',
            icon: selData.action === 'troca' ? '🔴' : (selData.action === 'reparo' ? '🔵' : '⚠️')
          });
        }
      }
      const finalDisplayParts = selectedParts.concat(unselectedParts);
      const tabSelectedCount = vpSelectedPartsMap.size;

      listEl.innerHTML = `
        <div class="vp-category-section-wrapper" style="display: flex; flex-direction: column; gap: 8px; width: 100%; box-sizing: border-box;">
          <!-- CABEÇALHO DA ABA PERSONALIZADA -->
          <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 12px; background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%); border-radius: 12px; border: 1.5px solid #bae6fd; border-left: 5px solid #0284c7; width: 100%; box-sizing: border-box; box-shadow: 0 2px 6px rgba(2,132,199,0.1);">
            <div style="display: flex; align-items: center; gap: 10px;">
              <span style="font-size: 1.5rem; line-height: 1;">${activeTab.icon || '📁'}</span>
              <div>
                <div style="display: flex; align-items: center; gap: 6px;">
                  <strong style="font-size: 0.95rem; color: #0369a1; font-weight: 800;">${vpEscapeHtml(activeTab.name)}</strong>
                  <span style="font-size: 0.68rem; font-weight: 800; color: #0284c7; background: #ffffff; padding: 2px 8px; border-radius: 999px; border: 1px solid #bae6fd;">
                    ${tabItems.length} peças
                  </span>
                  ${tabSelectedCount > 0 ? `<span style="font-size: 0.68rem; font-weight: 800; color: #ffffff; background: #0284c7; padding: 2px 8px; border-radius: 999px;">${tabSelectedCount} sel.</span>` : ''}
                </div>
                <span style="font-size: 0.68rem; color: #0369a1; font-weight: 500;">Aba personalizada • Selecione individualmente ou adicione todas</span>
              </div>
            </div>

            <!-- BOTÕES DE AÇÃO DA ABA PERSONALIZADA -->
            <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
              <button 
                type="button" 
                onclick="vpAddAllPartsFromCurrentTab()" 
                title="Adiciona todas as peças desta aba automaticamente na vistoria"
                style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; border: none; font-size: 0.76rem; font-weight: 800; padding: 7px 12px; border-radius: 8px; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; box-shadow: 0 2px 6px rgba(16,185,129,0.3); transition: transform 0.1s ease;"
              >
                <span>⚡</span> Add Todas as peças
              </button>

              <button 
                type="button" 
                onclick="vpOpenCopyPartsModal('${activeTab.id}')" 
                title="Copiar peças desta aba para outra sub-aba" 
                style="background: #ffffff; border: 1.5px solid #cbd5e1; color: #334155; font-size: 0.72rem; font-weight: 700; padding: 6px 10px; border-radius: 8px; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;"
              >
                <span>📋</span> Copiar Peças
              </button>

              <button 
                type="button" 
                onclick="vpOpenEditCustomTabModal('${activeTab.id}')" 
                title="Adicionar ou alterar peças desta aba" 
                style="background: #ffffff; border: 1.5px solid #bae6fd; color: #0284c7; font-size: 0.72rem; font-weight: 700; padding: 6px 10px; border-radius: 8px; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;"
              >
                <span>✏️</span> Editar Aba
              </button>

              <button 
                type="button" 
                onclick="vpDeleteCustomTab('${activeTab.id}')" 
                title="Excluir esta aba personalizada" 
                style="background: #fff1f2; border: 1.5px solid #fecdd3; color: #e11d48; font-size: 0.72rem; font-weight: 700; padding: 6px 8px; border-radius: 8px; cursor: pointer;"
              >
                <span>🗑️</span>
              </button>
            </div>
          </div>

          
      ${false && todasSelCount > 0 ? `
        <!-- RESUMO VISUAL DE TODAS AS PEÇAS MARCADAS NO TOPO DA ABA -->
        <div class="vp-selected-summary-box" style="padding: 8px 10px; background: #fff7ed; border-radius: 10px; border: 1.5px solid #fdba74; box-shadow: 0 1px 3px rgba(234,88,12,0.1); width: 100%; box-sizing: border-box;">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;">
            <div style="display: flex; align-items: center; gap: 6px;">
              <span style="font-size: 0.95rem;">⚠️</span>
              <strong style="font-size: 0.78rem; color: #9a3412; text-transform: uppercase;">Peças Marcadas nesta Vistoria (${todasSelCount}):</strong>
            </div>
            <button type="button" onclick="vpClearAllSelected()" style="background: none; border: none; color: #dc2626; font-size: 0.70rem; font-weight: 700; cursor: pointer; text-decoration: underline;">
              Limpar todas
            </button>
          </div>
          <div style="display: flex; flex-wrap: wrap; gap: 5px; width: 100%; box-sizing: border-box;">
            ${Array.from(vpSelectedPartsMap.values()).map(p => {
              const isTroca = p.action === 'troca';
              const isRessalva = p.action === 'ressalva';
              const bg = isTroca ? '#fee2e2' : (isRessalva ? '#ffedd5' : '#e0f2fe');
              const border = isTroca ? '#f87171' : (isRessalva ? '#fb923c' : '#7dd3fc');
              const color = isTroca ? '#991b1b' : (isRessalva ? '#9a3412' : '#0369a1');
              const label = isTroca ? 'Troca' : (isRessalva ? 'Ressalva' : 'Reparo');
              return `
                <span style="display: inline-flex; align-items: center; gap: 4px; background: ${bg}; border: 1px solid ${border}; color: ${color}; font-size: 0.72rem; font-weight: 700; padding: 3px 7px; border-radius: 6px;">
                  <span>${isTroca ? '🔴' : (isRessalva ? '⚠️' : '🔵')} <strong>${vpEscapeHtml(p.name)}</strong> (${label}${p.obs ? `: ${vpEscapeHtml(p.obs)}` : ''})</span>
                  <button type="button" onclick="vpRemoveSelected('${vpEscapeHtml(p.name)}')" title="Remover" style="background: none; border: none; color: ${color}; font-weight: 900; font-size: 0.75rem; cursor: pointer; padding: 0 2px; line-height: 1;">✕</button>
                </span>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}

          ${finalDisplayParts.length === 0 && otherMatchingParts.length === 0 ? `
            <div style="width: 100%; padding: 35px 16px; text-align: center; color: #64748b; background: #ffffff; border: 1.5px dashed #cbd5e1; border-radius: 12px;">
              <span style="font-size: 2rem; display: block; margin-bottom: 6px;">📋</span>
              <b>${isSearching ? `Nenhuma peça encontrada para "${vpEscapeHtml(filterQuery)}"` : 'Esta aba ainda não possui peças cadastradas'}</b>
              <p style="font-size: 0.80rem; margin: 6px 0 12px 0;">Clique em "Editar Aba" para pesquisar e adicionar peças a esta aba.</p>
              <button type="button" onclick="vpOpenEditCustomTabModal('${activeTab.id}')" style="background: #0284c7; color: white; border: none; padding: 7px 14px; border-radius: 8px; font-weight: 700; font-size: 0.80rem; cursor: pointer;">
                ➕ Adicionar Peças a esta Aba
              </button>
            </div>
          ` : `
            <!-- GRID DE PEÇAS DA ABA PERSONALIZADA -->
            <div class="vp-parts-grid" id="vpPartsGrid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 5px; width: 100%; box-sizing: border-box;">
              ${finalDisplayParts.map((item, idx) => {
                return vpRenderPartCardHtml(item, idx, true);
              }).join('')}
            </div>
          `}

          <!-- OUTRAS PEÇAS ENCONTRADAS NA BUSCA DO CATÁLOGO GERAL -->
          ${otherMatchingParts.length > 0 ? `
            <div style="margin-top: 10px; padding: 6px 10px; background: #eff6ff; border-radius: 8px; border: 1px solid #bfdbfe; display: flex; align-items: center; justify-content: space-between;">
              <span style="font-size: 0.74rem; font-weight: 800; color: #1e40af;">🔍 Outras peças encontradas no catálogo geral:</span>
              <span style="font-size: 0.68rem; font-weight: 800; color: #2563eb; background: #ffffff; padding: 2px 7px; border-radius: 999px;">${otherMatchingParts.length}</span>
            </div>
            <div class="vp-parts-grid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 5px; width: 100%; box-sizing: border-box;">
              ${otherMatchingParts.map((item, idx) => {
                return vpRenderPartCardHtml(item, idx, true);
              }).join('')}
            </div>
          ` : ''}
        </div>
      `;
      return;
    }
  }

  let displayParts = vpAllVehicleParts;
  const isSearching = Boolean(filterQuery && filterQuery.trim());

  if (isSearching) {
    const rawQ = filterQuery.trim();
    const normalizeSearch = (s) => (s || '')
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[-_\/]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const qNormalized = normalizeSearch(rawQ);
    const qTokens = qNormalized.split(' ').filter(Boolean);
    const qCompact = qNormalized.replace(/\s+/g, '');

    displayParts = (vpAllVehicleParts || []).filter(p => {
      const nameNorm = normalizeSearch(p.name);
      const rawNorm = normalizeSearch(p.rawName);
      const nameCompact = nameNorm.replace(/\s+/g, '');
      const rawCompact = rawNorm.replace(/\s+/g, '');

      if (qCompact && (nameCompact.includes(qCompact) || rawCompact.includes(qCompact))) return true;
      if (qTokens.length > 0 && qTokens.every(tok => nameNorm.includes(tok) || rawNorm.includes(tok))) return true;
      return false;
    });

    // Se estiver pesquisando, busca também em TODO o catálogo customizado de peças
    // para garantir que qualquer peça cadastrada pelo usuário seja encontrada imediatamente!
    if (Array.isArray(vpCustomPartsList)) {
      const currentNames = new Set(displayParts.map(p => (p.name || '').toLowerCase()));
      vpCustomPartsList.forEach(cp => {
        if (!cp || !cp.name) return;
        const cpEff = vpGetEffectivePartName(cp.name);
        if (vpIsPartDeleted(cp.name, cpEff)) return;
        const nameNorm = normalizeSearch(cpEff);
        const rawNorm = normalizeSearch(cp.name);
        const nameCompact = nameNorm.replace(/\s+/g, '');
        const rawCompact = rawNorm.replace(/\s+/g, '');

        const matches = (qCompact && (nameCompact.includes(qCompact) || rawCompact.includes(qCompact))) ||
                        (qTokens.length > 0 && qTokens.every(tok => nameNorm.includes(tok) || rawNorm.includes(tok)));
        if (matches && !currentNames.has(cpEff.toLowerCase())) {
          currentNames.add(cpEff.toLowerCase());
          displayParts.push({
            rawName: cp.name,
            name: cpEff,
            zoneId: cp.zoneId || 'geral',
            zoneName: 'Peças do veículo',
            icon: '✨'
          });
        }
      });
    }

    if (displayParts.length === 0) {
      listEl.innerHTML = `
        <div style="width: 100%; padding: 30px 16px; text-align: center; color: #64748b;">
          <span style="font-size: 1.8rem; display: block; margin-bottom: 6px;">🔍</span>
          <b>Nenhuma peça encontrada para "${vpEscapeHtml(filterQuery)}" nesta categoria</b>
          <p style="font-size: 0.80rem; margin-top: 4px;">Toque no botão "+ Nova Peça" acima para cadastrá-la no catálogo.</p>
        </div>
      `;
      return;
    }
  }

  // Peças selecionadas para troca ou reparo ficam sempre agrupadas no topo do grid
  const selectedParts = [];
  const unselectedParts = [];
  for (let i = 0; i < displayParts.length; i++) {
    const p = displayParts[i];
    if (vpIsPartSelected(p.name)) {
      selectedParts.push(p);
    } else {
      unselectedParts.push(p);
    }
  }
  // Garante que todas as peças marcadas na vistoria apareçam no topo
  const renderedNamesSet = new Set(selectedParts.map(p => (p.name || '').toLowerCase().trim()));
  for (const [selName, selData] of vpSelectedPartsMap.entries()) {
    const normKey = (selName || '').toLowerCase().trim();
    if (!renderedNamesSet.has(normKey)) {
      renderedNamesSet.add(normKey);
      selectedParts.unshift({
        rawName: selData.rawName || selName,
        name: selData.name || selName,
        zoneId: selData.zoneId || 'geral',
        zoneName: selData.zoneName || 'Peças do veículo',
        icon: selData.action === 'troca' ? '🔴' : (selData.action === 'reparo' ? '🔵' : '⚠️')
      });
    }
  }
  const finalDisplayParts = selectedParts.concat(unselectedParts);

  const vTypeLabels = {
    moto: { title: 'Peças da moto', icon: '🏍️' },
    carro: { title: 'Peças do veículo', icon: '🚗' }
  };
  const currentVTypeInfo = vTypeLabels[vpDetectedVehicleType] || vTypeLabels.carro;
  const todasSelCount = vpSelectedPartsMap.size;

  listEl.innerHTML = `
    <div class="vp-category-section-wrapper" style="display: flex; flex-direction: column; gap: 8px; width: 100%; box-sizing: border-box;">
      <!-- CABEÇALHO UNIFICADO DE PEÇAS -->
      <div style="display: flex; align-items: center; justify-content: space-between; padding: 7px 10px; background: #eff6ff; border-radius: 10px; border-left: 4px solid #2563eb; width: 100%; box-sizing: border-box; box-shadow: 0 1px 3px rgba(37,99,235,0.08);">
        <div style="display: flex; align-items: center; gap: 8px;">
          <span style="font-size: 1.2rem; line-height: 1;">${currentVTypeInfo.icon}</span>
          <div>
            <strong style="font-size: 0.84rem; color: #1e3a8a; display: block; line-height: 1.15;">${currentVTypeInfo.title}</strong>
            <span style="font-size: 0.67rem; color: #64748b; font-weight: 500;">(Toque no número ou arraste para definir a ordem)</span>
          </div>
        </div>
        <div style="display: flex; align-items: center; gap: 4px;">
          <span style="font-size: 0.70rem; font-weight: 800; color: #2563eb; background: #ffffff; padding: 2px 8px; border-radius: 999px; border: 1px solid #bfdbfe;">
            ${finalDisplayParts.length} peças
          </span>
          ${todasSelCount > 0 ? `<span style="font-size: 0.68rem; font-weight: 800; color: #ffffff; background: #dc2626; padding: 2px 8px; border-radius: 999px;">${todasSelCount} sel.</span>` : ''}
        </div>
      </div>

      
      ${false && todasSelCount > 0 ? `
        <!-- RESUMO VISUAL DE TODAS AS PEÇAS MARCADAS NO TOPO DA ABA -->
        <div class="vp-selected-summary-box" style="padding: 8px 10px; background: #fff7ed; border-radius: 10px; border: 1.5px solid #fdba74; box-shadow: 0 1px 3px rgba(234,88,12,0.1); width: 100%; box-sizing: border-box;">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;">
            <div style="display: flex; align-items: center; gap: 6px;">
              <span style="font-size: 0.95rem;">⚠️</span>
              <strong style="font-size: 0.78rem; color: #9a3412; text-transform: uppercase;">Peças Marcadas nesta Vistoria (${todasSelCount}):</strong>
            </div>
            <button type="button" onclick="vpClearAllSelected()" style="background: none; border: none; color: #dc2626; font-size: 0.70rem; font-weight: 700; cursor: pointer; text-decoration: underline;">
              Limpar todas
            </button>
          </div>
          <div style="display: flex; flex-wrap: wrap; gap: 5px; width: 100%; box-sizing: border-box;">
            ${Array.from(vpSelectedPartsMap.values()).map(p => {
              const isTroca = p.action === 'troca';
              const isRessalva = p.action === 'ressalva';
              const bg = isTroca ? '#fee2e2' : (isRessalva ? '#ffedd5' : '#e0f2fe');
              const border = isTroca ? '#f87171' : (isRessalva ? '#fb923c' : '#7dd3fc');
              const color = isTroca ? '#991b1b' : (isRessalva ? '#9a3412' : '#0369a1');
              const label = isTroca ? 'Troca' : (isRessalva ? 'Ressalva' : 'Reparo');
              return `
                <span style="display: inline-flex; align-items: center; gap: 4px; background: ${bg}; border: 1px solid ${border}; color: ${color}; font-size: 0.72rem; font-weight: 700; padding: 3px 7px; border-radius: 6px;">
                  <span>${isTroca ? '🔴' : (isRessalva ? '⚠️' : '🔵')} <strong>${vpEscapeHtml(p.name)}</strong> (${label}${p.obs ? `: ${vpEscapeHtml(p.obs)}` : ''})</span>
                  <button type="button" onclick="vpRemoveSelected('${vpEscapeHtml(p.name)}')" title="Remover" style="background: none; border: none; color: ${color}; font-weight: 900; font-size: 0.75rem; cursor: pointer; padding: 0 2px; line-height: 1;">✕</button>
                </span>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}

      <!-- GRID DE PEÇAS REORDENÁVEIS (2 COLUNAS) -->
      <div class="vp-parts-grid" id="vpPartsGrid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 5px; width: 100%; box-sizing: border-box;">
        ${finalDisplayParts.map((item, idx) => {
          return vpRenderPartCardHtml(item, idx, isSearching);
        }).join('')}
      </div>
    </div>
  `;
}

function vpRenderPartCardHtml(item, index = 0, isSearching = false) {
  if (typeof vpIsRessalvaMode !== 'undefined' && vpIsRessalvaMode) {
    const selected = vpGetSelectedPart(item.name);
    const isRessalva = Boolean(selected && selected.action === 'ressalva');
    let orderNum;
    if (item.tabOrderIdx !== undefined && item.tabOrderIdx !== null) {
      orderNum = item.tabOrderIdx + 1;
    } else {
      const catalogIdx = Array.isArray(vpAllVehicleParts) ? vpAllVehicleParts.findIndex(p => (p.name || '').toLowerCase() === (item.name || '').toLowerCase()) : -1;
      orderNum = catalogIdx !== -1 ? (catalogIdx + 1) : (index + 1);
    }

    return `
      <div 
        class="vp-part-card ${isRessalva ? 'selected-ressalva' : ''}" 
        data-part-name="${vpEscapeHtml(item.name)}" 
        data-raw-name="${vpEscapeHtml(item.rawName || item.name)}"
        data-part-index="${index}"
        onclick="vpTogglePartRessalva('${vpEscapeHtml(item.name)}')"
        style="width: 100%; min-width: 0; box-sizing: border-box; padding: 6px 8px; border-radius: 8px; border: 2px solid ${isRessalva ? '#ea580c' : '#cbd5e1'}; background: ${isRessalva ? '#fff7ed' : '#ffffff'}; display: flex; flex-direction: column; gap: 4px; box-shadow: 0 1px 2px rgba(0,0,0,0.03); cursor: pointer; transition: all 0.15s ease;"
      >
        <div class="vp-card-top" style="display: flex; align-items: center; gap: 4px; width: 100%; min-width: 0;">
          <span class="vp-part-num" style="background: ${isRessalva ? '#ea580c' : '#f1f5f9'}; color: ${isRessalva ? '#ffffff' : '#475569'};">${orderNum}</span>
          <span class="vp-part-title" title="${vpEscapeHtml(item.name)}" style="font-size: 0.82rem; font-weight: 800; color: ${isRessalva ? '#9a3412' : '#0f172a'}; flex: 1; min-width: 0; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
            ${vpEscapeHtml(item.name)}
          </span>
          <span style="font-size: 0.85rem;">${isRessalva ? '✅' : '⚪'}</span>
        </div>
        <div style="width: 100%;">
          <button 
            type="button" 
            style="width: 100%; padding: 5px; font-size: 0.72rem; border-radius: 6px; font-weight: 800; border: none; background: ${isRessalva ? '#ea580c' : '#f8fafc'}; color: ${isRessalva ? '#ffffff' : '#64748b'}; pointer-events: none;"
          >
            ${isRessalva ? '✓ Ressalva Selecionada' : '+ Marcar Ressalva'}
          </button>
        </div>
      </div>
    `;
  }

  const selected = vpGetSelectedPart(item.name);
  const isTroca = selected && selected.action === 'troca';
  const isReparo = selected && selected.action === 'reparo';
  const hasObs = Boolean(selected && selected.obs && selected.obs.trim().length > 0);
  const isObsOpen = vpOpenObsPartNames.has(item.name) || hasObs;
  const cardClass = isTroca ? 'selected-troca' : (isReparo ? 'selected-reparo' : '');

  // O número é a posição numérica da peça (na sub-aba ou no catálogo original)
  let orderNum;
  if (item.tabOrderIdx !== undefined && item.tabOrderIdx !== null) {
    orderNum = item.tabOrderIdx + 1;
  } else {
    const catalogIdx = Array.isArray(vpAllVehicleParts) ? vpAllVehicleParts.findIndex(p => (p.name || '').toLowerCase() === (item.name || '').toLowerCase()) : -1;
    orderNum = catalogIdx !== -1 ? (catalogIdx + 1) : (index + 1);
  }

  return `
    <div 
      class="vp-part-card ${cardClass}" 
      data-part-name="${vpEscapeHtml(item.name)}" 
      data-raw-name="${vpEscapeHtml(item.rawName || item.name)}"
      data-part-index="${index}"
      ${!isSearching ? `draggable="true"
      ondragstart="vpHandleDragStart(event, '${vpEscapeHtml(item.name)}')"
      ondragover="vpHandleDragOver(event, '${vpEscapeHtml(item.name)}')"
      ondragenter="vpHandleDragEnter(event, '${vpEscapeHtml(item.name)}')"
      ondragleave="vpHandleDragLeave(event)"
      ondrop="vpHandleDrop(event, '${vpEscapeHtml(item.name)}')"
      ondragend="vpHandleDragEnd(event)"` : ''}
      style="width: 100%; min-width: 0; box-sizing: border-box; padding: 5px 6px; border-radius: 8px; border: 1.5px solid ${isTroca ? '#dc2626' : (isReparo ? '#0284c7' : '#cbd5e1')}; background: ${isTroca ? '#fffafa' : (isReparo ? '#f0f9ff' : '#ffffff')}; display: flex; flex-direction: column; gap: 3px; box-shadow: 0 1px 2px rgba(0,0,0,0.03);"
    >
      <!-- 1ª LINHA: [Número Puro (Clicável / Arrastável)] [Descrição da Peça (Máximo Espaço)] [✖ Excluir] -->
      <div class="vp-card-top" style="display: flex; align-items: center; gap: 4px; width: 100%; min-width: 0;">
        <span 
          class="vp-part-num" 
          title="Toque para digitar a posição ou arraste para reordenar"
          onclick="event.stopPropagation(); vpOpenReorderPositionModal('${vpEscapeHtml(item.name)}')"
          ${!isSearching ? `ontouchstart="vpHandleTouchStart(event, '${vpEscapeHtml(item.name)}')"
          ontouchmove="vpHandleTouchMove(event)"
          ontouchend="vpHandleTouchEnd(event)"
          ontouchcancel="vpHandleTouchEnd(event)"` : ''}
        >
          ${orderNum}
        </span>
        <span class="vp-part-title" title="${vpEscapeHtml(item.name)}" style="font-size: 0.80rem; font-weight: 800; color: #0f172a; flex: 1; min-width: 0; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: grab;">
          ${vpEscapeHtml(item.name)}
          ${(typeof vpNewlyAddedPartNames !== 'undefined' && vpNewlyAddedPartNames && (vpNewlyAddedPartNames.has((item.name || '').toLowerCase()) || vpNewlyAddedPartNames.has(vpCleanPartDashes(item.name || '').toLowerCase()))) ? '<span style="font-size: 0.58rem; font-weight: 800; color: #16a34a; background: #dcfce7; padding: 1px 3px; border-radius: 3px; margin-left: 2px;">✨ Nova</span>' : ''}
        </span>
        <button type="button" class="vp-btn-transfer-quick" title="Transferir para outra aba" onclick="event.stopPropagation(); vpOpenQuickTransferModal('${vpEscapeHtml(item.name)}')" style="background: none; border: none; font-size: 0.85rem; cursor: pointer; padding: 0 3px; color: #475569;" onmouseover="this.style.color='#0284c7'" onmouseout="this.style.color='#475569'">🔁</button>
        ${vpActiveCustomTabId ? `
          <button type="button" class="vp-btn-delete-part" title="Remover desta aba personalizada" onclick="event.stopPropagation(); vpRemovePartFromCustomTab('${vpEscapeHtml(item.name)}', '${vpActiveCustomTabId}')" style="color: #0284c7;">✖</button>
        ` : `
          <button type="button" class="vp-btn-delete-part" title="Excluir peça do catálogo" onclick="event.stopPropagation(); vpDeletePart('${vpEscapeHtml(item.rawName)}', '${vpEscapeHtml(item.name)}')">✖</button>
        `}
      </div>

      <!-- 2ª LINHA: [Trocar (34%)] [Reparar (34%)] [Obs. (18%)] [✏️ Editar (14%)] -->
      <div class="vp-card-actions" style="display: flex; gap: 2px; width: 100%;">
        <button 
          type="button" 
          class="vp-btn-action btn-trocar ${isTroca ? 'active' : ''}" 
          style="flex: 0 0 34%; width: 34%; padding: 4px 1px; font-size: 0.70rem; min-height: 25px; border-radius: 5px; font-weight: 800; white-space: nowrap;"
          onclick="vpToggleAction('${vpEscapeHtml(item.name)}', '${item.zoneId}', '${vpEscapeHtml(item.zoneName)}', 'troca', '${vpEscapeHtml(item.rawName)}')"
        >
          Trocar
        </button>
        
        <button 
          type="button" 
          class="vp-btn-action btn-reparar ${isReparo ? 'active' : ''}" 
          style="flex: 0 0 34%; width: 34%; padding: 4px 1px; font-size: 0.70rem; min-height: 25px; border-radius: 5px; font-weight: 800; white-space: nowrap;"
          onclick="vpToggleAction('${vpEscapeHtml(item.name)}', '${item.zoneId}', '${vpEscapeHtml(item.zoneName)}', 'reparo', '${vpEscapeHtml(item.rawName)}')"
        >
          Reparar
        </button>

        <button 
          type="button" 
          class="vp-btn-action btn-obs ${hasObs ? 'has-obs active' : ''}" 
          style="flex: 0 0 18%; width: 18%; padding: 4px 1px; font-size: 0.67rem; min-height: 25px; border-radius: 5px; font-weight: 800; white-space: nowrap; background: ${hasObs ? '#eff6ff' : '#f8fafc'}; color: ${hasObs ? '#2563eb' : '#64748b'}; border-color: ${hasObs ? '#93c5fd' : '#cbd5e1'};"
          title="${hasObs ? 'Obs: ' + vpEscapeHtml(selected.obs) : 'Adicionar Observação'}"
          onclick="vpToggleObsBox('${vpEscapeHtml(item.name)}')"
        >
          Obs.
        </button>

        <button 
          type="button" 
          class="vp-btn-action btn-edit-part" 
          style="flex: 0 0 14%; width: 14%; padding: 4px 0; font-size: 0.68rem; min-height: 25px; border-radius: 5px; font-weight: 800; white-space: nowrap;"
          title="Editar nome e zona da peça" 
          onclick="event.stopPropagation(); vpOpenEditPartModal('${vpEscapeHtml(item.rawName)}', '${vpEscapeHtml(item.name)}', '${item.zoneId}')"
        >
          ✏️
        </button>
      </div>

      <!-- CAMPO DE OBSERVAÇÃO (SEM DESCRIÇÕES RÁPIDAS, SOMENTE O CAMPO PARA DIGITAR) -->
      <div class="vp-inline-obs-box" style="display: ${isObsOpen ? 'flex' : 'none'}; flex-direction: column; gap: 4px; margin-top: 3px; padding: 5px; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 6px;">
        <input 
          type="text" 
          class="vp-inline-obs-input" 
          placeholder="Digite a observação..." 
          value="${vpEscapeHtml((selected && selected.obs) || '')}" 
          oninput="vpChangeObs('${vpEscapeHtml(item.name)}', this.value, '${item.zoneId}', '${vpEscapeHtml(item.zoneName)}', '${vpEscapeHtml(item.rawName)}')"
          style="width: 100%; box-sizing: border-box; padding: 5px 8px; border-radius: 6px; border: 1.5px solid #cbd5e1; font-size: 0.74rem; background: #ffffff; color: #0f172a;"
        />
      </div>
    </div>
  `;
}

window.vpToggleObsBox = function(partName) {
  if (vpOpenObsPartNames.has(partName)) {
    vpOpenObsPartNames.delete(partName);
  } else {
    vpOpenObsPartNames.add(partName);
  }
  const card = vpFindCardEl(partName);
  if (!card) return;
  const obsBox = card.querySelector('.vp-inline-obs-box');
  if (obsBox) {
    const isHidden = (obsBox.style.display === 'none');
    obsBox.style.display = isHidden ? 'flex' : 'none';
    if (isHidden) {
      const input = obsBox.querySelector('.vp-inline-obs-input');
      if (input) setTimeout(() => input.focus(), 50);
    }
  }
};

window.vpSetQuickObs = function(partName, quickText, zoneId, zoneName, rawName = '') {
  window.vpChangeObs(partName, quickText, zoneId, zoneName, rawName);
};

// Seleção instantânea com peças selecionadas indo para o topo sem recriar lag
let vpSaveSelectedPartsTimeout = null;
function vpDebouncedSaveSelectedParts() {
  if (vpSaveSelectedPartsTimeout) clearTimeout(vpSaveSelectedPartsTimeout);
  vpSaveSelectedPartsTimeout = setTimeout(() => {
    vpSaveState(true);
    if (typeof window.vpSaveSelectedParts === 'function') {
      try {
        window.vpSaveSelectedParts();
      } catch (err) {
        console.warn('Erro ao atualizar partes na vistoria:', err);
      }
    }
  }, 120);
}

window.vpToggleAction = function(partName, zoneId, zoneName, action, rawName = '') {
  const current = vpGetSelectedPart(partName);
  const actualKey = current ? current.name : partName;
  let newAction = action;

  if (current && current.action === action) {
    vpSelectedPartsMap.delete(actualKey);
    vpSelectedPartsMap.delete(partName);
    newAction = null;
  } else {
    vpSelectedPartsMap.set(partName, {
      name: partName,
      rawName: rawName || partName,
      zoneId: zoneId,
      zoneName: zoneName,
      action: action,
      obs: current ? (current.obs || '') : ''
    });
  }

  // ATUALIZAÇÃO VISUAL INSTANTÂNEA EM 0ms NO PRÓPRIO CARD (SEM LAG, SEM RE-RENDER TOTAL):
  const card = vpFindCardEl(partName);
  if (card) {
    const btnTroca = card.querySelector('.btn-trocar');
    const btnReparo = card.querySelector('.btn-reparar');

    card.classList.remove('selected-troca', 'selected-reparo');
    if (btnTroca) {
      btnTroca.classList.remove('active');
      btnTroca.style.background = '#ffffff';
      btnTroca.style.color = '#dc2626';
    }
    if (btnReparo) {
      btnReparo.classList.remove('active');
      btnReparo.style.background = '#ffffff';
      btnReparo.style.color = '#0284c7';
    }

    if (newAction === 'troca') {
      card.classList.add('selected-troca');
      card.style.borderColor = '#dc2626';
      card.style.background = '#fffafa';
      if (btnTroca) {
        btnTroca.classList.add('active');
        btnTroca.style.background = '#dc2626';
        btnTroca.style.color = '#ffffff';
      }
    } else if (newAction === 'reparo') {
      card.classList.add('selected-reparo');
      card.style.borderColor = '#0284c7';
      card.style.background = '#f0f9ff';
      if (btnReparo) {
        btnReparo.classList.add('active');
        btnReparo.style.background = '#0284c7';
        btnReparo.style.color = '#ffffff';
      }
    } else {
      card.style.borderColor = '#cbd5e1';
      card.style.background = '#ffffff';
    }

    // Se selecionou (troca ou reparo), move o card para o topo do grid imediatamente (0ms sem lag)
    const grid = card.parentElement;
    if (grid) {
      if (newAction) {
        const firstUnselected = grid.querySelector('.vp-part-card:not(.selected-troca):not(.selected-reparo):not(.selected-ressalva)');
        if (firstUnselected && firstUnselected !== card) {
          grid.insertBefore(card, firstUnselected);
        } else if (grid.firstElementChild !== card) {
          grid.insertBefore(card, grid.firstElementChild);
        }
      } else {
        vpRenderParts(document.getElementById('vpSearchInput')?.value || '');
      }
    }
  } else {
    vpRenderParts(document.getElementById('vpSearchInput')?.value || '');
  }

  // Atualiza indicadores numéricos instantaneamente (0ms)
  vpUpdateTriggerButton();
  vpUpdateDockAndSheet();

  // Salva em background de forma assíncrona para não travar a tela
  vpDebouncedSaveSelectedParts();
};

window.vpChangeObs = function(partName, obsText, zoneId, zoneName, rawName = '') {
  let item = vpSelectedPartsMap.get(partName);
  const trimmed = (obsText || '').trim();

  if (!item && trimmed) {
    item = {
      name: partName,
      rawName: rawName || partName,
      zoneId: zoneId || vpActiveZoneId,
      zoneName: zoneName || 'Veículo',
      action: 'reparo',
      obs: trimmed
    };
    vpSelectedPartsMap.set(partName, item);
    const card = vpFindCardEl(partName);
    if (card) {
      card.classList.add('selected-reparo');
      card.style.borderColor = '#0284c7';
      card.style.background = '#f0f9ff';
      const btnReparar = card.querySelector('.btn-reparar');
      if (btnReparar) btnReparar.classList.add('active');
    }
  } else if (item) {
    item.obs = trimmed;
  }

  const card = vpFindCardEl(partName);
  if (card) {
    const btnObs = card.querySelector('.btn-obs');
    if (btnObs) {
      const hasObs = Boolean(trimmed);
      btnObs.classList.toggle('has-obs', hasObs);
      btnObs.classList.toggle('active', hasObs);
      btnObs.style.background = hasObs ? '#eff6ff' : '#f8fafc';
      btnObs.style.color = hasObs ? '#2563eb' : '#64748b';
      btnObs.style.borderColor = hasObs ? '#93c5fd' : '#cbd5e1';
      btnObs.title = hasObs ? ('Obs: ' + trimmed) : 'Adicionar Observação';
    }
  }

  vpUpdateDockAndSheet();
};

window.vpRemoveSelected = function(partName) {
  if (vpSelectedPartsMap.has(partName)) {
    vpSelectedPartsMap.delete(partName);
    const listEl = document.getElementById('vpPartsScrollContainer');
    const savedScroll = listEl ? listEl.scrollTop : 0;
    vpRenderParts(document.getElementById('vpSearchInput')?.value || '');
    if (listEl) listEl.scrollTop = savedScroll;
    vpUpdateTriggerButton();
    vpUpdateDockAndSheet();
  }
};

window.vpClearAllSelected = function() {
  if (vpSelectedPartsMap.size === 0) return;
  if (confirm('Deseja realmente desmarcar todas as peças selecionadas?')) {
    vpSelectedPartsMap.clear();
    vpRenderParts(document.getElementById('vpSearchInput')?.value || '');
    vpUpdateTriggerButton();
    vpUpdateDockAndSheet();
    window.vpCloseReviewSheet();
  }
};

function vpUpdateDockAndSheet() {
  const isRessalvaMode = Boolean(typeof vpIsRessalvaMode !== 'undefined' && vpIsRessalvaMode);
  const dockStandard = document.getElementById('vpDockStandardCounts');
  const dockRessalva = document.getElementById('vpDockRessalvaIndicator');
  const dockRessalvaCount = document.getElementById('vpDockRessalvaCount');

  if (dockStandard && dockRessalva) {
    dockStandard.style.display = isRessalvaMode ? 'none' : 'flex';
    dockRessalva.style.display = isRessalvaMode ? 'inline-flex' : 'none';
  }

  if (isRessalvaMode) {
    let rCount = 0;
    for (const part of vpSelectedPartsMap.values()) {
      if (part.action === 'ressalva') rCount++;
    }
    if (dockRessalvaCount) dockRessalvaCount.textContent = rCount;
  }

  const trocas = [];
  const reparos = [];

  for (const part of vpSelectedPartsMap.values()) {
    if (part.action === 'troca') trocas.push(part);
    else if (part.action === 'reparo') reparos.push(part);
  }

  const dockTroca = document.getElementById('vpDockTrocaCount');
  const dockReparo = document.getElementById('vpDockReparoCount');
  const sheetTrocasCount = document.getElementById('vpSheetTrocasCount');
  const sheetReparosCount = document.getElementById('vpSheetReparosCount');

  if (dockTroca) dockTroca.textContent = trocas.length;
  if (dockReparo) dockReparo.textContent = reparos.length;
  if (sheetTrocasCount) sheetTrocasCount.textContent = trocas.length;
  if (sheetReparosCount) sheetReparosCount.textContent = reparos.length;

  // Sheet lists
  const trocasContainer = document.getElementById('vpSheetTrocasListContainer');
  if (trocasContainer) {
    if (trocas.length === 0) {
      trocasContainer.innerHTML = '<div style="text-align: center; color: #94a3b8; font-size: 0.82rem; padding: 16px;">Nenhuma troca selecionada.</div>';
    } else {
      trocasContainer.innerHTML = trocas.map(p => {
        const formatted = p.obs ? `${p.name} (${p.obs})` : p.name;
        return `
          <div class="vp-sheet-item-row">
            <div>
              <div class="vp-sheet-item-text">🔁 ${vpEscapeHtml(formatted)}</div>
            </div>
            <button type="button" class="vp-btn-sheet-remove" onclick="vpRemoveSelected('${vpEscapeHtml(p.name)}')">✕</button>
          </div>
        `;
      }).join('');
    }
  }

  const reparosContainer = document.getElementById('vpSheetReparosListContainer');
  if (reparosContainer) {
    if (reparos.length === 0) {
      reparosContainer.innerHTML = '<div style="text-align: center; color: #94a3b8; font-size: 0.82rem; padding: 16px;">Nenhum reparo selecionado.</div>';
    } else {
      reparosContainer.innerHTML = reparos.map(p => {
        const formatted = p.obs ? `${p.name} (${p.obs})` : p.name;
        return `
          <div class="vp-sheet-item-row">
            <div>
              <div class="vp-sheet-item-text">🛠️ ${vpEscapeHtml(formatted)}</div>
            </div>
            <button type="button" class="vp-btn-sheet-remove" onclick="vpRemoveSelected('${vpEscapeHtml(p.name)}')">✕</button>
          </div>
        `;
      }).join('');
    }
  }
}

window.vpOpenReviewSheet = function() {
  const modal = document.getElementById('vpReviewSheetModal');
  if (modal) modal.style.display = 'flex';
};

window.vpCloseReviewSheet = function() {
  const modal = document.getElementById('vpReviewSheetModal');
  if (modal) modal.style.display = 'none';
};

window.vpHandleReviewOverlayClick = function(e) {
  if (e.target.id === 'vpReviewSheetModal') {
    window.vpCloseReviewSheet();
  }
};

window.vpSwitchSheetTab = function(tab) {
  const btnTrocas = document.getElementById('vpSheetTabTrocas');
  const btnReparos = document.getElementById('vpSheetTabReparos');
  const panelTrocas = document.getElementById('vpSheetTrocasListContainer');
  const panelReparos = document.getElementById('vpSheetReparosListContainer');

  if (tab === 'trocas') {
    if (btnTrocas) {
      btnTrocas.style.background = '#2563eb';
      btnTrocas.style.borderColor = '#2563eb';
      btnTrocas.style.color = '#ffffff';
    }
    if (btnReparos) {
      btnReparos.style.background = '#ffffff';
      btnReparos.style.borderColor = '#cbd5e1';
      btnReparos.style.color = '#64748b';
    }
    if (panelTrocas) panelTrocas.style.display = 'block';
    if (panelReparos) panelReparos.style.display = 'none';
  } else {
    if (btnTrocas) {
      btnTrocas.style.background = '#ffffff';
      btnTrocas.style.borderColor = '#cbd5e1';
      btnTrocas.style.color = '#64748b';
    }
    if (btnReparos) {
      btnReparos.style.background = '#0284c7';
      btnReparos.style.borderColor = '#0284c7';
      btnReparos.style.color = '#ffffff';
    }
    if (panelTrocas) panelTrocas.style.display = 'none';
    if (panelReparos) panelReparos.style.display = 'block';
  }
};

function vpSetupSearch() {
  const input = document.getElementById('vpSearchInput');
  const clearBtn = document.getElementById('vpClearSearchBtn');
  if (!input) return;

  input.value = '';
  if (clearBtn) clearBtn.style.display = 'none';

  // Abre o modal suspenso assim que focar, clicar ou digitar no campo de busca
  input.onclick = () => {
    window.vpOpenSearchModal(input.value);
  };
  input.onfocus = () => {
    window.vpOpenSearchModal(input.value);
  };
  input.oninput = (e) => {
    const val = e.target.value;
    window.vpOpenSearchModal(val);
  };
}

// =========================================================================
// MODAL SUSPENSO DE PESQUISA EM TEMPO REAL COM MULTI-SELEÇÃO (OTIMIZADO)
// =========================================================================
let vpSearchCandidatesCache = null;
let vpSearchCandidatesCacheKey = '';

function vpInvalidateSearchCandidatesCache() {
  vpSearchCandidatesCache = null;
  vpSearchCandidatesCacheKey = '';
}
window.vpInvalidateSearchCandidatesCache = vpInvalidateSearchCandidatesCache;

function vpGetSearchCandidates() {
  const currentVehicleType = vpDetectedVehicleType || 'carro';
  const customPartsLen = Array.isArray(vpCustomPartsList) ? vpCustomPartsList.length : 0;
  const allPartsLen = Array.isArray(vpAllVehicleParts) ? vpAllVehicleParts.length : 0;
  const cacheKey = `${currentVehicleType}_${allPartsLen}_${customPartsLen}`;

  if (vpSearchCandidatesCache && vpSearchCandidatesCacheKey === cacheKey) {
    return vpSearchCandidatesCache;
  }

  const allParts = Array.isArray(vpAllVehicleParts) ? vpAllVehicleParts : [];
  const candidateMap = new Map();
  const catalogIndexMap = new Map();

  allParts.forEach((p, idx) => {
    if (!p || !p.name) return;
    const eff = vpGetEffectivePartName(p.name);
    const effLower = eff.toLowerCase();
    catalogIndexMap.set(effLower, idx + 1);
    if (!vpIsPartDeleted(p.name, eff)) {
      candidateMap.set(effLower, {
        name: eff,
        rawName: p.rawName || p.name,
        zoneId: p.zoneId || 'geral',
        zoneName: p.zoneName || 'Peças do veículo',
        vehicleType: vpGetPartVehicleType(eff) || currentVehicleType,
        normName: window.vpNormalizeSearch(eff),
        normRawName: window.vpNormalizeSearch(p.rawName || p.name),
        orderNum: idx + 1
      });
    }
  });

  if (Array.isArray(vpCustomPartsList)) {
    vpCustomPartsList.forEach(cp => {
      if (!cp || !cp.name) return;
      const cpEff = vpGetEffectivePartName(cp.name);
      const cpLower = cpEff.toLowerCase();
      if (!vpIsPartDeleted(cp.name, cpEff) && !candidateMap.has(cpLower)) {
        const orderNum = catalogIndexMap.get(cpLower) || '🔢';
        candidateMap.set(cpLower, {
          name: cpEff,
          rawName: cp.name,
          zoneId: cp.zoneId || 'geral',
          zoneName: 'Peças do veículo',
          vehicleType: cp.vehicleType || vpGetPartVehicleType(cpEff) || currentVehicleType,
          normName: window.vpNormalizeSearch(cpEff),
          normRawName: window.vpNormalizeSearch(cp.name),
          orderNum: orderNum
        });
      }
    });
  }

  const candidates = Array.from(candidateMap.values());
  vpSearchCandidatesCache = { candidates, catalogIndexMap };
  vpSearchCandidatesCacheKey = cacheKey;
  return vpSearchCandidatesCache;
}

window.vpOpenSearchModal = function(initialQuery = '') {
  const modal = document.getElementById('vpSearchModal');
  const input = document.getElementById('vpModalSearchInput');
  const clearBtn = document.getElementById('vpModalClearBtn');

  if (modal) modal.style.display = 'flex';
  if (input) {
    input.value = initialQuery || '';
    if (clearBtn) clearBtn.style.display = input.value ? 'block' : 'none';
    setTimeout(() => input.focus(), 80);
  }
  window.vpOnModalSearchInput(initialQuery || '', true);
};

window.vpCloseSearchModal = function() {
  const modal = document.getElementById('vpSearchModal');
  if (modal) modal.style.display = 'none';
  const mainInput = document.getElementById('vpSearchInput');
  if (mainInput) mainInput.value = '';
  vpRenderParts('');
  vpUpdateTriggerButton();
  vpUpdateDockAndSheet();
};

window.vpClearModalSearch = function() {
  const input = document.getElementById('vpModalSearchInput');
  const clearBtn = document.getElementById('vpModalClearBtn');
  if (input) input.value = '';
  if (clearBtn) clearBtn.style.display = 'none';
  window.vpOnModalSearchInput('', true);
  if (input) input.focus();
};

let vpModalSearchDebounceTimer = null;

window.vpOnModalSearchInput = function(query = '', immediate = false) {
  const clearBtn = document.getElementById('vpModalClearBtn');
  if (clearBtn) clearBtn.style.display = query ? 'block' : 'none';

  if (!immediate) {
    if (vpModalSearchDebounceTimer) clearTimeout(vpModalSearchDebounceTimer);
    vpModalSearchDebounceTimer = setTimeout(() => {
      vpExecuteModalSearch(query);
    }, 90);
  } else {
    if (vpModalSearchDebounceTimer) clearTimeout(vpModalSearchDebounceTimer);
    vpExecuteModalSearch(query);
  }
};

function vpExecuteModalSearch(query = '') {
  const container = document.getElementById('vpModalSearchResults');
  const countEl = document.getElementById('vpModalResultsCount');
  const selCountEl = document.getElementById('vpModalSelectedCount');
  if (!container) return;

  const rawQ = (query || '').trim();
  const { candidates } = vpGetSearchCandidates();

  let filtered = [];
  if (!rawQ) {
    filtered = candidates.slice(0, 50);
  } else {
    const qNorm = window.vpNormalizeSearch(rawQ);
    const qCompact = qNorm.replace(/\s+/g, '');
    const qTokens = qNorm.split(' ').filter(Boolean);

    filtered = candidates.filter(p => {
      const nCompact = p.normName.replace(/\s+/g, '');
      const rCompact = p.normRawName.replace(/\s+/g, '');
      if (qCompact && (nCompact.includes(qCompact) || rCompact.includes(qCompact))) {
        return true;
      }
      if (qTokens.length > 0 && qTokens.every(tok => p.normName.includes(tok) || p.normRawName.includes(tok))) {
        return true;
      }
      return false;
    });
  }

  if (countEl) {
    countEl.textContent = `${filtered.length} peça(s) encontrada(s)`;
  }
  if (selCountEl) {
    selCountEl.textContent = `${vpSelectedPartsMap.size} marcadas`;
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div style="padding: 30px 16px; text-align: center; color: #64748b;">
        <span style="font-size: 1.8rem; display: block; margin-bottom: 6px;">🔍</span>
        <strong>Nenhuma peça encontrada para "${vpEscapeHtml(query)}"</strong>
        <div style="margin-top: 10px;">
          <button type="button" onclick="vpOpenAddCustomModal(); document.getElementById('vpCustomNameInput').value='${vpEscapeHtml(query)}';" style="padding: 8px 16px; background: #2563eb; color: #fff; border: none; border-radius: 8px; font-weight: 700; font-size: 0.82rem; cursor: pointer;">
            + Cadastrar "${vpEscapeHtml(query)}" no Catálogo
          </button>
        </div>
      </div>
    `;
    return;
  }

  const MAX_RENDER = 45;
  const toRender = filtered.slice(0, MAX_RENDER);
  const catIcons = { carro: '🚗', moto: '🏍️', picape: '🛻', caminhao: '🚛' };

  let html = toRender.map(item => {
    const selected = vpGetSelectedPart(item.name);
    const isTroca = selected && selected.action === 'troca';
    const isReparo = selected && selected.action === 'reparo';
    const hasObs = Boolean(selected && selected.obs);
    const catIcon = catIcons[item.vehicleType] || '🚗';
    const orderNum = item.orderNum || '🔢';

    return `
      <div style="padding: 7px 9px; border-radius: 10px; border: 1.5px solid ${isTroca ? '#dc2626' : (isReparo ? '#0284c7' : '#e2e8f0')}; background: ${isTroca ? '#fff5f5' : (isReparo ? '#f0f9ff' : '#ffffff')}; display: flex; flex-direction: column; gap: 6px; box-shadow: 0 1px 2px rgba(0,0,0,0.03);">
        <!-- Linha Superior: Posição, Categoria, Nome da Peça, Mover/Copiar e EDITAR -->
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 6px; width: 100%;">
          <div style="display: flex; align-items: center; gap: 5px; flex: 1; min-width: 0;">
            <button 
              type="button" 
              onclick="event.stopPropagation(); vpOpenReorderPositionModal('${vpEscapeHtml(item.name)}')" 
              title="Toque para mudar a posição desta peça no catálogo"
              style="padding: 2px 7px; min-width: 26px; height: 22px; font-size: 0.72rem; font-weight: 800; border-radius: 6px; border: 1.5px solid #94a3b8; background: #f8fafc; color: #1e293b; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;"
            >
              ${orderNum}
            </button>
            <span style="font-size: 0.85rem; line-height: 1;">${catIcon}</span>
            <div style="font-size: 0.86rem; font-weight: 800; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: 1; min-width: 0;" title="${vpEscapeHtml(item.name)}">
              ${vpEscapeHtml(item.name)}
            </div>
          </div>

          <!-- Botão Transferir ou Copiar Peça -->
          <button 
            type="button" 
            onclick="event.stopPropagation(); vpOpenQuickTransferModal('${vpEscapeHtml(item.name)}')" 
            title="Transferir ou Copiar esta peça para outra aba" 
            style="padding: 3px 7px; height: 24px; font-size: 0.74rem; font-weight: 700; border-radius: 6px; border: 1px solid #cbd5e1; background: #ffffff; color: #334155; cursor: pointer; display: inline-flex; align-items: center; gap: 3px; box-shadow: 0 1px 2px rgba(0,0,0,0.04); flex-shrink: 0;"
          >
            <span>🔁</span> <span style="font-size: 0.68rem; color: #475569;">Mover/Copiar</span>
          </button>
        </div>

        ${hasObs ? `<div style="font-size: 0.72rem; color: #2563eb; font-weight: 600; padding: 2px 6px; background: #eff6ff; border-radius: 4px;">Obs: ${vpEscapeHtml(selected.obs)}</div>` : ''}

        <!-- Linha Inferior de Ações: Trocar, Reparar, Obs e Editar -->
        <div style="display: flex; gap: 4px; width: 100%;">
          <button type="button" onclick="vpToggleModalAction('${vpEscapeHtml(item.name)}', '${item.zoneId}', '${vpEscapeHtml(item.zoneName)}', 'troca', '${vpEscapeHtml(item.rawName)}')" style="flex: 1; padding: 6px 4px; border-radius: 6px; font-weight: 800; font-size: 0.75rem; cursor: pointer; border: 1.5px solid ${isTroca ? '#dc2626' : '#cbd5e1'}; background: ${isTroca ? '#dc2626' : '#fff'}; color: ${isTroca ? '#fff' : '#dc2626'}; text-align: center; touch-action: manipulation;">
            ${isTroca ? '✓ Trocar' : 'Trocar'}
          </button>
          <button type="button" onclick="vpToggleModalAction('${vpEscapeHtml(item.name)}', '${item.zoneId}', '${vpEscapeHtml(item.zoneName)}', 'reparo', '${vpEscapeHtml(item.rawName)}')" style="flex: 1; padding: 6px 4px; border-radius: 6px; font-weight: 800; font-size: 0.75rem; cursor: pointer; border: 1.5px solid ${isReparo ? '#0284c7' : '#cbd5e1'}; background: ${isReparo ? '#0284c7' : '#fff'}; color: ${isReparo ? '#fff' : '#0284c7'}; text-align: center; touch-action: manipulation;">
            ${isReparo ? '✓ Reparar' : 'Reparar'}
          </button>
          <button type="button" onclick="vpModalEditObs('${vpEscapeHtml(item.name)}')" style="padding: 6px 10px; border-radius: 6px; font-weight: 700; font-size: 0.75rem; cursor: pointer; border: 1.5px solid ${hasObs ? '#2563eb' : '#cbd5e1'}; background: ${hasObs ? '#eff6ff' : '#f8fafc'}; color: ${hasObs ? '#2563eb' : '#64748b'}; flex-shrink: 0; touch-action: manipulation;" title="Adicionar ou editar observação">
            Obs
          </button>
          <button type="button" onclick="event.stopPropagation(); vpOpenEditPartModal('${vpEscapeHtml(item.rawName)}', '${vpEscapeHtml(item.name)}', '${item.zoneId}')" style="padding: 6px 10px; border-radius: 6px; font-weight: 800; font-size: 0.75rem; cursor: pointer; border: 1.5px solid #cbd5e1; background: #f8fafc; color: #1e3a8a; flex-shrink: 0; touch-action: manipulation;" title="Editar nome e categoria da peça">
            ✏️
          </button>
        </div>
      </div>
    `;
  }).join('');

  if (filtered.length > MAX_RENDER) {
    html += `
      <div style="text-align: center; padding: 10px 4px; font-size: 0.76rem; font-weight: 700; color: #64748b; background: #f8fafc; border-radius: 8px; border: 1px dashed #cbd5e1; margin-top: 4px;">
        Exibindo as 45 primeiras de ${filtered.length} peças encontradas. Digite mais letras para refinar.
      </div>
    `;
  }

  container.innerHTML = html;
}
window.vpExecuteModalSearch = vpExecuteModalSearch;

window.vpToggleModalAction = function(name, zoneId, zoneName, action, rawName) {
  const current = vpGetSelectedPart(name);
  let newAction = action;

  if (current && current.action === action) {
    vpSelectedPartsMap.delete(current.name);
    vpSelectedPartsMap.delete(name);
    newAction = null;
  } else {
    vpSelectedPartsMap.set(name, {
      name: name,
      rawName: rawName || name,
      zoneId: zoneId,
      zoneName: zoneName,
      action: action,
      obs: current ? (current.obs || '') : ''
    });
  }

  // Atualiza card na tela de trás se existir
  const card = vpFindCardEl(name);
  if (card) {
    const btnTroca = card.querySelector('.btn-trocar');
    const btnReparo = card.querySelector('.btn-reparar');

    card.classList.remove('selected-troca', 'selected-reparo');
    if (btnTroca) {
      btnTroca.classList.remove('active');
      btnTroca.style.background = '#ffffff';
      btnTroca.style.color = '#dc2626';
    }
    if (btnReparo) {
      btnReparo.classList.remove('active');
      btnReparo.style.background = '#ffffff';
      btnReparo.style.color = '#0284c7';
    }

    if (newAction === 'troca') {
      card.classList.add('selected-troca');
      card.style.borderColor = '#dc2626';
      card.style.background = '#fffafa';
      if (btnTroca) {
        btnTroca.classList.add('active');
        btnTroca.style.background = '#dc2626';
        btnTroca.style.color = '#ffffff';
      }
    } else if (newAction === 'reparo') {
      card.classList.add('selected-reparo');
      card.style.borderColor = '#0284c7';
      card.style.background = '#f0f9ff';
      if (btnReparo) {
        btnReparo.classList.add('active');
        btnReparo.style.background = '#0284c7';
        btnReparo.style.color = '#ffffff';
      }
    } else {
      card.style.borderColor = '#cbd5e1';
      card.style.background = '#ffffff';
    }

    const grid = card.parentElement;
    if (grid) {
      if (newAction) {
        const firstUnselected = grid.querySelector('.vp-part-card:not(.selected-troca):not(.selected-reparo):not(.selected-ressalva)');
        if (firstUnselected && firstUnselected !== card) {
          grid.insertBefore(card, firstUnselected);
        } else if (grid.firstElementChild !== card) {
          grid.insertBefore(card, grid.firstElementChild);
        }
      }
    }
  }

  // Atualiza modal de busca imediatamente
  const curQuery = document.getElementById('vpModalSearchInput')?.value || '';
  window.vpOnModalSearchInput(curQuery, true);

  vpUpdateTriggerButton();
  vpUpdateDockAndSheet();
  vpDebouncedSaveSelectedParts();
};

window.vpModalEditObs = function(partName) {
  const current = vpGetSelectedPart(partName);
  const oldObs = current?.obs || '';
  const newObs = prompt(`Observação para "${partName}":`, oldObs);
  if (newObs === null) return;
  if (!current) {
    vpToggleAction(partName, 'geral', 'Peças do veículo', 'troca', partName);
  }
  const updated = vpGetSelectedPart(partName);
  if (updated) {
    updated.obs = newObs.trim();
  }
  vpSaveState(false);
  const curQuery = document.getElementById('vpModalSearchInput')?.value || '';
  window.vpOnModalSearchInput(curQuery, true);
  vpUpdateTriggerButton();
  vpUpdateDockAndSheet();
};

window.vpClearSearch = function() {
  const input = document.getElementById('vpSearchInput');
  const clearBtn = document.getElementById('vpClearSearchBtn');
  if (input) input.value = '';
  if (clearBtn) clearBtn.style.display = 'none';
  vpRenderParts('');
};

window.vpSelectEditCategory = function(targetType) {
  const select = document.getElementById('vpEditTargetCategorySelect');
  if (select) select.value = targetType;
  ['carro', 'moto'].forEach(t => {
    const btn = document.getElementById(`vpTransferBtn_${t}`);
    if (btn) btn.classList.toggle('active', t === targetType);
  });
};

window.vpOpenEditPartModal = function(rawName, currentDisplayName, currentZoneId) {
  const modal = document.getElementById('vpEditPartModal');
  const origInput = document.getElementById('vpEditOriginalName');
  const nameInput = document.getElementById('vpEditNameInput');
  const zoneSelect = document.getElementById('vpEditZoneSelect');
  const customTabSelect = document.getElementById('vpEditCustomTabSelect');
  const customTabSection = document.getElementById('vpEditCustomTabSection');

  const actualRaw = rawName || currentDisplayName || '';
  const actualDisplay = currentDisplayName || rawName || '';
  const effectiveZoneId = vpGetPartEffectiveZoneId(actualRaw, currentZoneId || vpActiveZoneId);

  if (zoneSelect) {
    zoneSelect.innerHTML = vpActiveZones.map(z => `
      <option value="${z.id}" ${z.id === effectiveZoneId ? 'selected' : ''}>${z.icon} ${z.name}</option>
    `).join('');
  }

  if (origInput) origInput.value = actualRaw;
  if (nameInput) nameInput.value = actualDisplay;

  // Detecta a categoria/seção atual da peça e seleciona o botão correspondente no modal
  let partCat = vpGetPartVehicleType(actualRaw) || vpGetPartVehicleType(actualDisplay) || vpDetectedVehicleType || 'carro';
  window.vpSelectEditCategory(partCat);

  // Preenche opções de aba personalizada
  if (customTabSelect && customTabSection) {
    if (Array.isArray(vpCustomTabs) && vpCustomTabs.length > 0) {
      customTabSection.style.display = 'block';
      const containingTab = vpCustomTabs.find(t => Array.isArray(t.parts) && t.parts.some(p => (vpGetEffectivePartName(p) || '').toLowerCase() === actualDisplay.toLowerCase() || (p || '').toLowerCase() === actualRaw.toLowerCase()));
      customTabSelect.innerHTML = '<option value="">-- Nenhuma (Manter apenas na categoria de veículo) --</option>' +
        vpCustomTabs.map(t => `<option value="${t.id}" ${containingTab && containingTab.id === t.id ? 'selected' : ''}>${t.icon || '📑'} ${t.name}</option>`).join('');
    } else {
      customTabSection.style.display = 'none';
      customTabSelect.innerHTML = '<option value="">Nenhuma aba criada</option>';
    }
  }

  if (modal) modal.style.display = 'flex';
  if (nameInput) setTimeout(() => {
    nameInput.focus();
    nameInput.select();
  }, 100);
};

window.vpCloseEditPartModal = function() {
  const modal = document.getElementById('vpEditPartModal');
  if (modal) modal.style.display = 'none';
};

window.vpDeletePart = function(rawName, displayName) {
  const name = displayName || vpGetEffectivePartName(rawName);
  if (!confirm(`Deseja realmente excluir permanentemente a peça "${name}" do catálogo?`)) {
    return;
  }

  const cleanRaw = vpCleanPartDashes(rawName);
  const cleanName = vpCleanPartDashes(name);

  // Remove da lista de customizadas se estiver lá
  if (Array.isArray(vpCustomPartsList)) {
    vpCustomPartsList = vpCustomPartsList.filter(p => {
      if (!p || !p.name) return false;
      const pLower = p.name.toLowerCase();
      return pLower !== rawName.toLowerCase() && 
             pLower !== name.toLowerCase() &&
             pLower !== cleanRaw.toLowerCase() &&
             pLower !== cleanName.toLowerCase();
    });
  }

  // Adiciona à lista de deletadas
  const keysToDelete = [rawName, name, cleanRaw, cleanName];
  keysToDelete.forEach(k => {
    if (k && !vpDeletedPartsList.some(d => (d || '').toLowerCase() === k.toLowerCase())) {
      vpDeletedPartsList.push(k);
    }
  });

  // Se estiver selecionada para a vistoria atual, desmarca
  if (vpSelectedPartsMap && vpSelectedPartsMap.size > 0) {
    for (const [key] of Array.from(vpSelectedPartsMap.entries())) {
      const kLower = (key || '').toLowerCase();
      if (kLower === rawName.toLowerCase() || kLower === name.toLowerCase() ||
          kLower === cleanRaw.toLowerCase() || kLower === cleanName.toLowerCase()) {
        vpSelectedPartsMap.delete(key);
      }
    }
  }

  // Remove também da ordem customizada salva no safeStorage
  ['carro', 'moto', 'picape', 'caminhao'].forEach(type => {
    const key = 'vp_custom_order_' + type;
    try {
      let saved = getSafeStorage(key) || JSON.parse(localStorage.getItem(key) || '[]');
      if (Array.isArray(saved) && saved.length > 0) {
        const updated = saved.filter(item => {
          if (typeof item === 'string') {
            const itemLower = item.toLowerCase();
            return itemLower !== rawName.toLowerCase() && 
                   itemLower !== name.toLowerCase() &&
                   itemLower !== cleanRaw.toLowerCase() &&
                   itemLower !== cleanName.toLowerCase();
          }
          return true;
        });
        localStorage.setItem(key, JSON.stringify(updated));
        setSafeStorage(key, updated);
        setSafeStorage(key + '_backup', updated);
        setSafeStorage(key + '_permanent', updated);
      }
    } catch(err) {}
  });

  // Remove de vpNewlyAddedPartNames caso tenha sido adicionada nesta sessão
  if (typeof vpNewlyAddedPartNames !== 'undefined' && vpNewlyAddedPartNames) {
    keysToDelete.forEach(k => {
      if (k) vpNewlyAddedPartNames.delete(k.toLowerCase());
    });
  }

  // Invalida cache e recarrega catálogo em memória
  vpAllVehicleParts = null;
  vpLoadAndSortVehicleParts();

  vpSaveState(true);
  window.vpCloseEditPartModal();
  vpUpdateTriggerButton();
  vpRenderParts(document.getElementById('vpSearchInput')?.value || '');
  vpUpdateDockAndSheet();
  if (typeof showToastNotification === 'function') {
    showToastNotification(`Peça "${name}" excluída do catálogo.`, 2500);
  }
};

window.vpDeleteFromEditModal = function() {
  const origInput = document.getElementById('vpEditOriginalName');
  const nameInput = document.getElementById('vpEditNameInput');
  const rawName = origInput ? origInput.value.trim() : '';
  const displayName = nameInput ? nameInput.value.trim() : rawName;
  if (rawName || displayName) {
    window.vpDeletePart(rawName, displayName);
    if (typeof window.vpOnModalSearchInput === 'function' && document.getElementById('vpSearchModal')?.style.display !== 'none') {
      window.vpOnModalSearchInput(document.getElementById('vpModalSearchInput')?.value || '');
    }
  }
};

window.vpSaveEditPartName = function(e) {
  if (e && e.preventDefault) e.preventDefault();
  const origInput = document.getElementById('vpEditOriginalName');
  const nameInput = document.getElementById('vpEditNameInput');
  const catSelect = document.getElementById('vpEditTargetCategorySelect');
  const customTabSelect = document.getElementById('vpEditCustomTabSelect');

  const rawName = origInput ? origInput.value.trim() : '';
  const rawEntered = nameInput ? nameInput.value.trim() : '';
  const targetCat = catSelect ? catSelect.value : (vpDetectedVehicleType || 'carro');
  const selectedCustomTabId = customTabSelect ? customTabSelect.value : '';
  const newName = vpCleanPartDashes(rawEntered);

  if (!newName) {
    alert('Por favor, digite o novo nome da peça.');
    return;
  }

  const sourceName = rawName || newName;
  const oldEffectiveName = vpGetEffectivePartName(sourceName);

  // 1. Remove qualquer bloqueio anterior em vpDeletedPartsList
  vpDeletedPartsList = vpDeletedPartsList.filter(d => {
    if (!d) return false;
    const dLower = d.toLowerCase();
    const dClean = vpCleanPartDashes(d).toLowerCase();
    return dLower !== sourceName.toLowerCase() &&
           dLower !== oldEffectiveName.toLowerCase() &&
           dLower !== newName.toLowerCase() &&
           dClean !== vpCleanPartDashes(sourceName).toLowerCase() &&
           dClean !== vpCleanPartDashes(oldEffectiveName).toLowerCase() &&
           dClean !== vpCleanPartDashes(newName).toLowerCase();
  });

  // 2. Mapeamento de renomeação em todas as variações
  const keysToMap = [
    sourceName,
    vpCleanPartDashes(sourceName),
    sourceName.toLowerCase(),
    vpCleanPartDashes(sourceName).toLowerCase(),
    oldEffectiveName,
    vpCleanPartDashes(oldEffectiveName),
    oldEffectiveName.toLowerCase(),
    vpCleanPartDashes(oldEffectiveName).toLowerCase()
  ];
  keysToMap.forEach(k => {
    if (k) vpCustomPartRenamesMap[k] = newName;
  });

  // Redireciona renomeações encadeadas
  Object.keys(vpCustomPartRenamesMap).forEach(k => {
    const val = vpCustomPartRenamesMap[k];
    if (val && (
      val.toLowerCase() === sourceName.toLowerCase() ||
      val.toLowerCase() === oldEffectiveName.toLowerCase() ||
      vpCleanPartDashes(val).toLowerCase() === vpCleanPartDashes(sourceName).toLowerCase() ||
      vpCleanPartDashes(val).toLowerCase() === vpCleanPartDashes(oldEffectiveName).toLowerCase()
    )) {
      vpCustomPartRenamesMap[k] = newName;
    }
  });

  // 3. Atribui a seção/categoria de veículo para a peça (Carros, Motos, Picapes, Caminhões)
  keysToMap.forEach(k => {
    if (k) vpPartVehicleTypeMap[k] = targetCat;
  });
  vpPartVehicleTypeMap[newName] = targetCat;
  vpPartVehicleTypeMap[newName.toLowerCase()] = targetCat;
  vpPartVehicleTypeMap[vpCleanPartDashes(newName)] = targetCat;
  vpPartVehicleTypeMap[vpCleanPartDashes(newName).toLowerCase()] = targetCat;

  // 4. Grava no vpConfigGuard com TRAVA DO USUÁRIO (userLocked: true) para imunidade a atualizações
  if (!vpConfigGuard.configuredParts) vpConfigGuard.configuredParts = {};
  const guardRecord = {
    vehicleType: targetCat,
    displayName: newName,
    userLocked: true,
    customTabId: selectedCustomTabId || null,
    updatedAt: Date.now()
  };
  vpConfigGuard.configuredParts[newName.toLowerCase()] = guardRecord;
  vpConfigGuard.configuredParts[vpCleanPartDashes(newName).toLowerCase()] = guardRecord;
  vpConfigGuard.configuredParts[sourceName.toLowerCase()] = guardRecord;
  vpConfigGuard.configuredParts[oldEffectiveName.toLowerCase()] = guardRecord;

  // 5. Se a peça já existia na lista de customizadas atualiza, senão ADICIONA
  if (Array.isArray(vpCustomPartsList)) {
    const customItem = vpCustomPartsList.find(p => 
      p && p.name && (
        p.name.toLowerCase() === sourceName.toLowerCase() || 
        p.name.toLowerCase() === oldEffectiveName.toLowerCase() ||
        p.name.toLowerCase() === newName.toLowerCase() ||
        vpCleanPartDashes(p.name).toLowerCase() === vpCleanPartDashes(sourceName).toLowerCase() ||
        vpCleanPartDashes(p.name).toLowerCase() === vpCleanPartDashes(oldEffectiveName).toLowerCase()
      )
    );
    if (customItem) {
      customItem.name = newName;
      customItem.vehicleType = targetCat;
    } else {
      vpCustomPartsList.push({ name: newName, zoneId: 'geral', vehicleType: targetCat });
    }
  }

  // 6. Atualiza abas personalizadas se o usuário selecionou uma aba ou desvinculou
  if (Array.isArray(vpCustomTabs)) {
    vpCustomTabs.forEach(tab => {
      if (Array.isArray(tab.parts)) {
        tab.parts = tab.parts.map(p => {
          const pLower = (p || '').toLowerCase();
          if (pLower === sourceName.toLowerCase() || pLower === oldEffectiveName.toLowerCase() || vpCleanPartDashes(p).toLowerCase() === vpCleanPartDashes(sourceName).toLowerCase()) {
            return newName;
          }
          return p;
        });
        if (selectedCustomTabId && tab.id === selectedCustomTabId) {
          if (!tab.parts.some(p => (p || '').toLowerCase() === newName.toLowerCase())) {
            tab.parts.push(newName);
          }
        }
      }
    });
  }

  // 7. Atualiza seleção na vistoria atual se estiver marcada
  if (vpSelectedPartsMap && vpSelectedPartsMap.size > 0) {
    for (const [key, val] of Array.from(vpSelectedPartsMap.entries())) {
      const kLower = (key || '').toLowerCase();
      const kClean = vpCleanPartDashes(key).toLowerCase();
      if (kLower === sourceName.toLowerCase() || 
          kLower === oldEffectiveName.toLowerCase() ||
          kClean === vpCleanPartDashes(sourceName).toLowerCase() ||
          kClean === vpCleanPartDashes(oldEffectiveName).toLowerCase()) {
        vpSelectedPartsMap.delete(key);
        val.name = newName;
        val.rawName = sourceName;
        vpSelectedPartsMap.set(newName, val);
      }
    }
  }

  // 8. Atualiza ordem customizada salva no safeStorage e vpConfigGuard
  ['carro', 'moto', 'picape', 'caminhao'].forEach(type => {
    const orderKey = 'vp_custom_order_' + type;
    let saved = getSafeStorage(orderKey) || [];
    if (typeof saved === 'string') {
      try { saved = JSON.parse(saved); } catch(e) { saved = []; }
    }
    if (Array.isArray(saved) && saved.length > 0) {
      let changed = false;
      const updated = saved.map(item => {
        if (typeof item === 'string') {
          const itemLower = item.toLowerCase();
          const itemClean = vpCleanPartDashes(item).toLowerCase();
          if (itemLower === sourceName.toLowerCase() || 
              itemLower === oldEffectiveName.toLowerCase() ||
              itemClean === vpCleanPartDashes(sourceName).toLowerCase() ||
              itemClean === vpCleanPartDashes(oldEffectiveName).toLowerCase()) {
            changed = true;
            return newName;
          }
        }
        return item;
      });
      if (type === targetCat && !updated.some(item => typeof item === 'string' && item.toLowerCase() === newName.toLowerCase())) {
        updated.push(newName);
        changed = true;
      }
      if (type !== targetCat) {
        const filtered = updated.filter(item => typeof item === 'string' && item.toLowerCase() !== newName.toLowerCase() && item.toLowerCase() !== sourceName.toLowerCase());
        if (filtered.length !== updated.length) {
          changed = true;
        }
      }
      if (changed) {
        try { localStorage.setItem(orderKey, JSON.stringify(updated)); } catch(err) {}
        setSafeStorage(orderKey, updated);
        setSafeStorage(orderKey + '_backup', updated);
        setSafeStorage(orderKey + '_permanent', updated);
        if (!vpConfigGuard.customOrders) vpConfigGuard.customOrders = {};
        vpConfigGuard.customOrders[type] = updated;
      }
    }
  });

  // 9. Atualiza estatísticas de uso se houver
  if (vpUsageStats) {
    const oldScore = vpUsageStats[sourceName.toLowerCase()] || vpUsageStats[oldEffectiveName.toLowerCase()] || 0;
    if (oldScore > 0) {
      vpUsageStats[newName.toLowerCase()] = Math.max(vpUsageStats[newName.toLowerCase()] || 0, oldScore);
    }
  }

  // 10. Invalida cache e recarrega ordenação e catálogo em memória
  vpAllVehicleParts = null;
  vpLoadAndSortVehicleParts();

  // 11. Salva estado persistente e re-renderiza interface
  vpSaveState(true);
  window.vpCloseEditPartModal();
  vpUpdateTriggerButton();
  vpRenderParts(document.getElementById('vpSearchInput')?.value || '');
  if (typeof window.vpOnModalSearchInput === 'function' && document.getElementById('vpSearchModal')?.style.display !== 'none') {
    window.vpOnModalSearchInput(document.getElementById('vpModalSearchInput')?.value || '');
  }
  vpRenderTabsNavBar();
  vpUpdateDockAndSheet();
  if (typeof showToastNotification === 'function') {
    showToastNotification(`Peça "${newName}" salva e configurada com sucesso!`, 2500);
  }
};

window.vpUpdateCustomCatRadioUI = function() {
  const checked = document.querySelector('input[name="vpCustomCategory"]:checked')?.value || 'carro';
  ['carro', 'moto'].forEach(t => {
    const label = document.getElementById(`vpCustomCatLabel_${t}`);
    if (label) label.classList.toggle('active', t === checked);
  });
};

window.vpOpenAddCustomModal = function() {
  const nameInput = document.getElementById('vpCustomNameInput');
  const obsInput = document.getElementById('vpCustomObsInput');
  if (nameInput) nameInput.value = '';
  if (obsInput) obsInput.value = '';

  // Seleciona a categoria ativa do veículo como padrão
  const currentType = vpDetectedVehicleType || 'carro';
  const radio = document.getElementById(`vpCustomCat_${currentType}`);
  if (radio) radio.checked = true;
  window.vpUpdateCustomCatRadioUI();

  const modal = document.getElementById('vpAddCustomModal');
  if (modal) modal.style.display = 'flex';
  if (nameInput) setTimeout(() => nameInput.focus(), 100);
};

window.vpCloseAddCustomModal = function() {
  const modal = document.getElementById('vpAddCustomModal');
  if (modal) modal.style.display = 'none';
};

window.vpUpdateCustomSideCheckboxes = function(changedSide) {
  const cbNone = document.getElementById('vpCustomSide_none');
  const cbLd = document.getElementById('vpCustomSide_ld');
  const cbLe = document.getElementById('vpCustomSide_le');
  const lblNone = document.getElementById('vpCustomSideLabel_none');
  const lblLd = document.getElementById('vpCustomSideLabel_ld');
  const lblLe = document.getElementById('vpCustomSideLabel_le');
  const preview = document.getElementById('vpCustomSidePreview');

  if (changedSide === 'none' && cbNone?.checked) {
    if (cbLd) cbLd.checked = false;
    if (cbLe) cbLe.checked = false;
  } else if ((changedSide === 'ld' || changedSide === 'le') && (cbLd?.checked || cbLe?.checked)) {
    if (cbNone) cbNone.checked = false;
  } else if (!cbLd?.checked && !cbLe?.checked && cbNone) {
    cbNone.checked = true;
  }

  if (lblNone) {
    lblNone.style.border = cbNone?.checked ? '1.5px solid #2563eb' : '1.5px solid #cbd5e1';
    lblNone.style.background = cbNone?.checked ? '#eff6ff' : '#ffffff';
  }
  if (lblLd) {
    lblLd.style.border = cbLd?.checked ? '1.5px solid #2563eb' : '1.5px solid #cbd5e1';
    lblLd.style.background = cbLd?.checked ? '#eff6ff' : '#ffffff';
  }
  if (lblLe) {
    lblLe.style.border = cbLe?.checked ? '1.5px solid #2563eb' : '1.5px solid #cbd5e1';
    lblLe.style.background = cbLe?.checked ? '#eff6ff' : '#ffffff';
  }

  const baseName = (document.getElementById('vpCustomNameInput')?.value || 'Peça').trim();
  if (preview) {
    if (cbLd?.checked && cbLe?.checked) {
      preview.style.display = 'block';
      preview.textContent = `Serão cadastradas 2 peças: "${baseName} LD" e "${baseName} LE"`;
    } else if (cbLd?.checked) {
      preview.style.display = 'block';
      preview.textContent = `Será cadastrada 1 peça: "${baseName} LD"`;
    } else if (cbLe?.checked) {
      preview.style.display = 'block';
      preview.textContent = `Será cadastrada 1 peça: "${baseName} LE"`;
    } else {
      preview.style.display = 'none';
    }
  }
};

window.vpSaveCustomPart = function(e) {
  e.preventDefault();
  const nameInput = document.getElementById('vpCustomNameInput');
  const obsInput = document.getElementById('vpCustomObsInput');
  const actionRadio = document.querySelector('input[name="vpCustomAction"]:checked');
  const catRadio = document.querySelector('input[name="vpCustomCategory"]:checked');

  const rawName = nameInput ? nameInput.value.trim() : '';
  const obs = obsInput ? obsInput.value.trim() : '';
  const action = actionRadio ? actionRadio.value : 'troca'; // 'troca' | 'reparo' | 'catalogo'
  const vehicleCategory = catRadio ? catRadio.value : (vpDetectedVehicleType || 'carro');

  if (!rawName) return;

  const cbLd = document.getElementById('vpCustomSide_ld')?.checked;
  const cbLe = document.getElementById('vpCustomSide_le')?.checked;

  const namesToCreate = [];
  if (cbLd && cbLe) {
    namesToCreate.push(`${rawName} LD`, `${rawName} LE`);
  } else if (cbLd) {
    namesToCreate.push(`${rawName} LD`);
  } else if (cbLe) {
    namesToCreate.push(`${rawName} LE`);
  } else {
    namesToCreate.push(rawName);
  }

  namesToCreate.forEach(name => {
    // 1. Remove de vpDeletedPartsList caso tenha sido excluída anteriormente
    vpDeletedPartsList = vpDeletedPartsList.filter(d => (d || '').toLowerCase() !== name.toLowerCase());

    // 2. Registra o mapeamento de categoria de veículo (sempre 'carro' ou 'moto')
    const finalCat = (vehicleCategory === 'moto') ? 'moto' : 'carro';
    vpPartVehicleTypeMap[name] = finalCat;
    vpPartVehicleTypeMap[name.toLowerCase()] = finalCat;

    // 3. Salva permanentemente no catálogo customizado com ID e timestamp
    const nowTime = Date.now();
    const existingIdx = vpCustomPartsList.findIndex(p => (p.name || '').toLowerCase() === name.toLowerCase());
    if (existingIdx >= 0) {
      vpCustomPartsList[existingIdx].name = name;
      vpCustomPartsList[existingIdx].zoneId = 'geral';
      vpCustomPartsList[existingIdx].vehicleType = finalCat;
      vpCustomPartsList[existingIdx].updatedAtTime = nowTime;
      if (!vpCustomPartsList[existingIdx].id) {
        vpCustomPartsList[existingIdx].id = 'cp_' + nowTime + '_' + Math.random().toString(36).substr(2, 6);
      }
    } else {
      vpCustomPartsList.push({
        id: 'cp_' + nowTime + '_' + Math.random().toString(36).substr(2, 6),
        name: name,
        zoneId: 'geral',
        vehicleType: finalCat,
        updatedAtTime: nowTime
      });
    }

    // 3b. Se o usuário estiver dentro de uma sub-aba personalizada, adiciona também nela!
    if (vpActiveCustomTabId && Array.isArray(vpCustomTabs)) {
      const activeTab = vpCustomTabs.find(t => t.id === vpActiveCustomTabId);
      if (activeTab) {
        if (!Array.isArray(activeTab.parts)) activeTab.parts = [];
        const hasIt = activeTab.parts.some(p => {
          const pName = typeof p === 'string' ? p : (p?.name || p?.rawName || '');
          return (pName || '').toLowerCase().trim() === name.toLowerCase().trim();
        });
        if (!hasIt) {
          activeTab.parts.push(name);
        }
      }
    }

    // 4. Se a ação for troca ou reparo, adiciona também à seleção da vistoria atual
    if (action === 'troca' || action === 'reparo') {
      vpSelectedPartsMap.set(name, {
        name: name,
        rawName: name,
        zoneId: 'geral',
        zoneName: 'Peças do veículo',
        action: action,
        obs: obs
      });
    }

    // 5. Marca para exibir o badge "✨ Nova" somente enquanto a aba de peças estiver aberta nesta sessão
    if (typeof vpNewlyAddedPartNames !== 'undefined' && vpNewlyAddedPartNames) {
      vpNewlyAddedPartNames.add(name.toLowerCase());
      vpNewlyAddedPartNames.add(vpCleanPartDashes(name).toLowerCase());
    }
  });

  // 6. Invalida cache e recarrega catálogo em memória
  vpAllVehicleParts = null;
  vpLoadAndSortVehicleParts();

  // 7. Salva estado persistente (localStorage + Android Native SQLite + Push to Cloud)
  vpSaveState(true);
  window.vpCloseAddCustomModal();
  if (typeof window.vpOnModalSearchInput === 'function' && document.getElementById('vpSearchModal')?.style.display !== 'none') {
    window.vpOnModalSearchInput(document.getElementById('vpModalSearchInput')?.value || '');
  }

  if (vpActiveCategory !== 'FAVORITOS') {
    vpActiveCategory = 'PECAS';
  }

  vpUpdateTriggerButton();
  vpRenderParts();
  vpUpdateDockAndSheet();

  if (typeof showToastNotification === 'function') {
    showToastNotification(`✓ ${namesToCreate.length} peça(s) cadastrada(s) no catálogo com sucesso!`, 2500);
  }
};

function vpEscapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Sincronização em tempo real da digitação da placa / modelo com o detector de veículo (com debounce para digitação e deleção fluida em 60fps)
if (typeof plateInput !== 'undefined' && plateInput) {
  let plateInputDebounceTimer = null;
  let lastProcessedPlateText = '';

  plateInput.addEventListener('input', () => {
    const text = plateInput.value.trim();

    // Atualiza imediatamente o título se o modal estiver aberto, sem rodar recálculo pesado
    const titleDisplay = document.getElementById('vpVehicleTitle');
    if (titleDisplay && document.getElementById('vehiclePartsModal')?.style.display !== 'none') {
      titleDisplay.textContent = text || 'Partes do Veículo';
    }

    if (plateInputDebounceTimer) {
      clearTimeout(plateInputDebounceTimer);
    }

    plateInputDebounceTimer = setTimeout(() => {
      if (text === lastProcessedPlateText) return;
      lastProcessedPlateText = text;
      if (!text) return;
      const isCurrentlyMoto = typeof selectedType !== 'undefined' && selectedType === 'Moto';
      let type = vpDetectVehicleTypeFromText(text);

      // Se o usuário já selecionou a aba Moto no formulário, mantém o tipo como moto mesmo digitando apenas a placa
      if (isCurrentlyMoto && type === 'carro') {
        type = 'moto';
      }

      // Sincroniza o tipo de veículo ativo para o seletor APENAS se o tipo realmente mudou
      if (typeof vpDetectedVehicleType !== 'undefined' && type !== vpDetectedVehicleType) {
        if (typeof window.vpSetVehicleType === 'function') {
          window.vpSetVehicleType(type, false, true);
        }
      }

      // 1. Atualiza rótulo do botão de partes se existir
      const btnSpan = document.querySelector('.btn-open-parts-selector span');
      if (btnSpan) {
        if (type === 'moto') {
          btnSpan.textContent = '🏍️ Selecionar Partes da Moto (Zonas)';
        } else if (type === 'caminhao') {
          btnSpan.textContent = '🚛 Selecionar Partes do Caminhão (Zonas)';
        } else if (type === 'picape') {
          btnSpan.textContent = '🛻 Selecionar Partes da Picape (Zonas)';
        } else {
          btnSpan.textContent = '🚗 Selecionar Partes do Veículo (Zonas)';
        }
      }

      // 2. Sincroniza aba principal do formulário (detecta Moto se digitar explicitamente modelo de moto)
      if (typeof vistoriaTypeTabs !== 'undefined' && vistoriaTypeTabs) {
        if (type === 'moto' && !isCurrentlyMoto && (selectedType === 'Inicial' || !selectedType)) {
          selectedType = 'Moto';
          vistoriaTypeTabs.querySelectorAll('.tab-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.type === 'Moto');
          });
          if (typeof typeInput !== 'undefined' && typeInput) typeInput.value = 'Moto';
          if (typeof updateVistoriaFormTitle === 'function') updateVistoriaFormTitle();
          if (typeof renderDynamicSurveyFields === 'function') renderDynamicSurveyFields();
        }
      }
    }, 250);
  });
}

// Monitoramento diário automático: reseta o status 'enviado' somente das supervisões na virada do dia
function refreshSupervisoesIfDayChanged() {
  if (typeof checkAndResetSupervisoesDaily === 'function' && checkAndResetSupervisoesDaily(supervisoes)) {
    saveSupervisoes();
    if (typeof renderSupervisaoReport === 'function') {
      renderSupervisaoReport();
    }
    if (typeof render === 'function') {
      render();
    }
  }
}
window.addEventListener('focus', refreshSupervisoesIfDayChanged);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    refreshSupervisoesIfDayChanged();
  }
});
setInterval(refreshSupervisoesIfDayChanged, 60000);



// BACKUP & RESTAURAÇÃO COMPLETA DO CATÁLOGO DE PEÇAS
window.vpExportCatalogJson = function() {
  try {
    const data = {
      app: 'Gestão de Vistorias',
      exportDate: new Date().toISOString(),
      customParts: vpCustomPartsList,
      renames: vpCustomPartRenamesMap,
      zoneOverrides: vpPartZoneOverridesMap,
      vehicleTypeMap: vpPartVehicleTypeMap,
      deletedParts: vpDeletedPartsList,
      usageStats: vpUsageStats,
      customTabs: vpCustomTabs
    };
    const jsonStr = JSON.stringify(data, null, 2);
    const filename = 'backup_catalogo_pecas_' + new Date().toISOString().slice(0, 10) + '.json';
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToastNotification('Backup do catálogo de peças exportado com sucesso!', 3000);
  } catch (err) {
    alert('Erro ao exportar catálogo: ' + err.message);
  }
};

window.vpImportCatalogJson = function() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.onchange = function(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(evt) {
      try {
        const parsed = JSON.parse(evt.target.result);
        let importedCount = 0;
        if (Array.isArray(parsed.customParts)) {
          parsed.customParts.forEach(p => {
            if (p && p.name && !vpCustomPartsList.some(cp => cp.name.toLowerCase() === p.name.toLowerCase())) {
              vpCustomPartsList.push({ name: p.name, zoneId: p.zoneId || 'dianteira', vehicleType: p.vehicleType || 'all' });
              importedCount++;
            }
          });
        }
        if (parsed.renames && typeof parsed.renames === 'object') {
          Object.assign(vpCustomPartRenamesMap, parsed.renames);
        }
        if (parsed.zoneOverrides && typeof parsed.zoneOverrides === 'object') {
          Object.assign(vpPartZoneOverridesMap, parsed.zoneOverrides);
        }
        if (parsed.vehicleTypeMap && typeof parsed.vehicleTypeMap === 'object') {
          Object.assign(vpPartVehicleTypeMap, parsed.vehicleTypeMap);
        }
        if (Array.isArray(parsed.customTabs)) {
          parsed.customTabs.forEach(t => {
            if (t && t.id && !vpCustomTabs.some(ct => ct.id === t.id)) {
              vpCustomTabs.push(t);
            }
          });
        }
        vpSaveState(true);
        if (typeof vpRenderTabsNavBar === 'function') vpRenderTabsNavBar();
        vpRenderParts(document.getElementById('vpSearchInput')?.value || '');
        alert('Sucesso! ' + importedCount + ' peças importadas e salvas com segurança no catálogo!');
      } catch (err) {
        alert('Erro ao importar arquivo de catálogo: ' + err.message);
      }
    };
    reader.readAsText(file);
  };
  input.click();
};

// ==========================================
// MÓDULO: AGENDAR VISTORIA COM SEGURADO (WHATSAPP)
// ==========================================
window.openAgendarModal = function() {
  const modal = document.getElementById('agendarVistoriaModal');
  if (!modal) return;

  // Popula o select de seguradoras com a seta (Clube Auto sempre em primeiro)
  const selectEl = document.getElementById('agendarSeguradoraSelect');
  if (selectEl) {
    const list = [];
    list.push('clube auto'); // Padrão em primeiro

    // Carrega da variável em memória 'insurers' ou de 'getSafeStorage'
    let rawInsurers = [];
    try {
      if (typeof insurers !== 'undefined' && Array.isArray(insurers)) {
        rawInsurers = insurers;
      } else if (typeof getSafeStorage === 'function') {
        rawInsurers = getSafeStorage('web-system-insurers-v1', []);
      }
    } catch (e) {
      console.warn('Erro ao carregar seguradoras para agendamento:', e);
    }

    if (Array.isArray(rawInsurers)) {
      rawInsurers.forEach(ins => {
        const name = (typeof ins === 'string' ? ins : (ins?.name || '')).trim();
        if (name && !list.some(d => d.toLowerCase() === name.toLowerCase())) {
          list.push(name);
        }
      });
    }

    selectEl.innerHTML = list.map((s, idx) => `
      <option value="${vpEscapeHtml(s)}" ${idx === 0 ? 'selected' : ''}>
        ${idx === 0 ? '⭐ Clube Auto (Padrão)' : '🏢 ' + vpEscapeHtml(s)}
      </option>
    `).join('') + '<option value="__OUTRA__">✏️ Outra seguradora (digitar)...</option>';

    const customInput = document.getElementById('agendarSeguradoraCustomInput');
    if (customInput) {
      customInput.value = '';
      customInput.style.display = 'none';
    }
  }

  // Preenche data padrão (amanhã) se estiver vazio
  const dtPicker = document.getElementById('agendarDataPicker');
  const dtTexto = document.getElementById('agendarDataTexto');
  if (dtPicker && !dtPicker.value) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const y = tomorrow.getFullYear();
    const m = String(tomorrow.getMonth() + 1).padStart(2, '0');
    const d = String(tomorrow.getDate()).padStart(2, '0');
    dtPicker.value = `${y}-${m}-${d}`;
    window.onAgendarDateChange(dtPicker.value);
  }

  window.updateAgendarPreview();
  modal.style.display = 'flex';
};

window.closeAgendarModal = function() {
  const modal = document.getElementById('agendarVistoriaModal');
  if (modal) modal.style.display = 'none';
};

window.onAgendarSeguradoraSelectChange = function(val) {
  const customInput = document.getElementById('agendarSeguradoraCustomInput');
  if (val === '__OUTRA__') {
    if (customInput) {
      customInput.style.display = 'block';
      setTimeout(() => customInput.focus(), 80);
    }
  } else {
    if (customInput) customInput.style.display = 'none';
  }
  window.updateAgendarPreview();
};

window.setAgendarHorario = function(text) {
  const horInput = document.getElementById('agendarHorarioInput');
  if (horInput) horInput.value = text;
  window.updateAgendarPreview();
};

window.onAgendarDateChange = function(dateVal) {
  if (!dateVal) return;
  const parts = dateVal.split('-');
  if (parts.length !== 3) return;
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10) - 1;
  const d = parseInt(parts[2], 10);
  const dateObj = new Date(y, m, d);
  const days = ['domingo', 'segunda feira', 'terça feira', 'quarta feira', 'quinta feira', 'sexta feira', 'sábado'];
  const dayName = days[dateObj.getDay()] || '';
  const dayStr = String(d).padStart(2, '0');
  const monthStr = String(m + 1).padStart(2, '0');
  const result = `${dayName} ${dayStr}/${monthStr}`;
  const txt = document.getElementById('agendarDataTexto');
  if (txt) txt.value = result;
  window.updateAgendarPreview();
};

window.generateAgendarMessage = function() {
  const cliente = (document.getElementById('agendarClienteNome')?.value || '').trim() || '[Nome do Segurado]';
  const selectVal = document.getElementById('agendarSeguradoraSelect')?.value || 'clube auto';
  let seguradora = selectVal;
  if (selectVal === '__OUTRA__') {
    seguradora = (document.getElementById('agendarSeguradoraCustomInput')?.value || '').trim() || 'clube auto';
  }

  const veiculo = (document.getElementById('agendarVeiculo')?.value || '').trim() || '[Veículo - Cor]';
  const placa = (document.getElementById('agendarPlaca')?.value || '').trim().toUpperCase() || '[Placa]';
  const dataTexto = (document.getElementById('agendarDataTexto')?.value || '').trim() || '[Data]';
  const horario = (document.getElementById('agendarHorarioInput')?.value || '').trim() || 'entre 8 e 12:00';
  const endereco = (document.getElementById('agendarEndereco')?.value || '').trim() || '[Endereço]';
  const bairro = (document.getElementById('agendarBairro')?.value || '').trim() || '[Bairro]';
  const cidade = (document.getElementById('agendarCidade')?.value || '').trim() || '[Cidade]';

  return `Bom dia senhor (a) ${cliente}, me chamo Diego, sou vistoriador da RL Vistorias que presta serviço para a ${seguradora} , tdb ? \n\n` +
    `Meu contato é referente a vistoria do veiculo :\n\n` +
    `Veículo: ${veiculo} \n` +
    `Placa: ${placa}   \n\n\n` +
    `Podemos estar agendando para ${dataTexto} ${horario} \n\n` +
    `Confirma tambem se o endereço esta correto por favor: \n\n` +
    ` Endereço: ${endereco} \n` +
    `Bairro: ${bairro} \n` +
    `Cidade: ${cidade} \n\n` +
    `Ai é area de risco? \nO local eh tranquilo pra entrar de moto ?`;
};

window.updateAgendarPreview = function() {
  const area = document.getElementById('agendarPreviewText');
  if (area) {
    area.value = window.generateAgendarMessage();
  }
};

window.enviarAgendarWhatsApp = function() {
  const rawWhats = (document.getElementById('agendarClienteWhats')?.value || '').trim();
  const digits = rawWhats.replace(/\D/g, '');
  if (!digits || digits.length < 10) {
    alert('Por favor, informe o número de WhatsApp do segurado com DDD (ex: 21999998888).');
    document.getElementById('agendarClienteWhats')?.focus();
    return;
  }
  const fullPhone = digits.startsWith('55') ? digits : ('55' + digits);
  const msg = window.generateAgendarMessage();

  // Garante cópia do texto na área de transferência para colar facilmente
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(msg).catch(() => {});
  }

  // 1. Prioridade: Se estiver rodando no novo APK com método openWhatsAppNumber direto
  if (window.AndroidInterface && typeof window.AndroidInterface.openWhatsAppNumber === 'function') {
    try {
      window.AndroidInterface.openWhatsAppNumber(fullPhone, msg);
      return;
    } catch (e) {
      console.warn('Erro ao chamar AndroidInterface.openWhatsAppNumber:', e);
    }
  }

  // 2. Se a interface nativa tiver openExternalUrl (abre link externo sem tela branca no WebView)
  if (window.AndroidInterface && typeof window.AndroidInterface.openExternalUrl === 'function') {
    try {
      const waUrl = 'https://api.whatsapp.com/send?phone=' + fullPhone + '&text=' + encodeURIComponent(msg);
      window.AndroidInterface.openExternalUrl(waUrl);
      return;
    } catch (e) {
      console.warn('Erro ao chamar AndroidInterface.openExternalUrl:', e);
    }
  }

  // 3. Compatibilidade OTA com APK instalado atualmente (sem exigir reinstalação):
  // Dispara o WhatsApp nativo através de shareVistoriaWhatsAppText já compilado no aparelho
  if (window.AndroidInterface && typeof window.AndroidInterface.shareVistoriaWhatsAppText === 'function') {
    try {
      if (typeof showToastNotification === 'function') {
        showToastNotification('Texto copiado! Escolha a conversa no WhatsApp para enviar.', 3500);
      }
      window.AndroidInterface.shareVistoriaWhatsAppText('Agendamento', msg);
      return;
    } catch (e) {
      console.warn('Erro ao chamar AndroidInterface.shareVistoriaWhatsAppText:', e);
    }
  }

  // 3. Fallback genérico para AndroidInterface.shareText se disponível
  if (window.AndroidInterface && typeof window.AndroidInterface.shareText === 'function') {
    try {
      window.AndroidInterface.shareText('Agendar Vistoria', msg);
      return;
    } catch (e) {
      console.warn('Erro ao chamar AndroidInterface.shareText:', e);
    }
  }

  // 4. Se estiver no navegador Web Desktop (Chrome/Edge/Firefox)
  const encoded = encodeURIComponent(msg);
  const waUrl = `https://api.whatsapp.com/send?phone=${fullPhone}&text=${encoded}`;
  window.open(waUrl, '_blank');
};

window.copiarAgendarMensagem = function() {
  const msg = window.generateAgendarMessage();
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(msg).then(() => {
      if (typeof showToastNotification === 'function') {
        showToastNotification('✓ Mensagem copiada com sucesso!', 2500);
      } else {
        alert('Mensagem copiada para a área de transferência!');
      }
    }).catch(() => {
      const area = document.getElementById('agendarPreviewText');
      if (area) {
        area.select();
        document.execCommand('copy');
        alert('Mensagem copiada!');
      }
    });
  } else {
    const area = document.getElementById('agendarPreviewText');
    if (area) {
      area.select();
      document.execCommand('copy');
      alert('Mensagem copiada!');
    }
  }
};

const VP_TIRE_ORDER_MAP = [
  { prefix: 'pneu_dd', label: 'Pneu D.D.' },
  { prefix: 'pneu_de', label: 'Pneu D.E.' },
  { prefix: 'pneu_td', label: 'Pneu T.D.' },
  { prefix: 'pneu_te', label: 'Pneu T.E.' },
  { prefix: 'estepe', label: 'Estepe' }
];

function vpGetFilledTires() {
  const filled = [];
  VP_TIRE_ORDER_MAP.forEach(t => {
    const mInp = document.querySelector(`input[name="${t.prefix}_marca"]`);
    const sInp = document.querySelector(`input[name="${t.prefix}_medida"]`);
    const mVal = mInp ? mInp.value.trim() : '';
    const sVal = sInp ? sInp.value.trim() : '';
    if (mVal || sVal) {
      filled.push({
        prefix: t.prefix,
        label: t.label,
        marca: mVal,
        medida: sVal
      });
    }
  });
  return filled;
}

window.vpCloseTireCopyModal = function() {
  const modal = document.getElementById('vpTireCopyModal');
  if (modal) modal.style.display = 'none';
};

window.vpApplyTireCopy = function(sourcePrefix, targetPrefix) {
  window.vpCloseTireCopyModal();

  const sourceItem = VP_TIRE_ORDER_MAP.find(t => t.prefix === sourcePrefix);
  const targetItem = VP_TIRE_ORDER_MAP.find(t => t.prefix === targetPrefix);

  const srcMarcaInp = document.querySelector(`input[name="${sourcePrefix}_marca"]`);
  const srcMedidaInp = document.querySelector(`input[name="${sourcePrefix}_medida"]`);
  const sourceMarca = srcMarcaInp ? srcMarcaInp.value.trim() : '';
  const sourceMedida = srcMedidaInp ? srcMedidaInp.value.trim() : '';

  if (targetPrefix === 'ALL') {
    const formatted = (sourceMedida && typeof formatTireSize === 'function') ? formatTireSize(sourceMedida) : sourceMedida;
    VP_TIRE_ORDER_MAP.forEach(t => {
      const mInp = document.querySelector(`input[name="${t.prefix}_marca"]`);
      const sInp = document.querySelector(`input[name="${t.prefix}_medida"]`);
      if (mInp && sourceMarca) {
        mInp.value = sourceMarca;
        mInp.style.borderColor = '#16a34a';
        mInp.style.background = '#f0fdf4';
        setTimeout(() => { mInp.style.borderColor = '#cbd5e1'; mInp.style.background = '#ffffff'; }, 700);
      }
      if (sInp && formatted) {
        sInp.value = formatted;
        sInp.style.borderColor = '#16a34a';
        sInp.style.background = '#f0fdf4';
        setTimeout(() => { sInp.style.borderColor = '#cbd5e1'; sInp.style.background = '#ffffff'; }, 700);
      }
    });

    const infoParts = [];
    if (sourceMarca) infoParts.push(sourceMarca);
    if (formatted) infoParts.push(formatted);
    if (typeof showToastNotification === 'function') {
      showToastNotification(`✓ Dados do ${sourceItem?.label || 'pneu'} (${infoParts.join(' ')}) copiados para TODOS!`, 2400);
    }
    return;
  }

  const tgtMarcaInp = document.querySelector(`input[name="${targetPrefix}_marca"]`);
  const tgtMedidaInp = document.querySelector(`input[name="${targetPrefix}_medida"]`);

  if (tgtMarcaInp && sourceMarca) {
    tgtMarcaInp.value = sourceMarca;
    tgtMarcaInp.style.borderColor = '#16a34a';
    tgtMarcaInp.style.background = '#f0fdf4';
    setTimeout(() => { tgtMarcaInp.style.borderColor = '#cbd5e1'; tgtMarcaInp.style.background = '#ffffff'; }, 700);
  }

  if (tgtMedidaInp && sourceMedida) {
    const formatted = typeof formatTireSize === 'function' ? formatTireSize(sourceMedida) : sourceMedida;
    tgtMedidaInp.value = formatted;
    tgtMedidaInp.style.borderColor = '#16a34a';
    tgtMedidaInp.style.background = '#f0fdf4';
    setTimeout(() => { tgtMedidaInp.style.borderColor = '#cbd5e1'; tgtMedidaInp.style.background = '#ffffff'; }, 700);
  }

  const infoParts = [];
  if (sourceMarca) infoParts.push(sourceMarca);
  if (sourceMedida) infoParts.push(sourceMedida);

  if (typeof showToastNotification === 'function') {
    showToastNotification(`✓ Copiado de ${sourceItem?.label} para ${targetItem?.label}: ${infoParts.join(' ')}`, 2200);
  }
};

window.vpCopyTireToSingle = function(targetPrefix) {
  const targetItem = VP_TIRE_ORDER_MAP.find(t => t.prefix === targetPrefix);
  const targetLabel = targetItem ? targetItem.label : 'este pneu';

  // Obtém todos os outros pneus que têm dados
  const otherFilled = vpGetFilledTires().filter(t => t.prefix !== targetPrefix);

  if (otherFilled.length === 0) {
    if (typeof showToastNotification === 'function') {
      showToastNotification('⚠️ Nenhum outro pneu possui marca ou medida preenchida ainda.', 2500);
    } else {
      alert('Nenhum outro pneu possui marca ou medida preenchida ainda.');
    }
    return;
  }

  // Se tem apenas 1 outro pneu preenchido, copia dele DIRETO sem precisar de modal
  if (otherFilled.length === 1) {
    window.vpApplyTireCopy(otherFilled[0].prefix, targetPrefix);
    return;
  }

  // Se tem 2 ou mais outros pneus com dados (ex: DD com Pirelli e DE com Goodyear),
  // abre o seletor rápido para o usuário escolher exatamente de qual pneu deseja copiar!
  const modal = document.getElementById('vpTireCopyModal');
  const titleEl = document.getElementById('vpTireCopyModalTitle');
  const descEl = document.getElementById('vpTireCopyModalDesc');
  const listEl = document.getElementById('vpTireCopyOptionsList');

  if (!modal || !listEl) {
    window.vpApplyTireCopy(otherFilled[0].prefix, targetPrefix);
    return;
  }

  if (titleEl) titleEl.innerHTML = `<span>📋</span> Copiar para <b>${targetLabel}</b>`;
  if (descEl) descEl.textContent = `De qual pneu deseja copiar a marca e medida para o ${targetLabel}?`;

  listEl.innerHTML = otherFilled.map(t => {
    const info = [t.marca, t.medida].filter(Boolean).join(' • ') || '(Sem dados)';
    return `
      <button 
        type="button" 
        onclick="vpApplyTireCopy('${t.prefix}', '${targetPrefix}')" 
        style="padding: 10px 14px; border-radius: 10px; border: 1.5px solid #cbd5e1; background: #ffffff; text-align: left; cursor: pointer; display: flex; align-items: center; justify-content: space-between; gap: 8px; transition: all 0.15s; touch-action: manipulation; box-shadow: 0 1px 2px rgba(0,0,0,0.03);"
        onmouseover="this.style.background='#eff6ff'; this.style.borderColor='#2563eb';"
        onmouseout="this.style.background='#ffffff'; this.style.borderColor='#cbd5e1';"
      >
        <div style="min-width: 0;">
          <div style="font-size: 0.86rem; font-weight: 800; color: #1e3a8a;">🚗 ${t.label}</div>
          <div style="font-size: 0.80rem; font-weight: 700; color: #475569; margin-top: 2px;">${escapeHtml(info)}</div>
        </div>
        <span style="font-size: 0.76rem; font-weight: 800; color: #2563eb; background: #eff6ff; padding: 4px 8px; border-radius: 6px; white-space: nowrap; flex-shrink: 0;">
          Copiar ➔
        </span>
      </button>
    `;
  }).join('');

  modal.style.display = 'flex';
};

window.vpCopyTireToAll = function() {
  const allFilled = vpGetFilledTires();

  if (allFilled.length === 0) {
    if (typeof showToastNotification === 'function') {
      showToastNotification('⚠️ Digite a marca ou medida em pelo menos um pneu primeiro.', 2500);
    } else {
      alert('Digite a marca ou medida em pelo menos um pneu primeiro.');
    }
    return;
  }

  // Se tem apenas 1 pneu preenchido, replica ele para todos direto
  if (allFilled.length === 1) {
    window.vpApplyTireCopy(allFilled[0].prefix, 'ALL');
    return;
  }

  // Se tem 2 ou mais com dados diferentes, abre o modal perguntando qual deles quer usar como modelo
  const modal = document.getElementById('vpTireCopyModal');
  const titleEl = document.getElementById('vpTireCopyModalTitle');
  const descEl = document.getElementById('vpTireCopyModalDesc');
  const listEl = document.getElementById('vpTireCopyOptionsList');

  if (!modal || !listEl) {
    window.vpApplyTireCopy(allFilled[0].prefix, 'ALL');
    return;
  }

  if (titleEl) titleEl.innerHTML = `<span>📋</span> Copiar para <b>TODOS os Pneus</b>`;
  if (descEl) descEl.textContent = `Qual pneu você deseja usar como modelo para copiar para todos?`;

  listEl.innerHTML = allFilled.map(t => {
    const info = [t.marca, t.medida].filter(Boolean).join(' • ') || '(Sem dados)';
    return `
      <button 
        type="button" 
        onclick="vpApplyTireCopy('${t.prefix}', 'ALL')" 
        style="padding: 10px 14px; border-radius: 10px; border: 1.5px solid #cbd5e1; background: #ffffff; text-align: left; cursor: pointer; display: flex; align-items: center; justify-content: space-between; gap: 8px; transition: all 0.15s; touch-action: manipulation; box-shadow: 0 1px 2px rgba(0,0,0,0.03);"
        onmouseover="this.style.background='#eff6ff'; this.style.borderColor='#2563eb';"
        onmouseout="this.style.background='#ffffff'; this.style.borderColor='#cbd5e1';"
      >
        <div style="min-width: 0;">
          <div style="font-size: 0.86rem; font-weight: 800; color: #1e3a8a;">🚗 Usar dados do ${t.label}</div>
          <div style="font-size: 0.80rem; font-weight: 700; color: #475569; margin-top: 2px;">${escapeHtml(info)}</div>
        </div>
        <span style="font-size: 0.76rem; font-weight: 800; color: #16a34a; background: #dcfce7; padding: 4px 8px; border-radius: 6px; white-space: nowrap; flex-shrink: 0;">
          Aplicar a Todos ➔
        </span>
      </button>
    `;
  }).join('');

  modal.style.display = 'flex';
};

window.vpCopyTireMeasure = function(fromPrefix) {
  window.vpCopyTireToSingle(fromPrefix);
};

// ============================================================
// MÓDULO VALOR KM (Valor KM Rodado & Valor Combustível)
// ============================================================
const VALOR_KM_STORAGE_KEY = 'vistoria_valor_km_state_v1';
const DEFAULT_VALOR_KM_RATE = '0,50';

function createDefaultValorKmState() {
  return {
    activeSubTab: 'km-rodado',
    companyId: '',
    reference: '',
    baseAddress: '',
    mirrorVolta: true,
    idaSaida: '',
    idaChegada: '',
    voltaSaida: '',
    voltaChegada: '',
    kmIda: '',
    kmVolta: '',
    rates: [DEFAULT_VALOR_KM_RATE],
    fuelTotalKm: '',
    fuelTotalKmManual: false,
    fuelKmPerLiter: '',
    fuelPricePerLiter: '',
    recentAddresses: []
  };
}

let valorKmState = createDefaultValorKmState();
let valorKmLoadedOnce = false;

function loadValorKmState() {
  if (valorKmLoadedOnce) return;
  valorKmLoadedOnce = true;

  let raw = null;
  try {
    raw = localStorage.getItem(VALOR_KM_STORAGE_KEY);
  } catch (e) {}

  if (!raw && window.AndroidInterface && typeof window.AndroidInterface.getNativeData === 'function') {
    try {
      const nativeRaw = window.AndroidInterface.getNativeData(VALOR_KM_STORAGE_KEY);
      if (nativeRaw && nativeRaw.trim().startsWith('{')) raw = nativeRaw;
    } catch (e) {}
  }

  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        valorKmState = { ...createDefaultValorKmState(), ...parsed };
      }
    } catch (e) {}
  }

  if (!Array.isArray(valorKmState.rates) || valorKmState.rates.length === 0) {
    valorKmState.rates = [DEFAULT_VALOR_KM_RATE];
  }
  if (!Array.isArray(valorKmState.recentAddresses)) {
    valorKmState.recentAddresses = [];
  }
}

function saveValorKmState() {
  try {
    const jsonStr = JSON.stringify(valorKmState);
    localStorage.setItem(VALOR_KM_STORAGE_KEY, jsonStr);
    if (window.AndroidInterface && typeof window.AndroidInterface.saveNativeData === 'function') {
      try {
        window.AndroidInterface.saveNativeData(VALOR_KM_STORAGE_KEY, jsonStr);
      } catch (e) {}
    }
  } catch (e) {}
}

function parseValorKmNumber(raw) {
  if (raw === null || raw === undefined) return NaN;
  let str = String(raw).trim();
  if (!str) return NaN;
  if (str.includes('.') && str.includes(',')) {
    str = str.replace(/\./g, '').replace(',', '.');
  } else {
    str = str.replace(',', '.');
  }
  str = str.replace(/[^0-9.-]/g, '');
  const num = parseFloat(str);
  return Number.isFinite(num) && num >= 0 ? num : NaN;
}

function formatValorKmDecimal(val, minDec = 2, maxDec = 2) {
  const num = Number.isFinite(val) ? val : 0;
  return num.toLocaleString('pt-BR', { minimumFractionDigits: minDec, maximumFractionDigits: maxDec });
}

function formatValorKmCurrency(val) {
  return `R$ ${formatValorKmDecimal(val, 2, 2)}`;
}

function formatValorKmDistance(val) {
  const num = Number.isFinite(val) ? val : 0;
  return Number.isInteger(num) ? String(num) : formatValorKmDecimal(num, 0, 2);
}

function getValorKmAddressCandidates() {
  loadValorKmState();
  const seen = new Set();
  const candidates = [];
  const pushUnique = (addr, count) => {
    const trimmed = addr ? String(addr).trim() : '';
    const norm = normalizeSearchText(trimmed);
    if (!trimmed || !norm || seen.has(norm)) return;
    seen.add(norm);
    candidates.push({ label: trimmed, count });
  };
  if (valorKmState.baseAddress) pushUnique(valorKmState.baseAddress, 100);
  (valorKmState.recentAddresses || []).forEach((addr, idx) => {
    pushUnique(addr, Math.max(1, 50 - idx));
  });
  return candidates;
}
window.getValorKmAddressCandidates = getValorKmAddressCandidates;

function recordValorKmRecentAddresses() {
  const inputs = [
    valorKmState.idaSaida,
    valorKmState.idaChegada,
    valorKmState.voltaSaida,
    valorKmState.voltaChegada
  ];
  let changed = false;
  inputs.forEach((raw) => {
    const addr = raw ? String(raw).trim() : '';
    if (!addr || addr.length < 4) return;
    const norm = normalizeSearchText(addr);
    const existingIdx = valorKmState.recentAddresses.findIndex((a) => normalizeSearchText(a) === norm);
    if (existingIdx !== -1) {
      valorKmState.recentAddresses.splice(existingIdx, 1);
    }
    valorKmState.recentAddresses.unshift(addr);
    changed = true;
  });
  if (valorKmState.recentAddresses.length > 15) {
    valorKmState.recentAddresses = valorKmState.recentAddresses.slice(0, 15);
  }
  if (changed) saveValorKmState();
}

function getSelectedValorKmCompanyName() {
  if (!valorKmState.companyId || !Array.isArray(companies)) return '';
  const found = companies.find((c) => String(c.id) === String(valorKmState.companyId));
  return found ? found.name : '';
}

function getValorKmTripTotals() {
  const kmIdaNum = parseValorKmNumber(valorKmState.kmIda);
  const kmVoltaNum = parseValorKmNumber(valorKmState.kmVolta);
  const kmIda = Number.isFinite(kmIdaNum) ? kmIdaNum : 0;
  const kmVolta = Number.isFinite(kmVoltaNum) ? kmVoltaNum : 0;
  const totalKm = kmIda + kmVolta;

  const filledRates = (valorKmState.rates || [])
    .map((raw, idx) => ({ idx, raw, val: parseValorKmNumber(raw) }))
    .filter((entry) => Number.isFinite(entry.val) && entry.val > 0)
    .map((entry) => ({
      ...entry,
      totalValue: totalKm * entry.val
    }));

  return { kmIda, kmVolta, totalKm, filledRates };
}

function getValorKmFuelTotals() {
  const kmNum = parseValorKmNumber(valorKmState.fuelTotalKm);
  const kmlNum = parseValorKmNumber(valorKmState.fuelKmPerLiter);
  const priceNum = parseValorKmNumber(valorKmState.fuelPricePerLiter);

  const totalKm = Number.isFinite(kmNum) ? kmNum : 0;
  const kmPerLiter = Number.isFinite(kmlNum) ? kmlNum : 0;
  const pricePerLiter = Number.isFinite(priceNum) ? priceNum : 0;
  const liters = (totalKm > 0 && kmPerLiter > 0) ? (totalKm / kmPerLiter) : 0;
  const totalCost = liters * pricePerLiter;

  return { totalKm, kmPerLiter, pricePerLiter, liters, totalCost };
}

function populateValorKmCompanySelect() {
  const selectEl = document.getElementById('vkCompanySelect');
  if (!selectEl) return;
  const opts = ['<option value="">Geral (sem empresa)</option>'];
  if (Array.isArray(companies)) {
    companies.forEach((c) => {
      opts.push(`<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`);
    });
  }
  selectEl.innerHTML = opts.join('');
  if (valorKmState.companyId && Array.isArray(companies) && companies.some((c) => String(c.id) === String(valorKmState.companyId))) {
    selectEl.value = valorKmState.companyId;
  } else {
    selectEl.value = '';
  }
}

function syncValorKmInputsFromState() {
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val || '';
  };

  setVal('vkReferenceInput', valorKmState.reference);
  setVal('vkIdaSaida', valorKmState.idaSaida);
  setVal('vkIdaChegada', valorKmState.idaChegada);
  setVal('vkVoltaSaida', valorKmState.voltaSaida);
  setVal('vkVoltaChegada', valorKmState.voltaChegada);
  setVal('vkKmIda', valorKmState.kmIda);
  setVal('vkKmVolta', valorKmState.kmVolta);
  setVal('vkFuelTotalKm', valorKmState.fuelTotalKm);
  setVal('vkFuelKmPerLiter', valorKmState.fuelKmPerLiter);
  setVal('vkFuelPricePerLiter', valorKmState.fuelPricePerLiter);

  const mirrorBtn = document.getElementById('vkMirrorVoltaBtn');
  if (mirrorBtn) {
    mirrorBtn.classList.toggle('is-active', Boolean(valorKmState.mirrorVolta));
  }
  const useBaseBtn = document.getElementById('vkUseBaseBtn');
  if (useBaseBtn) {
    useBaseBtn.style.display = valorKmState.baseAddress ? 'inline-flex' : 'none';
  }
}

function renderValorKmRatesList() {
  const listEl = document.getElementById('vkRatesList');
  if (!listEl) return;

  const { totalKm } = getValorKmTripTotals();
  const canRemove = valorKmState.rates.length > 1;

  listEl.innerHTML = valorKmState.rates.map((rateStr, idx) => {
    const num = parseValorKmNumber(rateStr);
    const hasTotal = Number.isFinite(num) && num > 0 && totalKm > 0;
    const totalTxt = hasTotal ? `= ${formatValorKmCurrency(totalKm * num)}` : '—';
    const removeBtnHtml = canRemove
      ? `<button type="button" class="valor-km-rate-remove-btn" onclick="removeValorKmRate(${idx})" aria-label="Remover opção">✕</button>`
      : '';

    return `
      <div class="valor-km-rate-row">
        <span class="valor-km-rate-prefix">R$</span>
        <input type="text" inputmode="decimal" class="vk-rate-input valor-km-rate-input" data-rate-idx="${idx}" value="${escapeHtml(rateStr)}" oninput="onValorKmRateInput(${idx}, this.value)" placeholder="0,00" />
        <span class="valor-km-rate-line-total" data-rate-preview="${idx}">${escapeHtml(totalTxt)}</span>
        ${removeBtnHtml}
      </div>
    `;
  }).join('');
}

function updateValorKmRateLinePreviews() {
  const { totalKm } = getValorKmTripTotals();
  valorKmState.rates.forEach((rateStr, idx) => {
    const previewSpan = document.querySelector(`[data-rate-preview="${idx}"]`);
    if (!previewSpan) return;
    const num = parseValorKmNumber(rateStr);
    previewSpan.textContent = (Number.isFinite(num) && num > 0 && totalKm > 0)
      ? `= ${formatValorKmCurrency(totalKm * num)}`
      : '—';
  });
}

function updateValorKmTotalBanner() {
  const banner = document.getElementById('vkTotalKmBanner');
  if (!banner) return;
  const { kmIda, kmVolta, totalKm } = getValorKmTripTotals();
  if (kmIda > 0 && kmVolta > 0) {
    banner.innerHTML = `${formatValorKmDistance(kmIda)} km ida + ${formatValorKmDistance(kmVolta)} km volta = <strong>${formatValorKmDistance(totalKm)} km</strong>`;
  } else {
    banner.innerHTML = `Total: <strong>${formatValorKmDistance(totalKm)} km</strong>`;
  }
}

function renderValorKmRodadoPreview() {
  updateValorKmTotalBanner();
  updateValorKmRateLinePreviews();

  const box = document.getElementById('vkRodadoPreviewBox');
  if (!box) return;

  const { kmIda, kmVolta, totalKm, filledRates } = getValorKmTripTotals();
  const hasIdaAddr = Boolean((valorKmState.idaSaida || '').trim() || (valorKmState.idaChegada || '').trim());
  const hasVoltaAddr = Boolean((valorKmState.voltaSaida || '').trim() || (valorKmState.voltaChegada || '').trim()) && (kmVolta > 0 || !valorKmState.mirrorVolta || hasIdaAddr);
  const companyName = getSelectedValorKmCompanyName();
  const refText = getValorKmFormattedPlateLabel();

  let html = `<div class="valor-km-preview-title">Resumo KM Rodado</div>`;
  if (companyName || refText) {
    const metaParts = [companyName, refText].filter(Boolean);
    html += `<div style="font-size: 0.78rem; font-weight: 700; color: #475569; margin-bottom: 8px;">${escapeHtml(metaParts.join(' • '))}</div>`;
  }

  if (hasIdaAddr || hasVoltaAddr) {
    html += `<div style="font-weight: 800; color: #0f172a; margin-bottom: 6px;">Endereço</div>`;
    if (valorKmState.idaSaida.trim()) {
      html += `<div style="margin-bottom: 4px;"><b>Saída:</b> ${escapeHtml(valorKmState.idaSaida.trim())}</div>`;
    }
    if (valorKmState.idaChegada.trim()) {
      html += `<div style="margin-bottom: 6px;"><b>Chegada:</b> ${escapeHtml(valorKmState.idaChegada.trim())}</div>`;
    }
    if (hasVoltaAddr && (valorKmState.voltaSaida.trim() || valorKmState.voltaChegada.trim()) && kmVolta > 0) {
      if (valorKmState.voltaSaida.trim()) {
        html += `<div style="margin-bottom: 4px;"><b>Saída (Volta):</b> ${escapeHtml(valorKmState.voltaSaida.trim())}</div>`;
      }
      if (valorKmState.voltaChegada.trim()) {
        html += `<div style="margin-bottom: 6px;"><b>Chegada (Volta):</b> ${escapeHtml(valorKmState.voltaChegada.trim())}</div>`;
      }
    }
  }

  if (kmIda > 0) html += `<div><b>${formatValorKmDistance(kmIda)} km</b> ida</div>`;
  if (kmVolta > 0) html += `<div><b>${formatValorKmDistance(kmVolta)} km</b> volta</div>`;

  html += `<div class="valor-km-preview-divider"></div>`;
  html += `<div style="font-size: 0.96rem; font-weight: 800; color: #1e40af; margin-bottom: 6px;">${formatValorKmDistance(totalKm)} km</div>`;

  if (totalKm <= 0 || filledRates.length === 0) {
    html += `<div style="font-size: 0.8rem; color: #64748b; font-style: italic;">Preencha a quilometragem (KM) para calcular os valores acima.</div>`;
  } else {
    html += filledRates.map((item) => `
      <div class="valor-km-preview-option-row">
        <span>${formatValorKmDistance(totalKm)} × ${formatValorKmDecimal(item.val, 2, 2)}</span>
        <span style="color: #059669;">${formatValorKmCurrency(item.totalValue)}</span>
      </div>
    `).join('');
  }

  box.innerHTML = html;
}

function renderValorKmCombustivelPreview() {
  const pullBtn = document.getElementById('vkPullTotalKmBtn');
  const { totalKm: rodadoTotal } = getValorKmTripTotals();
  if (pullBtn) {
    if (rodadoTotal > 0) {
      pullBtn.style.display = 'inline-flex';
      pullBtn.textContent = `🔄 Puxar ${formatValorKmDistance(rodadoTotal)} km`;
    } else {
      pullBtn.style.display = 'none';
    }
  }

  const box = document.getElementById('vkCombustivelPreviewBox');
  if (!box) return;

  const { totalKm, kmPerLiter, pricePerLiter, liters, totalCost } = getValorKmFuelTotals();
  const companyName = getSelectedValorKmCompanyName();
  const refText = getValorKmFormattedPlateLabel();

  let html = `<div class="valor-km-preview-title">Resumo Combustível</div>`;
  if (companyName || refText) {
    const metaParts = [companyName, refText].filter(Boolean);
    html += `<div style="font-size: 0.78rem; font-weight: 700; color: #475569; margin-bottom: 8px;">${escapeHtml(metaParts.join(' • '))}</div>`;
  }

  html += `
    <div class="valor-km-preview-option-row">
      <span>Total KM</span>
      <span>${formatValorKmDistance(totalKm)} km</span>
    </div>
    <div class="valor-km-preview-option-row">
      <span>Consumo (KM por litro)</span>
      <span>${kmPerLiter > 0 ? `${formatValorKmDecimal(kmPerLiter, 1, 2)} km/L` : '—'}</span>
    </div>
    <div class="valor-km-preview-option-row">
      <span>Litros estimados (Total ÷ KM/L)</span>
      <span>${liters > 0 ? `${formatValorKmDecimal(liters, 2, 2)} L` : '—'}</span>
    </div>
    <div class="valor-km-preview-option-row">
      <span>Valor do Combustível</span>
      <span>${pricePerLiter > 0 ? `${formatValorKmCurrency(pricePerLiter)} / L` : '—'}</span>
    </div>
  `;

  if (totalKm > 0 && kmPerLiter > 0 && pricePerLiter > 0) {
    html += `
      <div style="font-size: 0.76rem; color: #64748b; margin-top: 8px; text-align: center;">
        (${formatValorKmDistance(totalKm)} ÷ ${formatValorKmDecimal(kmPerLiter, 1, 2)}) × ${formatValorKmCurrency(pricePerLiter)}
      </div>
      <div class="valor-km-fuel-highlight">
        <span>Total Combustível</span>
        <span>${formatValorKmCurrency(totalCost)}</span>
      </div>
    `;
  } else {
    html += `<div style="font-size: 0.8rem; color: #64748b; font-style: italic; margin-top: 8px;">Preencha Total KM, KM por litro e Valor do combustível para ver o total.</div>`;
  }

  box.innerHTML = html;
}

function initValorKmSection() {
  loadValorKmState();
  if (!valorKmState.idaSaida && valorKmState.baseAddress) {
    valorKmState.idaSaida = valorKmState.baseAddress;
    if (valorKmState.mirrorVolta) {
      valorKmState.voltaChegada = valorKmState.baseAddress;
    }
  }
  populateValorKmCompanySelect();
  syncValorKmInputsFromState();
  renderValorKmRatesList();
  switchValorKmSubTab(valorKmState.activeSubTab || 'km-rodado', false);
}
window.initValorKmSection = initValorKmSection;

function switchValorKmSubTab(subTab, shouldSave = true) {
  loadValorKmState();
  const target = subTab === 'combustivel' ? 'combustivel' : 'km-rodado';
  valorKmState.activeSubTab = target;

  if (target === 'combustivel' && !valorKmState.fuelTotalKmManual) {
    const { totalKm } = getValorKmTripTotals();
    if (totalKm > 0) {
      valorKmState.fuelTotalKm = formatValorKmDistance(totalKm);
      const fuelInput = document.getElementById('vkFuelTotalKm');
      if (fuelInput) fuelInput.value = valorKmState.fuelTotalKm;
    }
  }

  const rodadoBtn = document.getElementById('vkSubTabRodado');
  const combBtn = document.getElementById('vkSubTabCombustivel');
  const rodadoPanel = document.getElementById('vkPanelRodado');
  const combPanel = document.getElementById('vkPanelCombustivel');

  if (rodadoBtn) rodadoBtn.classList.toggle('active', target === 'km-rodado');
  if (combBtn) combBtn.classList.toggle('active', target === 'combustivel');
  if (rodadoPanel) rodadoPanel.hidden = target !== 'km-rodado';
  if (combPanel) combPanel.hidden = target !== 'combustivel';

  if (typeof closeAllCompactSuggestions === 'function') {
    closeAllCompactSuggestions();
  }

  if (target === 'km-rodado') {
    renderValorKmRodadoPreview();
  } else {
    renderValorKmCombustivelPreview();
  }

  if (shouldSave) saveValorKmState();
}
window.switchValorKmSubTab = switchValorKmSubTab;

function formatValorKmPlateInput(rawValue, prevValue = '') {
  const raw = String(rawValue || '').toUpperCase();
  const prev = String(prevValue || '').toUpperCase();
  const clean = raw.replace(/[^A-Z0-9]/g, '').slice(0, 7);
  if (clean.length > 3) {
    return `${clean.slice(0, 3)}-${clean.slice(3)}`;
  }
  if (clean.length === 3) {
    if (raw.length < prev.length && prev.endsWith('-')) {
      return clean;
    }
    if (raw.endsWith('-') || raw.length > prev.length) {
      return `${clean}-`;
    }
  }
  return clean;
}

function getValorKmFormattedPlateLabel() {
  const clean = String(valorKmState.reference || '').trim().replace(/-$/, '');
  return clean ? `Placa: ${clean}` : '';
}

function onValorKmMetaChanged() {
  const compSelect = document.getElementById('vkCompanySelect');
  const refInput = document.getElementById('vkReferenceInput');
  valorKmState.companyId = compSelect ? compSelect.value : '';
  if (refInput) {
    const formattedPlate = formatValorKmPlateInput(refInput.value, valorKmState.reference);
    if (refInput.value !== formattedPlate) {
      refInput.value = formattedPlate;
    }
    valorKmState.reference = formattedPlate;
  } else {
    valorKmState.reference = '';
  }
  saveValorKmState();
  renderValorKmRodadoPreview();
  renderValorKmCombustivelPreview();
}
window.onValorKmMetaChanged = onValorKmMetaChanged;

function onValorKmAddressOrKmInput(field, rawValue) {
  valorKmState[field] = rawValue;

  if (field === 'voltaSaida' || field === 'voltaChegada' || field === 'kmVolta') {
    if (valorKmState.mirrorVolta) {
      valorKmState.mirrorVolta = false;
      const mirrorBtn = document.getElementById('vkMirrorVoltaBtn');
      if (mirrorBtn) mirrorBtn.classList.remove('is-active');
    }
  } else if (valorKmState.mirrorVolta) {
    if (field === 'idaSaida') {
      valorKmState.voltaChegada = rawValue;
      const el = document.getElementById('vkVoltaChegada');
      if (el) el.value = rawValue;
    } else if (field === 'idaChegada') {
      valorKmState.voltaSaida = rawValue;
      const el = document.getElementById('vkVoltaSaida');
      if (el) el.value = rawValue;
    } else if (field === 'kmIda') {
      valorKmState.kmVolta = rawValue;
      const el = document.getElementById('vkKmVolta');
      if (el) el.value = rawValue;
    }
  }

  if ((field === 'kmIda' || field === 'kmVolta') && !valorKmState.fuelTotalKmManual) {
    const { totalKm } = getValorKmTripTotals();
    valorKmState.fuelTotalKm = totalKm > 0 ? formatValorKmDistance(totalKm) : '';
    const fuelEl = document.getElementById('vkFuelTotalKm');
    if (fuelEl) fuelEl.value = valorKmState.fuelTotalKm;
  }

  if (field !== 'kmIda' && field !== 'kmVolta' && typeof clearValorKmRouteOptions === 'function') {
    clearValorKmRouteOptions();
  }

  renderValorKmRodadoPreview();
  renderValorKmCombustivelPreview();
  saveValorKmState();
}
window.onValorKmAddressOrKmInput = onValorKmAddressOrKmInput;

function toggleValorKmMirrorVolta() {
  valorKmState.mirrorVolta = !valorKmState.mirrorVolta;
  if (valorKmState.mirrorVolta) {
    valorKmState.voltaSaida = valorKmState.idaChegada;
    valorKmState.voltaChegada = valorKmState.idaSaida;
    valorKmState.kmVolta = valorKmState.kmIda;
    syncValorKmInputsFromState();
  } else {
    const mirrorBtn = document.getElementById('vkMirrorVoltaBtn');
    if (mirrorBtn) mirrorBtn.classList.remove('is-active');
  }
  if (!valorKmState.fuelTotalKmManual) {
    const { totalKm } = getValorKmTripTotals();
    valorKmState.fuelTotalKm = totalKm > 0 ? formatValorKmDistance(totalKm) : '';
    const fuelEl = document.getElementById('vkFuelTotalKm');
    if (fuelEl) fuelEl.value = valorKmState.fuelTotalKm;
  }
  if (typeof clearValorKmRouteOptions === 'function') {
    clearValorKmRouteOptions();
  }
  renderValorKmRodadoPreview();
  renderValorKmCombustivelPreview();
  saveValorKmState();
}
window.toggleValorKmMirrorVolta = toggleValorKmMirrorVolta;

function saveValorKmBaseAddress() {
  const addr = (valorKmState.idaSaida || '').trim();
  if (!addr) {
    if (typeof showToastNotification === 'function') {
      showToastNotification('Digite primeiro o endereço em Saída (Ida) para salvar como base.', 2400);
    }
    return;
  }
  valorKmState.baseAddress = addr;
  recordValorKmRecentAddresses();
  saveValorKmState();
  syncValorKmInputsFromState();
  if (typeof showToastNotification === 'function') {
    showToastNotification('✓ Endereço base salvo com sucesso!', 2000);
  }
}
window.saveValorKmBaseAddress = saveValorKmBaseAddress;

function applyValorKmBaseAddress() {
  if (!valorKmState.baseAddress) return;
  valorKmState.idaSaida = valorKmState.baseAddress;
  const el = document.getElementById('vkIdaSaida');
  if (el) el.value = valorKmState.baseAddress;
  if (valorKmState.mirrorVolta) {
    valorKmState.voltaChegada = valorKmState.baseAddress;
    const voltaEl = document.getElementById('vkVoltaChegada');
    if (voltaEl) voltaEl.value = valorKmState.baseAddress;
  }
  if (typeof clearValorKmRouteOptions === 'function') {
    clearValorKmRouteOptions();
  }
  renderValorKmRodadoPreview();
  saveValorKmState();
}
window.applyValorKmBaseAddress = applyValorKmBaseAddress;

function clearValorKmVoltaOnly() {
  valorKmState.mirrorVolta = false;
  valorKmState.voltaSaida = '';
  valorKmState.voltaChegada = '';
  valorKmState.kmVolta = '0';
  syncValorKmInputsFromState();
  if (!valorKmState.fuelTotalKmManual) {
    const { totalKm } = getValorKmTripTotals();
    valorKmState.fuelTotalKm = totalKm > 0 ? formatValorKmDistance(totalKm) : '';
    const fuelEl = document.getElementById('vkFuelTotalKm');
    if (fuelEl) fuelEl.value = valorKmState.fuelTotalKm;
  }
  if (typeof clearValorKmRouteOptions === 'function') {
    clearValorKmRouteOptions();
  }
  renderValorKmRodadoPreview();
  renderValorKmCombustivelPreview();
  saveValorKmState();
}
window.clearValorKmVoltaOnly = clearValorKmVoltaOnly;

function resetValorKmTrip() {
  valorKmState.mirrorVolta = true;
  valorKmState.idaSaida = valorKmState.baseAddress || '';
  valorKmState.idaChegada = '';
  valorKmState.voltaSaida = '';
  valorKmState.voltaChegada = valorKmState.idaSaida;
  valorKmState.kmIda = '';
  valorKmState.kmVolta = '';
  valorKmState.rates = [DEFAULT_VALOR_KM_RATE];
  if (!valorKmState.fuelTotalKmManual) {
    valorKmState.fuelTotalKm = '';
  }
  if (typeof clearValorKmRouteOptions === 'function') {
    clearValorKmRouteOptions();
  }
  syncValorKmInputsFromState();
  renderValorKmRatesList();
  renderValorKmRodadoPreview();
  renderValorKmCombustivelPreview();
  saveValorKmState();
}
window.resetValorKmTrip = resetValorKmTrip;

function addValorKmRate() {
  const inputs = document.querySelectorAll('#vkRatesList input.vk-rate-input');
  if (inputs.length > 0) {
    valorKmState.rates = Array.from(inputs).map((inp) => inp.value);
  }

  let baseCents = 40;
  for (let i = valorKmState.rates.length - 1; i >= 0; i--) {
    const num = parseValorKmNumber(valorKmState.rates[i]);
    if (Number.isFinite(num) && num >= 0) {
      baseCents = Math.round(num * 100);
      break;
    }
  }

  const nextStr = ((baseCents + 10) / 100).toFixed(2).replace('.', ',');
  valorKmState.rates.push(nextStr);

  renderValorKmRatesList();
  renderValorKmRodadoPreview();
  saveValorKmState();
}
window.addValorKmRate = addValorKmRate;

function onValorKmRateInput(idx, rawValue) {
  valorKmState.rates[idx] = rawValue;
  renderValorKmRodadoPreview();
  saveValorKmState();
}
window.onValorKmRateInput = onValorKmRateInput;

function removeValorKmRate(idx) {
  if (valorKmState.rates.length <= 1) return;
  valorKmState.rates.splice(idx, 1);
  renderValorKmRatesList();
  renderValorKmRodadoPreview();
  saveValorKmState();
}
window.removeValorKmRate = removeValorKmRate;

function onValorKmFuelInput(field, rawValue) {
  valorKmState[field] = rawValue;
  if (field === 'fuelTotalKm') {
    valorKmState.fuelTotalKmManual = Boolean(String(rawValue || '').trim());
  }
  renderValorKmCombustivelPreview();
  saveValorKmState();
}
window.onValorKmFuelInput = onValorKmFuelInput;

function pullTotalKmToFuel() {
  const { totalKm } = getValorKmTripTotals();
  valorKmState.fuelTotalKmManual = false;
  valorKmState.fuelTotalKm = totalKm > 0 ? formatValorKmDistance(totalKm) : '';
  const el = document.getElementById('vkFuelTotalKm');
  if (el) el.value = valorKmState.fuelTotalKm;
  renderValorKmCombustivelPreview();
  saveValorKmState();
}
window.pullTotalKmToFuel = pullTotalKmToFuel;

function createValorKmPdfDoc({ title, companyName, referenceText }) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF('portrait', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(30, 64, 175);
  doc.rect(0, 0, pageWidth, 26, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(255, 255, 255);
  doc.text(title, pageWidth / 2, 11.5, { align: 'center' });

  const nowStr = new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  const subParts = [companyName, referenceText, `Gerado em ${nowStr}`].filter(Boolean);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(219, 234, 254);
  doc.text(subParts.join('  |  '), pageWidth / 2, 19.5, { align: 'center' });

  return { doc, startY: 34, pageWidth };
}

function shareGeneratedPdfDoc(doc, filename, shareTitle, shareText) {
  try {
    if (window.AndroidInterface && typeof window.AndroidInterface.sharePdf === 'function') {
      const base64Pdf = doc.output('datauristring').split(',')[1];
      window.AndroidInterface.sharePdf(filename, base64Pdf);
      return;
    }

    const pdfBlob = doc.output('blob');
    const file = new File([pdfBlob], filename, { type: 'application/pdf' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({
        files: [file],
        title: shareTitle,
        text: shareText
      }).catch(() => doc.save(filename));
    } else {
      doc.save(filename);
    }
  } catch (err) {
    console.error('Erro ao compartilhar PDF Valor KM:', err);
    doc.save(filename);
  }
}

function shareGeneratedImageCanvas(canvas, filename, shareTitle, shareText) {
  try {
    const pngDataUrl = canvas.toDataURL('image/png');
    const base64Png = pngDataUrl.split(',')[1];

    if (window.AndroidInterface && typeof window.AndroidInterface.shareImage === 'function') {
      window.AndroidInterface.shareImage(filename, base64Png);
      return;
    }

    if (
      window.AndroidInterface &&
      typeof window.AndroidInterface.savePhotoSync === 'function' &&
      typeof window.AndroidInterface.startShare === 'function'
    ) {
      const tempFolder = '__KM_SHARE__';
      try {
        if (typeof window.AndroidInterface.deleteInspectionFolder === 'function') {
          window.AndroidInterface.deleteInspectionFolder(tempFolder);
        }
      } catch (e) {}
      const jpgBase64 = canvas.toDataURL('image/jpeg', 0.95).split(',')[1];
      const jpgFilename = filename.replace(/\.png$/i, '.jpg');
      const saved = window.AndroidInterface.savePhotoSync(tempFolder, jpgFilename, jpgBase64);
      if (saved) {
        window.AndroidInterface.startShare(tempFolder, shareText);
        return;
      }
    }

    canvas.toBlob((blob) => {
      if (!blob) return;
      const file = new File([blob], filename, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({
          files: [file],
          title: shareTitle,
          text: shareText
        }).catch(() => {
          const a = document.createElement('a');
          a.href = pngDataUrl;
          a.download = filename;
          a.click();
        });
      } else {
        const a = document.createElement('a');
        a.href = pngDataUrl;
        a.download = filename;
        a.click();
      }
    }, 'image/png');
  } catch (err) {
    console.error('Erro ao compartilhar imagem Valor KM:', err);
  }
}

function wrapCanvasTextLines(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function buildValorKmReportCanvas({ title, companyName, referenceText, infoLines = [], sections = [], optionRows = [], highlightFooter = null }) {
  const width = 1080;
  const padX = 56;
  const cardPadX = 34;
  const innerWidth = width - padX * 2 - cardPadX * 2;

  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');

  const preparedSections = sections.map((sec) => {
    const linesOut = [];
    sec.entries.forEach((entry) => {
      mCtx.font = 'bold 25px sans-serif';
      const labelText = entry.label ? `${entry.label}: ` : '';
      const fullText = `${labelText}${entry.value}`;
      const wrapped = wrapCanvasTextLines(mCtx, fullText, innerWidth);
      wrapped.forEach((line, lIdx) => {
        linesOut.push({ line, isFirstOfEntry: lIdx === 0, labelText });
      });
    });
    return { heading: sec.heading, linesOut };
  });

  let totalHeight = 170;
  if (companyName || referenceText) totalHeight += 48;
  preparedSections.forEach((sec) => {
    if (!sec.linesOut.length) return;
    totalHeight += 54 + sec.linesOut.length * 36 + 24;
  });
  if (infoLines.length > 0) {
    totalHeight += 36 + infoLines.length * 40 + 26;
  }
  if (optionRows.length > 0) {
    totalHeight += 42 + optionRows.length * 64 + 24;
  }
  if (highlightFooter) {
    totalHeight += 96;
  }
  totalHeight += 70;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = totalHeight;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, width, totalHeight);

  const drawRoundRect = (x, y, w, h, r, fill, stroke = null) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  };

  drawRoundRect(padX, 34, width - padX * 2, totalHeight - 86, 22, '#ffffff', '#cbd5e1');

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(padX + 22, 34);
  ctx.arcTo(width - padX, 34, width - padX, 148, 22);
  ctx.lineTo(width - padX, 148);
  ctx.lineTo(padX, 148);
  ctx.lineTo(padX, 56);
  ctx.arcTo(padX, 34, padX + 22, 34, 22);
  ctx.closePath();
  ctx.fillStyle = '#1e40af';
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 36px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, width / 2, 92);

  const nowStr = new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  ctx.fillStyle = '#dbeafe';
  ctx.font = 'bold 21px sans-serif';
  ctx.fillText(`Gerado em ${nowStr}`, width / 2, 128);

  let y = 186;
  ctx.textAlign = 'left';

  if (companyName || referenceText) {
    const metaText = [companyName, referenceText].filter(Boolean).join('  •  ');
    drawRoundRect(padX + cardPadX, y - 28, innerWidth, 44, 10, '#eff6ff', '#bfdbfe');
    ctx.fillStyle = '#1e3a8a';
    ctx.font = 'bold 23px sans-serif';
    ctx.fillText(metaText, padX + cardPadX + 16, y + 2);
    y += 50;
  }

  preparedSections.forEach((sec) => {
    if (!sec.linesOut.length) return;
    const blockH = 48 + sec.linesOut.length * 36 + 16;
    drawRoundRect(padX + cardPadX, y - 10, innerWidth, blockH, 14, '#f8fafc', '#e2e8f0');

    ctx.fillStyle = '#1e40af';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(sec.heading, padX + cardPadX + 20, y + 26);

    let lineY = y + 66;
    sec.linesOut.forEach((item) => {
      if (item.isFirstOfEntry && item.labelText) {
        ctx.font = 'bold 24px sans-serif';
        ctx.fillStyle = '#0f172a';
        const lw = ctx.measureText(item.labelText).width;
        ctx.fillText(item.labelText, padX + cardPadX + 20, lineY);
        ctx.font = '24px sans-serif';
        ctx.fillStyle = '#334155';
        ctx.fillText(item.line.slice(item.labelText.length), padX + cardPadX + 20 + lw, lineY);
      } else {
        ctx.font = '24px sans-serif';
        ctx.fillStyle = '#334155';
        ctx.fillText(item.line, padX + cardPadX + 20, lineY);
      }
      lineY += 36;
    });
    y += blockH + 22;
  });

  if (infoLines.length > 0) {
    infoLines.forEach((line) => {
      ctx.font = line.bold ? 'bold 28px sans-serif' : '25px sans-serif';
      ctx.fillStyle = line.color || '#0f172a';
      ctx.fillText(line.left, padX + cardPadX + 8, y);
      if (line.right) {
        ctx.textAlign = 'right';
        ctx.fillText(line.right, width - padX - cardPadX - 8, y);
        ctx.textAlign = 'left';
      }
      y += 40;
    });
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(padX + cardPadX, y - 12);
    ctx.lineTo(width - padX - cardPadX, y - 12);
    ctx.stroke();
    ctx.setLineDash([]);
    y += 22;
  }

  optionRows.forEach((row) => {
    drawRoundRect(padX + cardPadX, y - 34, innerWidth, 52, 10, '#f8fafc', '#e2e8f0');
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(row.left, padX + cardPadX + 18, y);
    ctx.fillStyle = row.color || '#059669';
    ctx.textAlign = 'right';
    ctx.fillText(row.right, width - padX - cardPadX - 18, y);
    ctx.textAlign = 'left';
    y += 64;
  });

  if (highlightFooter) {
    y += 6;
    drawRoundRect(padX + cardPadX, y - 42, innerWidth, 68, 14, '#ecfdf5', '#86efac');
    ctx.fillStyle = '#065f46';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(highlightFooter.left, padX + cardPadX + 20, y + 4);
    ctx.textAlign = 'right';
    ctx.fillText(highlightFooter.right, width - padX - cardPadX - 20, y + 4);
    ctx.textAlign = 'left';
  }

  return canvas;
}

function shareValorKmRodadoPdf() {
  const { kmIda, kmVolta, totalKm, filledRates } = getValorKmTripTotals();
  if (totalKm <= 0) {
    window.alert('Informe a quilometragem (KM Ida / KM Volta) antes de compartilhar.');
    return;
  }
  if (!filledRates.length) {
    window.alert('Preencha pelo menos um valor por KM antes de compartilhar.');
    return;
  }

  recordValorKmRecentAddresses();
  const companyName = getSelectedValorKmCompanyName();
  const refText = getValorKmFormattedPlateLabel();
  const { doc, startY, pageWidth } = createValorKmPdfDoc({
    title: 'RELATÓRIO DE VALOR KM RODADO',
    companyName,
    referenceText: refText
  });

  let y = startY;
  const maxTextW = pageWidth - 36;

  const addressEntries = [];
  if (valorKmState.idaSaida.trim()) addressEntries.push({ label: 'Saída (Ida)', value: valorKmState.idaSaida.trim() });
  if (valorKmState.idaChegada.trim()) addressEntries.push({ label: 'Chegada (Ida)', value: valorKmState.idaChegada.trim() });
  if (kmVolta > 0 || !valorKmState.mirrorVolta) {
    if (valorKmState.voltaSaida.trim()) addressEntries.push({ label: 'Saída (Volta)', value: valorKmState.voltaSaida.trim() });
    if (valorKmState.voltaChegada.trim()) addressEntries.push({ label: 'Chegada (Volta)', value: valorKmState.voltaChegada.trim() });
  }

  if (addressEntries.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(30, 64, 175);
    doc.text('ENDEREÇO', 14, y);
    y += 6;

    doc.setFontSize(10);
    addressEntries.forEach((entry) => {
      const wrapped = doc.splitTextToSize(`${entry.label}: ${entry.value}`, maxTextW);
      if (y + wrapped.length * 5.2 > 272) {
        doc.addPage();
        y = 18;
      }
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(30, 41, 59);
      doc.text(wrapped, 14, y);
      y += wrapped.length * 5.2 + 2;
    });
    y += 4;
  }

  doc.setFillColor(239, 246, 255);
  doc.roundedRect(14, y, pageWidth - 28, 16, 3, 3, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(30, 58, 138);
  const kmSummaryParts = [];
  if (kmIda > 0) kmSummaryParts.push(`${formatValorKmDistance(kmIda)} km ida`);
  if (kmVolta > 0) kmSummaryParts.push(`${formatValorKmDistance(kmVolta)} km volta`);
  kmSummaryParts.push(`Total: ${formatValorKmDistance(totalKm)} km`);
  doc.text(kmSummaryParts.join('   |   '), pageWidth / 2, y + 10, { align: 'center' });
  y += 22;

  const rows = filledRates.map((item) => [
    `${formatValorKmDistance(totalKm)} km × R$ ${formatValorKmDecimal(item.val, 2, 2)}`,
    formatValorKmCurrency(item.totalValue)
  ]);

  doc.autoTable({
    startY: y,
    head: [['Cálculo (KM × Valor)', 'Total']],
    body: rows,
    theme: 'grid',
    headStyles: { fillColor: [30, 64, 175], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: {
      0: { fontStyle: 'bold', textColor: [30, 41, 59] },
      1: { halign: 'right', fontStyle: 'bold', textColor: [5, 150, 105] }
    },
    styles: { font: 'helvetica', fontSize: 10.5, cellPadding: 4 }
  });

  const filename = `valor_km_rodado_${new Date().toISOString().slice(0, 10)}.pdf`;
  shareGeneratedPdfDoc(doc, filename, 'Relatório Valor KM Rodado', 'Segue o cálculo de Valor KM Rodado.');
}
window.shareValorKmRodadoPdf = shareValorKmRodadoPdf;

function shareValorKmRodadoImage() {
  const { kmIda, kmVolta, totalKm, filledRates } = getValorKmTripTotals();
  if (totalKm <= 0) {
    window.alert('Informe a quilometragem (KM Ida / KM Volta) antes de compartilhar.');
    return;
  }
  if (!filledRates.length) {
    window.alert('Preencha pelo menos um valor por KM antes de compartilhar.');
    return;
  }

  recordValorKmRecentAddresses();
  const companyName = getSelectedValorKmCompanyName();
  const refText = getValorKmFormattedPlateLabel();

  const addrEntries = [];
  if (valorKmState.idaSaida.trim()) addrEntries.push({ label: 'Saída', value: valorKmState.idaSaida.trim() });
  if (valorKmState.idaChegada.trim()) addrEntries.push({ label: 'Chegada', value: valorKmState.idaChegada.trim() });
  if (kmVolta > 0 || !valorKmState.mirrorVolta) {
    if (valorKmState.voltaSaida.trim()) addrEntries.push({ label: 'Saída (Volta)', value: valorKmState.voltaSaida.trim() });
    if (valorKmState.voltaChegada.trim()) addrEntries.push({ label: 'Chegada (Volta)', value: valorKmState.voltaChegada.trim() });
  }

  const infoLines = [];
  if (kmIda > 0) infoLines.push({ left: `${formatValorKmDistance(kmIda)} km ida`, bold: false });
  if (kmVolta > 0) infoLines.push({ left: `${formatValorKmDistance(kmVolta)} km volta`, bold: false });
  infoLines.push({ left: `Total Percorrido`, right: `${formatValorKmDistance(totalKm)} km`, bold: true, color: '#1e40af' });

  const optionRows = filledRates.map((item) => ({
    left: `${formatValorKmDistance(totalKm)} × ${formatValorKmDecimal(item.val, 2, 2)}`,
    right: formatValorKmCurrency(item.totalValue),
    color: '#059669'
  }));

  const canvas = buildValorKmReportCanvas({
    title: 'VALOR KM RODADO',
    companyName,
    referenceText: refText,
    sections: addrEntries.length ? [{ heading: 'ENDEREÇO', entries: addrEntries }] : [],
    infoLines,
    optionRows
  });

  const filename = `valor_km_rodado_${new Date().toISOString().slice(0, 10)}.png`;
  shareGeneratedImageCanvas(canvas, filename, 'Valor KM Rodado', 'Segue cálculo de Valor KM Rodado.');
}
window.shareValorKmRodadoImage = shareValorKmRodadoImage;

function shareValorKmCombustivelPdf() {
  const { totalKm, kmPerLiter, pricePerLiter, liters, totalCost } = getValorKmFuelTotals();
  if (!(totalKm > 0 && kmPerLiter > 0 && pricePerLiter > 0)) {
    window.alert('Preencha Total KM, KM por litro e Valor do combustível antes de compartilhar.');
    return;
  }

  const companyName = getSelectedValorKmCompanyName();
  const refText = getValorKmFormattedPlateLabel();
  const { doc, startY } = createValorKmPdfDoc({
    title: 'RELATÓRIO DE VALOR COMBUSTÍVEL',
    companyName,
    referenceText: refText
  });

  const rows = [
    ['Total KM', `${formatValorKmDistance(totalKm)} km`],
    ['KM por Litro', `${formatValorKmDecimal(kmPerLiter, 1, 2)} km/L`],
    ['Litros Estimados', `${formatValorKmDecimal(liters, 2, 2)} L`],
    ['Valor do Combustível', `${formatValorKmCurrency(pricePerLiter)} / L`],
    ['Fórmula', `(${formatValorKmDistance(totalKm)} ÷ ${formatValorKmDecimal(kmPerLiter, 1, 2)}) × ${formatValorKmCurrency(pricePerLiter)}`],
    ['Valor Total do Combustível', formatValorKmCurrency(totalCost)]
  ];

  doc.autoTable({
    startY,
    head: [['Descrição', 'Valor']],
    body: rows,
    theme: 'grid',
    headStyles: { fillColor: [30, 64, 175], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: {
      0: { fontStyle: 'bold', textColor: [30, 41, 59] },
      1: { halign: 'right', fontStyle: 'bold', textColor: [5, 150, 105] }
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.row.index === rows.length - 1) {
        data.cell.styles.fillColor = [236, 253, 245];
        data.cell.styles.textColor = [6, 95, 70];
        data.cell.styles.fontSize = 11.5;
      }
    },
    styles: { font: 'helvetica', fontSize: 10.5, cellPadding: 4.5 }
  });

  const filename = `valor_combustivel_${new Date().toISOString().slice(0, 10)}.pdf`;
  shareGeneratedPdfDoc(doc, filename, 'Relatório Valor Combustível', 'Segue o cálculo de Valor Combustível.');
}
window.shareValorKmCombustivelPdf = shareValorKmCombustivelPdf;

function shareValorKmCombustivelImage() {
  const { totalKm, kmPerLiter, pricePerLiter, liters, totalCost } = getValorKmFuelTotals();
  if (!(totalKm > 0 && kmPerLiter > 0 && pricePerLiter > 0)) {
    window.alert('Preencha Total KM, KM por litro e Valor do combustível antes de compartilhar.');
    return;
  }

  const companyName = getSelectedValorKmCompanyName();
  const refText = getValorKmFormattedPlateLabel();

  const optionRows = [
    { left: 'Total KM', right: `${formatValorKmDistance(totalKm)} km`, color: '#1e293b' },
    { left: 'KM por Litro', right: `${formatValorKmDecimal(kmPerLiter, 1, 2)} km/L`, color: '#1e293b' },
    { left: 'Litros Estimados', right: `${formatValorKmDecimal(liters, 2, 2)} L`, color: '#1e40af' },
    { left: 'Valor do Combustível', right: `${formatValorKmCurrency(pricePerLiter)} / L`, color: '#1e293b' }
  ];

  const infoLines = [
    {
      left: `Cálculo: (${formatValorKmDistance(totalKm)} ÷ ${formatValorKmDecimal(kmPerLiter, 1, 2)}) × ${formatValorKmCurrency(pricePerLiter)}`,
      bold: false,
      color: '#475569'
    }
  ];

  const canvas = buildValorKmReportCanvas({
    title: 'VALOR COMBUSTÍVEL',
    companyName,
    referenceText: refText,
    infoLines,
    optionRows,
    highlightFooter: {
      left: 'Total Combustível',
      right: formatValorKmCurrency(totalCost)
    }
  });

  const filename = `valor_combustivel_${new Date().toISOString().slice(0, 10)}.png`;
  shareGeneratedImageCanvas(canvas, filename, 'Valor Combustível', 'Segue cálculo de Valor Combustível.');
}
window.shareValorKmCombustivelImage = shareValorKmCombustivelImage;

// ============================================================
// CÁLCULO AUTOMÁTICO DE ROTAS E KM (OpenStreetMap + OSRM + Maps)
// ============================================================
let valorKmRouteResult = null;
let valorKmRouteCalculating = false;
const vkGeocodeCache = new Map();

function clearValorKmRouteOptions() {
  valorKmRouteResult = null;
  const box = document.getElementById('vkRouteOptionsContainer');
  if (box) {
    box.style.display = 'none';
    box.innerHTML = '';
  }
}
window.clearValorKmRouteOptions = clearValorKmRouteOptions;

async function fetchJsonWithTimeout(url, timeoutMs = 6500) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const resp = await fetch(url, { signal: controller ? controller.signal : undefined });
    if (!resp.ok) return null;
    return await resp.json();
  } catch (e) {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function fetchViaCepDetails(cepDigits) {
  if (!cepDigits || cepDigits.length !== 8) return null;
  const data = await fetchJsonWithTimeout(`https://viacep.com.br/ws/${cepDigits}/json/`, 4500);
  if (!data || data.erro || !data.localidade) return null;
  return {
    logradouro: data.logradouro || '',
    bairro: data.bairro || '',
    localidade: data.localidade || '',
    uf: data.uf || ''
  };
}

function buildBrazilianAddressVariants(rawAddr, viaCep = null) {
  const cleanSpaces = String(rawAddr || '').replace(/\s+/g, ' ').trim();
  const noCep = cleanSpaces.replace(/\b\d{5}-?\d{3}\b/g, ' ').replace(/\s+/g, ' ').trim();
  const rawParts = noCep.split(/\s*,\s*|\s+-\s+/).map((p) => p.trim()).filter(Boolean);

  const stripNoise = (s) => s
    .replace(/\b(fundos|frente|casa\s*\w*|ap(?:to)?\.?\s*\w*|bl(?:oco)?\.?\s*\w*|sala\s*\w*|loja\s*\w*|lote\s*\w*|qd\.?\s*\w*|quadra\s*\w*|subsolo|t[eé]rreo|andar\s*\w*)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const parts = rawParts.map(stripNoise).filter(Boolean);
  const nonNumParts = parts.filter((p) => !/^\d+[a-zA-Z]?$/.test(p));

  let cityHint = '';
  let stateHint = '';
  if (viaCep && viaCep.localidade) {
    cityHint = viaCep.localidade;
    stateHint = viaCep.uf || '';
  } else if (nonNumParts.length >= 2 && /^[A-Z]{2}$/i.test(nonNumParts[nonNumParts.length - 1])) {
    stateHint = nonNumParts[nonNumParts.length - 1].toUpperCase();
    cityHint = nonNumParts[nonNumParts.length - 2];
  } else if (nonNumParts.length >= 2) {
    cityHint = nonNumParts[nonNumParts.length - 1];
  }

  const cityStateStr = [cityHint, stateHint].filter(Boolean).join(', ');
  const seen = new Set();
  const variants = [];

  const pushVariant = (q, precision) => {
    const cleaned = String(q || '').replace(/,\s*,+/g, ',').replace(/\s+/g, ' ').trim();
    const norm = normalizeSearchText(cleaned);
    if (!cleaned || !norm || seen.has(norm)) return;
    seen.add(norm);
    variants.push({ q: cleaned, precision });
  };

  if (parts.length >= 2) {
    pushVariant(`${parts.join(', ')}, Brasil`, 'exact');
  }
  if (nonNumParts.length >= 2) {
    pushVariant(`${nonNumParts.join(', ')}, Brasil`, 'street');
  }
  if (nonNumParts.length >= 2 && cityStateStr) {
    pushVariant(`${nonNumParts[0]}, ${cityStateStr}, Brasil`, 'street');
  }
  if (viaCep && viaCep.logradouro) {
    const vcFull = [viaCep.logradouro, viaCep.bairro, viaCep.localidade, viaCep.uf, 'Brasil'].filter(Boolean).join(', ');
    pushVariant(vcFull, 'street');
  }
  if (nonNumParts.length >= 3) {
    pushVariant(`${nonNumParts.slice(1).join(', ')}, Brasil`, 'area');
  }
  if (nonNumParts.length >= 3 && cityStateStr) {
    pushVariant(`${nonNumParts[nonNumParts.length - 2]}, ${cityStateStr}, Brasil`, 'area');
  }
  if (viaCep && viaCep.bairro) {
    pushVariant(`${viaCep.bairro}, ${viaCep.localidade}, ${viaCep.uf}, Brasil`, 'area');
  }
  if (cityStateStr) {
    pushVariant(`${cityStateStr}, Brasil`, 'city');
  } else if (cleanSpaces) {
    pushVariant(`${cleanSpaces}, Brasil`, 'city');
  }

  return {
    variants,
    expectedCityNorm: normalizeSearchText(cityHint)
  };
}

function matchesExpectedBrazilianCity(haystackText, expectedCityNorm) {
  if (!expectedCityNorm || expectedCityNorm.length < 3) return true;
  const norm = normalizeSearchText(haystackText);
  if (norm.includes(expectedCityNorm)) return true;
  const words = expectedCityNorm.split(/\s+/).filter((w) => w.length >= 4);
  return words.length > 0 && words.every((w) => norm.includes(w));
}

const vkArcgisMagicKeys = new Map();

function formatArcGisCandidate(c, precision = 'street') {
  if (!c || !c.location || !Number.isFinite(Number(c.location.y)) || !Number.isFinite(Number(c.location.x))) {
    return null;
  }
  const attr = c.attributes || {};
  const baseAddr = String(c.address || attr.Match_addr || '').trim();
  if (!baseAddr) return null;

  const baseNorm = normalizeSearchText(baseAddr);
  const fullParts = [baseAddr];
  if (attr.City && !baseNorm.includes(normalizeSearchText(attr.City))) fullParts.push(attr.City);
  if (attr.Region && !baseNorm.includes(normalizeSearchText(attr.Region))) fullParts.push(attr.Region);
  const fullLabel = fullParts.join(', ');

  const subParts = [attr.Nbrhd, attr.City, attr.Region, attr.Postal]
    .map((v) => (v ? String(v).trim() : ''))
    .filter((v, idx, arr) => v && normalizeSearchText(v) !== baseNorm && arr.indexOf(v) === idx);

  return {
    title: baseAddr,
    subtitle: subParts.join(' · '),
    fullLabel,
    lat: Number(c.location.y),
    lon: Number(c.location.x),
    score: Number(c.score) || 0,
    precision: attr.StName ? 'street' : (attr.Nbrhd ? 'area' : precision),
    source: 'map'
  };
}

async function geocodeWithArcGis(query, expectedCityNorm, precision, magicKey = '') {
  let url = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?f=json&countryCode=BRA&outFields=Match_addr,StName,Nbrhd,City,Region,Postal&maxLocations=5&SingleLine=${encodeURIComponent(query)}`;
  if (magicKey) {
    url += `&magicKey=${encodeURIComponent(magicKey)}`;
  }
  const data = await fetchJsonWithTimeout(url, 5500);
  if (!data || !Array.isArray(data.candidates)) return null;

  const minScore = (precision === 'exact' || precision === 'street') ? 75 : 60;
  for (const cand of data.candidates) {
    const score = Number(cand.score) || 0;
    if (score < minScore && !magicKey) continue;
    const attr = cand.attributes || {};
    const haystack = [cand.address, attr.Match_addr, attr.Nbrhd, attr.City, attr.Region].filter(Boolean).join(' ');
    if (!magicKey && !matchesExpectedBrazilianCity(haystack, expectedCityNorm)) continue;

    const formatted = formatArcGisCandidate(cand, precision);
    if (formatted) {
      return {
        lat: formatted.lat,
        lon: formatted.lon,
        displayLabel: formatted.fullLabel,
        precision: formatted.precision
      };
    }
  }
  return null;
}

async function geocodeWithNominatimOnly(query, expectedCityNorm, precision) {
  const nomUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=br&addressdetails=1&limit=4&q=${encodeURIComponent(query)}`;
  const nomData = await fetchJsonWithTimeout(nomUrl, 5500);
  if (Array.isArray(nomData)) {
    for (const item of nomData) {
      if (!item || !item.lat || !item.lon) continue;
      if (!matchesExpectedBrazilianCity(item.display_name || '', expectedCityNorm)) continue;
      const shortParts = String(item.display_name || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 3);
      return {
        lat: Number(item.lat),
        lon: Number(item.lon),
        displayLabel: shortParts.join(', ') || query.replace(/,\s*Brasil$/i, ''),
        precision
      };
    }
  }
  return null;
}

async function geocodeBrazilianAddress(rawAddr) {
  const cacheKey = normalizeSearchText(rawAddr);
  if (!cacheKey) return null;
  if (vkGeocodeCache.has(cacheKey)) {
    return vkGeocodeCache.get(cacheKey);
  }

  const savedMagicKey = vkArcgisMagicKeys.get(cacheKey) || '';
  if (savedMagicKey) {
    const byKey = await geocodeWithArcGis(rawAddr, '', 'street', savedMagicKey);
    if (byKey && Number.isFinite(byKey.lat) && Number.isFinite(byKey.lon)) {
      vkGeocodeCache.set(cacheKey, byKey);
      return byKey;
    }
  }

  const cepMatch = String(rawAddr || '').match(/\b(\d{5})-?(\d{3})\b/);
  const viaCep = cepMatch ? await fetchViaCepDetails(`${cepMatch[1]}${cepMatch[2]}`) : null;
  const { variants, expectedCityNorm } = buildBrazilianAddressVariants(rawAddr, viaCep);

  for (const variant of variants) {
    const found = await geocodeWithArcGis(variant.q, expectedCityNorm, variant.precision);
    if (found && Number.isFinite(found.lat) && Number.isFinite(found.lon)) {
      vkGeocodeCache.set(cacheKey, found);
      return found;
    }
  }

  // Fallback secundário no Nominatim caso o ArcGIS não localize
  const fallbackVariants = variants.slice(0, 2);
  if (variants.length > 2) fallbackVariants.push(variants[variants.length - 1]);
  for (const variant of fallbackVariants) {
    const found = await geocodeWithNominatimOnly(variant.q, expectedCityNorm, variant.precision);
    if (found && Number.isFinite(found.lat) && Number.isFinite(found.lon)) {
      vkGeocodeCache.set(cacheKey, found);
      return found;
    }
  }

  return null;
}

function formatOsrmDuration(seconds) {
  const totalMin = Math.max(1, Math.round((Number(seconds) || 0) / 60));
  if (totalMin < 60) return `${totalMin} min`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m > 0 ? `${h}h ${m}min` : `${h}h`;
}

function extractValhallaTopRoads(trip) {
  const maneuvers = trip && trip.legs && trip.legs[0] && Array.isArray(trip.legs[0].maneuvers)
    ? trip.legs[0].maneuvers
    : [];
  const scored = new Map();
  maneuvers.forEach((m) => {
    const names = Array.isArray(m.street_names) ? m.street_names : [];
    names.forEach((rawName) => {
      const n = String(rawName || '').trim();
      if (/^(BR|RJ|SP|MG|PR|SC|RS|ES|BA|GO|DF|MT|MS|PE|CE|PA|AM|Rodovia|Estrada|Via|Avenida|Av\.)/i.test(n)) {
        scored.set(n, (scored.get(n) || 0) + (Number(m.length) || 0));
      }
    });
  });
  return Array.from(scored.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map((x) => x[0])
    .join(' / ');
}

async function fetchValhallaRouteAlternatives(fromCoord, toCoord) {
  const payload = {
    locations: [
      { lat: fromCoord.lat, lon: fromCoord.lon },
      { lat: toCoord.lat, lon: toCoord.lon }
    ],
    costing: 'auto',
    alternates: 2,
    language: 'pt-BR'
  };
  const url = `https://valhalla1.openstreetmap.de/route?json=${encodeURIComponent(JSON.stringify(payload))}`;
  const data = await fetchJsonWithTimeout(url, 8000);
  if (!data || !data.trip || !data.trip.summary) return [];

  const allTrips = [data.trip];
  if (Array.isArray(data.alternates)) {
    data.alternates.forEach((alt) => {
      if (alt && alt.trip && alt.trip.summary) allTrips.push(alt.trip);
    });
  }

  const parsed = [];
  allTrips.forEach((trip) => {
    const km = Math.max(0.1, Math.round(Number(trip.summary.length || 0) * 10) / 10);
    const durationText = formatOsrmDuration(trip.summary.time);
    const roadSummary = extractValhallaTopRoads(trip);
    const isDup = parsed.some((p) => Math.abs(p.km - km) < 0.3 && p.summary === roadSummary);
    if (!isDup) {
      parsed.push({ km, durationText, summary: roadSummary });
    }
  });

  return parsed.slice(0, 3);
}

async function fetchOsrmRouteAlternatives(fromCoord, toCoord) {
  if (!fromCoord || !toCoord) return [];

  const valhallaRoutes = await fetchValhallaRouteAlternatives(fromCoord, toCoord);
  if (valhallaRoutes.length > 0) {
    return valhallaRoutes;
  }

  const osrmHosts = [
    'https://routing.openstreetmap.de/routed-car',
    'https://router.project-osrm.org'
  ];
  for (const baseHost of osrmHosts) {
    const url = `${baseHost}/route/v1/driving/${fromCoord.lon},${fromCoord.lat};${toCoord.lon},${toCoord.lat}?overview=false&alternatives=3&steps=false`;
    const data = await fetchJsonWithTimeout(url, 7000);
    if (!data || data.code !== 'Ok' || !Array.isArray(data.routes)) continue;

    const parsed = [];
    data.routes.forEach((route) => {
      const km = Math.max(0.1, Math.round((Number(route.distance || 0) / 1000) * 10) / 10);
      const durationText = formatOsrmDuration(route.duration);
      const summaryRaw = route.legs && route.legs[0] && route.legs[0].summary ? String(route.legs[0].summary).trim() : '';
      const isDuplicate = parsed.some((p) => Math.abs(p.km - km) < 0.2 && p.summary === summaryRaw);
      if (!isDuplicate) {
        parsed.push({ km, durationText, summary: summaryRaw });
      }
    });

    if (parsed.length > 0) {
      return parsed.slice(0, 3);
    }
  }

  return [];
}

function formatPrecisionBadge(precision) {
  if (precision === 'area') return 'aprox. bairro';
  if (precision === 'city') return 'aprox. cidade';
  return '';
}

function applySelectedValorKmRouteOption() {
  if (!valorKmRouteResult || !valorKmRouteResult.idaRoutes.length) return;
  const idaIdx = Math.min(valorKmRouteResult.selectedIdaIdx || 0, valorKmRouteResult.idaRoutes.length - 1);
  const chosenIda = valorKmRouteResult.idaRoutes[idaIdx];
  valorKmState.kmIda = formatValorKmDistance(chosenIda.km);

  if (valorKmRouteResult.mirrored) {
    valorKmState.kmVolta = valorKmState.kmIda;
  } else if (valorKmRouteResult.hasVoltaCustom && valorKmRouteResult.voltaRoutes.length > 0) {
    const voltaIdx = Math.min(valorKmRouteResult.selectedVoltaIdx || 0, valorKmRouteResult.voltaRoutes.length - 1);
    valorKmState.kmVolta = formatValorKmDistance(valorKmRouteResult.voltaRoutes[voltaIdx].km);
  } else if (!valorKmState.voltaSaida.trim() && !valorKmState.voltaChegada.trim()) {
    valorKmState.kmVolta = '0';
  }

  const kmIdaInput = document.getElementById('vkKmIda');
  const kmVoltaInput = document.getElementById('vkKmVolta');
  if (kmIdaInput) kmIdaInput.value = valorKmState.kmIda;
  if (kmVoltaInput) kmVoltaInput.value = valorKmState.kmVolta;

  if (!valorKmState.fuelTotalKmManual) {
    const { totalKm } = getValorKmTripTotals();
    valorKmState.fuelTotalKm = totalKm > 0 ? formatValorKmDistance(totalKm) : '';
    const fuelEl = document.getElementById('vkFuelTotalKm');
    if (fuelEl) fuelEl.value = valorKmState.fuelTotalKm;
  }

  renderValorKmRodadoPreview();
  renderValorKmCombustivelPreview();
  saveValorKmState();
}

function renderValorKmRouteOptions() {
  const box = document.getElementById('vkRouteOptionsContainer');
  if (!box) return;
  if (!valorKmRouteResult) {
    box.style.display = 'none';
    box.innerHTML = '';
    return;
  }

  const r = valorKmRouteResult;
  const fromBadge = formatPrecisionBadge(r.idaFrom.precision);
  const toBadge = formatPrecisionBadge(r.idaTo.precision);
  const hasApprox = Boolean(fromBadge || toBadge);

  const renderCards = (routes, selectedIdx, legName, isMirrored) => routes.map((opt, idx) => {
    const isSel = idx === selectedIdx;
    const roadTxt = opt.summary ? `via ${opt.summary}` : 'Trajeto principal';
    const kmBadge = isMirrored
      ? `${formatValorKmDistance(opt.km * 2)} km total`
      : `${formatValorKmDistance(opt.km)} km`;
    const subDetail = isMirrored
      ? `${formatValorKmDistance(opt.km)} km ida + ${formatValorKmDistance(opt.km)} km volta • ${opt.durationText} cada trecho`
      : `${roadTxt} • ~${opt.durationText}`;

    return `
      <button type="button" class="valor-km-route-card${isSel ? ' is-selected' : ''}" onclick="selectValorKmRouteOption('${legName}', ${idx})">
        <div class="valor-km-route-card-main">
          <div class="valor-km-route-card-title">${isSel ? '✓ ' : ''}Rota ${idx + 1}${opt.summary ? ` · ${escapeHtml(opt.summary)}` : ''}</div>
          <div class="valor-km-route-card-sub">${escapeHtml(subDetail)}</div>
        </div>
        <span class="valor-km-route-km-badge">${escapeHtml(kmBadge)}</span>
      </button>
    `;
  }).join('');

  let html = `
    <div class="valor-km-routes-header">
      <span style="font-size: 0.80rem; font-weight: 800; color: #1e40af;">🧭 Opções de Trajeto Encontradas</span>
      <button type="button" class="compact-suggestions-close" onclick="clearValorKmRouteOptions()" aria-label="Fechar opções">✕</button>
    </div>
    <div class="valor-km-routes-points">
      <div><b>Saída:</b> ${escapeHtml(r.idaFrom.displayLabel)}${fromBadge ? ` <i>(${fromBadge})</i>` : ''}</div>
      <div><b>Chegada:</b> ${escapeHtml(r.idaTo.displayLabel)}${toBadge ? ` <i>(${toBadge})</i>` : ''}</div>
    </div>
  `;

  if (hasApprox) {
    html += `<div class="valor-km-routes-warning">⚠️ Um dos pontos foi localizado pelo bairro/cidade. Toque em "Abrir no Maps" se quiser conferir o número exato.</div>`;
  }

  html += `<div class="valor-km-route-section-label">${r.mirrored ? 'Ida + Volta (Espelhado)' : 'Trajeto de Ida'}</div>`;
  html += `<div class="valor-km-route-list">${renderCards(r.idaRoutes, r.selectedIdaIdx, 'ida', r.mirrored)}</div>`;

  if (r.hasVoltaCustom && r.voltaRoutes.length > 0) {
    html += `<div class="valor-km-route-section-label" style="margin-top: 10px;">Trajeto de Volta</div>`;
    html += `<div class="valor-km-route-list">${renderCards(r.voltaRoutes, r.selectedVoltaIdx, 'volta', false)}</div>`;
  }

  box.innerHTML = html;
  box.style.display = 'block';
}

function selectValorKmRouteOption(legName, idx) {
  if (!valorKmRouteResult) return;
  if (legName === 'volta') {
    valorKmRouteResult.selectedVoltaIdx = idx;
  } else {
    valorKmRouteResult.selectedIdaIdx = idx;
  }
  applySelectedValorKmRouteOption();
  renderValorKmRouteOptions();
}
window.selectValorKmRouteOption = selectValorKmRouteOption;

async function calculateValorKmRoutes() {
  if (valorKmRouteCalculating) return;
  const origem = (valorKmState.idaSaida || '').trim();
  const destino = (valorKmState.idaChegada || '').trim();

  if (!origem || !destino) {
    window.alert('Preencha os endereços de Saída e Chegada da Ida antes de calcular as rotas.');
    return;
  }

  recordValorKmRecentAddresses();
  const btn = document.getElementById('vkCalcRoutesBtn');
  const box = document.getElementById('vkRouteOptionsContainer');
  valorKmRouteCalculating = true;
  if (btn) {
    btn.disabled = true;
    btn.textContent = '⏳ Calculando rotas...';
  }
  if (box) {
    box.style.display = 'block';
    box.innerHTML = `<div style="font-size: 0.80rem; font-weight: 700; color: #1e40af; text-align: center; padding: 8px 0;">⏳ Localizando endereços e buscando opções de trajeto...</div>`;
  }

  try {
    const [idaFrom, idaTo] = await Promise.all([
      geocodeBrazilianAddress(origem),
      geocodeBrazilianAddress(destino)
    ]);

    if (!idaFrom || !idaTo) {
      const missingLabel = !idaFrom && !idaTo ? 'Saída e Chegada' : (!idaFrom ? 'Saída' : 'Chegada');
      if (box) {
        box.innerHTML = `
          <div class="valor-km-routes-warning" style="margin: 0;">
            Não foi possível localizar o endereço de <b>${missingLabel}</b> no mapa gratuito (verifique a internet ou informe cidade/estado/CEP). Você também pode usar <b>Abrir no Maps</b> ou digitar o KM manualmente.
          </div>
        `;
      }
      return;
    }

    const idaRoutes = await fetchOsrmRouteAlternatives(idaFrom, idaTo);
    if (!idaRoutes.length) {
      if (box) {
        box.innerHTML = `
          <div class="valor-km-routes-warning" style="margin: 0;">
            Não foi possível calcular o trajeto rodoviário entre esses pontos agora. Tente conferir pelo botão <b>Abrir no Maps</b> ou preencher o KM manualmente.
          </div>
        `;
      }
      return;
    }

    let voltaFrom = null;
    let voltaTo = null;
    let voltaRoutes = [];
    const hasCustomVolta = !valorKmState.mirrorVolta &&
      Boolean((valorKmState.voltaSaida || '').trim()) &&
      Boolean((valorKmState.voltaChegada || '').trim());

    if (hasCustomVolta) {
      const vOrigem = valorKmState.voltaSaida.trim();
      const vDestino = valorKmState.voltaChegada.trim();
      [voltaFrom, voltaTo] = await Promise.all([
        geocodeBrazilianAddress(vOrigem),
        geocodeBrazilianAddress(vDestino)
      ]);
      if (voltaFrom && voltaTo) {
        voltaRoutes = await fetchOsrmRouteAlternatives(voltaFrom, voltaTo);
      }
    }

    valorKmRouteResult = {
      mirrored: Boolean(valorKmState.mirrorVolta),
      hasVoltaCustom: Boolean(hasCustomVolta && voltaRoutes.length > 0),
      idaFrom,
      idaTo,
      idaRoutes,
      selectedIdaIdx: 0,
      voltaFrom,
      voltaTo,
      voltaRoutes,
      selectedVoltaIdx: 0
    };

    applySelectedValorKmRouteOption();
    renderValorKmRouteOptions();
  } catch (err) {
    console.error('Erro ao calcular rotas Valor KM:', err);
    if (box) {
      box.innerHTML = `<div class="valor-km-routes-warning" style="margin: 0;">Erro ao consultar rotas. Verifique sua conexão com a internet ou informe o KM manualmente.</div>`;
    }
  } finally {
    valorKmRouteCalculating = false;
    if (btn) {
      btn.disabled = false;
      btn.textContent = '🧭 Calcular Opções de Trajeto';
    }
  }
}
window.calculateValorKmRoutes = calculateValorKmRoutes;

function openValorKmInGoogleMaps() {
  const origem = (valorKmState.idaSaida || valorKmState.voltaSaida || '').trim();
  const destinoIda = (valorKmState.idaChegada || '').trim();
  const destinoVolta = (valorKmState.voltaChegada || '').trim();

  if (!origem || !destinoIda) {
    window.alert('Preencha pelo menos os endereços de Saída e Chegada da Ida para abrir a rota no Google Maps.');
    return;
  }

  let mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origem)}`;
  const hasDifferentReturnDest = !valorKmState.mirrorVolta &&
    destinoVolta &&
    normalizeSearchText(destinoVolta) !== normalizeSearchText(origem) &&
    normalizeSearchText(destinoVolta) !== normalizeSearchText(destinoIda);

  if (hasDifferentReturnDest) {
    mapsUrl += `&waypoints=${encodeURIComponent(destinoIda)}&destination=${encodeURIComponent(destinoVolta)}`;
  } else {
    mapsUrl += `&destination=${encodeURIComponent(destinoIda)}`;
  }
  mapsUrl += '&travelmode=driving';

  if (window.AndroidInterface && typeof window.AndroidInterface.openExternalUrl === 'function') {
    window.AndroidInterface.openExternalUrl(mapsUrl);
  } else {
    window.open(mapsUrl, '_blank', 'noopener');
  }
}
window.openValorKmInGoogleMaps = openValorKmInGoogleMaps;

// Pesquisa de endereços em tempo real ao digitar (sem exigir CEP)
const vkLiveAddrSuggestionsCache = new Map();
let vkLiveAddrTimer = null;
let vkLiveAddrSearchSeq = 0;

async function fetchLiveBrazilianAddressSuggestions(rawQuery) {
  const cleanRaw = String(rawQuery || '')
    .replace(/\b(fundos|frente|casa\s*\w*|ap(?:to)?\.?\s*\w*|bl(?:oco)?\.?\s*\w*|sala\s*\w*|loja\s*\w*)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleanRaw || cleanRaw.length < 3) return [];

  const cepMatch = cleanRaw.match(/\b(\d{5})-?(\d{3})\b/);
  let searchQuery = cleanRaw;
  if (cepMatch) {
    const viaCep = await fetchViaCepDetails(`${cepMatch[1]}${cepMatch[2]}`);
    if (viaCep && viaCep.localidade) {
      const vcText = [viaCep.logradouro, viaCep.bairro, viaCep.localidade, viaCep.uf].filter(Boolean).join(', ');
      if (vcText) searchQuery = vcText;
    }
  }

  const results = [];
  const seenLabels = new Set();

  const pushHit = (hit) => {
    if (!hit || !hit.fullLabel) return;
    const key = normalizeSearchText(hit.fullLabel);
    if (!key || seenLabels.has(key)) return;
    seenLabels.add(key);
    results.push(hit);
  };

  // 1. ArcGIS FindAddressCandidates (rápido, gratuito, CORS aberto, devolve coordenadas exatas)
  const arcUrl = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?f=json&countryCode=BRA&outFields=Match_addr,StName,Nbrhd,City,Region,Postal&maxLocations=6&SingleLine=${encodeURIComponent(searchQuery)}`;
  const arcData = await fetchJsonWithTimeout(arcUrl, 4500);
  if (arcData && Array.isArray(arcData.candidates)) {
    arcData.candidates.forEach((cand) => {
      if ((Number(cand.score) || 0) >= 65) {
        pushHit(formatArcGisCandidate(cand, 'street'));
      }
    });
  }

  // 2. ArcGIS Suggest para palavras parciais em digitação
  if (results.length < 2) {
    const sugUrl = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/suggest?f=json&countryCode=BRA&maxSuggestions=5&text=${encodeURIComponent(searchQuery)}`;
    const sugData = await fetchJsonWithTimeout(sugUrl, 4500);
    if (sugData && Array.isArray(sugData.suggestions)) {
      sugData.suggestions.forEach((s) => {
        const cleanText = String(s.text || '').replace(/,\s*BRA$/i, '').trim();
        if (!cleanText) return;
        if (s.magicKey) {
          vkArcgisMagicKeys.set(normalizeSearchText(cleanText), s.magicKey);
        }
        const parts = cleanText.split(',').map((p) => p.trim()).filter(Boolean);
        pushHit({
          title: parts[0] || cleanText,
          subtitle: parts.slice(1).join(' · '),
          fullLabel: cleanText,
          lat: '',
          lon: '',
          precision: 'street',
          source: 'map'
        });
      });
    }
  }

  // 3. Fallback Nominatim caso necessário
  if (results.length === 0) {
    const nomUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=br&addressdetails=1&limit=5&q=${encodeURIComponent(searchQuery)}`;
    const nomData = await fetchJsonWithTimeout(nomUrl, 5000);
    if (Array.isArray(nomData)) {
      nomData.forEach((item) => {
        if (!item || !item.lat || !item.lon) return;
        const addr = item.address || {};
        const road = addr.road || addr.pedestrian || addr.residential || addr.neighbourhood || addr.suburb || '';
        const num = addr.house_number || '';
        const streetPart = [road, num].filter(Boolean).join(', ');
        const areaPart = addr.suburb || addr.neighbourhood || '';
        const cityPart = addr.city || addr.town || addr.village || addr.municipality || '';
        const statePart = addr.state || '';
        const fullParts = [streetPart, areaPart, cityPart, statePart]
          .filter((v, idx, arr) => v && arr.indexOf(v) === idx);
        const fullLabel = fullParts.length
          ? fullParts.join(', ')
          : String(item.display_name || '').split(',').slice(0, 3).map((s) => s.trim()).filter(Boolean).join(', ');
        const title = streetPart || areaPart || cityPart || fullLabel;
        const subParts = [streetPart ? areaPart : '', cityPart, statePart]
          .filter((v, idx, arr) => v && v !== title && arr.indexOf(v) === idx);
        pushHit({
          title,
          subtitle: subParts.join(' · '),
          fullLabel,
          lat: Number(item.lat),
          lon: Number(item.lon),
          precision: road ? 'street' : 'area',
          source: 'map'
        });
      });
    }
  }

  return results.slice(0, 5);
}

function renderValorKmAddressDropdown(input, savedSuggestions = [], onlineHits = [], isLoading = false) {
  if (!input) return;
  const scope = input.closest('.compact-suggest-scope');
  const dropdown = scope ? scope.querySelector('.compact-suggestions-dropdown') : null;
  if (!dropdown) return;

  const combined = [];
  const seen = new Set();

  (savedSuggestions || []).forEach((s) => {
    const label = s && s.label ? String(s.label).trim() : '';
    const key = normalizeSearchText(label);
    if (!key || seen.has(key)) return;
    seen.add(key);
    combined.push({
      title: label,
      subtitle: 'Endereço salvo',
      fullLabel: label,
      lat: '',
      lon: '',
      precision: '',
      source: 'saved'
    });
  });

  (onlineHits || []).forEach((hit) => {
    const key = normalizeSearchText(hit.fullLabel);
    if (!key || seen.has(key)) return;
    seen.add(key);
    combined.push(hit);
  });

  if (!combined.length && !isLoading) {
    dropdown.style.display = 'none';
    dropdown.innerHTML = '';
    return;
  }

  dropdown.dataset.suggestType = 'vkAddress';
  dropdown.dataset.targetInputId = input.id || '';
  dropdown.dataset.targetInputName = input.name || '';

  const rowsHtml = combined.slice(0, 7).map((item) => {
    const isSaved = item.source === 'saved';
    const icon = isSaved ? '🏠' : '📍';
    return `
      <button type="button" class="vk-address-suggest-item${isSaved ? ' is-saved' : ''}"
        data-value="${escapeHtml(item.fullLabel)}"
        data-lat="${item.lat !== '' ? escapeHtml(String(item.lat)) : ''}"
        data-lon="${item.lon !== '' ? escapeHtml(String(item.lon)) : ''}"
        data-precision="${escapeHtml(item.precision || '')}"
        onclick="selectCompactSuggestion(this)">
        <span style="font-size: 0.85rem; line-height: 1.2; flex-shrink: 0;">${icon}</span>
        <span style="min-width: 0; flex: 1;">
          <div class="vk-address-suggest-main">${escapeHtml(item.title)}</div>
          ${item.subtitle ? `<div class="vk-address-suggest-sub">${escapeHtml(item.subtitle)}</div>` : ''}
        </span>
      </button>
    `;
  }).join('');

  const headerText = isLoading ? '🔎 Buscando endereços...' : '📍 Sugestões de endereço';
  const loadingRow = isLoading && !combined.length
    ? `<div style="padding: 8px 6px; font-size: 0.78rem; color: #64748b; text-align: center;">Pesquisando no mapa...</div>`
    : '';

  dropdown.innerHTML = `
    <div class="compact-suggestions-header">
      <span>${headerText}</span>
      <button type="button" class="compact-suggestions-close" onclick="closeCompactSuggestions(this, event)" aria-label="Fechar sugestões">✕</button>
    </div>
    <div class="vk-address-suggest-list">${rowsHtml}${loadingRow}</div>
  `;
  dropdown.style.display = 'block';
}
window.renderValorKmAddressDropdown = renderValorKmAddressDropdown;

function scheduleLiveValorKmAddressSearch(input, rawQuery) {
  if (!input) return;
  if (vkLiveAddrTimer) clearTimeout(vkLiveAddrTimer);
  const queryStr = String(rawQuery || '').trim();
  const normKey = normalizeSearchText(queryStr);
  if (!normKey || queryStr.length < 3) return;

  vkLiveAddrSearchSeq += 1;
  const reqId = vkLiveAddrSearchSeq;

  vkLiveAddrTimer = setTimeout(async () => {
    try {
      const hits = await fetchLiveBrazilianAddressSuggestions(queryStr);
      vkLiveAddrSuggestionsCache.set(normKey, hits);
      if (reqId !== vkLiveAddrSearchSeq) return;
      if (document.activeElement !== input) return;

      const curNorm = normalizeSearchText(input.value || '');
      if (curNorm !== normKey) return;

      const savedNow = getCompactFieldSuggestions('vkAddress', input.value, 'input');
      renderValorKmAddressDropdown(input, savedNow, hits, false);
    } catch (e) {}
  }, 380);
}
window.scheduleLiveValorKmAddressSearch = scheduleLiveValorKmAddressSearch;
