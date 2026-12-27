import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BLACKWELL — Private Network",
  description: "Fictional financial management and independent skill challenges.",
  manifest: "/manifest.webmanifest",
  icons: {icon:"/icon-192.png",apple:"/icon-192.png"},
  appleWebApp:{capable:true,statusBarStyle:"black-translucent",title:"BLACKWELL"},
};
export const viewport:Viewport={width:"device-width",initialScale:1,themeColor:"#090B0E"};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
