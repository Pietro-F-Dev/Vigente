import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { ServiceWorker } from "@/components/service-worker";
import { installScript } from "@/lib/install";
import { themeScript } from "@/lib/theme";
import "./globals.css";

const body = Archivo({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  // Endereço das imagens da prévia, que precisam ir completas.
  metadataBase: new URL(process.env.BETTER_AUTH_URL || "http://localhost:3000"),
  title: { default: "Vigente", template: "%s · Vigente" },
  description: "Contratos e vencimentos sem surpresa para pequenas empresas.",
  openGraph: { siteName: "Vigente", locale: "pt_BR", type: "website" },
  appleWebApp: { title: "Vigente", statusBarStyle: "default" },
  twitter: { card: "summary_large_image" },
};

/** Pinta a barra do celular e a da janela do aplicativo. */
export const viewport: Viewport = { themeColor: "#0a3525" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${body.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript + ";" + installScript }} />
      </head>
      <body className="flex min-h-full flex-col">
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
