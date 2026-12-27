/** O navegador avisa uma vez só que dá para instalar, às vezes antes de a página ficar pronta. */
export const INSTALL_EVENT = "vigente:instalar";
export type InstallPrompt = Event & { prompt: () => Promise<unknown>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

declare global {
  interface Window {
    installPrompt?: InstallPrompt | null;
  }
}

export const installScript = `(function(){function set(e){window.installPrompt=e;dispatchEvent(new Event("${INSTALL_EVENT}"))}addEventListener("beforeinstallprompt",function(e){e.preventDefault();set(e)});addEventListener("appinstalled",function(){set(null)})})()`;
