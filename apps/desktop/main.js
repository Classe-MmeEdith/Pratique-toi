'use strict';

// Application Windows « Pratique-toi » : une fenêtre qui charge le site en ligne.
// Le site doit être chargé depuis son vrai domaine (l'API des résultats n'accepte
// que certaines origines), on ne l'embarque donc pas dans l'application.

const path = require('path');
const { spawn } = require('child_process');
const { app, BrowserWindow, Menu, shell, dialog } = require('electron');
// La même application sert deux fois : élève (le site) et enseignant (/admin/).
// Le champ « pratique » de package.json choisit l'adresse et la marque d'agent utilisateur ;
// electron-builder.admin.json le remplace pour construire « Pratique-toi Admin ».
// Le productName (« Pratique-toi » ou « Pratique-toi Admin ») fixe le dossier des données
// (%APPDATA%\<productName>) : il ne doit pas changer, sinon « Se souvenir sur cet appareil » serait perdu.
const pkg = require('./package.json');
const { version } = pkg;
const CONF = Object.assign({ url: 'https://classemadameedith.net/', ua: 'PratiqueToiApp', appId: 'net.classemadameedith.pratiquetoi' }, pkg.pratique);

const SITE_URL = CONF.url;
const SITE_HOST = new URL(SITE_URL).hostname;
const OFFLINE_PAGE = path.join(__dirname, 'offline.html');

let mainWindow = null;

function isSiteUrl(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && (u.hostname === SITE_HOST || u.hostname === 'www.' + SITE_HOST);
  } catch {
    return false;
  }
}

// Seule page des réglages que le site peut ouvrir : l'ajout d'une voix française (commun/voix.js).
const REGLAGES_VOIX = 'ms-settings:speech';

function openExternal(url) {
  if (url === REGLAGES_VOIX) { shell.openExternal(url); return; }
  try {
    const { protocol } = new URL(url);
    if (['https:', 'http:', 'mailto:'].includes(protocol)) shell.openExternal(url);
  } catch {
    /* URL invalide : on ignore */
  }
}

/* ---------- Mise à jour de l'application ----------
   Le site vérifie les nouvelles versions toutes les ~6 minutes (commun/application.js pour les élèves,
   admin/applications.js pour l'enseignante) et affiche un bouton « Installer la mise à jour ».
   Ce bouton mène au fichier .exe de la release GitHub : l'application le télécharge elle-même,
   montre la progression dans la barre des tâches, puis lance l'installateur et se ferme. */
const DEPOT = '/Classe-MmeEdith/Pratique-toi/releases/download/';
const INSTALLATEUR = /^Pratique-toi(-Admin)?-Setup-[\d.]+\.exe$/i;
// Lien vers un fichier de release du dépôt (direct, ou lien signé donné par le serveur de la classe).
function estFichierDeRelease(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:') return false;
    if (u.hostname === 'github.com') return u.pathname.startsWith(DEPOT);
    return /(^|\.)githubusercontent\.com$/.test(u.hostname) && /\.exe\b/i.test(decodeURIComponent(u.search + u.pathname));
  } catch {
    return false;
  }
}
let majEnCours = false;
function installerMiseAJour(item) {
  const nom = item.getFilename();
  const dest = path.join(app.getPath('temp'), nom);
  item.setSavePath(dest);
  majEnCours = true;
  item.on('updated', (_e, etat) => {
    const total = item.getTotalBytes();
    if (mainWindow && etat === 'progressing' && total) mainWindow.setProgressBar(item.getReceivedBytes() / total);
  });
  item.once('done', async (_e, etat) => {
    majEnCours = false;
    if (mainWindow) mainWindow.setProgressBar(-1);
    if (etat !== 'completed') {
      dialog.showMessageBox(mainWindow, { type: 'error', title: 'Mise à jour', message: 'Le téléchargement de la mise à jour a échoué.', detail: 'Vérifiez la connexion Internet, puis réessayez.' });
      return;
    }
    const { response } = await dialog.showMessageBox(mainWindow, {
      type: 'info', title: 'Mise à jour', buttons: ['Installer maintenant', 'Plus tard'], defaultId: 0, cancelId: 1,
      message: 'La mise à jour est téléchargée.',
      detail: 'L’application va se fermer pendant l’installation. Vos réglages (dont « Se souvenir sur cet appareil ») sont gardés.',
    });
    if (response !== 0) return;
    try {
      spawn(dest, [], { detached: true, stdio: 'ignore' }).unref();
      setTimeout(() => app.quit(), 500);
    } catch {
      shell.openPath(dest);
    }
  });
}
function telechargerMiseAJour(url) {
  if (majEnCours) return;
  if (mainWindow) mainWindow.webContents.downloadURL(url);
}

function loadSite() {
  if (mainWindow) mainWindow.loadURL(SITE_URL);
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 400,
    minHeight: 500,
    title: 'Pratique-toi',
    icon: path.join(__dirname, CONF.icon || 'build/icon.png'),
    autoHideMenuBar: true,
    backgroundColor: '#ffffff',
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });

  mainWindow.setMenuBarVisibility(false);

  // Permet au site de savoir qu'il tourne dans l'application.
  const ua = mainWindow.webContents.getUserAgent();
  mainWindow.webContents.setUserAgent(`${ua} ${CONF.ua}/${version}`);

  mainWindow.once('ready-to-show', () => mainWindow.show());

  // Liens target=_blank / window.open : le site reste dans l'appli, le reste part dans le navigateur.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (estFichierDeRelease(url)) { telechargerMiseAJour(url); return { action: 'deny' }; }
    if (isSiteUrl(url)) {
      return { action: 'allow', overrideBrowserWindowOptions: { autoHideMenuBar: true, icon: path.join(__dirname, CONF.icon || 'build/icon.png') } };
    }
    openExternal(url);
    return { action: 'deny' };
  });
  // Les fenêtres filles (quiz, PDF) gardent les mêmes règles de navigation.
  mainWindow.webContents.on('did-create-window', (child) => {
    child.setMenuBarVisibility(false);
    child.webContents.setUserAgent(mainWindow.webContents.getUserAgent());
    child.webContents.setWindowOpenHandler(({ url }) => { openExternal(url); return { action: 'deny' }; });
    child.webContents.on('will-navigate', (event, url) => {
      if (!isSiteUrl(url)) { event.preventDefault(); openExternal(url); }
    });
  });

  // Navigation vers un autre domaine : ouvrir dans le navigateur par défaut.
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (url.startsWith('file:')) return; // page hors ligne locale
    if (estFichierDeRelease(url)) { event.preventDefault(); telechargerMiseAJour(url); return; }
    if (!isSiteUrl(url)) {
      event.preventDefault();
      openExternal(url);
    }
  });

  // Installateur de l'application : mise à jour intégrée. Autres téléchargements : le navigateur.
  mainWindow.webContents.session.on('will-download', (event, item) => {
    if (INSTALLATEUR.test(item.getFilename())) { installerMiseAJour(item); return; }
    const url = item.getURL();
    event.preventDefault();
    if (/^https?:/i.test(url)) openExternal(url);
  });

  // Échec de chargement (pas de réseau, DNS…) : afficher la page hors ligne.
  mainWindow.webContents.on('did-fail-load', (_event, errorCode, _desc, validatedURL, isMainFrame) => {
    if (!isMainFrame || errorCode === -3 /* ERR_ABORTED */) return;
    if (validatedURL && validatedURL.startsWith('file:')) return;
    // Le bouton « Réessayer » de offline.html navigue de nouveau vers SITE_URL.
    mainWindow.loadFile(OFFLINE_PAGE, { query: { url: SITE_URL } });
  });

  // Écrire localStorage sur le disque sans attendre (Chromium le fait en différé) : le jeton
  // « Se souvenir sur cet appareil » survit ainsi à une fermeture forcée, par exemple quand
  // l'installateur d'une mise à jour ferme l'application.
  const ecrire = () => { try { mainWindow.webContents.session.flushStorageData(); } catch { /* fenêtre fermée */ } };
  const minuterie = setInterval(ecrire, 5000);
  mainWindow.on('blur', ecrire);
  mainWindow.on('close', () => { ecrire(); clearInterval(minuterie); });

  loadSite();
}

// Une seule instance de l'application.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  Menu.setApplicationMenu(null);
  app.setAppUserModelId(CONF.appId);

  app.whenReady().then(createWindow);
  app.on('window-all-closed', () => app.quit());
}
