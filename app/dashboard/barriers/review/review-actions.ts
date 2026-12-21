
"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

type ReviewStatus = "approved" | "edited" | "rejected";

type Assessment = {
  identified_barrier: string;
  staff_summary: string;
  contributing_factors: string[];
  recommended_interventions: string[];
  follow_up_priority: "low" | "moderate" | "high";
  uncertainties: string[];
  needs_human_review: true;
};

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= 10 &&
    value.every(
      (item) =>
        typeof item === "string" &&
        item.trim().length > 0 &&
        item.length <= 500
    )
  );
}

function isValidAssessment(value: unknown): value is Assessment {
  if (!value || typeof value !== "object") return false;

  const assessment = value as Record<string, unknown>;

  return (
    typeof assessment.identified_barrier === "string" &&
    assessment.identified_barrier.trim().length > 0 &&
    assessment.identified_barrier.length <= 500 &&
    typeof assessment.staff_summary === "string" &&
    assessment.staff_summary.trim().length > 0 &&
    assessment.staff_summary.length <= 2000 &&
    isStringArray(assessment.contributing_factors) &&
    isStringArray(assessment.recommended_interventions) &&
    isStringArray(assessment.uncertainties) &&
    ["low", "moderate", "high"].includes(
      assessment.follow_up_priority as string
    ) &&
    assessment.needs_human_review === true
  );
}

export async function reviewAIBarrierAssessment(formData: FormData) {
  const supabase = await createClient();

  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();

  const userId = claimsData?.claims?.sub;

  if (claimsError || !userId) {
    return { error: "Your session has expired. Please sign in again." };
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
    return { error: "You are not authorised to review AI assessments." };
  }

  const assessmentId = String(
    formData.get("assessment_id") || ""
  );

  const status = String(formData.get("review_status") || "");
  const reviewNotes = String(
    formData.get("review_notes") || ""
  ).trim();

  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!uuidPattern.test(assessmentId)) {
    return { error: "Invalid assessment reference." };
  }

  if (!["approved", "edited", "rejected"].includes(status)) {
    return { error: "Invalid review decision." };
  }

  if (reviewNotes.length > 2000) {
    return { error: "Review notes cannot exceed 2,000 characters." };
  }

  if (status === "rejected" && !reviewNotes) {
    return { error: "Please provide a reason for rejecting this assessment." };
  }

  const updateData: {
    review_status: ReviewStatus;
    review_notes: string | null;
    reviewed_by: string;
    reviewed_at: string;
    assessment?: Assessment;
  } = {
    review_status: status as ReviewStatus,
    review_notes: reviewNotes || null,
    reviewed_by: userId,
    reviewed_at: new Date().toISOString(),
  };

  if (status === "edited") {
    const assessmentJson = String(
      formData.get("assessment") || ""
    );

    let parsedAssessment: unknown;

    try {
      parsedAssessment = JSON.parse(assessmentJson);
    } catch {
      return { error: "The edited assessment is not valid JSON." };
    }

    if (!isValidAssessment(parsedAssessment)) {
      return {
        error: "The edited assessment contains invalid or incomplete information.",
      };
    }

    updateData.assessment = parsedAssessment;
  }

  const { data, error } = await supabase
    .from("ai_barrier_assessments")
    .update(updateData)
    .eq("id", assessmentId)
    .eq("review_status", "pending_review")
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("AI assessment review failed:", error.message);

    return {
      error: "Unable to save the review. Please try again.",
    };
  }

  if (!data) {
    return {
      error: "This assessment has already been reviewed or is no longer available.",
    };
  }

  revalidatePath("/dashboard/barriers/review");
  revalidatePath("/dashboard");

  return {
    success: true,
    message:
      status === "approved"
        ? "AI assessment approved successfully."
        : status === "edited"
          ? "Edited AI assessment saved successfully."
          : "AI assessment rejected successfully.",
  };
}
