import { setRequestLocale } from "next-intl/server";
import { AuthForm } from "@/components/auth/auth-form";

export default async function SignupPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <main className="relative flex min-h-screen items-center overflow-hidden px-4 py-8 sm:px-6">
      <div className="pointer-events-none absolute -left-32 top-[-12rem] h-[34rem] w-[34rem] rounded-full bg-white/80 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-56 right-[-10rem] h-[34rem] w-[34rem] rounded-full bg-[#8e949c]/20 blur-3xl" />
      <AuthForm mode="signup" />
    </main>
  );
}
