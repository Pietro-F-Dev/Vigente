"use client";

import { useEffect } from "react";

/** Liga a tela de "sem internet". Fora do ar no desenvolvimento, onde só atrapalharia. */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    // Sem isso o site funciona igual, então uma falha aqui não precisa incomodar ninguém.
    navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => {});
  }, []);
  return null;
}
