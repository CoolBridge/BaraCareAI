
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DashboardNavigation from "./DashboardNavigation";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await createClient();

  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();

  const userId = claimsData?.claims?.sub;

  if (claimsError || !userId) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .single();

  if (profileError || !profile) {
    redirect("/login");
  }

  if (!["patient", "staff", "admin"].includes(profile.role)) {
    redirect("/login");
  }

  const isStaff =
    profile.role === "staff" || profile.role === "admin";

  const navigation = isStaff
    ? [
        { label: "Dashboard", href: "/dashboard" },
        {
          label: "Appointments",
          href: "/dashboard/appointments",
        },
        {
          label: "Review Patient Barriers",
          href: "/dashboard/barriers/review",
        },
      ]
    : [
        { label: "Dashboard", href: "/dashboard" },
        {
          label: "My Appointments",
          href: "/dashboard/appointments",
        },
        {
          label: "Report a Barrier",
          href: "/dashboard/barriers",
        },
        {
          label: "Contact & Support Details",
          href: "/dashboard/contact",
        },
      ];

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white shadow-sm">
        <div className="mx-auto max-w-6xl px-6 py-4 sm:px-10">
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <Link
                href="/dashboard"
                className="text-xl font-bold text-teal-800"
              >
                BaraCare AI
              </Link>

              <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold capitalize text-teal-800">
                {profile.role}
              </span>
            </div>

            <DashboardNavigation navigation={navigation} />
          </div>
        </div>
      </header>

      <div>{children}</div>
    </div>
  );
}
