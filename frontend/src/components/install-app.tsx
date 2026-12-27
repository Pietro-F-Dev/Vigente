"use client";

import { Download } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { INSTALL_EVENT } from "@/lib/install";
import { cn } from "@/lib/utils";

type Situation = "installed" | "ready" | "ios" | "manual";

function subscribe(listener: () => void) {
  const mode = window.matchMedia("(display-mode: standalone)");
  window.addEventListener(INSTALL_EVENT, listener);
  mode.addEventListener("change", listener);
  return () => {
    window.removeEventListener(INSTALL_EVENT, listener);
    mode.removeEventListener("change", listener);
  };
}

function situation(): Situation {
  if (window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone) return "installed";
  if (window.installPrompt) return "ready";
  // O iPad se apresenta como Mac, mas tem tela de toque.
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) return "ios";
  return "manual";
}

const steps = {
  ios: ["Toque em Compartilhar, o quadrado com uma seta para cima.", "Escolha Adicionar à Tela de Início.", "Confirme em Adicionar."],
  manual: [
    "Abra este site no Chrome ou no Edge.",
    "No computador, clique no ícone de instalar, à direita do endereço. No celular, abra o menu do navegador.",
    "Escolha Instalar ou Adicionar à tela inicial. Se não aparecer, o aplicativo pode já estar instalado.",
  ],
};

/** Onde o navegador deixa, instala com um clique. Nos outros, mostra o caminho. */
export function InstallApp({ className }: { className?: string }) {
  const now = useSyncExternalStore<Situation>(subscribe, situation, () => "manual");
  const [help, setHelp] = useState(false);

  if (now === "installed") return <p role="status">Você já está usando o aplicativo.</p>;

  async function install() {
    const prompt = window.installPrompt;
    if (!prompt) return setHelp((open) => !open);
    // Cada aviso do navegador só pode ser usado uma vez.
    window.installPrompt = null;
    setHelp(false);
    await prompt.prompt();
    window.dispatchEvent(new Event(INSTALL_EVENT));
  }

  return (
    <div className="grid justify-items-start gap-4">
      <button type="button" onClick={install} aria-expanded={now === "ready" ? undefined : help} className={cn("inline-flex items-center gap-2.5", className)}>
        <Download aria-hidden="true" className="size-5" />
        Instalar aplicativo
      </button>
      {help && now !== "ready" && (
        <ol className="grid max-w-[52ch] list-decimal gap-1.5 pl-5">
          {steps[now].map((step) => <li key={step}>{step}</li>)}
        </ol>
      )}
    </div>
  );
}
