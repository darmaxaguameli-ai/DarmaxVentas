import { Buffer } from 'buffer';
globalThis.Buffer = Buffer;

import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import "./index.css";
import { AuthProvider } from "./pages/sistemasDeVentas/context/AuthContext.jsx";
import { OrderProvider } from "./pages/sistemasDeVentas/context/OrderContext.jsx";
import { AuthProvider as GlobalAuthProvider } from "./context/AuthContext.jsx";
import { ConfigProvider } from "./context/ConfigContext.jsx";
import { ThemeProvider } from "./context/ThemeContext.jsx";
import { Capacitor } from "@capacitor/core";

// Registrar Service Worker para instalación PWA (solo en web, nunca en app nativa Capacitor)
if (
  typeof window !== "undefined" &&
  "serviceWorker" in navigator &&
  !Capacitor.isNativePlatform() &&
  (import.meta.env.PROD || window.location.hostname === "localhost")
) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then((registration) => {
        // Revisar si hay nueva versión del SW al volver a enfocar la app
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") {
            registration.update().catch(() => {});
          }
        });
      })
      .catch((err) => {
        console.warn("[PWA] No se pudo registrar Service Worker:", err?.message || err);
      });
  });
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <BrowserRouter>
    <ThemeProvider>
      <GlobalAuthProvider>
        <ConfigProvider>
          <AuthProvider>
            <OrderProvider>
              <App />
            </OrderProvider>
          </AuthProvider>
        </ConfigProvider>
      </GlobalAuthProvider>
    </ThemeProvider>
  </BrowserRouter>
);
