import "./globals.css";
import {
  Inter,
  Poppins,
  Space_Grotesk,
  Outfit,
  Plus_Jakarta_Sans,
  DM_Sans,
  Sora,
  Manrope,
  Lexend,
  Playfair_Display,
  JetBrains_Mono,
  Fira_Code,
  Source_Code_Pro,
  IBM_Plex_Mono,
} from "next/font/google";

const inter = Inter({ subsets: ["latin"], variable: "--f-inter", display: "swap" });
const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--f-poppins", display: "swap" });
const space = Space_Grotesk({ subsets: ["latin"], variable: "--f-space", display: "swap" });
const outfit = Outfit({ subsets: ["latin"], variable: "--f-outfit", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--f-jakarta", display: "swap" });
const dm = DM_Sans({ subsets: ["latin"], variable: "--f-dm", display: "swap" });
const sora = Sora({ subsets: ["latin"], variable: "--f-sora", display: "swap" });
const manrope = Manrope({ subsets: ["latin"], variable: "--f-manrope", display: "swap" });
const lexend = Lexend({ subsets: ["latin"], variable: "--f-lexend", display: "swap" });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--f-playfair", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--f-jetbrains", display: "swap" });
const fira = Fira_Code({ subsets: ["latin"], variable: "--f-fira", display: "swap" });
const source = Source_Code_Pro({ subsets: ["latin"], variable: "--f-source", display: "swap" });
const plex = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--f-plex", display: "swap" });

const fontVars = [
  inter, poppins, space, outfit, jakarta, dm, sora,
  manrope, lexend, playfair, jetbrains, fira, source, plex,
]
  .map((f) => f.variable)
  .join(" ");

export const metadata = {
  title: "Rohan AI",
  description: "Your personal AI assistant",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

const themeScript = `
try {
  var p = JSON.parse(localStorage.getItem('rohan-prefs') || '{}');
  var t = p.theme || localStorage.getItem('rohan-theme') || 'system';
  var r = t === 'system'
    ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    : t;
  var d = document.documentElement;
  d.setAttribute('data-theme', r);
  d.setAttribute('data-accent', p.accent || localStorage.getItem('rohan-accent') || 'violet');
  d.setAttribute('data-size', p.size || localStorage.getItem('rohan-size') || 'md');
  d.setAttribute('data-font', p.font || 'inter');
  d.setAttribute('data-code', p.codeFont || 'jetbrains');
} catch (e) {}
`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={fontVars} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}