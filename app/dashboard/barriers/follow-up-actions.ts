
"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

const allowedActionTypes = [
  "phone_call",
  "sms",
  "whatsapp",
  "appointment_rescheduled",
  "transport_information",
  "reminder",
  "other",
];

const allowedStatuses = [
  "pending",
  "in_progress",
  "completed",
  "unsuccessful",
];

export async function createFollowUp(formData: FormData) {
  const supabase = await createClient();

  // Verify authentication.
  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();

  const userId = claimsData?.claims?.sub;

  if (claimsError || !userId) {
    redirect("/login");
  }

  // Verify staff role.
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .single();

  if (
    profileError ||
    !profile ||
    !["staff", "admin"].includes(profile.role)
  ) {
    redirect("/dashboard");
  }

  const barrierId = String(
    formData.get("barrier_id") ?? ""
  ).trim();

  const actionType = String(
    formData.get("action_type") ?? ""
  ).trim();

  const actionNotes = String(
    formData.get("action_notes") ?? ""
  ).trim();

  const outcome = String(
    formData.get("outcome") ?? ""
  ).trim();

  const followUpStatus = String(
    formData.get("follow_up_status") ?? ""
  ).trim();

  if (!barrierId) {
    redirect(
      "/dashboard/barriers/review?error=Invalid%20barrier%20report"
    );
  }

  if (!allowedActionTypes.includes(actionType)) {
    redirect(
      "/dashboard/barriers/review?error=Invalid%20follow-up%20action"
    );
  }

  if (!allowedStatuses.includes(followUpStatus)) {
    redirect(
      "/dashboard/barriers/review?error=Invalid%20follow-up%20status"
    );
  }

  if (!actionNotes || actionNotes.length > 2000) {
    redirect(
      "/dashboard/barriers/review?error=Follow-up%20notes%20are%20required%20and%20must%20be%20under%202000%20characters"
    );
  }

  if (outcome.length > 2000) {
    redirect(
      "/dashboard/barriers/review?error=Follow-up%20outcome%20is%20too%20long"
    );
  }

  // Verify that the barrier exists and retrieve its patient.
  const { data: barrier, error: barrierError } = await supabase
    .from("barriers")
    .select("id, patient_id, appointment_id")
    .eq("id", barrierId)
    .single();

  if (barrierError || !barrier) {
    redirect(
      "/dashboard/barriers/review?error=Barrier%20report%20not%20found"
    );
  }

  // Patient contact actions require consent and the preferred method.
  const contactMethodMap: Record<string, string> = {
    phone_call: "phone",
    sms: "sms",
    whatsapp: "whatsapp",
  };

  const requiredContactMethod = contactMethodMap[actionType];

  if (requiredContactMethod) {
    const { data: contact, error: contactError } = await supabase
      .from("patient_contact_details")
      .select("contact_consent, preferred_contact_method")
      .eq("patient_id", barrier.patient_id)
      .maybeSingle();

    if (
      contactError ||
      !contact ||
      !contact.contact_consent
    ) {
      redirect(
        "/dashboard/barriers/review?error=Patient%20contact%20consent%20has%20not%20been%20confirmed"
      );
    }

    if (
      contact.preferred_contact_method !== requiredContactMethod
    ) {
      redirect(
        "/dashboard/barriers/review?error=Please%20use%20the%20patient's%20preferred%20contact%20method"
      );
    }
  }

  const now = new Date().toISOString();

  // Record the follow-up and the staff member responsible.
  const { error: insertError } = await supabase
    .from("follow_ups")
    .insert({
      patient_id: barrier.patient_id,
      staff_id: userId,
      appointment_id: barrier.appointment_id,
      barrier_id: barrier.id,
      action_type: actionType,
      action_notes: actionNotes,
      outcome: outcome || null,
      follow_up_status: followUpStatus,
      completed_at:
        followUpStatus === "completed" ? now : null,
    });

  if (insertError) {
    console.error(
      "Follow-up creation failed:",
      insertError.message
    );

    redirect(
      "/dashboard/barriers/review?error=Unable%20to%20save%20follow-up"
    );
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/barriers/review");
  revalidatePath("/dashboard/appointments");

  redirect(
    "/dashboard/barriers/review?message=Follow-up%20recorded%20successfully"
  );
}
