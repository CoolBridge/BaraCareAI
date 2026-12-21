
"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

export async function saveContactDetails(formData: FormData) {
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

  const mobileNumber = String(
    formData.get("mobile_number") ?? ""
  ).trim();

  // Accept international numbers and Nigerian local 11-digit numbers.
  let normalizedMobile = mobileNumber.replace(/[()\s-]/g, "");

  if (/^0\d{10}$/.test(normalizedMobile)) {
    normalizedMobile = `+234${normalizedMobile.slice(1)}`;
  }

  const preferredContactMethod = String(
    formData.get("preferred_contact_method") ?? ""
  ).trim();

  const preferredContactTime = String(
    formData.get("preferred_contact_time") ?? ""
  ).trim();

  const preferredLanguage = String(
    formData.get("preferred_language") ?? ""
  ).trim();

  const contactConsent =
    formData.get("contact_consent") === "on";

  const alternativeContactName = String(
    formData.get("alternative_contact_name") ?? ""
  ).trim();

  const alternativeContactNumber = String(
    formData.get("alternative_contact_number") ?? ""
  ).trim();

  const alternativeContactRelationship = String(
    formData.get("alternative_contact_relationship") ?? ""
  ).trim();

  const alternativeContactConsent =
    formData.get("alternative_contact_consent") === "on";

  if (!/^\+[1-9]\d{7,14}$/.test(normalizedMobile)) {
    redirect(
      "/dashboard/contact?error=Please%20enter%20a%20valid%20mobile%20number"
    );
  }

  const allowedMethods = ["phone", "sms", "whatsapp", "email"];

  if (!allowedMethods.includes(preferredContactMethod)) {
    redirect(
      "/dashboard/contact?error=Please%20select%20a%20valid%20contact%20method"
    );
  }

  const allowedLanguages = [
    "English",
    "Yoruba",
    "Hausa",
    "Igbo",
    "Pidgin",
    "Other",
  ];

  if (!allowedLanguages.includes(preferredLanguage)) {
    redirect(
      "/dashboard/contact?error=Please%20select%20a%20valid%20language"
    );
  }

  if (preferredContactTime.length > 120) {
    redirect(
      "/dashboard/contact?error=Preferred%20contact%20time%20is%20too%20long"
    );
  }

  const hasAlternativeDetails = Boolean(
    alternativeContactName ||
      alternativeContactNumber ||
      alternativeContactRelationship
  );

  let alternativeName: string | null = null;
  let alternativeNumber: string | null = null;
  let alternativeRelationship: string | null = null;

  if (hasAlternativeDetails) {
    let normalizedAlternativeNumber =
      alternativeContactNumber.replace(/[()\s-]/g, "");

    if (/^0\d{10}$/.test(normalizedAlternativeNumber)) {
      normalizedAlternativeNumber =
        `+234${normalizedAlternativeNumber.slice(1)}`;
    }

    if (
      !alternativeContactConsent ||
      !alternativeContactName ||
      !/^\+[1-9]\d{7,14}$/.test(normalizedAlternativeNumber)
    ) {
      redirect(
        "/dashboard/contact?error=Please%20provide%20valid%20alternative%20contact%20details%20and%20confirm%20consent"
      );
    }

    if (
      alternativeContactName.length > 120 ||
      alternativeContactRelationship.length > 80
    ) {
      redirect(
        "/dashboard/contact?error=Alternative%20contact%20details%20are%20too%20long"
      );
    }

    alternativeName = alternativeContactName;
    alternativeNumber = normalizedAlternativeNumber;
    alternativeRelationship =
      alternativeContactRelationship || null;
  }

  const now = new Date().toISOString();

  const { error } = await supabase
    .from("patient_contact_details")
    .upsert(
      {
        patient_id: userId,
        mobile_number: normalizedMobile,
        preferred_contact_method: preferredContactMethod,
        preferred_contact_time: preferredContactTime || null,
        preferred_language: preferredLanguage,
        contact_consent: contactConsent,
        consent_updated_at: now,
        alternative_contact_name: alternativeName,
        alternative_contact_number: alternativeNumber,
        alternative_contact_relationship: alternativeRelationship,
        alternative_contact_consent:
          hasAlternativeDetails && alternativeContactConsent,
        updated_at: now,
      },
      {
        onConflict: "patient_id",
      }
    );

  if (error) {
    console.error("Contact details save failed:", error.message);

    redirect(
      "/dashboard/contact?error=Unable%20to%20save%20your%20contact%20details"
    );
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/contact");

  redirect(
    "/dashboard/contact?message=Your%20contact%20details%20have%20been%20saved"
  );
}
