import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign In — LigaX Healthcare",
  description: "Secure access to the LigaX clinical intelligence platform",
  robots: "noindex, nofollow",
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
