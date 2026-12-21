
"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

export async function createAppointment(formData: FormData) {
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

  if (
    profileError ||
    !profile ||
    !["staff", "admin"].includes(profile.role)
  ) {
    redirect("/dashboard");
  }

  const patientId = String(formData.get("patientId") ?? "").trim();
  const hospitalName = String(formData.get("hospitalName") ?? "").trim();
  const appointmentType = String(formData.get("appointmentType") ?? "").trim();
  const appointmentDate = String(formData.get("appointmentDate") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();

  if (!patientId || !hospitalName || !appointmentType || !appointmentDate) {
    redirect(
      "/dashboard/appointments?error=Please%20complete%20all%20required%20fields"
    );
  }

  const parsedDate = new Date(appointmentDate);

  if (Number.isNaN(parsedDate.getTime())) {
    redirect("/dashboard/appointments?error=Invalid%20appointment%20date");
  }

  const { error } = await supabase.from("appointments").insert({
    patient_id: patientId,
    hospital_name: hospitalName,
    appointment_type: appointmentType,
    appointment_date: parsedDate.toISOString(),
    status: "scheduled",
    notes: notes || null,
  });

  if (error) {
    console.error("Appointment creation failed:", error.message);
    redirect(
      "/dashboard/appointments?error=Unable%20to%20create%20appointment"
    );
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/appointments");

  redirect(
    "/dashboard/appointments?message=Appointment%20created%20successfully"
  );
}

// Staff: update appointment status
export async function updateAppointmentStatus(formData: FormData) {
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

  if (
    profileError ||
    !profile ||
    !["staff", "admin"].includes(profile.role)
  ) {
    redirect("/dashboard");
  }

  const appointmentId = String(
    formData.get("appointmentId") ?? ""
  ).trim();

  const status = String(formData.get("status") ?? "").trim();

  const allowedStatuses = [
    "scheduled",
    "confirmed",
    "completed",
    "missed",
    "cancelled",
  ];

  if (!appointmentId || !allowedStatuses.includes(status)) {
    redirect(
      "/dashboard/appointments?error=Invalid%20appointment%20details"
    );
  }

  const { error } = await supabase
    .from("appointments")
    .update({ status })
    .eq("id", appointmentId);

  if (error) {
    console.error("Appointment status update failed:", error.message);
    redirect(
      "/dashboard/appointments?error=Unable%20to%20update%20appointment"
    );
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/appointments");

  redirect(
    "/dashboard/appointments?message=Appointment%20status%20updated"
  );
}

// Patient: confirm their own scheduled appointment
export async function confirmPatientAppointment(formData: FormData) {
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

  if (profileError || !profile || profile.role !== "patient") {
    redirect("/dashboard");
  }

  const appointmentId = String(
    formData.get("appointmentId") ?? ""
  ).trim();

  if (!appointmentId) {
    redirect("/dashboard/appointments?error=Invalid%20appointment");
  }

  const { data, error } = await supabase
    .from("appointments")
    .update({ status: "confirmed" })
    .eq("id", appointmentId)
    .eq("patient_id", userId)
    .eq("status", "scheduled")
    .select("id")
    .maybeSingle();

  if (error || !data) {
    redirect(
      "/dashboard/appointments?error=Unable%20to%20confirm%20appointment"
    );
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/appointments");

  redirect(
    "/dashboard/appointments?message=Appointment%20confirmed"
  );
}
