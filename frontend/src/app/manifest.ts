import type { MetadataRoute } from "next";

/** O que o navegador usa para instalar a Vigente como aplicativo. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Vigente: contratos e vencimentos",
    short_name: "Vigente",
    description: "Saiba até quando dá para renovar, renegociar ou encerrar cada contrato.",
    lang: "pt-BR",
    // Quem não entrou é levado ao login.
    start_url: "/painel",
    scope: "/",
    display: "standalone",
    background_color: "#0a3525",
    theme_color: "#0a3525",
    categories: ["business", "productivity"],
    icons: [
      { src: "/app/icone-192.png", sizes: "192x192", type: "image/png" },
      { src: "/app/icone-512.png", sizes: "512x512", type: "image/png" },
      // O Android recorta este em círculo ou quadrado, então o desenho tem folga em volta.
      { src: "/app/icone-recorte.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    screenshots: [
      { src: "/app/tela-computador.png", sizes: "1280x800", type: "image/png", form_factor: "wide", label: "Painel no computador" },
      { src: "/app/tela-celular.png", sizes: "390x800", type: "image/png", form_factor: "narrow", label: "Painel no celular" },
    ],
    // Aparecem ao segurar o ícone, ou com o botão direito.
    shortcuts: [
      { name: "Contratos", url: "/contratos" },
      { name: "Agenda", url: "/agenda" },
      { name: "Novo contrato", url: "/contratos/novo" },
    ].map((item) => ({ ...item, icons: [{ src: "/app/icone-192.png", sizes: "192x192" }] })),
  };
}
