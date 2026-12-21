
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { logout } from "@/app/login/actions";

type DashboardStat = {
  label: string;
  value: number | string;
  description: string;
  href?: string;
};

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleString("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Lagos",
  });
}

function formatLabel(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (letter) =>
    letter.toUpperCase()
  );
}

function statusStyle(status: string) {
  switch (status) {
    case "resolved":
    case "addressed":
    case "completed":
      return "bg-green-100 text-green-800";

    case "under_review":
    case "in_progress":
      return "bg-amber-100 text-amber-800";

    case "unsuccessful":
    case "rejected":
      return "bg-red-100 text-red-800";

    default:
      return "bg-slate-100 text-slate-700";
  }
}

export default async function DashboardPage() {
  const supabase = await createClient();

  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();

  const userId = claimsData?.claims?.sub;

  if (claimsError || !userId) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", userId)
    .single();

  if (profileError || !profile) {
    redirect("/login?error=Profile%20not%20found");
  }

  if (!["patient", "staff", "admin"].includes(profile.role)) {
    redirect("/login");
  }

  const isStaff =
    profile.role === "staff" || profile.role === "admin";

  const now = new Date().toISOString();

  let stats: DashboardStat[] = [];

  let upcomingAppointment: any = null;
  let recentBarriers: any[] = [];
  let recentFollowUps: any[] = [];

  if (isStaff) {
    const [
      patients,
      appointments,
      upcomingAppointments,
      barriers,
      unreviewedBarriers,
      pendingFollowUps,
    ] = await Promise.all([
      supabase
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("role", "patient"),

      supabase
        .from("appointments")
        .select("id", { count: "exact", head: true }),

      supabase
        .from("appointments")
        .select("id", { count: "exact", head: true })
        .gte("appointment_date", now)
        .in("status", ["scheduled", "confirmed"]),

      supabase
        .from("barriers")
        .select("id", { count: "exact", head: true }),

      supabase
        .from("barriers")
        .select("id", { count: "exact", head: true })
        .eq("status", "reported"),

      supabase
        .from("follow_ups")
        .select("id", { count: "exact", head: true })
        .in("follow_up_status", ["pending", "in_progress"]),
    ]);

    stats = [
      {
        label: "Registered Patients",
        value: patients.error ? "—" : patients.count ?? 0,
        description: "Patient profiles",
      },
      {
        label: "Total Appointments",
        value: appointments.error ? "—" : appointments.count ?? 0,
        description: "View all recorded appointments",
        href: "/dashboard/appointments",
      },
      {
        label: "Upcoming Appointments",
        value: upcomingAppointments.error
          ? "—"
          : upcomingAppointments.count ?? 0,
        description: "Scheduled or confirmed",
        href: "/dashboard/appointments",
      },
      {
        label: "Reported Barriers",
        value: barriers.error ? "—" : barriers.count ?? 0,
        description: "View patient-reported challenges",
        href: "/dashboard/barriers/review",
      },
      {
        label: "Awaiting Barrier Review",
        value: unreviewedBarriers.error
          ? "—"
          : unreviewedBarriers.count ?? 0,
        description: "Reports awaiting staff attention",
        href: "/dashboard/barriers/review",
      },
      {
        label: "Pending Follow-ups",
        value: pendingFollowUps.error
          ? "—"
          : pendingFollowUps.count ?? 0,
        description: "Awaiting completion",
      },
    ];
  } else {
    const [
      appointments,
      barriers,
      followUps,
      nextAppointment,
      barrierHistory,
      followUpHistory,
    ] = await Promise.all([
      supabase
        .from("appointments")
        .select("id", { count: "exact", head: true })
        .eq("patient_id", userId),

      supabase
        .from("barriers")
        .select("id", { count: "exact", head: true })
        .eq("patient_id", userId),

      supabase
        .from("follow_ups")
        .select("id", { count: "exact", head: true })
        .eq("patient_id", userId),

      supabase
        .from("appointments")
        .select("id, hospital_name, appointment_date, appointment_type, status")
        .eq("patient_id", userId)
        .gte("appointment_date", now)
        .in("status", ["scheduled", "confirmed"])
        .order("appointment_date", { ascending: true })
        .limit(1)
        .maybeSingle(),

      supabase
        .from("barriers")
        .select("id, category, description, status, reported_at")
        .eq("patient_id", userId)
        .order("reported_at", { ascending: false })
        .limit(3),

      supabase
        .from("follow_ups")
        .select("id, action_type, action_notes, outcome, follow_up_status, created_at")
        .eq("patient_id", userId)
        .order("created_at", { ascending: false })
        .limit(3),
    ]);

    upcomingAppointment = nextAppointment.data;
    recentBarriers = barrierHistory.data ?? [];
    recentFollowUps = followUpHistory.data ?? [];

    stats = [
      {
        label: "My Appointments",
        value: appointments.error ? "—" : appointments.count ?? 0,
        description: "Your recorded healthcare appointments",
        href: "/dashboard/appointments",
      },
      {
        label: "My Reported Barriers",
        value: barriers.error ? "—" : barriers.count ?? 0,
        description: "Challenges you have reported",
        href: "/dashboard/barriers",
      },
      {
        label: "My Follow-ups",
        value: followUps.error ? "—" : followUps.count ?? 0,
        description: "Your care-team follow-up records",
      },
    ];
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-8 sm:py-10">
      <div className="mx-auto max-w-6xl">

        {/* Header */}
        <header className="flex flex-col justify-between gap-5 border-b border-slate-200 pb-6 sm:flex-row sm:items-center">
          <div>
            <a href="/" className="text-2xl font-bold tracking-tight text-teal-800">
              BaraCare AI
            </a>

            <p className="mt-2 text-slate-600">
              Welcome, {profile.full_name || "User"}.
            </p>
          </div>

          <form action={logout}>
            <button
              type="submit"
              className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Sign Out
            </button>
          </form>
        </header>

        {/* Dashboard introduction */}
        <section className="mt-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-teal-700">
            {isStaff ? "Care team workspace" : "Your care, connected"}
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            {isStaff ? "Hospital Staff Dashboard" : "Your health journey"}
          </h1>

          <p className="mt-3 max-w-2xl text-slate-600">
            {isStaff
              ? "Monitor patient records, appointments, reported barriers and follow-up activity."
              : "Keep track of your appointments, tell us when something gets in the way, and stay connected with your healthcare team."}
          </p>
        </section>

        {/* Statistics */}
        <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {stats.map((stat) => {
            const cardContent = (
              <>
                <p className="text-sm font-medium text-slate-500">
                  {stat.label}
                </p>

                <p className="mt-3 text-3xl font-bold text-teal-800">
                  {stat.value}
                </p>

                <p className="mt-2 text-sm text-slate-500">
                  {stat.description}
                </p>
              </>
            );

            return stat.href ? (
              <a
                key={stat.label}
                href={stat.href}
                className="block rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                {cardContent}
                <p className="mt-4 text-sm font-semibold text-teal-700">
                  View details →
                </p>
              </a>
            ) : (
              <div
                key={stat.label}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                {cardContent}
              </div>
            );
          })}
        </section>

        {/* Patient dashboard */}
        {!isStaff && (
          <>
            {/* Next appointment */}
            <section className="mt-10">
              <div className="mb-4">
                <h2 className="text-xl font-bold text-slate-900">
                  Your next appointment
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Your next scheduled or confirmed visit.
                </p>
              </div>

              {upcomingAppointment ? (
                <div className="rounded-2xl bg-teal-800 p-6 text-white shadow-sm sm:p-8">
                  <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                    <div>
                      <p className="text-sm font-medium text-teal-100">
                        {formatLabel(upcomingAppointment.status)}
                      </p>

                      <h3 className="mt-3 text-2xl font-bold">
                        {upcomingAppointment.hospital_name || "Healthcare appointment"}
                      </h3>

                      <p className="mt-2 text-teal-100">
                        {upcomingAppointment.appointment_type || "Appointment"}
                      </p>

                      <p className="mt-4 text-lg font-semibold">
                        {formatDate(upcomingAppointment.appointment_date)}
                      </p>
                    </div>

                    <a
                      href="/dashboard/appointments"
                      className="inline-flex w-fit rounded-lg bg-white px-5 py-3 text-sm font-semibold text-teal-800 transition hover:bg-teal-50"
                    >
                      View appointments →
                    </a>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-white p-6">
                  <h3 className="font-semibold text-slate-800">
                    No upcoming appointment found
                  </h3>
                  <p className="mt-2 text-sm text-slate-500">
                    When an appointment is scheduled or confirmed, it will appear here.
                  </p>
                  <a
                    href="/dashboard/appointments"
                    className="mt-4 inline-block text-sm font-semibold text-teal-700 hover:underline"
                  >
                    View my appointments →
                  </a>
                </div>
              )}
            </section>

            {/* Patient actions */}
            <section className="mt-8 grid gap-4 md:grid-cols-2">
              <a
                href="/dashboard/barriers"
                className="rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-teal-300 hover:shadow-sm"
              >
                <p className="text-sm font-semibold uppercase tracking-wider text-teal-700">
                  Need support?
                </p>
                <h3 className="mt-2 text-xl font-bold text-slate-900">
                  Report an appointment barrier
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Tell your care team if transport, cost, time, communication or another challenge may affect your visit.
                </p>
                <span className="mt-5 inline-block text-sm font-semibold text-teal-700">
                  Report a challenge →
                </span>
              </a>

              <a
                href="/dashboard/appointments"
                className="rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-teal-300 hover:shadow-sm"
              >
                <p className="text-sm font-semibold uppercase tracking-wider text-teal-700">
                  Stay informed
                </p>
                <h3 className="mt-2 text-xl font-bold text-slate-900">
                  Manage your appointments
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Review your recorded appointments and keep track of their status.
                </p>
                <span className="mt-5 inline-block text-sm font-semibold text-teal-700">
                  View appointments →
                </span>
              </a>
            </section>

            {/* Recent barriers */}
            <section className="mt-10">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Your reported barriers
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Recent challenges you have shared with your care team.
                  </p>
                </div>

                <a
                  href="/dashboard/barriers"
                  className="shrink-0 text-sm font-semibold text-teal-700 hover:underline"
                >
                  View all
                </a>
              </div>

              {recentBarriers.length > 0 ? (
                <div className="space-y-3">
                  {recentBarriers.map((barrier) => (
                    <article
                      key={barrier.id}
                      className="rounded-xl border border-slate-200 bg-white p-5"
                    >
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                        <div>
                          <h3 className="font-semibold text-slate-900">
                            {formatLabel(barrier.category)}
                          </h3>
                          <p className="mt-2 text-sm leading-6 text-slate-600">
                            {barrier.description}
                          </p>
                          <p className="mt-3 text-xs text-slate-400">
                            Reported {formatDate(barrier.reported_at)}
                          </p>
                        </div>

                        <span
                          className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(barrier.status)}`}
                        >
                          {formatLabel(barrier.status)}
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-white p-6">
                  <p className="font-medium text-slate-800">
                    No barriers reported yet.
                  </p>
                  <p className="mt-2 text-sm text-slate-500">
                    If anything makes attending an appointment difficult, you can let your care team know.
                  </p>
                </div>
              )}
            </section>

            {/* Follow-up activity */}
            <section className="mt-10">
              <div className="mb-4">
                <h2 className="text-xl font-bold text-slate-900">
                  Care-team follow-up
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Recent follow-up activity recorded by your healthcare team.
                </p>
              </div>

              {recentFollowUps.length > 0 ? (
                <div className="space-y-3">
                  {recentFollowUps.map((followUp) => (
                    <article
                      key={followUp.id}
                      className="rounded-xl border border-slate-200 bg-white p-5"
                    >
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                        <div>
                          <h3 className="font-semibold text-slate-900">
                            {formatLabel(followUp.action_type)}
                          </h3>

                          {followUp.action_notes && (
                            <p className="mt-2 text-sm leading-6 text-slate-600">
                              {followUp.action_notes}
                            </p>
                          )}

                          {followUp.outcome && (
                            <p className="mt-2 text-sm text-slate-600">
                              <span className="font-semibold">Outcome:</span>{" "}
                              {followUp.outcome}
                            </p>
                          )}

                          <p className="mt-3 text-xs text-slate-400">
                            {formatDate(followUp.created_at)}
                          </p>
                        </div>

                        <span
                          className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(followUp.follow_up_status)}`}
                        >
                          {formatLabel(followUp.follow_up_status)}
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-white p-6">
                  <p className="font-medium text-slate-800">
                    No follow-up activity to display yet.
                  </p>
                  <p className="mt-2 text-sm text-slate-500">
                    Any follow-up recorded by your care team will appear here.
                  </p>
                </div>
              )}
            </section>
          </>
        )}

        {/* Staff workspace */}
        {isStaff && (
          <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
            <p className="text-sm font-semibold uppercase tracking-wider text-teal-700">
              Staff workspace
            </p>

            <h2 className="mt-2 text-xl font-bold text-slate-900">
              Manage patient support
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              Access appointment management, review patient-reported barriers and monitor follow-up activity.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href="/dashboard/appointments"
                className="rounded-lg bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-800"
              >
                Manage Appointments
              </a>

              <a
                href="/dashboard/barriers/review"
                className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Review Patient Barriers
              </a>
            </div>
          </section>
        )}

        {/* Footer */}
        <footer className="mt-12 border-t border-slate-200 py-6 text-center text-xs text-slate-400">
          BaraCare AI · Supporting better appointment access and continuity of care.
        </footer>
      </div>
    </main>
  );
}
