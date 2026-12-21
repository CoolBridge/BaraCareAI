
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { updateBarrierStatus } from "../actions";
import { createFollowUp } from "../follow-up-actions";
import BarrierAIAnalysis from "./BarrierAIAnalysis";
import AIAssessmentReview from "./AIAssessmentReview";

type PageProps = {
  searchParams: Promise<{
    error?: string;
    message?: string;
  }>;
};

type SavedAIAssessment = {
  id: string;
  barrier_id: string;
  assessment: {
    identified_barrier: string;
    staff_summary: string;
    contributing_factors: string[];
    recommended_interventions: string[];
    follow_up_priority: "low" | "moderate" | "high";
    uncertainties: string[];
    needs_human_review: true;
  };
  review_status:
    | "pending_review"
    | "approved"
    | "edited"
    | "rejected";
  review_notes: string | null;
  reviewed_at: string | null;
  created_at: string;
};

const categoryLabels: Record<string, string> = {
  transport: "Transport difficulties",
  financial: "Financial constraints",
  waiting_time: "Long waiting times",
  forgotten_appointment: "Forgotten appointment",
  work_or_family: "Work or family commitments",
  communication: "Communication difficulties",
  other: "Other",
};

const actionLabels: Record<string, string> = {
  phone_call: "Phone call",
  sms: "SMS",
  whatsapp: "WhatsApp",
  appointment_rescheduled: "Appointment rescheduled",
  transport_information: "Transport information provided",
  reminder: "Reminder arranged",
  other: "Other support action",
};

const followUpStatusStyles: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  in_progress: "bg-blue-100 text-blue-800",
  completed: "bg-green-100 text-green-800",
  unsuccessful: "bg-red-100 text-red-800",
};

const formatDate = (date: string) =>
  new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));

export default async function BarrierReviewPage({
  searchParams,
}: PageProps) {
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

  if (
    profileError ||
    !profile ||
    !["staff", "admin"].includes(profile.role)
  ) {
    redirect("/dashboard");
  }

  // Load barriers and their related patient and appointment records.
  // This uses a single-line select string to avoid template-literal
  // parsing issues when pasting the file.
  const { data: barriers, error } = await supabase
    .from("barriers")
    .select(
      "id, patient_id, barrier_category, description, reported_at, status, appointment_id, profiles:profiles!barriers_patient_id_fkey(full_name,email), appointments:appointments!barriers_appointment_id_fkey(hospital_name,appointment_type,appointment_date)"
    )
    .order("reported_at", { ascending: false });

  if (error) {
    console.error("Unable to load barrier reports:", error.message);
    throw new Error("Unable to load barrier reports.");
  }

  const patientIds = [
    ...new Set((barriers ?? []).map((barrier) => barrier.patient_id)),
  ];

  const {
    data: contactDetails,
    error: contactDetailsError,
  } = patientIds.length > 0
    ? await supabase
        .from("patient_contact_details")
        .select(`
          patient_id,
          mobile_number,
          preferred_contact_method,
          preferred_contact_time,
          preferred_language,
          contact_consent,
          alternative_contact_name,
          alternative_contact_number,
          alternative_contact_relationship,
          alternative_contact_consent
        `)
        .in("patient_id", patientIds)
    : { data: [], error: null };

  if (contactDetailsError) {
    console.error(
      "Unable to load patient contact details:",
      contactDetailsError.message
    );
  }

  const contactDetailsByPatient = new Map(
    (contactDetails ?? []).map((details) => [
      details.patient_id,
      details,
    ])
  );

  const barrierIds = (barriers ?? []).map((barrier) => barrier.id);

  const {
    data: followUps,
    error: followUpsError,
  } = barrierIds.length > 0
    ? await supabase
        .from("follow_ups")
        .select(`
          id,
          barrier_id,
          staff_id,
          action_type,
          action_notes,
          outcome,
          follow_up_status,
          created_at,
          completed_at,
          staff_profile:profiles!follow_ups_staff_id_fkey (
            full_name
          )
        `)
        .in("barrier_id", barrierIds)
        .order("created_at", { ascending: false })
    : { data: [], error: null };

  if (followUpsError) {
    console.error(
      "Unable to load follow-up history:",
      followUpsError.message
    );
  }

  const followUpsByBarrier = new Map<string, typeof followUps>();

  for (const followUp of followUps ?? []) {
    if (!followUp.barrier_id) continue;

    const existing =
      followUpsByBarrier.get(followUp.barrier_id) ?? [];

    followUpsByBarrier.set(followUp.barrier_id, [
      ...existing,
      followUp,
    ]);
  }

  // Load saved AI assessments.
  const {
    data: aiAssessments,
    error: aiAssessmentsError,
  } = barrierIds.length > 0
    ? await supabase
        .from("ai_barrier_assessments")
        .select(`
          id,
          barrier_id,
          assessment,
          review_status,
          review_notes,
          reviewed_at,
          created_at
        `)
        .in("barrier_id", barrierIds)
        .order("created_at", { ascending: false })
    : { data: [], error: null };

  if (aiAssessmentsError) {
    console.error(
      "Unable to load saved AI assessments:",
      aiAssessmentsError.message
    );
  }

  // Keep the latest AI assessment for each barrier.
  const aiAssessmentsByBarrier = new Map<
    string,
    SavedAIAssessment
  >();

  for (const item of aiAssessments ?? []) {
    if (!aiAssessmentsByBarrier.has(item.barrier_id)) {
      aiAssessmentsByBarrier.set(item.barrier_id, {
        id: item.id,
        barrier_id: item.barrier_id,
        assessment:
          item.assessment as unknown as SavedAIAssessment["assessment"],
        review_status:
          item.review_status as SavedAIAssessment["review_status"],
        review_notes: item.review_notes,
        reviewed_at: item.reviewed_at,
        created_at: item.created_at,
      });
    }
  }

  const params = await searchParams;

  const reportedCount =
    barriers?.filter((item) => item.status === "reported").length ?? 0;

  const reviewCount =
    barriers?.filter((item) => item.status === "under_review").length ?? 0;

  const resolvedCount =
    barriers?.filter((item) => item.status === "resolved").length ?? 0;

  // Calculate staff follow-up priorities from existing records.
  const prioritySummary = {
    high: 0,
    followUpNeeded: 0,
    inProgress: 0,
    resolved: 0,
  };

  for (const barrier of barriers ?? []) {
    const latestFollowUp =
      followUpsByBarrier.get(barrier.id)?.[0] ?? null;

    const savedAssessment =
      aiAssessmentsByBarrier.get(barrier.id);

    if (barrier.status === "resolved") {
      prioritySummary.resolved++;
      continue;
    }

    if (
      savedAssessment?.assessment.follow_up_priority === "high"
    ) {
      prioritySummary.high++;
    }

    if (
      !latestFollowUp ||
      latestFollowUp.follow_up_status === "pending" ||
      latestFollowUp.follow_up_status === "unsuccessful"
    ) {
      prioritySummary.followUpNeeded++;
    }

    if (latestFollowUp?.follow_up_status === "in_progress") {
      prioritySummary.inProgress++;
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 p-6 sm:p-10">
      <div className="mx-auto max-w-7xl">
        <a
          href="/dashboard"
          className="text-sm font-semibold text-teal-700 hover:underline"
        >
          ← Back to Dashboard
        </a>

        <header className="mt-6">
          <h1 className="text-3xl font-bold text-teal-800">
            Patient Barrier Review
          </h1>

          <p className="mt-2 text-slate-600">
            Welcome, {profile.full_name || "Staff member"}. Review
            patient-reported challenges, record support actions and
            monitor their progress.
          </p>
        </header>

        {params.error && (
          <div
            role="alert"
            className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {params.error}
          </div>
        )}

        {params.message && (
          <div
            role="status"
            className="mt-6 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700"
          >
            {params.message}
          </div>
        )}

        {contactDetailsError && (
          <div
            role="alert"
            className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
          >
            Patient contact information could not be loaded. Check
            the contact-details table permissions before attempting
            to contact patients.
          </div>
        )}

        {followUpsError && (
          <div
            role="alert"
            className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
          >
            Follow-up history could not be loaded. Check the
            follow-up table permissions and staff profile relationship.
          </div>
        )}

        {aiAssessmentsError && (
          <div
            role="alert"
            className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
          >
            Saved AI assessments could not be loaded. Check the AI
            assessment table permissions and database configuration.
          </div>
        )}

        <section className="mt-8 grid gap-5 sm:grid-cols-3">
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Awaiting Review</p>
            <p className="mt-2 text-3xl font-bold text-amber-600">
              {reportedCount}
            </p>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Under Review</p>
            <p className="mt-2 text-3xl font-bold text-blue-700">
              {reviewCount}
            </p>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Resolved</p>
            <p className="mt-2 text-3xl font-bold text-green-700">
              {resolvedCount}
            </p>
          </div>
        </section>

        {/* Follow-up priority summary */}
        <section className="mt-6">
          <h2 className="mb-4 text-xl font-bold text-slate-800">
            Follow-up Priorities
          </h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-red-100 bg-red-50 p-5">
              <p className="text-sm font-semibold text-red-800">
                High Priority
              </p>
              <p className="mt-2 text-3xl font-bold text-red-700">
                {prioritySummary.high}
              </p>
              <p className="mt-1 text-xs text-red-700">
                Unresolved barriers rated high by AI
              </p>
            </div>

            <div className="rounded-xl border border-amber-100 bg-amber-50 p-5">
              <p className="text-sm font-semibold text-amber-800">
                Follow-up Needed
              </p>
              <p className="mt-2 text-3xl font-bold text-amber-700">
                {prioritySummary.followUpNeeded}
              </p>
              <p className="mt-1 text-xs text-amber-700">
                No follow-up or latest action unsuccessful or pending
              </p>
            </div>

            <div className="rounded-xl border border-blue-100 bg-blue-50 p-5">
              <p className="text-sm font-semibold text-blue-800">
                Support In Progress
              </p>
              <p className="mt-2 text-3xl font-bold text-blue-700">
                {prioritySummary.inProgress}
              </p>
              <p className="mt-1 text-xs text-blue-700">
                Latest recorded follow-up is in progress
              </p>
            </div>

            <div className="rounded-xl border border-green-100 bg-green-50 p-5">
              <p className="text-sm font-semibold text-green-800">
                Resolved
              </p>
              <p className="mt-2 text-3xl font-bold text-green-700">
                {prioritySummary.resolved}
              </p>
              <p className="mt-1 text-xs text-green-700">
                Barriers marked resolved
              </p>
            </div>
          </div>
        </section>

        <section className="mt-8">
          <h2 className="mb-5 text-xl font-bold text-slate-800">
            All Patient Reports
          </h2>

          {barriers && barriers.length > 0 ? (
            <div className="space-y-5">
              {barriers.map((barrier) => {
                const patient = Array.isArray(barrier.profiles)
                  ? barrier.profiles[0]
                  : barrier.profiles;

                const appointment = Array.isArray(barrier.appointments)
                  ? barrier.appointments[0]
                  : barrier.appointments;

                const contact = contactDetailsByPatient.get(
                  barrier.patient_id
                );

                const barrierFollowUps =
                  followUpsByBarrier.get(barrier.id) ?? [];

                const latestFollowUp = barrierFollowUps[0] ?? null;

                const savedAssessment =
                  aiAssessmentsByBarrier.get(barrier.id);

                const isHighPriority =
                  barrier.status !== "resolved" &&
                  savedAssessment?.assessment.follow_up_priority === "high";

                const needsFollowUp =
                  barrier.status !== "resolved" &&
                  (
                    !latestFollowUp ||
                    latestFollowUp.follow_up_status === "pending" ||
                    latestFollowUp.follow_up_status === "unsuccessful"
                  );

                const isInProgress =
                  barrier.status !== "resolved" &&
                  latestFollowUp?.follow_up_status === "in_progress";

                return (
                  <article
                    key={barrier.id}
                    className="rounded-xl bg-white p-6 shadow-sm"
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row">
                      <div>
                        <h3 className="text-lg font-bold text-slate-800">
                          {categoryLabels[barrier.barrier_category] ||
                            barrier.barrier_category}
                        </h3>

                        <p className="mt-2 text-sm text-slate-600">
                          Patient: {patient?.full_name || "Unknown"}
                        </p>

                        <p className="text-sm text-slate-500">
                          {patient?.email || "No email available"}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2 sm:justify-end">
                        <span className="h-fit rounded-full bg-teal-50 px-4 py-2 text-xs font-semibold capitalize text-teal-800">
                          Barrier: {barrier.status.replace("_", " ")}
                        </span>

                        {isHighPriority && (
                          <span className="h-fit rounded-full bg-red-100 px-4 py-2 text-xs font-semibold text-red-800">
                            High Priority
                          </span>
                        )}

                        {needsFollowUp && (
                          <span className="h-fit rounded-full bg-amber-100 px-4 py-2 text-xs font-semibold text-amber-800">
                            Follow-up Needed
                          </span>
                        )}

                        {isInProgress && (
                          <span className="h-fit rounded-full bg-blue-100 px-4 py-2 text-xs font-semibold text-blue-800">
                            Support In Progress
                          </span>
                        )}

                        <span className="h-fit rounded-full bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700">
                          {barrierFollowUps.length} follow-up
                          {barrierFollowUps.length === 1 ? "" : "s"}
                        </span>

                        {latestFollowUp ? (
                          <span
                            className={`h-fit rounded-full px-4 py-2 text-xs font-semibold capitalize ${
                              followUpStatusStyles[
                                latestFollowUp.follow_up_status
                              ] || "bg-slate-100 text-slate-700"
                            }`}
                          >
                            Latest: {latestFollowUp.follow_up_status.replace(
                              "_",
                              " "
                            )}
                          </span>
                        ) : (
                          <span className="h-fit rounded-full bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-500">
                            No follow-ups yet
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-5 grid gap-4 rounded-lg bg-slate-50 p-4 sm:grid-cols-2">
                      <div>
                        <p className="text-xs font-semibold uppercase text-slate-500">
                          Reported
                        </p>

                        <p className="mt-1 text-sm text-slate-800">
                          {formatDate(barrier.reported_at)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-semibold uppercase text-slate-500">
                          Related Appointment
                        </p>

                        <p className="mt-1 text-sm text-slate-800">
                          {appointment
                            ? `${appointment.hospital_name} — ${appointment.appointment_type}`
                            : "No specific appointment"}
                        </p>

                        {appointment && (
                          <p className="mt-1 text-xs text-slate-500">
                            {formatDate(appointment.appointment_date)}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-5">
                      <p className="text-sm font-semibold text-slate-700">
                        Patient Description
                      </p>

                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                        {barrier.description ||
                          "No additional details provided."}
                      </p>
                    </div>

                    {/* AI barrier analysis */}
                    <BarrierAIAnalysis barrierId={barrier.id} />

                    {/* Saved AI assessment and staff review */}
                    {savedAssessment && (
                      <AIAssessmentReview
                        key={savedAssessment.id}
                        assessmentId={savedAssessment.id}
                        assessment={savedAssessment.assessment}
                        reviewStatus={savedAssessment.review_status}
                        reviewNotes={savedAssessment.review_notes}
                        reviewedAt={savedAssessment.reviewed_at}
                      />
                    )}

                    <section className="mt-6 rounded-xl border border-blue-100 bg-blue-50/50 p-5">
                      <h4 className="text-base font-bold text-slate-800">
                        Patient Contact & Support Details
                      </h4>

                      {contact ? (
                        <div className="mt-4 space-y-4">
                          <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                              <p className="text-xs font-semibold uppercase text-slate-500">
                                Mobile Number
                              </p>

                              <p className="mt-1 text-sm font-semibold text-slate-800">
                                {contact.contact_consent
                                  ? contact.mobile_number
                                  : "Not available for contact"}
                              </p>
                            </div>

                            <div>
                              <p className="text-xs font-semibold uppercase text-slate-500">
                                Preferred Contact Method
                              </p>

                              <p className="mt-1 text-sm capitalize text-slate-800">
                                {contact.preferred_contact_method}
                              </p>
                            </div>

                            <div>
                              <p className="text-xs font-semibold uppercase text-slate-500">
                                Preferred Contact Time
                              </p>

                              <p className="mt-1 text-sm text-slate-800">
                                {contact.preferred_contact_time ||
                                  "Not specified"}
                              </p>
                            </div>

                            <div>
                              <p className="text-xs font-semibold uppercase text-slate-500">
                                Preferred Language
                              </p>

                              <p className="mt-1 text-sm text-slate-800">
                                {contact.preferred_language}
                              </p>
                            </div>
                          </div>

                          <div
                            className={`rounded-lg p-3 text-sm ${
                              contact.contact_consent
                                ? "bg-green-50 text-green-800"
                                : "bg-amber-50 text-amber-800"
                            }`}
                          >
                            <p className="font-semibold">
                              Patient Contact Consent:{" "}
                              {contact.contact_consent
                                ? "Granted"
                                : "Not granted"}
                            </p>

                            <p className="mt-1 text-xs">
                              {contact.contact_consent
                                ? "The patient has consented to contact using their preferred method for the stated support purposes."
                                : "Do not contact the patient using these details for follow-up unless valid consent is obtained."}
                            </p>
                          </div>

                          {contact.alternative_contact_consent &&
                            contact.alternative_contact_name &&
                            contact.alternative_contact_number && (
                              <div className="border-t border-blue-100 pt-4">
                                <h5 className="text-sm font-bold text-slate-800">
                                  Consented Alternative Contact
                                </h5>

                                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                                  <div>
                                    <p className="text-xs font-semibold uppercase text-slate-500">
                                      Name
                                    </p>

                                    <p className="mt-1 text-sm text-slate-800">
                                      {contact.alternative_contact_name}
                                    </p>
                                  </div>

                                  <div>
                                    <p className="text-xs font-semibold uppercase text-slate-500">
                                      Phone Number
                                    </p>

                                    <p className="mt-1 text-sm text-slate-800">
                                      {contact.alternative_contact_number}
                                    </p>
                                  </div>

                                  <div>
                                    <p className="text-xs font-semibold uppercase text-slate-500">
                                      Relationship
                                    </p>

                                    <p className="mt-1 text-sm text-slate-800">
                                      {contact.alternative_contact_relationship ||
                                        "Not specified"}
                                    </p>
                                  </div>
                                </div>

                                <p className="mt-3 text-xs text-green-800">
                                  The patient has confirmed that this
                                  alternative contact agreed to be listed.
                                  Verify permission before contacting them.
                                </p>
                              </div>
                            )}

                          {!contact.alternative_contact_consent &&
                            (contact.alternative_contact_name ||
                              contact.alternative_contact_number) && (
                              <p className="border-t border-blue-100 pt-3 text-xs text-amber-800">
                                Alternative contact details are withheld
                                because consent has not been confirmed.
                              </p>
                            )}
                        </div>
                      ) : (
                        <p className="mt-3 text-sm text-slate-600">
                          No contact details have been saved by this
                          patient yet.
                        </p>
                      )}
                    </section>

                    <section className="mt-6 rounded-xl border border-teal-100 bg-teal-50/40 p-5">
                      <h4 className="text-base font-bold text-slate-800">
                        Record Support / Follow-up
                      </h4>

                      <p className="mt-1 text-sm text-slate-600">
                        Record an action taken or support arranged for
                        this patient. This form records activity; it
                        does not send calls or messages.
                      </p>

                      <form
                        action={createFollowUp}
                        className="mt-5 space-y-4"
                      >
                        <input
                          type="hidden"
                          name="barrier_id"
                          value={barrier.id}
                        />

                        <div>
                          <label
                            htmlFor={`action-${barrier.id}`}
                            className="mb-2 block text-sm font-semibold text-slate-700"
                          >
                            Support Action
                          </label>

                          <select
                            id={`action-${barrier.id}`}
                            name="action_type"
                            required
                            defaultValue=""
                            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-800 outline-none focus:border-teal-600"
                          >
                            <option value="" disabled>
                              Select an action
                            </option>

                            {contact?.contact_consent &&
                              contact.preferred_contact_method === "phone" && (
                                <option value="phone_call">
                                  Phone call
                                </option>
                              )}

                            {contact?.contact_consent &&
                              contact.preferred_contact_method === "sms" && (
                                <option value="sms">SMS</option>
                              )}

                            {contact?.contact_consent &&
                              contact.preferred_contact_method === "whatsapp" && (
                                <option value="whatsapp">WhatsApp</option>
                              )}

                            <option value="appointment_rescheduled">
                              Appointment rescheduled
                            </option>

                            <option value="transport_information">
                              Transport information provided
                            </option>

                            <option value="reminder">
                              Reminder arranged internally
                            </option>

                            <option value="other">
                              Other support action
                            </option>
                          </select>

                          {(!contact || !contact.contact_consent) && (
                            <p className="mt-2 text-xs text-amber-800">
                              Contact actions are unavailable because
                              patient contact consent has not been confirmed.
                            </p>
                          )}

                          {contact?.contact_consent &&
                            contact.preferred_contact_method === "email" && (
                              <p className="mt-2 text-xs text-amber-800">
                                The patient's preferred method is email.
                                Email follow-up is not yet supported, so
                                record only non-contact support actions here.
                              </p>
                            )}
                        </div>

                        <div>
                          <label
                            htmlFor={`notes-${barrier.id}`}
                            className="mb-2 block text-sm font-semibold text-slate-700"
                          >
                            Action Notes
                          </label>

                          <textarea
                            id={`notes-${barrier.id}`}
                            name="action_notes"
                            required
                            maxLength={2000}
                            rows={3}
                            placeholder="Describe the support action taken or arranged..."
                            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-800 outline-none focus:border-teal-600"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`outcome-${barrier.id}`}
                            className="mb-2 block text-sm font-semibold text-slate-700"
                          >
                            Outcome / Additional Notes
                          </label>

                          <textarea
                            id={`outcome-${barrier.id}`}
                            name="outcome"
                            maxLength={2000}
                            rows={2}
                            placeholder="Record the outcome, if known..."
                            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-800 outline-none focus:border-teal-600"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`follow-up-status-${barrier.id}`}
                            className="mb-2 block text-sm font-semibold text-slate-700"
                          >
                            Follow-up Status
                          </label>

                          <select
                            id={`follow-up-status-${barrier.id}`}
                            name="follow_up_status"
                            required
                            defaultValue="pending"
                            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-800 outline-none focus:border-teal-600"
                          >
                            <option value="pending">Pending</option>
                            <option value="in_progress">In Progress</option>
                            <option value="completed">Completed</option>
                            <option value="unsuccessful">Unsuccessful</option>
                          </select>
                        </div>

                        <button
                          type="submit"
                          className="rounded-xl bg-teal-800 px-6 py-3 font-bold text-white transition hover:bg-teal-900 focus:outline-none focus:ring-4 focus:ring-teal-200"
                        >
                          Record Follow-up
                        </button>
                      </form>
                    </section>

                    <section className="mt-6 border-t border-slate-100 pt-5">
                      <details className="group">
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-lg bg-slate-50 p-4 font-semibold text-slate-800 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600">
                          <span>
                            Follow-up Activity History
                            <span className="ml-2 rounded-full bg-teal-100 px-2 py-1 text-xs text-teal-800">
                              {barrierFollowUps.length}
                            </span>
                          </span>

                          <span className="text-sm text-teal-800 group-open:hidden">
                            + View history
                          </span>

                          <span className="hidden text-sm text-teal-800 group-open:inline">
                            − Hide history
                          </span>
                        </summary>

                        {barrierFollowUps.length > 0 ? (
                          <div className="mt-4 space-y-3">
                            {barrierFollowUps.map((followUp) => {
                              const staffProfile = Array.isArray(
                                followUp.staff_profile
                              )
                                ? followUp.staff_profile[0]
                                : followUp.staff_profile;

                              return (
                                <div
                                  key={followUp.id}
                                  className="rounded-lg border border-slate-200 bg-slate-50 p-4"
                                >
                                  <div className="flex flex-col justify-between gap-2 sm:flex-row">
                                    <p className="text-sm font-semibold text-slate-800">
                                      {actionLabels[followUp.action_type] ||
                                        followUp.action_type}
                                    </p>

                                    <span className="h-fit rounded-full bg-white px-3 py-1 text-xs font-semibold capitalize text-slate-700">
                                      {followUp.follow_up_status.replace(
                                        "_",
                                        " "
                                      )}
                                    </span>
                                  </div>

                                  <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">
                                    {followUp.action_notes}
                                  </p>

                                  {followUp.outcome && (
                                    <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">
                                      <span className="font-semibold">
                                        Outcome:{" "}
                                      </span>
                                      {followUp.outcome}
                                    </p>
                                  )}

                                  <div className="mt-3 flex flex-col gap-1 text-xs text-slate-500">
                                    <p>
                                      Recorded by:{" "}
                                      <span className="font-semibold text-slate-700">
                                        {staffProfile?.full_name ||
                                          "Staff member unavailable"}
                                      </span>
                                    </p>

                                    <p>
                                      Recorded: {formatDate(followUp.created_at)}
                                    </p>
                                  </div>

                                  {followUp.completed_at && (
                                    <p className="mt-1 text-xs text-green-700">
                                      Completed: {formatDate(followUp.completed_at)}
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="mt-3 rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
                            No follow-up activities have been recorded
                            for this barrier yet.
                          </p>
                        )}
                      </details>
                    </section>

                    <div className="mt-6 border-t border-slate-100 pt-5">
                      <form
                        action={updateBarrierStatus}
                        className="flex flex-col gap-3 sm:flex-row sm:items-end"
                      >
                        <input
                          type="hidden"
                          name="barrierId"
                          value={barrier.id}
                        />

                        <div className="flex-1">
                          <label
                            htmlFor={`status-${barrier.id}`}
                            className="mb-2 block text-sm font-semibold text-slate-700"
                          >
                            Update Report Status
                          </label>

                          <select
                            id={`status-${barrier.id}`}
                            name="status"
                            defaultValue={barrier.status}
                            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-800 outline-none focus:border-teal-600"
                          >
                            <option value="reported">Reported</option>
                            <option value="under_review">Under Review</option>
                            <option value="addressed">Addressed</option>
                            <option value="resolved">Resolved</option>
                          </select>
                        </div>

                        <button
                          type="submit"
                          className="rounded-xl border-2 border-blue-950 bg-blue-900 px-6 py-3 font-bold text-white shadow-lg transition hover:bg-blue-950 focus:outline-none focus:ring-4 focus:ring-blue-300"
                        >
                          Update Status
                        </button>
                      </form>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl bg-white p-10 text-center shadow-sm">
              <h3 className="font-semibold text-slate-700">
                No barrier reports yet
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Patient reports will appear here when submitted.
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
