import { ButtonLink } from "@/components/ui/button";
import {
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
} from "@tanstack/react-router";

import "@fontsource/ibm-plex-mono/latin-500.css";
import "../styles.css";
export const Route = createRootRoute({
  head: () => ({
    links: [
      {
        rel: "preload",
        as: "font",
        href: "/fonts/public-sans.woff2",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/icons/jdk-180.png" },
      { rel: "icon", href: "/icons/jdk-192.png" },
    ],
    meta: [
      { name: "theme-color", content: "#ffffff" },
      { charSet: "utf-8" },
      {
        name: "viewport",
        content: "width=device-width,initial-scale=1,viewport-fit=cover",
      },
      { title: "Ji Do Kwan · Portal del dojang" },
    ],
  }),
  component: () => (
    <html lang="es">
      <head>
        <HeadContent />
      </head>
      <body>
        <Outlet />
        <Scripts />
      </body>
    </html>
  ),
  notFoundComponent: () => (
    <main>
      <ButtonLink href="/">Volver al portal</ButtonLink>
    </main>
  ),
});
