
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { login, signup } from "./actions";

type LoginPageProps = {
  searchParams: Promise<{
    error?: string;
    message?: string;
  }>;
};

async function LoginContent({ searchParams }: LoginPageProps) {
  const params = await searchParams;

  return (
    <main className="min-h-screen bg-[#f7f8f6] text-slate-950">

      {/* HEADER */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/baracare-logo.png"
              alt="BaraCare AI"
              width={46}
              height={46}
              priority
              className="h-11 w-11 object-contain"
            />
            <div>
              <p className="text-sm font-black tracking-[0.14em]">
                BARACARE AI
              </p>
              <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.17em] text-slate-500">
                Better continuity of care
              </p>
            </div>
          </Link>

          <Link
            href="/"
            className="text-sm font-semibold text-slate-600 transition hover:text-teal-800"
          >
            ← Back to homepage
          </Link>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <section className="px-5 py-12 sm:px-8 lg:py-20">
        <div className="mx-auto grid max-w-6xl overflow-hidden rounded-[28px] bg-white shadow-[0_25px_80px_rgba(15,23,42,0.08)] lg:grid-cols-[0.9fr_1.1fr]">

          {/* BRANDING PANEL */}
          <div className="relative flex min-h-[360px] flex-col justify-between overflow-hidden bg-[#123f3b] p-8 text-white sm:p-12 lg:min-h-full">
            <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full border border-white/10" />
            <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full border border-white/10" />

            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2">
                <span className="h-2 w-2 rounded-full bg-teal-300" />
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-teal-100">
                  Welcome to BaraCare
                </span>
              </div>

              <div className="mt-12">
                <Image
                  src="/baracare-logo.png"
                  alt="BaraCare AI"
                  width={130}
                  height={130}
                  className="h-24 w-24 object-contain"
                />

                <h1 className="mt-8 max-w-md text-4xl font-black leading-tight tracking-[-0.04em] sm:text-5xl">
                  Better care begins with understanding.
                </h1>

                <p className="mt-6 max-w-md text-sm leading-7 text-teal-50/80 sm:text-base">
                  A connected platform helping patients and healthcare
                  teams understand appointment barriers, coordinate
                  support and improve continuity of care.
                </p>
              </div>
            </div>

            <div className="relative z-10 mt-12 border-t border-white/15 pt-6">
              <p className="text-xs font-bold uppercase tracking-[0.15em] text-teal-200">
                One platform. Two audiences.
              </p>

              <div className="mt-5 grid grid-cols-2 gap-5">
                <div>
                  <p className="text-sm font-bold">For patients</p>
                  <p className="mt-2 text-xs leading-5 text-teal-50/70">
                    Report challenges and stay connected to care.
                  </p>
                </div>

                <div>
                  <p className="text-sm font-bold">For healthcare teams</p>
                  <p className="mt-2 text-xs leading-5 text-teal-50/70">
                    Review barriers and coordinate patient support.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* AUTHENTICATION PANEL */}
          <div className="p-7 sm:p-12 lg:p-14">

            <div>
              <p className="text-xs font-black uppercase tracking-[0.18em] text-teal-800">
                Secure platform access
              </p>

              <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
                Welcome back.
              </h2>

              <p className="mt-3 text-sm leading-6 text-slate-500">
                Sign in to continue to your BaraCare AI account.
                Patient and healthcare staff accounts use the same
                sign-in form.
              </p>
            </div>

            {/* FEEDBACK */}
            {params.error && (
              <div
                role="alert"
                className="mt-7 rounded-xl border border-red-100 bg-red-50 p-4 text-sm leading-6 text-red-700"
              >
                {params.error}
              </div>
            )}

            {params.message && (
              <div
                role="status"
                className="mt-7 rounded-xl border border-green-100 bg-green-50 p-4 text-sm leading-6 text-green-800"
              >
                {params.message}
              </div>
            )}

            {/* SHARED LOGIN */}
            <form action={login} className="mt-9 space-y-5">
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-2 block text-sm font-bold text-slate-700"
                >
                  Email address
                </label>

                <input
                  id="login-email"
                  type="email"
                  name="email"
                  placeholder="Enter your email address"
                  autoComplete="email"
                  required
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-teal-700 focus:bg-white focus:ring-4 focus:ring-teal-700/10"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-2 block text-sm font-bold text-slate-700"
                >
                  Password
                </label>

                <input
                  id="login-password"
                  type="password"
                  name="password"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-teal-700 focus:bg-white focus:ring-4 focus:ring-teal-700/10"
                />
              </div>

              <button
                type="submit"
                className="group flex w-full items-center justify-center gap-3 rounded-xl bg-[#123f3b] px-5 py-4 text-sm font-bold text-white transition hover:bg-teal-900"
              >
                Sign in to BaraCare AI
                <span className="transition group-hover:translate-x-1">
                  →
                </span>
              </button>
            </form>

            <div className="my-9 flex items-center gap-4">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
                New to BaraCare?
              </span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            {/* PATIENT REGISTRATION */}
            <div className="rounded-2xl border border-slate-200 bg-[#f8faf9] p-6">
              <p className="text-sm font-black text-slate-900">
                Create a patient account
              </p>

              <p className="mt-2 text-xs leading-6 text-slate-500">
                New patients can register to report appointment
                barriers and access their healthcare information.
              </p>

              <form action={signup} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="signup-name"
                    className="mb-2 block text-xs font-bold text-slate-700"
                  >
                    Full name
                  </label>

                  <input
                    id="signup-name"
                    type="text"
                    name="fullName"
                    placeholder="Enter your full name"
                    autoComplete="name"
                    required
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-teal-700 focus:ring-4 focus:ring-teal-700/10"
                  />
                </div>

                <div>
                  <label
                    htmlFor="signup-email"
                    className="mb-2 block text-xs font-bold text-slate-700"
                  >
                    Email address
                  </label>

                  <input
                    id="signup-email"
                    type="email"
                    name="email"
                    placeholder="Enter your email address"
                    autoComplete="email"
                    required
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-teal-700 focus:ring-4 focus:ring-teal-700/10"
                  />
                </div>

                <div>
                  <label
                    htmlFor="signup-password"
                    className="mb-2 block text-xs font-bold text-slate-700"
                  >
                    Create password
                  </label>

                  <input
                    id="signup-password"
                    type="password"
                    name="password"
                    placeholder="Minimum 8 characters"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-teal-700 focus:ring-4 focus:ring-teal-700/10"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl border border-teal-800 bg-white px-5 py-3.5 text-sm font-bold text-teal-900 transition hover:bg-teal-50"
                >
                  Create patient account
                </button>
              </form>
            </div>

            <p className="mt-8 text-center text-[11px] leading-5 text-slate-400">
              Staff access is provided through authorised staff
              accounts. Patient registration does not create staff
              privileges.
            </p>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="px-6 pb-8 text-center">
        <p className="text-xs text-slate-400">
          © 2026 BaraCare AI. All rights reserved.
        </p>
      </footer>
    </main>
  );
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#f7f8f6]">
          <p className="text-sm font-semibold text-teal-800">
            Loading BaraCare AI...
          </p>
        </main>
      }
    >
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}
