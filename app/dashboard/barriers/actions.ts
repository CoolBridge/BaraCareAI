
"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

// Patient: submit a barrier report
export async function reportBarrier(formData: FormData) {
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

  const barrierCategory = String(
    formData.get("barrierCategory") ?? ""
  ).trim();

  const appointmentId = String(
    formData.get("appointmentId") ?? ""
  ).trim();

  const description = String(
    formData.get("description") ?? ""
  ).trim();

  const allowedCategories = [
    "transport",
    "financial",
    "waiting_time",
    "forgotten_appointment",
    "work_or_family",
    "communication",
    "other",
  ];

  if (!allowedCategories.includes(barrierCategory)) {
    redirect(
      "/dashboard/barriers?error=Please%20select%20a%20valid%20barrier"
    );
  }

  if (description.length > 2000) {
    redirect(
      "/dashboard/barriers?error=Description%20must%20be%202000%20characters%20or%20less"
    );
  }

  if (appointmentId) {
    const { data: appointment, error: appointmentError } =
      await supabase
        .from("appointments")
        .select("id")
        .eq("id", appointmentId)
        .eq("patient_id", userId)
        .maybeSingle();

    if (appointmentError || !appointment) {
      redirect(
        "/dashboard/barriers?error=Invalid%20appointment%20selection"
      );
    }
  }

  const { error } = await supabase.from("barriers").insert({
    patient_id: userId,
    appointment_id: appointmentId || null,
    barrier_category: barrierCategory,
    description: description || null,
    status: "reported",
  });

  if (error) {
    console.error("Barrier report failed:", error.message);

    redirect(
      "/dashboard/barriers?error=Unable%20to%20submit%20your%20report"
    );
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/barriers");

  redirect(
    "/dashboard/barriers?message=Your%20barrier%20has%20been%20reported%20successfully"
  );
}

// Staff: update a barrier report's status
export async function updateBarrierStatus(formData: FormData) {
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

  const barrierId = String(
    formData.get("barrierId") ?? ""
  ).trim();

  const status = String(
    formData.get("status") ?? ""
  ).trim();

  const allowedStatuses = [
    "reported",
    "under_review",
    "addressed",
    "resolved",
  ];

  if (!barrierId || !allowedStatuses.includes(status)) {
    redirect(
      "/dashboard/barriers/review?error=Invalid%20barrier%20details"
    );
  }

  const { data, error } = await supabase
    .from("barriers")
    .update({ status })
    .eq("id", barrierId)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    console.error("Barrier status update failed:", error?.message);

    redirect(
      "/dashboard/barriers/review?error=Unable%20to%20update%20barrier"
    );
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/barriers");
  revalidatePath("/dashboard/barriers/review");

  redirect(
    "/dashboard/barriers/review?message=Barrier%20status%20updated%20successfully"
  );
}
