import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileArchive,
  FileCode2,
  HardDriveDownload,
  Monitor,
  Share2,
  Smartphone,
  Tablet,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { Language } from '../types/game';
import { useDualScreen, useViewportLayout } from '../utils/deviceLayout';
import {
  detectPlatformOS,
  isEmbeddedInIframe,
  isStandaloneOfflineApp,
  useIsInstalledApp,
  useOfflineReady,
  useOnlineStatus,
  usePWAInstall,
} from '../utils/usePWA';
import { useGamepadNav } from '../utils/useGamepadNav';

export type DownloadDeviceTab = 'pc' | 'smartphone' | 'tablet';
type MobileOSTarget = 'android' | 'ios';

interface PWAStrings {
  installAppBtn: string;
  installIOSBtn: string;
  iosTitle: string;
  iosStep1: string;
  iosStep2: string;
  close: string;
  offlineBanner: string;
  offlineSectionTitle: string;
  offlineReady: string;
  offlinePreparing: string;
  offlineActive: string;
  onlineConnected: string;
  installedBadge: string;
  downloadBtnCompact: string;
  downloadBtnMenu: string;
  downloadModalTitle: string;
  downloadModalSubtitle: string;
  tabPC: string;
  tabSmartphone: string;
  tabTablet: string;
  appSectionBadge: string;
  htmlNativeBadge: string;
  pcAppTitle: string;
  pcAppDesc: string;
  pcAppManual: string;
  pcZipTitle: string;
  pcZipDesc: string;
  pcZipAction: string;
  smartphoneAppTitleAndroid: string;
  smartphoneAppDescAndroid: string;
  smartphoneAppManualAndroid: string;
  smartphoneAppTitleIOS: string;
  smartphoneZipTitle: string;
  smartphoneZipDesc: string;
  smartphoneZipAction: string;
  tabletAppTitleAndroid: string;
  tabletAppDescAndroid: string;
  tabletAppManualAndroid: string;
  tabletAppTitleIOS: string;
  tabletZipTitle: string;
  tabletZipDesc: string;
  tabletZipAction: string;
  singleHtmlTitlePC: string;
  singleHtmlTitleAndroid: string;
  singleHtmlTitleIOS: string;
  singleHtmlDescPC: string;
  singleHtmlDescAndroid: string;
  singleHtmlDescIOS: string;
  singleHtmlAction: string;
  iframeNoticeTitle: string;
  iframeNoticeDesc: string;
  openOutsideIframeBtn: string;
  readyPkgNotice: string;
  detectedDeviceLabel: string;
  downloadStarted: string;
  copyLinkBtn: string;
  copiedLinkBtn: string;
  shareFileBtn: string;
  preparingFile: string;
  downloadError: string;
  openAndDownloadHint: string;
}

const PWA_TEXT: Record<Language, PWAStrings> = {
  'pt-PT': {
    installAppBtn: 'Instalar APP',
    installIOSBtn: 'Instalar APP (iOS)',
    iosTitle: 'Instalar APP no iPhone / iPad',
    iosStep1: '1. Toca no botão Partilhar na barra do Safari.',
    iosStep2: '2. Desliza para baixo e toca em Adicionar ao Ecrã Principal.',
    close: 'Fechar',
    offlineBanner: 'Modo Offline — A jogar a partir da cache local.',
    offlineSectionTitle: 'HTML Offline & APP',
    offlineReady: 'Jogo guardado localmente para jogar sem internet.',
    offlinePreparing: 'A guardar recursos para o modo offline...',
    offlineActive: 'Modo Offline Ativo',
    onlineConnected: 'Ligado (Cache Offline pronta)',
    installedBadge: 'APP Instalada',
    downloadBtnCompact: 'APP Mobile (Teste)',
    downloadBtnMenu: 'Transferir APP Mobile para Teste (Android · iOS · PC)',
    downloadModalTitle: 'Download HTML Nativo & APP (PC · Android · iOS)',
    downloadModalSubtitle:
      'Transfere o jogo completo em HTML para correr nativamente offline no teu dispositivo, com adaptação automática para PC, Android e iOS.',
    tabPC: 'PC',
    tabSmartphone: 'Smartphone',
    tabTablet: 'Tablet',
    appSectionBadge: 'MODO APP',
    htmlNativeBadge: 'HTML OFFLINE',
    pcAppTitle: 'Instalar APP para PC (Windows / macOS / Linux)',
    pcAppDesc: 'Instala uma janela dedicada no ambiente de trabalho sem barra de navegador e 100% offline.',
    pcAppManual: 'No Chrome ou Edge, clica no ícone de instalar APP na barra de endereço.',
    pcZipTitle: 'Pacote APP Portátil PC (.ZIP)',
    pcZipDesc: 'Inclui o ficheiro HTML offline, gerador de executável Windows (.exe), lançador (.bat) e código Electron.',
    pcZipAction: 'Transferir ZIP PC',
    smartphoneAppTitleAndroid: 'Instalar APP no Smartphone Android',
    smartphoneAppDescAndroid: 'Instala diretamente no ecrã inicial do Android em ecrã inteiro com controlos táteis offline.',
    smartphoneAppManualAndroid: 'No Chrome Android, abre o menu ⋮ e toca em Instalar aplicação.',
    smartphoneAppTitleIOS: 'Instalar APP no iPhone (Safari)',
    smartphoneZipTitle: 'Pacote Offline Smartphone Android (.ZIP)',
    smartphoneZipDesc: 'Contém o jogo em HTML e guia para abrir no Google Chrome Android (evita o Visualizador HTML).',
    smartphoneZipAction: 'Transferir ZIP Android',
    tabletAppTitleAndroid: 'Instalar APP para Tablet Android / Windows',
    tabletAppDescAndroid: 'Instala em modo ecrã inteiro com HUD, câmara e botões calibrados para resolução de Tablet.',
    tabletAppManualAndroid: 'No Chrome ou Edge do Tablet, abre o menu ⋮ e toca em Instalar aplicação.',
    tabletAppTitleIOS: 'Instalar APP no iPad (Safari)',
    tabletZipTitle: 'Pacote Offline Tablet (.ZIP)',
    tabletZipDesc: 'Contém o jogo completo em HTML e guia para Tablet Android, iPad ou Windows Tablet.',
    tabletZipAction: 'Transferir ZIP Tablet',
    singleHtmlTitlePC: 'Jogo Nativo em HTML para PC (.HTML)',
    singleHtmlTitleAndroid: 'Jogo Nativo em HTML para Android (.HTML)',
    singleHtmlTitleIOS: 'Jogo Nativo em HTML para iPhone / iPad (.HTML)',
    singleHtmlDescPC:
      'Ficheiro único completo e independente. Faz duplo clique para jogar offline no Chrome, Edge, Firefox ou Safari.',
    singleHtmlDescAndroid:
      'Transfere o .HTML e abre-o com o Google Chrome ou Samsung Internet (evita o Visualizador HTML do sistema para ter som e táteis nativos).',
    singleHtmlDescIOS:
      'Guarda o .HTML na app Ficheiros do iPhone/iPad e abre com Safari para jogar nativamente em iOS.',
    singleHtmlAction: 'Transferir HTML',
    iframeNoticeTitle: 'Pré-visualização bloqueia downloads e instalação de APP',
    iframeNoticeDesc: 'Clica abaixo para abrir numa janela normal do navegador onde os downloads funcionam sem bloqueios.',
    openOutsideIframeBtn: 'Abrir para Transferir HTML',
    readyPkgNotice: 'Janela desbloqueada! Clica num botão abaixo para iniciar o download do HTML ou pacote.',
    detectedDeviceLabel: 'Ecrã detetado',
    downloadStarted: 'Transferência iniciada! Verifica a pasta Transferências do teu dispositivo.',
    copyLinkBtn: 'Copiar Link',
    copiedLinkBtn: 'Link Copiado!',
    shareFileBtn: 'Guardar / Partilhar',
    preparingFile: 'A transferir...',
    downloadError: 'Não foi possível transferir diretamente aqui. Abre o link numa nova aba do navegador ou verifica a tua ligação.',
    openAndDownloadHint: 'Abre em aba direta para transferir sem bloqueio.',
  },
  'pt-BR': {
    installAppBtn: 'Instalar APP',
    installIOSBtn: 'Instalar APP (iOS)',
    iosTitle: 'Instalar APP no iPhone / iPad',
    iosStep1: '1. Toque no botão Compartilhar na barra do Safari.',
    iosStep2: '2. Role para baixo e toque em Adicionar à Tela de Início.',
    close: 'Fechar',
    offlineBanner: 'Modo Offline — Jogando pelo armazenamento local.',
    offlineSectionTitle: 'HTML Offline & APP',
    offlineReady: 'Jogo salvo localmente para jogar sem internet.',
    offlinePreparing: 'Salvando arquivos para o modo offline...',
    offlineActive: 'Modo Offline Ativo',
    onlineConnected: 'Online (Cache Offline pronto)',
    installedBadge: 'APP Instalado',
    downloadBtnCompact: 'APP Mobile (Teste)',
    downloadBtnMenu: 'Baixar APP Mobile para Teste (Android · iOS · PC)',
    downloadModalTitle: 'Download HTML Nativo & APP (PC · Android · iOS)',
    downloadModalSubtitle:
      'Baixe o jogo completo em HTML para rodar nativamente offline no seu aparelho, com adaptação automática para PC, Android e iOS.',
    tabPC: 'PC',
    tabSmartphone: 'Smartphone',
    tabTablet: 'Tablet',
    appSectionBadge: 'MODO APP',
    htmlNativeBadge: 'HTML OFFLINE',
    pcAppTitle: 'Instalar APP para PC (Windows / macOS / Linux)',
    pcAppDesc: 'Cria um atalho na área de trabalho com janela dedicada em tela cheia e offline.',
    pcAppManual: 'No Chrome ou Edge, clique no ícone de instalar na barra de endereço.',
    pcZipTitle: 'Pacote APP Portátil PC (.ZIP)',
    pcZipDesc: 'Inclui o HTML offline, gerador de executável Windows (.exe), atalho (.bat) e código Electron.',
    pcZipAction: 'Baixar ZIP PC',
    smartphoneAppTitleAndroid: 'Instalar APP no Smartphone Android',
    smartphoneAppDescAndroid: 'Instala direto na tela inicial do Android com tela cheia e controles por toque.',
    smartphoneAppManualAndroid: 'No Chrome Android, abra o menu ⋮ e toque em Instalar aplicativo.',
    smartphoneAppTitleIOS: 'Instalar APP no iPhone (Safari)',
    smartphoneZipTitle: 'Pacote Offline Smartphone Android (.ZIP)',
    smartphoneZipDesc: 'Contém o jogo em HTML e guia para abrir no Google Chrome Android (evite Visualizador HTML).',
    smartphoneZipAction: 'Baixar ZIP Android',
    tabletAppTitleAndroid: 'Instalar APP para Tablet Android / Windows',
    tabletAppDescAndroid: 'Instala em tela cheia com resolução, câmera e botões calibrados para Tablet.',
    tabletAppManualAndroid: 'No Chrome ou Edge do Tablet, toque no menu ⋮ e em Instalar aplicativo.',
    tabletAppTitleIOS: 'Instalar APP no iPad (Safari)',
    tabletZipTitle: 'Pacote Offline Tablet (.ZIP)',
    tabletZipDesc: 'Contém o jogo em HTML com guia para Tablet Android, iPad ou Windows Tablet.',
    tabletZipAction: 'Baixar ZIP Tablet',
    singleHtmlTitlePC: 'Jogo Nativo em HTML para PC (.HTML)',
    singleHtmlTitleAndroid: 'Jogo Nativo em HTML para Android (.HTML)',
    singleHtmlTitleIOS: 'Jogo Nativo em HTML para iPhone / iPad (.HTML)',
    singleHtmlDescPC:
      'Arquivo único completo. Dê um duplo clique para jogar offline no Chrome, Edge, Firefox ou Safari.',
    singleHtmlDescAndroid:
      'Baixe o .HTML e abra com Google Chrome ou Samsung Internet (evite o Visualizador HTML do sistema para ter áudio e toque completos).',
    singleHtmlDescIOS:
      'Salve o .HTML no app Arquivos do iPhone/iPad e abra no Safari para rodar nativamente no iOS.',
    singleHtmlAction: 'Baixar HTML',
    iframeNoticeTitle: 'Janela de pré-visualização bloqueia downloads e instalação de APP',
    iframeNoticeDesc: 'Clique abaixo para abrir em uma aba direta do navegador onde os downloads funcionam normalmente.',
    openOutsideIframeBtn: 'Abrir para Baixar HTML',
    readyPkgNotice: 'Aba direta aberta! Clique abaixo para baixar o HTML ou instalar o APP.',
    detectedDeviceLabel: 'Tela detectada',
    downloadStarted: 'Download iniciado! Confira sua pasta Downloads.',
    copyLinkBtn: 'Copiar Link',
    copiedLinkBtn: 'Link Copiado!',
    shareFileBtn: 'Salvar / Compartilhar',
    preparingFile: 'Baixando...',
    downloadError: 'Não foi possível baixar diretamente aqui. Abra em uma nova aba do navegador ou verifique sua conexão.',
    openAndDownloadHint: 'Abre em aba direta para baixar sem bloqueio.',
  },
  es: {
    installAppBtn: 'Instalar APP',
    installIOSBtn: 'Instalar APP (iOS)',
    iosTitle: 'Instalar APP en iPhone / iPad',
    iosStep1: '1. Toca Compartir en la barra de Safari.',
    iosStep2: '2. Pulsa Añadir a pantalla de inicio.',
    close: 'Cerrar',
    offlineBanner: 'Modo Offline — Jugando desde caché local.',
    offlineSectionTitle: 'HTML Offline y APP',
    offlineReady: 'Juego guardado localmente para jugar sin internet.',
    offlinePreparing: 'Guardando recursos para modo offline...',
    offlineActive: 'Modo Offline Activo',
    onlineConnected: 'En línea (Caché Offline lista)',
    installedBadge: 'APP Instalada',
    downloadBtnCompact: 'APP Móvil (Prueba)',
    downloadBtnMenu: 'Descargar APP Móvil para Prueba (Android · iOS · PC)',
    downloadModalTitle: 'Descarga HTML Nativo y APP (PC · Android · iOS)',
    downloadModalSubtitle:
      'Descarga el juego completo en HTML para jugar de forma nativa sin internet, adaptado a PC, Android e iOS.',
    tabPC: 'PC',
    tabSmartphone: 'Smartphone',
    tabTablet: 'Tablet',
    appSectionBadge: 'MODO APP',
    htmlNativeBadge: 'HTML OFFLINE',
    pcAppTitle: 'Instalar APP para PC (Windows / macOS / Linux)',
    pcAppDesc: 'Ventana independiente en el escritorio sin barra de navegador y 100% sin conexión.',
    pcAppManual: 'En Chrome o Edge, haz clic en el icono de instalar en la barra de direcciones.',
    pcZipTitle: 'Pack APP Portátil PC (.ZIP)',
    pcZipDesc: 'Incluye el HTML offline, generador de ejecutable Windows (.exe), lanzadores (.bat) y código Electron.',
    pcZipAction: 'Descargar ZIP PC',
    smartphoneAppTitleAndroid: 'Instalar APP en Smartphone Android',
    smartphoneAppDescAndroid: 'Instala en tu pantalla de inicio en pantalla completa y con controles táctiles.',
    smartphoneAppManualAndroid: 'En Chrome Android, abre ⋮ y pulsa Instalar aplicación.',
    smartphoneAppTitleIOS: 'Instalar APP en iPhone (Safari)',
    smartphoneZipTitle: 'Pack Offline Smartphone Android (.ZIP)',
    smartphoneZipDesc: 'Incluye el juego en HTML y guía para abrirlo en Google Chrome.',
    smartphoneZipAction: 'Descargar ZIP Android',
    tabletAppTitleAndroid: 'Instalar APP para Tablet Android / Windows',
    tabletAppDescAndroid: 'Interfaz y resolución adaptadas a pantallas de Tablet en pantalla completa.',
    tabletAppManualAndroid: 'En Chrome o Edge de tu Tablet, abre ⋮ y pulsa Instalar aplicación.',
    tabletAppTitleIOS: 'Instalar APP en iPad (Safari)',
    tabletZipTitle: 'Pack Offline Tablet (.ZIP)',
    tabletZipDesc: 'Incluye el juego en HTML y guía para Android Tablet, iPad o Windows Tablet.',
    tabletZipAction: 'Descargar ZIP Tablet',
    singleHtmlTitlePC: 'Juego Nativo en HTML para PC (.HTML)',
    singleHtmlTitleAndroid: 'Juego Nativo en HTML para Android (.HTML)',
    singleHtmlTitleIOS: 'Juego Nativo en HTML para iPhone / iPad (.HTML)',
    singleHtmlDescPC: 'Archivo autónomo. Haz doble clic para jugar sin internet en Chrome, Edge, Firefox o Safari.',
    singleHtmlDescAndroid:
      'Descarga el .HTML y ábrelo con Google Chrome (evita el Visor HTML básico para sonido y controles táctiles completos).',
    singleHtmlDescIOS: 'Guarda el .HTML en Archivos y ábrelo en Safari para jugar de forma nativa en iOS.',
    singleHtmlAction: 'Descargar HTML',
    iframeNoticeTitle: 'La vista previa bloquea descargas e instalación de APP',
    iframeNoticeDesc: 'Abre en una pestaña directa del navegador para desbloquear la descarga HTML.',
    openOutsideIframeBtn: 'Abrir para Descargar HTML',
    readyPkgNotice: '¡Pestaña desbloqueada! Pulsa abajo para descargar el archivo HTML.',
    detectedDeviceLabel: 'Pantalla detectada',
    downloadStarted: 'Descarga iniciada. Revisa tu carpeta de Descargas.',
    copyLinkBtn: 'Copiar Enlace',
    copiedLinkBtn: '¡Copiado!',
    shareFileBtn: 'Guardar / Compartir',
    preparingFile: 'Descargando...',
    downloadError: 'No se pudo descargar directamente aquí. Ábrelo en una nueva pestaña del navegador o revisa tu conexión.',
    openAndDownloadHint: 'Abre en pestaña directa para descargar sin bloqueo.',
  },
  fr: {
    installAppBtn: 'Installer APP',
    installIOSBtn: 'Installer APP (iOS)',
    iosTitle: 'Installer APP sur iPhone / iPad',
    iosStep1: '1. Touchez Partager dans Safari.',
    iosStep2: "2. Touchez Sur l'écran d'accueil.",
    close: 'Fermer',
    offlineBanner: 'Mode Hors Ligne — Cache local actif.',
    offlineSectionTitle: 'HTML Hors Ligne & APP',
    offlineReady: 'Jeu enregistré localement pour jouer sans internet.',
    offlinePreparing: 'Mise en cache hors ligne...',
    offlineActive: 'Mode Hors Ligne Actif',
    onlineConnected: 'En ligne (Cache prêt)',
    installedBadge: 'APP Installée',
    downloadBtnCompact: 'APP Mobile (Test)',
    downloadBtnMenu: 'Télécharger APP Mobile (Test Android · iOS · PC)',
    downloadModalTitle: 'Téléchargement HTML Natif & APP (PC · Android · iOS)',
    downloadModalSubtitle:
      'Téléchargez le jeu complet en HTML pour jouer nativement hors ligne sur PC, Android et iOS.',
    tabPC: 'PC',
    tabSmartphone: 'Smartphone',
    tabTablet: 'Tablette',
    appSectionBadge: 'MODE APP',
    htmlNativeBadge: 'HTML HORS LIGNE',
    pcAppTitle: 'Installer APP sur PC (Windows / macOS / Linux)',
    pcAppDesc: 'Crée une fenêtre dédiée sur le bureau sans barre d’adresse, jouable hors ligne.',
    pcAppManual: "Dans Chrome ou Edge, cliquez sur l'icône d'installation dans la barre d'adresse.",
    pcZipTitle: 'Pack APP Portable PC (.ZIP)',
    pcZipDesc: 'Inclut le HTML hors ligne, générateur Windows (.exe), lanceurs (.bat) et source Electron.',
    pcZipAction: 'Télécharger ZIP PC',
    smartphoneAppTitleAndroid: 'Installer APP sur Smartphone Android',
    smartphoneAppDescAndroid: "Installe sur l'écran d'accueil en plein écran avec contrôles tactiles.",
    smartphoneAppManualAndroid: "Dans Chrome Android, ouvrez ⋮ et touchez Installer l'application.",
    smartphoneAppTitleIOS: 'Installer APP sur iPhone (Safari)',
    smartphoneZipTitle: 'Pack Hors Ligne Smartphone Android (.ZIP)',
    smartphoneZipDesc: 'Jeu complet en HTML avec guide pour Google Chrome.',
    smartphoneZipAction: 'Télécharger ZIP Android',
    tabletAppTitleAndroid: 'Installer APP sur Tablette Android / Windows',
    tabletAppDescAndroid: 'Interface et résolution optimisées pour écran Tablette en plein écran.',
    tabletAppManualAndroid: "Dans Chrome Tablette, ouvrez ⋮ et touchez Installer l'application.",
    tabletAppTitleIOS: 'Installer APP sur iPad (Safari)',
    tabletZipTitle: 'Pack Hors Ligne Tablette (.ZIP)',
    tabletZipDesc: 'Jeu complet en HTML avec guide pour Tablette Android, iPad ou Windows.',
    tabletZipAction: 'Télécharger ZIP Tablette',
    singleHtmlTitlePC: 'Jeu Natif en HTML pour PC (.HTML)',
    singleHtmlTitleAndroid: 'Jeu Natif en HTML pour Android (.HTML)',
    singleHtmlTitleIOS: 'Jeu Natif en HTML pour iPhone / iPad (.HTML)',
    singleHtmlDescPC: 'Fichier autonome unique. Double-cliquez pour jouer hors ligne sur Chrome, Edge ou Safari.',
    singleHtmlDescAndroid:
      'Enregistrez le .HTML et ouvrez-le avec Google Chrome (évitez la visionneuse HTML basique pour l’audio et le tactile).',
    singleHtmlDescIOS: 'Enregistrez le .HTML dans Fichiers et ouvrez-le avec Safari sur iOS.',
    singleHtmlAction: 'Télécharger HTML',
    iframeNoticeTitle: "L'aperçu bloque les téléchargements et l'installation d'APP",
    iframeNoticeDesc: 'Ouvrez dans un onglet direct du navigateur pour télécharger le fichier HTML.',
    openOutsideIframeBtn: 'Ouvrir pour Télécharger HTML',
    readyPkgNotice: 'Onglet débloqué ! Cliquez ci-dessous pour télécharger le jeu HTML.',
    detectedDeviceLabel: 'Écran détecté',
    downloadStarted: 'Téléchargement lancé. Vérifiez vos Téléchargements.',
    copyLinkBtn: 'Copier le lien',
    copiedLinkBtn: 'Copié !',
    shareFileBtn: 'Enregistrer / Partager',
    preparingFile: 'Téléchargement...',
    downloadError: 'Impossible de télécharger directement ici. Ouvrez dans un nouvel onglet du navigateur.',
    openAndDownloadHint: 'Ouvre dans un onglet direct pour télécharger sans blocage.',
  },
  en: {
    installAppBtn: 'Install APP',
    installIOSBtn: 'Install APP (iOS)',
    iosTitle: 'Install APP on iPhone / iPad',
    iosStep1: '1. Tap the Share button in Safari.',
    iosStep2: '2. Scroll down and tap Add to Home Screen.',
    close: 'Close',
    offlineBanner: 'Offline Mode — Playing from local cache.',
    offlineSectionTitle: 'Offline HTML & APP',
    offlineReady: 'Game saved locally for offline play without internet.',
    offlinePreparing: 'Caching game assets for offline play...',
    offlineActive: 'Offline Mode Active',
    onlineConnected: 'Online (Offline Cache Ready)',
    installedBadge: 'APP Installed',
    downloadBtnCompact: 'Mobile APP (Test)',
    downloadBtnMenu: 'Download Mobile Test APP (Android · iOS · PC)',
    downloadModalTitle: 'Native HTML Download & APP (PC · Android · iOS)',
    downloadModalSubtitle:
      'Download the self-contained HTML edition to run natively offline, tuned for PC, Android, and iOS.',
    tabPC: 'PC',
    tabSmartphone: 'Smartphone',
    tabTablet: 'Tablet',
    appSectionBadge: 'APP MODE',
    htmlNativeBadge: 'OFFLINE HTML',
    pcAppTitle: 'Install PC Desktop APP (Windows / macOS / Linux)',
    pcAppDesc: 'Standalone desktop window with no browser bars and full offline support.',
    pcAppManual: 'In Chrome or Edge, click the Install icon in the address bar.',
    pcZipTitle: 'Portable PC APP Package (.ZIP)',
    pcZipDesc: 'Includes offline HTML + Windows APP launcher (.bat) and macOS/Linux script.',
    pcZipAction: 'Download PC ZIP',
    smartphoneAppTitleAndroid: 'Install APP on Android Smartphone',
    smartphoneAppDescAndroid: 'Installs directly to your phone home screen for fullscreen offline play.',
    smartphoneAppManualAndroid: 'In Android Chrome, tap ⋮ menu → Install app.',
    smartphoneAppTitleIOS: 'Install APP on iPhone (Safari)',
    smartphoneZipTitle: 'Offline Android Smartphone Package (.ZIP)',
    smartphoneZipDesc: 'Contains the HTML game + quick guide for Google Chrome on Android.',
    smartphoneZipAction: 'Download Android ZIP',
    tabletAppTitleAndroid: 'Install APP for Android / Windows Tablet',
    tabletAppDescAndroid: 'Fullscreen tablet APP with scaled camera, HUD, and touch controls.',
    tabletAppManualAndroid: 'In Tablet Chrome or Edge, open ⋮ menu → Install app.',
    tabletAppTitleIOS: 'Install APP on iPad (Safari)',
    tabletZipTitle: 'Offline Tablet Package (.ZIP)',
    tabletZipDesc: 'Complete HTML game with guide for Android Tablets, iPad, and Windows Tablets.',
    tabletZipAction: 'Download Tablet ZIP',
    singleHtmlTitlePC: 'Native HTML Game for PC (.HTML)',
    singleHtmlTitleAndroid: 'Native HTML Game for Android (.HTML)',
    singleHtmlTitleIOS: 'Native HTML Game for iPhone / iPad (.HTML)',
    singleHtmlDescPC: 'Self-contained file. Double-click to play offline in Chrome, Edge, Firefox, or Safari.',
    singleHtmlDescAndroid:
      'Download the .HTML and open with Google Chrome or Samsung Internet (avoid basic HTML Viewer for full audio & touch).',
    singleHtmlDescIOS: 'Save the .HTML to Files on iPhone or iPad and open it in Safari for native iOS play.',
    singleHtmlAction: 'Download HTML',
    iframeNoticeTitle: 'Preview window blocks downloads and APP installation',
    iframeNoticeDesc: 'Open in a direct browser tab to unlock HTML downloads and APP install.',
    openOutsideIframeBtn: 'Open to Download HTML',
    readyPkgNotice: 'Direct tab ready! Click below to download the HTML game now.',
    detectedDeviceLabel: 'Detected screen',
    downloadStarted: 'Download started! Check your Downloads folder.',
    copyLinkBtn: 'Copy Link',
    copiedLinkBtn: 'Copied!',
    shareFileBtn: 'Save / Share File',
    preparingFile: 'Downloading...',
    downloadError: 'Could not download directly here. Open in a direct browser tab or check your connection.',
    openAndDownloadHint: 'Opens a direct tab to download without iframe blocks.',
  },
  it: {
    installAppBtn: 'Installa APP',
    installIOSBtn: 'Installa APP (iOS)',
    iosTitle: 'Installa APP su iPhone / iPad',
    iosStep1: '1. Tocca Condividi su Safari.',
    iosStep2: '2. Tocca Aggiungi alla schermata Home.',
    close: 'Chiudi',
    offlineBanner: 'Modalità Offline — Gioco dalla cache locale.',
    offlineSectionTitle: 'HTML Offline e APP',
    offlineReady: 'Gioco salvato localmente per giocare senza internet.',
    offlinePreparing: 'Salvataggio risorse offline...',
    offlineActive: 'Modalità Offline Attiva',
    onlineConnected: 'Online (Cache Offline pronta)',
    installedBadge: 'APP Installata',
    downloadBtnCompact: 'APP Mobile (Test)',
    downloadBtnMenu: 'Scarica APP Mobile per Test (Android · iOS · PC)',
    downloadModalTitle: 'Download HTML Nativo e APP (PC · Android · iOS)',
    downloadModalSubtitle:
      'Scarica il gioco completo in HTML per eseguirlo offline nativamente su PC, Android e iOS.',
    tabPC: 'PC',
    tabSmartphone: 'Smartphone',
    tabTablet: 'Tablet',
    appSectionBadge: 'MODO APP',
    htmlNativeBadge: 'HTML OFFLINE',
    pcAppTitle: 'Installa APP su PC (Windows / macOS / Linux)',
    pcAppDesc: 'Finestra dedicata sul desktop senza barra del browser e giocabile offline.',
    pcAppManual: 'In Chrome o Edge, clicca icona di installazione nella barra indirizzi.',
    pcZipTitle: 'Pacchetto APP Portatile PC (.ZIP)',
    pcZipDesc: 'Include HTML offline + launcher APP per Windows (.bat) e macOS/Linux.',
    pcZipAction: 'Scarica ZIP PC',
    smartphoneAppTitleAndroid: 'Installa APP su Smartphone Android',
    smartphoneAppDescAndroid: 'Installa sulla schermata home per giocare a schermo intero offline.',
    smartphoneAppManualAndroid: 'In Chrome Android, apri ⋮ e tocca Installa app.',
    smartphoneAppTitleIOS: 'Installa APP su iPhone (Safari)',
    smartphoneZipTitle: 'Pacchetto Offline Smartphone Android (.ZIP)',
    smartphoneZipDesc: 'Contiene il gioco HTML con guida per Google Chrome Android.',
    smartphoneZipAction: 'Scarica ZIP Android',
    tabletAppTitleAndroid: 'Installa APP per Tablet Android / Windows',
    tabletAppDescAndroid: 'Interfaccia, comandi e zoom ottimizzati per la risoluzione Tablet.',
    tabletAppManualAndroid: 'In Chrome su Tablet, apri ⋮ e tocca Installa app.',
    tabletAppTitleIOS: 'Installa APP su iPad (Safari)',
    tabletZipTitle: 'Pacchetto Offline Tablet (.ZIP)',
    tabletZipDesc: 'Gioco completo HTML con guida per Tablet Android, iPad e Windows Tablet.',
    tabletZipAction: 'Scarica ZIP Tablet',
    singleHtmlTitlePC: 'Gioco Nativo in HTML per PC (.HTML)',
    singleHtmlTitleAndroid: 'Gioco Nativo in HTML per Android (.HTML)',
    singleHtmlTitleIOS: 'Gioco Nativo in HTML per iPhone / iPad (.HTML)',
    singleHtmlDescPC: 'File autonomo. Fai doppio clic per giocare offline su Chrome, Edge, Firefox o Safari.',
    singleHtmlDescAndroid:
      'Scarica il .HTML e aprilo con Google Chrome (evita il visualizzatore HTML di sistema per audio e tocco completi).',
    singleHtmlDescIOS: 'Salva il .HTML in File su iPhone/iPad e aprilo in Safari su iOS.',
    singleHtmlAction: 'Scarica HTML',
    iframeNoticeTitle: "L'anteprima blocca download e installazione APP",
    iframeNoticeDesc: 'Apri in una scheda diretta del browser per scaricare il file HTML.',
    openOutsideIframeBtn: 'Apri per Scaricare HTML',
    readyPkgNotice: 'Scheda diretta pronta! Clicca qui sotto per scaricare il gioco HTML.',
    detectedDeviceLabel: 'Schermo rilevato',
    downloadStarted: 'Download avviato! Controlla la cartella Download.',
    copyLinkBtn: 'Copia Link',
    copiedLinkBtn: 'Copiato!',
    shareFileBtn: 'Salva / Condividi',
    preparingFile: 'Download...',
    downloadError: 'Impossibile scaricare direttamente qui. Apri in una nuova scheda del browser.',
    openAndDownloadHint: 'Apre una scheda diretta per scaricare senza blocchi.',
  },
  'zh-CN': {
    installAppBtn: '安装应用',
    installIOSBtn: '安装到 iOS',
    iosTitle: '在 iPhone / iPad 安装应用',
    iosStep1: '1. 点击 Safari 栏中的“分享”。',
    iosStep2: '2. 向下滚动并点击“添加到主屏幕”。',
    close: '关闭',
    offlineBanner: '离线模式 — 正在使用本地缓存游玩。',
    offlineSectionTitle: '离线 HTML 与应用',
    offlineReady: '游戏已保存至本地，断网也可随时游玩。',
    offlinePreparing: '正在缓存离线资源...',
    offlineActive: '离线模式运行中',
    onlineConnected: '在线（离线缓存已就绪）',
    installedBadge: '已安装应用',
    downloadBtnCompact: '手机测试版',
    downloadBtnMenu: '下载手机测试版 APP（Android · iOS · 电脑）',
    downloadModalTitle: '原生 HTML 下载与应用（电脑 · Android · iOS）',
    downloadModalSubtitle: '下载独立单文件 HTML 在手机与电脑原生离线运行，自动区分 Android、iOS 与电脑。',
    tabPC: '电脑 PC',
    tabSmartphone: '手机',
    tabTablet: '平板 Tablet',
    appSectionBadge: '应用模式',
    htmlNativeBadge: '离线 HTML',
    pcAppTitle: '安装电脑桌面应用 (Windows / macOS / Linux)',
    pcAppDesc: '独立无边框桌面窗口运行，支持 100% 离线游玩。',
    pcAppManual: '请在 Chrome 或 Edge 地址栏右侧点击“安装应用”图标。',
    pcZipTitle: '电脑便携应用包 (.ZIP)',
    pcZipDesc: '内含离线 HTML + Windows 启动脚本 (.bat) 与 macOS/Linux 脚本。',
    pcZipAction: '下载电脑 ZIP',
    smartphoneAppTitleAndroid: '安装 Android 手机应用',
    smartphoneAppDescAndroid: '安装到手机桌面，全屏并自动开启触控模式，支持完全离线。',
    smartphoneAppManualAndroid: '请在手机 Chrome 点击菜单 ⋮ → 安装应用。',
    smartphoneAppTitleIOS: '在 iPhone 安装应用 (Safari)',
    smartphoneZipTitle: 'Android 手机离线包 (.ZIP)',
    smartphoneZipDesc: '包含离线 HTML 与 Google Chrome 打开说明。',
    smartphoneZipAction: '下载 Android ZIP',
    tabletAppTitleAndroid: '安装 Android / Windows 平板应用',
    tabletAppDescAndroid: '专为平板屏幕优化缩放与触控排版，支持全屏离线运行。',
    tabletAppManualAndroid: '在平板 Chrome/Edge 点击 ⋮ → 安装应用。',
    tabletAppTitleIOS: '在 iPad 安装应用 (Safari)',
    tabletZipTitle: '平板离线包 (.ZIP)',
    tabletZipDesc: '包含完整离线 HTML 与 Android 平板 / iPad / Windows 平板说明。',
    tabletZipAction: '下载平板 ZIP',
    singleHtmlTitlePC: '电脑原生离线 HTML 游戏 (.HTML)',
    singleHtmlTitleAndroid: 'Android 原生离线 HTML 游戏 (.HTML)',
    singleHtmlTitleIOS: 'iPhone / iPad 原生离线 HTML 游戏 (.HTML)',
    singleHtmlDescPC: '完整独立单文件，双击即可在 Chrome、Edge、Firefox 或 Safari 离线游玩。',
    singleHtmlDescAndroid: '下载 .HTML 后用 Google Chrome 打开（请勿使用系统自带简易 HTML 查看器）。',
    singleHtmlDescIOS: '保存到“文件”App 后用 Safari 打开即可在 iOS 原生运行。',
    singleHtmlAction: '下载 HTML',
    iframeNoticeTitle: '预览窗口禁止直接下载或安装应用',
    iframeNoticeDesc: '点击下方按钮在独立浏览器标签页打开，即可正常下载 HTML 文件。',
    openOutsideIframeBtn: '在新标签页打开并下载 HTML',
    readyPkgNotice: '已进入独立窗口！点击下方按钮即可下载 HTML 游戏。',
    detectedDeviceLabel: '当前屏幕',
    downloadStarted: '已开始下载，请检查设备的“下载”文件夹。',
    copyLinkBtn: '复制链接',
    copiedLinkBtn: '已复制',
    shareFileBtn: '保存 / 分享文件',
    preparingFile: '下载中...',
    downloadError: '无法在此直接下载，请在新浏览器标签页中打开重试。',
    openAndDownloadHint: '将在新标签页中直接打开并开始下载。',
  },
};

const DOWNLOAD_PACKAGES: Record<string, { url: string; filename: string; tab: DownloadDeviceTab }> = {
  'pc-html': {
    url: '/downloads/Maldicao-Estudantil-Offline.html',
    filename: 'Maldicao-Estudantil-Offline.html',
    tab: 'pc',
  },
  'pc-zip': {
    url: '/downloads/Maldicao-Estudantil-PC.zip',
    filename: 'Maldicao-Estudantil-PC.zip',
    tab: 'pc',
  },
  'smartphone-html': {
    url: '/downloads/Maldicao-Estudantil-Offline.html',
    filename: 'Maldicao-Estudantil-Offline.html',
    tab: 'smartphone',
  },
  'smartphone-zip': {
    url: '/downloads/Maldicao-Estudantil-Android.zip',
    filename: 'Maldicao-Estudantil-Android.zip',
    tab: 'smartphone',
  },
  'ios-html': {
    url: '/downloads/Maldicao-Estudantil-Offline.html',
    filename: 'Maldicao-Estudantil-Offline.html',
    tab: 'smartphone',
  },
  'tablet-html': {
    url: '/downloads/Maldicao-Estudantil-Offline.html',
    filename: 'Maldicao-Estudantil-Offline.html',
    tab: 'tablet',
  },
  'tablet-zip': {
    url: '/downloads/Maldicao-Estudantil-Tablet.zip',
    filename: 'Maldicao-Estudantil-Tablet.zip',
    tab: 'tablet',
  },
};

function buildOpenOutsideIframeUrl(tab: DownloadDeviceTab, pkg?: string, autoPkg?: string): string {
  if (typeof window === 'undefined') return `/?openDownload=${tab}`;
  const url = new URL(window.location.href);
  url.searchParams.set('openDownload', tab);
  if (pkg) url.searchParams.set('pkg', pkg);
  else url.searchParams.delete('pkg');
  if (autoPkg) url.searchParams.set('auto', autoPkg);
  else url.searchParams.delete('auto');
  return url.toString();
}

interface DownloadCenterModalProps {
  language: Language;
  open: boolean;
  initialTab?: DownloadDeviceTab;
  highlightedPkg?: string | null;
  autoDownloadPkg?: string | null;
  onClose: () => void;
}

export const DownloadCenterModal: React.FC<DownloadCenterModalProps> = ({
  language,
  open,
  initialTab,
  highlightedPkg,
  autoDownloadPkg,
  onClose,
}) => {
  // Never compile or render any download center inside the standalone HTML edition
  if (import.meta.env.VITE_STANDALONE_HTML === 'true' || isStandaloneOfflineApp()) {
    return null;
  }

  return (
    <DownloadCenterModalInner
      language={language}
      open={open}
      initialTab={initialTab}
      highlightedPkg={highlightedPkg}
      autoDownloadPkg={autoDownloadPkg}
      onClose={onClose}
    />
  );
};

const DownloadCenterModalInner: React.FC<DownloadCenterModalProps> = ({
  language,
  open,
  initialTab,
  highlightedPkg,
  autoDownloadPkg,
  onClose,
}) => {
  const { layout, width, height, os, osLabel } = useViewportLayout();
  const ds = useDualScreen();
  const isInstalledApp = useIsInstalledApp();
  const { isInstallable, isInstalled, isAndroid, isIOS, install } = usePWAInstall();
  const copy = PWA_TEXT[language];
  const inIframe = isEmbeddedInIframe();
  const modalRef = useRef<HTMLDivElement | null>(null);
  const autoTriggeredRef = useRef<string | null>(null);

  const pickDefaultTab = (): DownloadDeviceTab => {
    if (initialTab) return initialTab;
    if (layout === 'pc') return 'pc';
    if (layout === 'tablet') return 'tablet';
    return 'smartphone';
  };

  const detectMobileTarget = (): MobileOSTarget => {
    if (os === 'ios' || (!isAndroid && isIOS)) return 'ios';
    return 'android';
  };

  const [activeTab, setActiveTab] = useState<DownloadDeviceTab>(pickDefaultTab);
  const [mobileOS, setMobileOS] = useState<MobileOSTarget>(detectMobileTarget);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setActiveTab(pickDefaultTab());
      setMobileOS(detectMobileTarget());
      setFeedbackMsg(null);
      setErrorMsg(null);
      setCopiedKey(null);
      setBusyKey(null);
    } else {
      autoTriggeredRef.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialTab, layout, os, isAndroid, isIOS]);

  useEffect(() => {
    if (!open || isInstalledApp) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, isInstalledApp, onClose]);

  useGamepadNav({
    active: open && !isInstalledApp,
    containerRef: modalRef,
    onBack: onClose,
  });

  // Auto-trigger native anchor download when handed off from sandboxed iframe to direct tab via ?auto=...
  useEffect(() => {
    if (!open || inIframe || !autoDownloadPkg || isInstalledApp || isStandaloneOfflineApp()) return;
    if (autoTriggeredRef.current === autoDownloadPkg) return;
    const pkg = DOWNLOAD_PACKAGES[autoDownloadPkg];
    if (!pkg) return;
    autoTriggeredRef.current = autoDownloadPkg;
    setActiveTab(pkg.tab);
    if (autoDownloadPkg === 'ios-html') setMobileOS('ios');
    try {
      const a = document.createElement('a');
      a.href = pkg.url;
      a.download = pkg.filename;
      a.rel = 'noopener noreferrer';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      window.setTimeout(() => a.remove(), 4000);
      setFeedbackMsg(copy.downloadStarted);
    } catch {
      // User can tap the direct highlighted <a download> button in the banner/card
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, inIframe, autoDownloadPkg, isInstalledApp]);

  if (!open || isInstalledApp || isStandaloneOfflineApp()) return null;

  const screenClassLabel =
    layout === 'pc' ? copy.tabPC : layout === 'tablet' ? copy.tabTablet : copy.tabSmartphone;
  const displayDeviceSummary = osLabel
    ? `${screenClassLabel} · ${osLabel}`
    : screenClassLabel;

  const buildAbsoluteDownloadUrl = (relativeUrl: string): string => {
    if (typeof window === 'undefined') return relativeUrl;
    try {
      return new URL(relativeUrl, window.location.origin).toString();
    } catch {
      return relativeUrl;
    }
  };

  const handleCopyDownloadUrl = (pkgKey: string, url: string) => {
    soundEngine.playUiClick();
    const abs = buildAbsoluteDownloadUrl(url);
    try {
      navigator.clipboard?.writeText(abs);
      setCopiedKey(pkgKey);
      window.setTimeout(() => setCopiedKey((k) => (k === pkgKey ? null : k)), 2400);
    } catch {}
  };

  const fetchVerifiedBlob = async (url: string, filename: string): Promise<Blob> => {
    const resp = await fetch(url, { cache: 'no-store', credentials: 'same-origin' });
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`);
    }
    const contentType = (resp.headers.get('content-type') || '').toLowerCase();
    const blob = await resp.blob();
    if (filename.endsWith('.zip')) {
      if (contentType.includes('text/html') || blob.size < 1024) {
        throw new Error('Invalid ZIP payload');
      }
      const header = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
      if (header[0] !== 0x50 || header[1] !== 0x4b) {
        throw new Error('Invalid ZIP signature');
      }
    } else if (filename.endsWith('.html')) {
      const headText = (await blob.slice(0, 2048).text()).toLowerCase();
      if (blob.size < 500000 || !headText.includes('<!doctype html')) {
        throw new Error('Invalid HTML bundle');
      }
    }
    return blob;
  };

  const handleShareOrSaveFile = async (pkgKey: string, url: string, filename: string) => {
    soundEngine.playUiClick();
    setBusyKey(pkgKey);
    setErrorMsg(null);
    try {
      const blob = await fetchVerifiedBlob(url, filename);
      const mime = filename.endsWith('.zip') ? 'application/zip' : 'text/html';
      const file = new File([blob], filename, { type: mime });
      const navShare = navigator as Navigator & {
        canShare?: (data: { files?: File[] }) => boolean;
        share?: (data: { files?: File[]; title?: string }) => Promise<void>;
      };
      if (navShare.share && navShare.canShare?.({ files: [file] })) {
        await navShare.share({ files: [file], title: filename });
        setFeedbackMsg(copy.downloadStarted);
        return;
      }
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      a.rel = 'noopener noreferrer';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      window.setTimeout(() => {
        a.remove();
        URL.revokeObjectURL(blobUrl);
      }, 20000);
      setFeedbackMsg(copy.downloadStarted);
    } catch {
      setErrorMsg(copy.downloadError);
    } finally {
      setBusyKey((k) => (k === pkgKey ? null : k));
    }
  };

  const canUseMobileShare =
    typeof navigator !== 'undefined' &&
    typeof (navigator as Navigator & { canShare?: unknown }).canShare === 'function';

  const renderDownloadAction = (options: {
    pkgKey: string;
    url: string;
    filename: string;
    label: string;
    accentClass: string;
    icon?: React.ReactNode;
  }) => {
    const { pkgKey, url, filename, label, accentClass, icon } = options;
    const isCopied = copiedKey === pkgKey;
    const isBusy = busyKey === pkgKey;

    return (
      <div className="flex flex-col sm:items-end gap-1.5 shrink-0">
        {inIframe ? (
          <a
            data-gp-item="true"
            href={buildOpenOutsideIframeUrl(activeTab, pkgKey, pkgKey)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              soundEngine.playUiClick();
            }}
            title={copy.openAndDownloadHint}
            className={`min-h-[44px] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white flex items-center justify-center gap-2 transition-colors shrink-0 whitespace-nowrap border ${accentClass}`}
          >
            <ExternalLink className="w-4 h-4 shrink-0" />
            <span>{label}</span>
          </a>
        ) : (
          <a
            data-gp-item="true"
            href={url}
            download={filename}
            rel="noopener noreferrer"
            onClick={() => {
              soundEngine.playUiClick();
              setErrorMsg(null);
              setFeedbackMsg(copy.downloadStarted);
            }}
            className={`min-h-[44px] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white flex items-center justify-center gap-2 transition-colors shrink-0 whitespace-nowrap border cursor-pointer ${accentClass}`}
          >
            {icon ?? <Download className="w-4 h-4 shrink-0" />}
            <span>{label}</span>
          </a>
        )}

        <div className="flex flex-wrap items-center gap-1.5 justify-end">
          {!inIframe && canUseMobileShare && (
            <button
              type="button"
              onClick={() => void handleShareOrSaveFile(pkgKey, url, filename)}
              disabled={isBusy}
              className="min-h-[30px] px-2.5 py-1 bg-[#16131c] hover:bg-[#231d2d] border border-[#352c3d] text-[11px] text-zinc-200 flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Share2 className="w-3 h-3 shrink-0" />
              <span>{isBusy ? copy.preparingFile : copy.shareFileBtn}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => handleCopyDownloadUrl(pkgKey, url)}
            className="min-h-[30px] px-2.5 py-1 bg-[#141118] hover:bg-[#1f1a26] border border-[#2f2735] text-[11px] text-zinc-300 flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            {isCopied ? (
              <Check className="w-3 h-3 text-emerald-400 shrink-0" />
            ) : (
              <Copy className="w-3 h-3 shrink-0" />
            )}
            <span>{isCopied ? copy.copiedLinkBtn : copy.copyLinkBtn}</span>
          </button>
        </div>
      </div>
    );
  };

  const renderAppInstallAction = (isMobileIOSCard: boolean) => {
    if (isInstalled) {
      return (
        <div className="min-h-[40px] px-3.5 py-2 bg-emerald-950/60 border border-emerald-700/60 text-xs font-semibold text-emerald-300 flex items-center gap-1.5 shrink-0 whitespace-nowrap">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{copy.installedBadge}</span>
        </div>
      );
    }

    if (inIframe) {
      return (
        <a
          data-gp-item="true"
          href={buildOpenOutsideIframeUrl(activeTab)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => soundEngine.playUiClick()}
          className="min-h-[44px] px-4 py-2.5 bg-emerald-700 hover:bg-emerald-600 border border-emerald-500/80 text-xs sm:text-sm font-semibold text-white flex items-center justify-center gap-2 shrink-0 whitespace-nowrap"
        >
          <ExternalLink className="w-4 h-4 shrink-0" />
          <span>{copy.installAppBtn}</span>
        </a>
      );
    }

    if (!isMobileIOSCard && isInstallable) {
      return (
        <button
          data-gp-item="true"
          onClick={() => {
            soundEngine.playUiClick();
            void install();
          }}
          className="min-h-[44px] px-4 py-2.5 bg-emerald-700 hover:bg-emerald-600 border border-emerald-500/80 text-xs sm:text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer shrink-0 whitespace-nowrap"
        >
          <HardDriveDownload className="w-4 h-4 shrink-0" />
          <span>{copy.installAppBtn}</span>
        </button>
      );
    }

    return null;
  };

  const highlightMatch = (pkg: string) => highlightedPkg === pkg;

  const mobileTestShareUrl = buildOpenOutsideIframeUrl(activeTab === 'pc' ? 'smartphone' : activeTab);

  const modalHeaderAndTabs = (
    <>
      {/* Header */}
      <div
        className={`flex items-start justify-between gap-3 border-b border-[#282028] ${
          ds.active ? 'px-3.5 py-2.5' : 'px-4 py-4 sm:px-6 sm:py-5'
        }`}
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[11px] sm:text-xs text-emerald-400 font-mono-tabular mb-0.5">
            <span>
              {copy.detectedDeviceLabel}: {displayDeviceSummary}
              {ds.handheldModel ? ` · ${ds.handheldModel}` : ''} ({width}×{height})
            </span>
          </div>
          <h2
            id="download-center-title"
            className={`font-display text-[#f5f0ea] ${
              ds.active ? 'text-base sm:text-lg' : 'text-lg sm:text-2xl'
            }`}
          >
            {copy.downloadModalTitle}
          </h2>
          {!ds.active && (
            <p className="text-xs sm:text-sm text-zinc-400 mt-1">{copy.downloadModalSubtitle}</p>
          )}
        </div>
        <button
          data-gp-item="true"
          onClick={() => {
            soundEngine.playUiClick();
            onClose();
          }}
          className="min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] flex items-center justify-center bg-[#151219] hover:bg-red-950/70 border border-[#322931] text-zinc-300 hover:text-white cursor-pointer shrink-0"
          aria-label={copy.close}
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* 3 Device Tabs: PC · Smartphone · Tablet */}
      <div className="grid grid-cols-3 border-b border-[#282028] bg-[#09080c] shrink-0">
        <button
          data-gp-item="true"
          onClick={() => {
            soundEngine.playUiClick();
            setActiveTab('pc');
            setFeedbackMsg(null);
          }}
          className={`min-h-[44px] px-2 sm:px-4 py-2.5 flex items-center justify-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'pc'
              ? 'border-red-500 bg-[#141017] text-white'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Monitor className="w-4 h-4 text-red-400 shrink-0" />
          <span>{copy.tabPC}</span>
        </button>

        <button
          data-gp-item="true"
          onClick={() => {
            soundEngine.playUiClick();
            setActiveTab('smartphone');
            setFeedbackMsg(null);
          }}
          className={`min-h-[44px] px-2 sm:px-4 py-2.5 flex items-center justify-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'smartphone'
              ? 'border-emerald-500 bg-[#101714] text-white'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Smartphone className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{copy.tabSmartphone}</span>
        </button>

        <button
          data-gp-item="true"
          onClick={() => {
            soundEngine.playUiClick();
            setActiveTab('tablet');
            setFeedbackMsg(null);
          }}
          className={`min-h-[44px] px-2 sm:px-4 py-2.5 flex items-center justify-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'tablet'
              ? 'border-sky-500 bg-[#10131a] text-white'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Tablet className="w-4 h-4 text-sky-400 shrink-0" />
          <span>{copy.tabTablet}</span>
        </button>
      </div>
    </>
  );

  const modalScrollBody = (
    <div
      className={
        ds.active
          ? 'p-3 sm:p-4 space-y-3 flex-1 min-h-0 overflow-y-auto'
          : 'p-4 sm:p-6 space-y-3.5 max-h-[68dvh] overflow-y-auto'
      }
    >
          {inIframe && (
            <div className="bg-amber-950/35 border border-amber-600/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs sm:text-sm font-semibold text-amber-200">
                  {copy.iframeNoticeTitle}
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">{copy.iframeNoticeDesc}</p>
              </div>
              <a
                data-gp-item="true"
                href={buildOpenOutsideIframeUrl(activeTab)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => soundEngine.playUiClick()}
                className="min-h-[44px] px-4 py-2.5 bg-amber-600 hover:bg-amber-500 border border-amber-400 text-xs sm:text-sm font-semibold text-black flex items-center justify-center gap-2 shrink-0 whitespace-nowrap"
              >
                <ExternalLink className="w-4 h-4 shrink-0" />
                <span>{copy.openOutsideIframeBtn}</span>
              </a>
            </div>
          )}

          {!inIframe && (highlightedPkg || autoDownloadPkg) && (() => {
            const targetPkg = DOWNLOAD_PACKAGES[autoDownloadPkg || highlightedPkg || ''];
            if (!targetPkg) return null;
            return (
              <div className="bg-emerald-950/45 border border-emerald-600/70 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-emerald-200">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{feedbackMsg || copy.readyPkgNotice}</span>
                </div>
                <a
                  href={targetPkg.url}
                  download={targetPkg.filename}
                  rel="noopener noreferrer"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setErrorMsg(null);
                    setFeedbackMsg(copy.downloadStarted);
                  }}
                  className="min-h-[38px] px-3.5 py-2 bg-emerald-700 hover:bg-emerald-600 border border-emerald-400 text-xs font-semibold text-white flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>{targetPkg.filename}</span>
                </a>
              </div>
            );
          })()}

          {feedbackMsg && !( !inIframe && (highlightedPkg || autoDownloadPkg) ) && (
            <div className="bg-emerald-950/45 border border-emerald-600/70 px-4 py-3 flex items-center gap-2 text-xs text-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{feedbackMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="bg-red-950/55 border border-red-600/80 px-4 py-3 flex items-center justify-between gap-2 text-xs text-red-200">
              <span>{errorMsg}</span>
            </div>
          )}

          {/* TAB 1: PC */}
          {activeTab === 'pc' && (
            <>
              <div
                className={`bg-[#141016] border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  highlightMatch('pc-html')
                    ? 'border-amber-400 ring-1 ring-amber-400/60'
                    : 'border-red-700/70'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#f5f0ea]">
                    <FileCode2 className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>{copy.singleHtmlTitlePC}</span>
                    <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 bg-amber-950 border border-amber-700 text-amber-300">
                      {copy.htmlNativeBadge}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed">{copy.singleHtmlDescPC}</p>
                </div>
                {renderDownloadAction({
                  pkgKey: 'pc-html',
                  url: '/downloads/Maldicao-Estudantil-Offline.html',
                  filename: 'Maldicao-Estudantil-Offline.html',
                  label: copy.singleHtmlAction,
                  accentClass: 'bg-red-900 hover:bg-red-800 border-red-500/80',
                  icon: <FileCode2 className="w-4 h-4 shrink-0" />,
                })}
              </div>

              <div
                className={`bg-[#120f16] border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  highlightMatch('pc-zip') ? 'border-red-400 ring-1 ring-red-500/60' : 'border-[#2d2630]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#f5f0ea]">
                    <FileArchive className="w-4 h-4 text-red-400 shrink-0" />
                    <span>{copy.pcZipTitle}</span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">{copy.pcZipDesc}</p>
                </div>
                {renderDownloadAction({
                  pkgKey: 'pc-zip',
                  url: '/downloads/Maldicao-Estudantil-PC.zip',
                  filename: 'Maldicao-Estudantil-PC.zip',
                  label: copy.pcZipAction,
                  accentClass: 'bg-[#1b1721] hover:bg-[#26202f] border-[#3e3443]',
                })}
              </div>

              <div className="bg-[#101613] border border-emerald-800/55 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#f5f0ea]">
                    <HardDriveDownload className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{copy.pcAppTitle}</span>
                    <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 bg-emerald-950 border border-emerald-700 text-emerald-300">
                      {copy.appSectionBadge}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    {isInstallable || inIframe ? copy.pcAppDesc : copy.pcAppManual}
                  </p>
                </div>
                {renderAppInstallAction(false)}
              </div>
            </>
          )}

          {/* TAB 2: SMARTPHONE (Android vs iOS strictly differentiated) */}
          {activeTab === 'smartphone' && (
            <>
              <div className="flex items-center justify-between gap-2 bg-[#0e0c13] border border-[#2a2331] px-3 py-2">
                <span className="text-xs text-zinc-400">{copy.tabSmartphone}:</span>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => {
                      soundEngine.playUiClick();
                      setMobileOS('android');
                    }}
                    className={`min-h-[34px] px-3 py-1 text-xs font-semibold border cursor-pointer ${
                      mobileOS === 'android'
                        ? 'bg-emerald-950 border-emerald-500 text-emerald-200'
                        : 'bg-[#15121a] border-[#322938] text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Android
                  </button>
                  <button
                    onClick={() => {
                      soundEngine.playUiClick();
                      setMobileOS('ios');
                    }}
                    className={`min-h-[34px] px-3 py-1 text-xs font-semibold border cursor-pointer ${
                      mobileOS === 'ios'
                        ? 'bg-sky-950 border-sky-500 text-sky-200'
                        : 'bg-[#15121a] border-[#322938] text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    iPhone (iOS)
                  </button>
                </div>
              </div>

              {mobileOS === 'android' ? (
                <>
                  <div
                    className={`bg-[#101714] border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      highlightMatch('smartphone-html')
                        ? 'border-amber-400 ring-1 ring-amber-400/60'
                        : 'border-emerald-600/75'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#f5f0ea]">
                        <FileCode2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>{copy.singleHtmlTitleAndroid}</span>
                        <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 bg-emerald-950 border border-emerald-700 text-emerald-300">
                          ANDROID · HTML
                        </span>
                      </div>
                      <p className="text-xs text-zinc-300 leading-relaxed">
                        {copy.singleHtmlDescAndroid}
                      </p>
                    </div>
                    {renderDownloadAction({
                      pkgKey: 'smartphone-html',
                      url: '/downloads/Maldicao-Estudantil-Offline.html',
                      filename: 'Maldicao-Estudantil-Offline.html',
                      label: copy.singleHtmlAction,
                      accentClass: 'bg-emerald-700 hover:bg-emerald-600 border-emerald-400/80',
                      icon: <FileCode2 className="w-4 h-4 shrink-0" />,
                    })}
                  </div>

                  <div
                    className={`bg-[#120f16] border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      highlightMatch('smartphone-zip')
                        ? 'border-red-400 ring-1 ring-red-500/60'
                        : 'border-[#2d2630]'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-sm font-semibold text-[#f5f0ea]">
                        <FileArchive className="w-4 h-4 text-red-400 shrink-0" />
                        <span>{copy.smartphoneZipTitle}</span>
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed">
                        {copy.smartphoneZipDesc}
                      </p>
                    </div>
                    {renderDownloadAction({
                      pkgKey: 'smartphone-zip',
                      url: '/downloads/Maldicao-Estudantil-Android.zip',
                      filename: 'Maldicao-Estudantil-Android.zip',
                      label: copy.smartphoneZipAction,
                      accentClass: 'bg-[#1b1721] hover:bg-[#26202f] border-[#3e3443]',
                    })}
                  </div>

                  <div className="bg-[#101319] border border-emerald-800/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-sm font-semibold text-[#f5f0ea]">
                        <HardDriveDownload className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>{copy.smartphoneAppTitleAndroid}</span>
                      </div>
                      <p className="text-xs text-zinc-300 leading-relaxed">
                        {isInstallable || inIframe
                          ? copy.smartphoneAppDescAndroid
                          : copy.smartphoneAppManualAndroid}
                      </p>
                    </div>
                    {renderAppInstallAction(false)}
                  </div>
                </>
              ) : (
                <>
                  <div
                    className={`bg-[#10131b] border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      highlightMatch('ios-html')
                        ? 'border-amber-400 ring-1 ring-amber-400/60'
                        : 'border-sky-600/75'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#f5f0ea]">
                        <FileCode2 className="w-4 h-4 text-sky-400 shrink-0" />
                        <span>{copy.singleHtmlTitleIOS}</span>
                        <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 bg-sky-950 border border-sky-700 text-sky-300">
                          iOS · HTML
                        </span>
                      </div>
                      <p className="text-xs text-zinc-300 leading-relaxed">
                        {copy.singleHtmlDescIOS}
                      </p>
                    </div>
                    {renderDownloadAction({
                      pkgKey: 'ios-html',
                      url: '/downloads/Maldicao-Estudantil-Offline.html',
                      filename: 'Maldicao-Estudantil-Offline.html',
                      label: copy.singleHtmlAction,
                      accentClass: 'bg-sky-700 hover:bg-sky-600 border-sky-400/80',
                      icon: <FileCode2 className="w-4 h-4 shrink-0" />,
                    })}
                  </div>

                  <div className="bg-[#101319] border border-sky-800/50 p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-semibold text-[#f5f0ea] flex items-center gap-2">
                        <Smartphone className="w-4 h-4 text-sky-400 shrink-0" />
                        <span>{copy.smartphoneAppTitleIOS}</span>
                      </div>
                      {renderAppInstallAction(true)}
                    </div>
                    <p className="text-xs text-zinc-300">{copy.iosStep1}</p>
                    <p className="text-xs text-zinc-300">{copy.iosStep2}</p>
                  </div>
                </>
              )}
            </>
          )}

          {/* TAB 3: TABLET (Android / Windows vs iPadOS) */}
          {activeTab === 'tablet' && (
            <>
              <div className="flex items-center justify-between gap-2 bg-[#0e0c13] border border-[#2a2331] px-3 py-2">
                <span className="text-xs text-zinc-400">{copy.tabTablet}:</span>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => {
                      soundEngine.playUiClick();
                      setMobileOS('android');
                    }}
                    className={`min-h-[34px] px-3 py-1 text-xs font-semibold border cursor-pointer ${
                      mobileOS === 'android'
                        ? 'bg-emerald-950 border-emerald-500 text-emerald-200'
                        : 'bg-[#15121a] border-[#322938] text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Android / Windows
                  </button>
                  <button
                    onClick={() => {
                      soundEngine.playUiClick();
                      setMobileOS('ios');
                    }}
                    className={`min-h-[34px] px-3 py-1 text-xs font-semibold border cursor-pointer ${
                      mobileOS === 'ios'
                        ? 'bg-sky-950 border-sky-500 text-sky-200'
                        : 'bg-[#15121a] border-[#322938] text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    iPad (iPadOS)
                  </button>
                </div>
              </div>

              <div
                className={`bg-[#10141a] border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  highlightMatch('tablet-html')
                    ? 'border-amber-400 ring-1 ring-amber-400/60'
                    : mobileOS === 'ios'
                      ? 'border-sky-600/75'
                      : 'border-emerald-600/75'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#f5f0ea]">
                    <FileCode2
                      className={`w-4 h-4 shrink-0 ${
                        mobileOS === 'ios' ? 'text-sky-400' : 'text-emerald-400'
                      }`}
                    />
                    <span>
                      {mobileOS === 'ios' ? copy.singleHtmlTitleIOS : copy.singleHtmlTitleAndroid}
                    </span>
                    <span
                      className={`text-[10px] font-mono-tabular px-1.5 py-0.5 border ${
                        mobileOS === 'ios'
                          ? 'bg-sky-950 border-sky-700 text-sky-300'
                          : 'bg-emerald-950 border-emerald-700 text-emerald-300'
                      }`}
                    >
                      {mobileOS === 'ios' ? 'iPadOS · HTML' : 'ANDROID · HTML'}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    {mobileOS === 'ios' ? copy.singleHtmlDescIOS : copy.singleHtmlDescAndroid}
                  </p>
                </div>
                {renderDownloadAction({
                  pkgKey: 'tablet-html',
                  url: '/downloads/Maldicao-Estudantil-Offline.html',
                  filename: 'Maldicao-Estudantil-Offline.html',
                  label: copy.singleHtmlAction,
                  accentClass:
                    mobileOS === 'ios'
                      ? 'bg-sky-700 hover:bg-sky-600 border-sky-400/80'
                      : 'bg-emerald-700 hover:bg-emerald-600 border-emerald-400/80',
                  icon: <FileCode2 className="w-4 h-4 shrink-0" />,
                })}
              </div>

              <div
                className={`bg-[#120f16] border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  highlightMatch('tablet-zip')
                    ? 'border-sky-400 ring-1 ring-sky-500/60'
                    : 'border-[#2d2630]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#f5f0ea]">
                    <FileArchive className="w-4 h-4 text-sky-400 shrink-0" />
                    <span>{copy.tabletZipTitle}</span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">{copy.tabletZipDesc}</p>
                </div>
                {renderDownloadAction({
                  pkgKey: 'tablet-zip',
                  url: '/downloads/Maldicao-Estudantil-Tablet.zip',
                  filename: 'Maldicao-Estudantil-Tablet.zip',
                  label: copy.tabletZipAction,
                  accentClass: 'bg-[#1b1721] hover:bg-[#26202f] border-[#3e3443]',
                })}
              </div>

              {mobileOS === 'android' ? (
                <div className="bg-[#101613] border border-emerald-800/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#f5f0ea]">
                      <HardDriveDownload className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>{copy.tabletAppTitleAndroid}</span>
                    </div>
                    <p className="text-xs text-zinc-300 leading-relaxed">
                      {isInstallable || inIframe
                        ? copy.tabletAppDescAndroid
                        : copy.tabletAppManualAndroid}
                    </p>
                  </div>
                  {renderAppInstallAction(false)}
                </div>
              ) : (
                <div className="bg-[#101319] border border-sky-800/50 p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-semibold text-[#f5f0ea] flex items-center gap-2">
                      <Tablet className="w-4 h-4 text-sky-400 shrink-0" />
                      <span>{copy.tabletAppTitleIOS}</span>
                    </div>
                    {renderAppInstallAction(true)}
                  </div>
                  <p className="text-xs text-zinc-300">{copy.iosStep1}</p>
                  <p className="text-xs text-zinc-300">{copy.iosStep2}</p>
                </div>
              )}
            </>
          )}
          {(activeTab === 'smartphone' || activeTab === 'tablet') && (
            <div className="bg-[#0e1116] border border-[#2a3340] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="min-w-0">
                <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-sky-300">
                  Link Direto Mobile
                </div>
                <div className="text-[11px] font-mono-tabular text-zinc-400 truncate mt-0.5">
                  {mobileTestShareUrl}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCopyDownloadUrl('mobile-test-url', mobileTestShareUrl)}
                className="min-h-[36px] px-3 py-1.5 bg-[#151a24] hover:bg-[#1f2635] border border-sky-700/60 text-xs font-medium text-sky-200 flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
              >
                {copiedKey === 'mobile-test-url' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <Copy className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>
                  {copiedKey === 'mobile-test-url' ? copy.copiedLinkBtn : copy.copyLinkBtn}
                </span>
              </button>
            </div>
          )}
        </div>
  );

  if (ds.active && !ds.externalDisplayActive) {
    const isHorizontal = ds.orientation === 'horizontal';
    return (
      <div
        ref={modalRef}
        className={`fixed inset-0 z-[75] flex ${
          isHorizontal ? 'flex-row' : 'flex-col'
        } bg-black/95 overflow-hidden`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="download-center-title"
      >
        <div
          style={isHorizontal ? { width: ds.topPanePx } : { height: ds.topPanePx }}
          className={`shrink-0 flex flex-col justify-between bg-[#0c0a0f] ${
            isHorizontal ? 'h-full border-r' : 'w-full border-b'
          } border-[#282028] overflow-y-auto`}
        >
          {modalHeaderAndTabs}
          <p className="px-3.5 py-2 text-xs text-zinc-400 my-auto">
            {copy.downloadModalSubtitle}
          </p>
        </div>
        <div
          style={isHorizontal ? { width: ds.hingePx } : { height: ds.hingePx }}
          className={`shrink-0 bg-black ${
            isHorizontal ? 'h-full border-x' : 'w-full border-y'
          } border-zinc-900`}
        />
        <div
          style={isHorizontal ? { width: ds.bottomPanePx } : { height: ds.bottomPanePx }}
          className={`shrink-0 flex flex-col bg-[#0c0a0f] ${
            isHorizontal ? 'h-full' : 'w-full'
          } overflow-hidden`}
        >
          {modalScrollBody}
          <div className="border-t border-[#282028] px-4 py-2 flex justify-end shrink-0">
            <button
              data-gp-item="true"
              onClick={() => {
                soundEngine.playUiClick();
                onClose();
              }}
              className="min-h-[40px] px-5 py-1.5 bg-[#17141b] hover:bg-[#221d28] border border-[#362c38] text-xs sm:text-sm font-medium text-zinc-200 cursor-pointer"
            >
              {copy.close}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-[75] flex flex-col bg-black/85 p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="download-center-title"
    >
      <div
        ref={modalRef}
        className="w-full max-w-2xl bg-[#0c0a0f] border border-[#3a2d36] shadow-2xl mx-auto my-auto"
      >
        {modalHeaderAndTabs}
        {modalScrollBody}
        {/* Footer */}
        <div className="border-t border-[#282028] px-5 py-3.5 sm:px-6 flex justify-end">
          <button
            data-gp-item="true"
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            className="min-h-[44px] px-5 py-2 bg-[#17141b] hover:bg-[#221d28] border border-[#362c38] text-sm font-medium text-zinc-200 cursor-pointer"
          >
            {copy.close}
          </button>
        </div>
      </div>
    </div>
  );
};

interface DownloadGameButtonProps {
  language: Language;
  variant?: 'compact' | 'menu' | 'inline';
  onOpenModal?: () => void;
}

export const DownloadGameButton: React.FC<DownloadGameButtonProps> = ({
  language,
  variant = 'compact',
  onOpenModal,
}) => {
  const isInstalledApp = useIsInstalledApp();
  const [internalOpen, setInternalOpen] = useState(false);
  const copy = PWA_TEXT[language];

  // Never render any download button inside standalone HTML build or installed APP
  if (import.meta.env.VITE_STANDALONE_HTML === 'true' || isInstalledApp || isStandaloneOfflineApp()) {
    return null;
  }

  const handleOpen = () => {
    soundEngine.playUiClick();
    if (onOpenModal) {
      onOpenModal();
    } else {
      setInternalOpen(true);
    }
  };

  return (
    <>
      <button
        data-gp-item="true"
        onClick={handleOpen}
        className={
          variant === 'menu'
            ? 'min-h-[44px] w-full px-5 sm:px-6 py-3 sm:py-3.5 bg-[#111514] hover:bg-[#17211e] border border-emerald-800/55 text-left text-sm font-medium text-emerald-100 transition-colors cursor-pointer flex items-center justify-between whitespace-nowrap'
            : variant === 'inline'
              ? 'min-h-[40px] px-3.5 py-2 bg-red-950/75 hover:bg-red-900/85 border border-red-700/70 text-xs font-semibold text-white flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap'
              : 'min-h-[40px] px-3 py-1.5 bg-[#151219]/90 hover:bg-red-950/70 border border-[#3a2d36] hover:border-red-700/70 text-xs font-medium text-zinc-200 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap'
        }
      >
        <span className="flex items-center gap-2">
          <Download className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>{variant === 'menu' ? copy.downloadBtnMenu : copy.downloadBtnCompact}</span>
        </span>
        {variant === 'menu' && (
          <span className="flex items-center gap-1 text-emerald-300/90">
            <Monitor className="w-3.5 h-3.5" />
            <Smartphone className="w-3.5 h-3.5" />
            <Tablet className="w-3.5 h-3.5" />
          </span>
        )}
      </button>

      {!onOpenModal && (
        <DownloadCenterModal
          language={language}
          open={internalOpen}
          onClose={() => setInternalOpen(false)}
        />
      )}
    </>
  );
};

interface PWAInstallButtonProps {
  language: Language;
  variant?: 'compact' | 'full';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  language,
  variant = 'compact',
}) => {
  const { isInstallable, isInstalled, isAndroid, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const copy = PWA_TEXT[language];

  if (import.meta.env.VITE_STANDALONE_HTML === 'true' || isInstalled || isStandaloneOfflineApp()) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        data-gp-item="true"
        onClick={() => void install()}
        className={
          variant === 'full'
            ? 'min-h-[44px] w-full px-5 py-3 bg-red-950/75 hover:bg-red-900/85 border border-red-700/70 text-sm font-semibold text-white flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap'
            : 'min-h-[40px] px-3 py-1.5 bg-[#151219]/90 hover:bg-red-950/70 border border-[#3a2d36] hover:border-red-700/70 text-xs font-medium text-zinc-200 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap'
        }
      >
        <Download className="w-3.5 h-3.5 text-red-400 shrink-0" />
        <span>{copy.installAppBtn}</span>
      </button>
    );
  }

  if (!isAndroid && isIOS) {
    return (
      <>
        <button
          data-gp-item="true"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'full'
              ? 'min-h-[44px] w-full px-5 py-3 bg-[#151219] hover:bg-[#221b28] border border-[#3a2d36] text-sm font-medium text-zinc-200 flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap'
              : 'min-h-[40px] px-3 py-1.5 bg-[#151219]/90 hover:bg-[#221b28] border border-[#3a2d36] text-xs font-medium text-zinc-200 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap'
          }
        >
          <Download className="w-3.5 h-3.5 text-red-400 shrink-0" />
          <span>{copy.installIOSBtn}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4">
            <div className="w-full max-w-sm bg-[#0e0c11] border border-[#3b2f38] p-6 space-y-4 text-left">
              <h3 className="font-display text-lg text-[#f5f0ea]">{copy.iosTitle}</h3>
              <div className="space-y-2 text-sm text-zinc-300 leading-relaxed">
                <p>{copy.iosStep1}</p>
                <p>{copy.iosStep2}</p>
              </div>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="min-h-[44px] w-full bg-red-900 hover:bg-red-800 border border-red-600/80 text-sm font-semibold text-white cursor-pointer"
              >
                {copy.close}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

interface OfflineIndicatorProps {
  language: Language;
  inGameplay?: boolean;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({
  language,
  inGameplay = false,
}) => {
  const isOnline = useOnlineStatus();
  const copy = PWA_TEXT[language];

  if (isOnline || inGameplay) return null;

  return (
    <div className="fixed bottom-3 left-3 z-[60] pointer-events-none flex items-center gap-2 bg-[#141013]/95 border border-amber-700/70 px-3 py-1.5 text-xs font-medium text-amber-200 shadow-lg">
      <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
      <span>{copy.offlineBanner}</span>
    </div>
  );
};

interface OfflineStatusCardProps {
  language: Language;
  onOpenDownload?: () => void;
}

export const OfflineStatusCard: React.FC<OfflineStatusCardProps> = ({
  language,
  onOpenDownload,
}) => {
  const isOnline = useOnlineStatus();
  const isOfflineReady = useOfflineReady();
  const isInstalledApp = useIsInstalledApp();
  const copy = PWA_TEXT[language];

  // Zero download options or download mentions inside the standalone HTML version
  if (import.meta.env.VITE_STANDALONE_HTML === 'true' || isStandaloneOfflineApp()) {
    return null;
  }

  return (
    <section className="space-y-2.5">
      <h2 className="text-sm font-semibold text-zinc-300 tracking-wide">
        {isInstalledApp ? copy.installedBadge : copy.offlineSectionTitle}
      </h2>
      <div className="bg-[#100e13] border border-[#28222a] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-medium text-[#f3eee8]">
            {!isOnline ? (
              <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
            ) : isOfflineReady || isInstalledApp ? (
              <HardDriveDownload className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <Wifi className="w-4 h-4 text-zinc-400 shrink-0" />
            )}
            <span>
              {!isOnline
                ? copy.offlineActive
                : isInstalledApp
                  ? copy.installedBadge
                  : copy.onlineConnected}
            </span>
          </div>
          <p className="text-xs text-zinc-400">
            {isOfflineReady || !isOnline || isInstalledApp ? copy.offlineReady : copy.offlinePreparing}
          </p>
        </div>

        {!isInstalledApp && (
          <div className="flex flex-wrap items-center gap-2 sm:w-auto shrink-0">
            <DownloadGameButton language={language} variant="inline" onOpenModal={onOpenDownload} />
            <PWAInstallButton language={language} variant="compact" />
          </div>
        )}
      </div>
    </section>
  );
};

interface AutoScreenBadgeProps {
  language: Language;
  className?: string;
}

export const AutoScreenBadge: React.FC<AutoScreenBadgeProps> = ({ language, className = '' }) => {
  const { layout, osLabel, width, height } = useViewportLayout();
  const copy = PWA_TEXT[language];
  const baseLabel =
    layout === 'pc' ? copy.tabPC : layout === 'tablet' ? copy.tabTablet : copy.tabSmartphone;
  const fullLabel = osLabel ? `${baseLabel} ${osLabel}` : baseLabel;
  const Icon = layout === 'pc' ? Monitor : layout === 'tablet' ? Tablet : Smartphone;

  return (
    <div
      className={`inline-flex items-center gap-1.5 bg-[#110f15]/90 border border-[#2f2834] px-2.5 py-1 text-[11px] font-mono-tabular text-zinc-300 whitespace-nowrap ${className}`}
      title={`${copy.detectedDeviceLabel}: ${fullLabel} (${width}×${height})`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
      <span>
        Auto · <strong className="text-[#f3eee8]">{fullLabel}</strong> ({width}×{height})
      </span>
    </div>
  );
};
