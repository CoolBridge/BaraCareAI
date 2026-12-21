
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { reportBarrier } from "./actions";

type PageProps = {
  searchParams: Promise<{
    error?: string;
    message?: string;
  }>;
};

export default async function BarriersPage({
  searchParams,
}: PageProps) {
  const supabase = await createClient();

  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();

  const userId = claimsData?.claims?.sub;

  if (claimsError || !userId) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", userId)
    .single();

  if (!profile || profile.role !== "patient") {
    redirect("/dashboard");
  }

  const { data: appointments, error } = await supabase
    .from("appointments")
    .select("id, hospital_name, appointment_type, appointment_date, status")
    .eq("patient_id", userId)
    .order("appointment_date", { ascending: false });

  if (error) {
    throw new Error("Unable to load your appointments.");
  }

  const params = await searchParams;

  return (
    <main className="min-h-screen bg-slate-100 p-6 sm:p-10">
      <div className="mx-auto max-w-4xl">

        <a
          href="/dashboard"
          className="text-sm font-semibold text-teal-700 hover:underline"
        >
          ← Back to Dashboard
        </a>

        <header className="mt-6">
          <h1 className="text-3xl font-bold text-teal-800">
            Report an Appointment Barrier
          </h1>

          <p className="mt-2 text-slate-600">
            Hello {profile.full_name || "there"}. Tell us what may
            prevent you from attending your healthcare appointment.
            Our team can review your report and follow up.
          </p>
        </header>

        {params.error && (
          <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {params.error}
          </div>
        )}

        {params.message && (
          <div className="mt-6 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {params.message}
          </div>
        )}

        <section className="mt-8 rounded-2xl bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-xl font-bold text-slate-800">
            Tell Us What Is Happening
          </h2>

          <p className="mt-2 text-sm text-slate-600">
            Select the reason that best describes your situation.
          </p>

          <form action={reportBarrier} className="mt-6 space-y-6">

            <div>
              <label
                htmlFor="appointmentId"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Related Appointment (Optional)
              </label>

              <select
                id="appointmentId"
                name="appointmentId"
                defaultValue=""
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-800 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              >
                <option value="">
                  General report / No specific appointment
                </option>

                {appointments?.map((appointment) => (
                  <option key={appointment.id} value={appointment.id}>
                    {appointment.hospital_name} — {appointment.appointment_type} —{" "}
                    {new Intl.DateTimeFormat("en-NG", {
                      dateStyle: "medium",
                    }).format(new Date(appointment.appointment_date))}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="barrierCategory"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                What is preventing you from attending? *
              </label>

              <select
                id="barrierCategory"
                name="barrierCategory"
                required
                defaultValue=""
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-800 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              >
                <option value="" disabled>
                  Select a barrier
                </option>

                <option value="transport">
                  Transport difficulties
                </option>

                <option value="financial">
                  Financial constraints
                </option>

                <option value="waiting_time">
                  Long waiting times
                </option>

                <option value="forgotten_appointment">
                  Forgot my appointment
                </option>

                <option value="work_or_family">
                  Work or family commitments
                </option>

                <option value="communication">
                  Communication difficulties
                </option>

                <option value="other">
                  Other
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="description"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Additional Details (Optional)
              </label>

              <textarea
                id="description"
                name="description"
                rows={5}
                maxLength={2000}
                placeholder="Please tell us more about the difficulty you are experiencing..."
                className="w-full resize-y rounded-lg border border-slate-300 px-4 py-3 text-slate-800 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              />
              <p className="mt-2 text-xs text-slate-500">
                Maximum 2,000 characters. Please avoid including
                unnecessary sensitive medical information.
              </p>
            </div>

            <div className="rounded-lg bg-teal-50 p-4">
              <p className="text-sm leading-6 text-teal-900">
                Your report will be shared with the authorised
                healthcare team so they can review your situation
                and consider appropriate follow-up.
              </p>
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center rounded-xl border-2 border-blue-950 bg-blue-900 px-6 py-3 font-bold text-white shadow-lg transition hover:bg-blue-950 focus:outline-none focus:ring-4 focus:ring-blue-300 sm:w-auto"
            >
              Submit Barrier Report
            </button>

          </form>
        </section>

      </div>
    </main>
  );
}
