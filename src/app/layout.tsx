import type { Metadata } from "next";
import {
  Radio_Canada_Big,
  Red_Hat_Mono,
  Wix_Madefor_Display,
} from "next/font/google";
import "./globals.css";

const wixMadeforDisplay = Wix_Madefor_Display({
  variable: "--font-wix-madefor-display",
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
});

const radioCanadaBig = Radio_Canada_Big({
  variable: "--font-radio-canada-big",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const redHatMono = Red_Hat_Mono({
  variable: "--font-red-hat-mono",
  subsets: ["latin"],
  weight: ["500"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "BIIT Job Fair — University Career Portal",
  description:
    "BIIT Job Fair bridges university students and recent graduates with verified technology firms, software houses, and enterprise employers for internships and full-time careers.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${wixMadeforDisplay.variable} ${radioCanadaBig.variable} ${redHatMono.variable} h-full scroll-smooth antialiased`}
    >
      <head>
        {/* eslint-disable-next-line @next/next/google-font-display, @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
        />
      </head>
      <body className="flex min-h-screen flex-col bg-light-surface font-body text-light-on-surface antialiased">
        {children}
      </body>
    </html>
  );
}
