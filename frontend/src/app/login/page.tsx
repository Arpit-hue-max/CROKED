import type { Metadata } from "next";
import { Suspense } from "react";
import LoginForm from "@/components/LoginForm";
import Loading3DScene from "@/components/Loading3DScene";

export const metadata: Metadata = {
  title: "Sign In — CROOKED Indian Stock ML Analytics",
  description:
    "Sign in or create a CROOKED account to save your personal NSE/BSE watchlist and sync across devices.",
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <Loading3DScene
          variant="fullscreen"
          title="Preparing Private Terminal"
          subtitle="Loading secure sign-in workspace…"
        />
      }
    >
      <LoginForm />
    </Suspense>
  );
}
