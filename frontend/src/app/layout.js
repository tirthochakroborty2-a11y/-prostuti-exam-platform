import { Inter, Hind_Siliguri } from "next/font/google";
import "./globals.css";
import Providers from "@/components/common/Providers";
import PWARegister from "@/components/common/PWARegister";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-hind-siliguri",
  display: "swap",
});

export const metadata = {
  title: {
    default: "Prostuti — HSC, SSC ও Admission প্রস্তুতি",
    template: "%s | Prostuti",
  },
  description: "HSC, SSC ও Admission পরীক্ষার প্রস্তুতি প্ল্যাটফর্ম — Online MCQ, Practice Test, Live Exam এবং Automatic Result",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: "/favicon.svg",
  },
  openGraph: {
    title: "Prostuti",
    description: "HSC, SSC ও Admission পরীক্ষার প্রস্তুতি প্ল্যাটফর্ম",
    type: "website",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#4F46E5",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }) {
  return (
    <html lang="bn" className={`${inter.variable} ${hindSiliguri.variable}`} suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="alternate icon" href="/favicon.svg" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var theme = localStorage.getItem('theme');
                  // Default is LIGHT — only apply dark if user explicitly saved 'dark'
                  if (theme === 'dark') {
                    document.documentElement.classList.add('dark');
                  } else {
                    document.documentElement.classList.remove('dark');
                  }
                } catch(e) {
                  document.documentElement.classList.remove('dark');
                }
              })();
            `,
          }}
        />
      </head>
      <body className="font-sans antialiased bg-background dark:bg-darkbg text-textprimary dark:text-darktext min-h-screen">
        <Providers>
          {children}
          <PWARegister />
        </Providers>
      </body>
    </html>
  );
}
