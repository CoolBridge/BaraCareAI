
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import {
  createAppointment,
  updateAppointmentStatus,
  confirmPatientAppointment,
} from "./actions";

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "Africa/Lagos",
  }).format(date);
}

function formatLabel(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (letter) =>
    letter.toUpperCase()
  );
}

function statusStyle(status: string) {
  switch (status) {
    case "confirmed":
    case "completed":
      return "bg-green-100 text-green-800";
    case "scheduled":
    case "rescheduled":
      return "bg-blue-100 text-blue-800";
    case "missed":
      return "bg-red-100 text-red-800";
    case "cancelled":
      return "bg-slate-100 text-slate-600";
    default:
      return "bg-amber-100 text-amber-800";
  }
}

export default async function AppointmentsPage() {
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

  if (!profile) {
    redirect("/login");
  }

  const isStaff =
    profile.role === "staff" || profile.role === "admin";

  let patients: {
    id: string;
    full_name: string;
    email: string | null;
  }[] = [];

  if (isStaff) {
    const { data: patientData, error: patientError } = await supabase
      .from("profiles")
      .select("id, full_name, email")
      .eq("role", "patient")
      .order("full_name", { ascending: true });

    if (patientError) {
      throw new Error("Unable to load patient records.");
    }

    patients = patientData ?? [];
  }

  const { data: appointments, error } = await supabase
    .from("appointments")
    .select(`
      id,
      hospital_name,
      appointment_date,
      appointment_type,
      status,
      profiles:profiles!appointments_patient_id_fkey (
        full_name,
        email
      )
    `)
    .order("appointment_date", { ascending: true });

  if (error) {
    throw new Error("Unable to load appointments.");
  }

  const now = Date.now();

  const patientAppointments = appointments ?? [];

  const upcomingAppointments = patientAppointments
    .filter((appointment) => {
      const appointmentTime = new Date(
        appointment.appointment_date
      ).getTime();

      return (
        appointmentTime >= now &&
        ["scheduled", "confirmed", "rescheduled"].includes(
          appointment.status
        )
      );
    })
    .sort(
      (a, b) =>
        new Date(a.appointment_date).getTime() -
        new Date(b.appointment_date).getTime()
    );

  const pastAppointments = patientAppointments
    .filter((appointment) => {
      const appointmentTime = new Date(
        appointment.appointment_date
      ).getTime();

      return (
        appointmentTime < now ||
        !["scheduled", "confirmed", "rescheduled"].includes(
          appointment.status
        )
      );
    })
    .sort(
      (a, b) =>
        new Date(b.appointment_date).getTime() -
        new Date(a.appointment_date).getTime()
    );

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-8 sm:py-10">
      <div className="mx-auto max-w-6xl">

        <a
          href="/dashboard"
          className="text-sm font-semibold text-teal-700 hover:underline"
        >
          ← Back to Dashboard
        </a>

        <header className="mt-7 border-b border-slate-200 pb-7">
          <p className="text-sm font-semibold uppercase tracking-widest text-teal-700">
            {isStaff ? "Care team workspace" : "Your care journey"}
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            {isStaff ? "Appointment Management" : "My Appointments"}
          </h1>

          <p className="mt-3 max-w-2xl text-slate-600">
            {isStaff
              ? "Create appointments, review patient visits and keep appointment records up to date."
              : "See your upcoming visits, check appointment details and stay informed about your healthcare appointments."}
          </p>
        </header>

        {/* Patient barrier reporting */}
        {!isStaff && (
          <section className="mt-8 rounded-2xl border border-teal-100 bg-teal-50 p-6">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-semibold uppercase tracking-wider text-teal-800">
                  Need support?
                </p>

                <h2 className="mt-2 text-xl font-bold text-slate-900">
                  Is something making it difficult to attend?
                </h2>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                  Transport, cost, work, family responsibilities or other
                  challenges can get in the way. Let your care team know
                  so they can understand how to support you.
                </p>
              </div>

              <a
                href="/dashboard/barriers"
                className="inline-flex shrink-0 items-center justify-center rounded-lg bg-teal-800 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-900"
              >
                Report a Barrier →
              </a>
            </div>
          </section>
        )}

        {/* Staff appointment creation */}
        {isStaff && (
          <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-xl font-bold text-slate-900">
              Create New Appointment
            </h2>

            <p className="mt-2 text-sm text-slate-600">
              Register an appointment for an existing patient.
            </p>

            {patients.length > 0 ? (
              <form
                action={createAppointment}
                className="mt-6 grid gap-5 sm:grid-cols-2"
              >
                <div className="sm:col-span-2">
                  <label
                    htmlFor="patientId"
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
                    Select Patient *
                  </label>

                  <select
                    id="patientId"
                    name="patientId"
                    required
                    defaultValue=""
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-800 outline-none focus:border-teal-600"
                  >
                    <option value="" disabled>
                      Choose a patient
                    </option>

                    {patients.map((patient) => (
                      <option key={patient.id} value={patient.id}>
                        {patient.full_name || "Unnamed Patient"} — {patient.email || "No email"}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="hospitalName"
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
                    Hospital Name *
                  </label>

                  <input
                    id="hospitalName"
                    name="hospitalName"
                    type="text"
                    required
                    placeholder="Enter hospital name"
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-800 outline-none focus:border-teal-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="appointmentType"
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
                    Appointment Type *
                  </label>

                  <input
                    id="appointmentType"
                    name="appointmentType"
                    type="text"
                    required
                    placeholder="e.g. General Consultation"
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-800 outline-none focus:border-teal-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="appointmentDate"
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
                    Date and Time *
                  </label>

                  <input
                    id="appointmentDate"
                    name="appointmentDate"
                    type="datetime-local"
                    required
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-800 outline-none focus:border-teal-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="notes"
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
                    Notes (Optional)
                  </label>

                  <input
                    id="notes"
                    name="notes"
                    type="text"
                    placeholder="Additional appointment information"
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-800 outline-none focus:border-teal-600"
                  />
                </div>

                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    className="rounded-lg bg-teal-800 px-6 py-3 text-sm font-semibold text-white transition hover:bg-teal-900"
                  >
                    Create Appointment
                  </button>
                </div>
              </form>
            ) : (
              <p className="mt-5 rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
                No registered patients are available yet.
              </p>
            )}
          </section>
        )}

        {/* Patient appointment experience */}
        {!isStaff && (
          <>
            <section className="mt-10">
              <div className="mb-5 flex items-end justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Upcoming appointments
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Your next scheduled healthcare visits.
                  </p>
                </div>

                <span className="rounded-full bg-teal-100 px-3 py-1 text-sm font-semibold text-teal-800">
                  {upcomingAppointments.length} upcoming
                </span>
              </div>

              {upcomingAppointments.length > 0 ? (
                <div className="space-y-4">
                  {upcomingAppointments.map((appointment) => (
                    <article
                      key={appointment.id}
                      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                    >
                      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-teal-100 px-3 py-1 text-xs font-semibold text-teal-800">
                              {formatLabel(appointment.status)}
                            </span>
                          </div>

                          <h3 className="mt-4 text-xl font-bold text-slate-900">
                            {appointment.hospital_name}
                          </h3>

                          <p className="mt-1 text-sm text-slate-600">
                            {appointment.appointment_type}
                          </p>

                          <p className="mt-4 font-semibold text-teal-800">
                            {formatDate(appointment.appointment_date)}
                          </p>
                        </div>

                        {appointment.status === "scheduled" && (
                          <form
                            action={confirmPatientAppointment}
                            className="shrink-0"
                          >
                            <input
                              type="hidden"
                              name="appointmentId"
                              value={appointment.id}
                            />

                            <button
                              type="submit"
                              className="w-full rounded-lg bg-teal-800 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-900 sm:w-auto"
                            >
                              Confirm Appointment
                            </button>
                          </form>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
                  <h3 className="font-semibold text-slate-900">
                    No upcoming appointments
                  </h3>
                  <p className="mt-2 text-sm text-slate-500">
                    When your next appointment is recorded, its details will appear here.
                  </p>
                </div>
              )}
            </section>

            <section className="mt-10">
              <h2 className="text-xl font-bold text-slate-900">
                Appointment history
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Previous visits and appointments that are no longer upcoming.
              </p>

              {pastAppointments.length > 0 ? (
                <div className="mt-5 space-y-3">
                  {pastAppointments.map((appointment) => (
                    <article
                      key={appointment.id}
                      className="rounded-xl border border-slate-200 bg-white p-5"
                    >
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div>
                          <h3 className="font-semibold text-slate-900">
                            {appointment.hospital_name}
                          </h3>

                          <p className="mt-1 text-sm text-slate-600">
                            {appointment.appointment_type}
                          </p>

                          <p className="mt-2 text-sm text-slate-500">
                            {formatDate(appointment.appointment_date)}
                          </p>
                        </div>

                        <span
                          className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(appointment.status)}`}
                        >
                          {formatLabel(appointment.status)}
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="mt-5 rounded-xl border border-slate-200 bg-white p-6">
                  <p className="text-sm text-slate-500">
                    Your appointment history will appear here after your visits or when an appointment is no longer upcoming.
                  </p>
                </div>
              )}
            </section>
          </>
        )}

        {/* Staff appointment records */}
        {isStaff && (
          <section className="mt-10">
            <div className="mb-5">
              <h2 className="text-xl font-bold text-slate-900">
                All Appointment Records
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Review appointments and update their status.
              </p>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              {appointments && appointments.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="p-4">Patient</th>
                        <th className="p-4">Hospital</th>
                        <th className="p-4">Appointment Type</th>
                        <th className="p-4">Date and Time</th>
                        <th className="p-4">Status</th>
                        <th className="p-4">Update Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {appointments.map((appointment) => {
                        const patient = Array.isArray(appointment.profiles)
                          ? appointment.profiles[0]
                          : appointment.profiles;

                        return (
                          <tr
                            key={appointment.id}
                            className="border-t border-slate-100"
                          >
                            <td className="p-4">
                              <p className="font-medium text-slate-800">
                                {patient?.full_name || "Unknown"}
                              </p>
                              <p className="text-xs text-slate-500">
                                {patient?.email || ""}
                              </p>
                            </td>

                            <td className="p-4 font-medium text-slate-800">
                              {appointment.hospital_name}
                            </td>

                            <td className="p-4 text-slate-700">
                              {appointment.appointment_type}
                            </td>

                            <td className="p-4 text-slate-700">
                              {formatDate(appointment.appointment_date)}
                            </td>

                            <td className="p-4">
                              <span
                                className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(appointment.status)}`}
                              >
                                {formatLabel(appointment.status)}
                              </span>
                            </td>

                            <td className="p-4">
                              <form
                                action={updateAppointmentStatus}
                                className="flex items-center gap-2"
                              >
                                <input
                                  type="hidden"
                                  name="appointmentId"
                                  value={appointment.id}
                                />

                                <select
                                  name="status"
                                  defaultValue={appointment.status}
                                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800"
                                >
                                  <option value="scheduled">Scheduled</option>
                                  <option value="confirmed">Confirmed</option>
                                  <option value="completed">Completed</option>
                                  <option value="missed">Missed</option>
                                  <option value="rescheduled">Rescheduled</option>
                                  <option value="cancelled">Cancelled</option>
                                </select>

                                <button
                                  type="submit"
                                  className="rounded-lg bg-teal-800 px-3 py-2 text-xs font-semibold text-white transition hover:bg-teal-900"
                                >
                                  Save
                                </button>
                              </form>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-10 text-center">
                  <h3 className="font-semibold text-slate-800">
                    No appointments found
                  </h3>
                  <p className="mt-2 text-sm text-slate-500">
                    Appointments will appear here when they are recorded.
                  </p>
                </div>
              )}
            </div>
          </section>
        )}

        <footer className="mt-12 border-t border-slate-200 py-6 text-center text-xs text-slate-400">
          BaraCare AI · Supporting better appointment access and continuity of care.
        </footer>
      </div>
    </main>
  );
}
