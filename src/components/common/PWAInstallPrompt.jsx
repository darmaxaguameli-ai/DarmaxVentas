import React, { useState, useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import DraggableBottomSheet from "./DraggableBottomSheet";

const DISMISS_KEY = "darmax_pwa_prompt_dismissed_until";
const DISMISS_DAYS = 7;

const isRunningStandalone = () => {
  if (typeof window === "undefined") return true;
  if (Capacitor.isNativePlatform()) return true;
  return (
    window.matchMedia?.("(display-mode: standalone)")?.matches ||
    window.navigator.standalone === true
  );
};

const isIOSSafari = () => {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent || "";
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isOtherIOSBrowser = /CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
  return isIOS && !isOtherIOSBrowser;
};

const isDismissedRecently = () => {
  try {
    const until = Number(localStorage.getItem(DISMISS_KEY) || 0);
    return until > Date.now();
  } catch {
    return false;
  }
};

const PWAInstallPrompt = () => {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showBanner, setShowBanner] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [platform, setPlatform] = useState(null); // 'android' | 'ios'

  useEffect(() => {
    if (isRunningStandalone() || isDismissedRecently()) return;

    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setPlatform("android");
      setShowBanner(true);
    };

    const handleAppInstalled = () => {
      setShowBanner(false);
      setDeferredPrompt(null);
      setShowIOSGuide(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);

    // En iOS Safari no existe beforeinstallprompt; mostrar sugerencia sutil tras 3s
    let iosTimer = null;
    if (isIOSSafari()) {
      iosTimer = setTimeout(() => {
        if (!isRunningStandalone() && !isDismissedRecently()) {
          setPlatform("ios");
          setShowBanner(true);
        }
      }, 3000);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
      if (iosTimer) clearTimeout(iosTimer);
    };
  }, []);

  const handleDismiss = () => {
    setShowBanner(false);
    setShowIOSGuide(false);
    try {
      const until = Date.now() + DISMISS_DAYS * 24 * 60 * 60 * 1000;
      localStorage.setItem(DISMISS_KEY, String(until));
    } catch {
      // Ignorar errores de almacenamiento
    }
  };

  const handleInstallClick = async () => {
    if (platform === "ios") {
      setShowIOSGuide(true);
      return;
    }
    if (!deferredPrompt) return;
    try {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        setShowBanner(false);
      } else {
        handleDismiss();
      }
      setDeferredPrompt(null);
    } catch {
      setShowBanner(false);
    }
  };

  if (!showBanner && !showIOSGuide) return null;

  return (
    <>
      {showBanner && !showIOSGuide && (
        <div className="fixed top-[max(0.75rem,env(safe-area-inset-top,0px))] left-3 right-3 sm:left-auto sm:right-5 sm:max-w-sm z-[9000] animate-in fade-in slide-in-from-top-3 duration-300">
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl border border-gray-200/80 dark:border-gray-700/80 shadow-xl shadow-slate-900/10">
            <img
              src="/icons/icon-192.png"
              alt="Darmax Agua"
              className="w-11 h-11 rounded-xl shrink-0 border border-gray-100 dark:border-gray-800 object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-black text-gray-900 dark:text-white leading-tight truncate">
                Instalar Darmax Agua
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug mt-0.5">
                {platform === "ios"
                  ? "Agrégala a tu inicio en iPhone"
                  : "Ábrela más rápido como app"}
              </p>
            </div>
            <button
              type="button"
              onClick={handleInstallClick}
              className="shrink-0 px-3 py-2 rounded-xl bg-primary hover:bg-primary-dark text-white text-xs font-black active:scale-95 transition-all shadow-sm shadow-primary/25"
            >
              {platform === "ios" ? "Ver cómo" : "Instalar"}
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Cerrar aviso de instalación"
              className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          </div>
        </div>
      )}

      {/* Guía visual para instalar en iPhone / iPad (iOS Safari) */}
      <DraggableBottomSheet
        isOpen={showIOSGuide}
        onClose={handleDismiss}
        expandable={false}
        showHandleClose={true}
        maxWidth="max-w-md"
        sheetClassName="bg-white dark:bg-gray-900"
      >
        <div className="p-6 pb-[max(1.5rem,env(safe-area-inset-bottom,0px))] space-y-5">
          <div className="flex items-center gap-3">
            <img
              src="/icons/apple-touch-icon.png"
              alt="Darmax"
              className="w-12 h-12 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-xs"
            />
            <div>
              <h3 className="text-base font-black text-gray-900 dark:text-white">
                Instalar en iPhone / iPad
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Sigue estos 2 pasos desde Safari:
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/70 border border-gray-100 dark:border-gray-700/70">
              <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-xl">ios_share</span>
              </div>
              <div className="text-xs text-gray-700 dark:text-gray-200 leading-relaxed">
                <span className="font-black block text-gray-900 dark:text-white mb-0.5">
                  1. Toca el botón Compartir
                </span>
                En la barra inferior de Safari, presiona el ícono del cuadro con flecha hacia arriba.
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/70 border border-gray-100 dark:border-gray-700/70">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-xl">add_box</span>
              </div>
              <div className="text-xs text-gray-700 dark:text-gray-200 leading-relaxed">
                <span className="font-black block text-gray-900 dark:text-white mb-0.5">
                  2. Toca "Agregar a inicio"
                </span>
                Desliza hacia abajo en el menú y selecciona <strong>Agregar a inicio</strong>, luego confirma en <strong>Agregar</strong>.
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            className="w-full py-3.5 rounded-2xl bg-primary hover:bg-primary-dark text-white text-xs font-black uppercase tracking-wider active:scale-95 transition-all"
          >
            Entendido
          </button>
        </div>
      </DraggableBottomSheet>
    </>
  );
};

export default PWAInstallPrompt;
