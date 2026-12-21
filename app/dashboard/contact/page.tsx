
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { saveContactDetails } from "./actions";

type ContactDetailsPageProps = {
  searchParams: Promise<{
    message?: string;
    error?: string;
  }>;
};

export default async function ContactDetailsPage({
  searchParams,
}: ContactDetailsPageProps) {
  const supabase = await createClient();

  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();

  const userId = claimsData?.claims?.sub;

  if (claimsError || !userId) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", userId)
    .single();

  if (profileError || !profile) {
    redirect("/login");
  }

  if (profile.role !== "patient") {
    redirect("/dashboard");
  }

  const [{ data: contactDetails, error: contactError }, params] =
    await Promise.all([
      supabase
        .from("patient_contact_details")
        .select("*")
        .eq("patient_id", userId)
        .maybeSingle(),
      searchParams,
    ]);

  if (contactError) {
    console.error("Unable to load contact details:", contactError.message);
  }

  return (
    <main className="min-h-screen bg-slate-100 p-6 sm:p-10">
      <div className="mx-auto max-w-3xl">
        <section className="rounded-xl bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-2xl font-bold text-teal-800">
            Contact &amp; Support Details
          </h1>

          <p className="mt-3 text-sm text-slate-600">
            Keep your contact information up to date so your
            healthcare team can reach you about appointments
            and provide support when you experience difficulties.
          </p>

          {params.message && (
            <div
              role="status"
              className="mt-6 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800"
            >
              {params.message}
            </div>
          )}

          {params.error && (
            <div
              role="alert"
              className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
            >
              {params.error}
            </div>
          )}

          {contactError && (
            <div
              role="alert"
              className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
            >
              We could not load your saved contact details. You can
              still submit the form to try again.
            </div>
          )}

          <form
            action={saveContactDetails}
            className="mt-8 space-y-6"
          >
            <div>
              <label
                htmlFor="full_name"
                className="block text-sm font-semibold text-slate-700"
              >
                Full Name
              </label>

              <input
                id="full_name"
                type="text"
                value={profile.full_name ?? ""}
                readOnly
                className="mt-2 w-full rounded-lg border border-slate-300 bg-slate-100 px-4 py-3 text-slate-600"
              />
            </div>

            <div>
              <label
                htmlFor="mobile_number"
                className="block text-sm font-semibold text-slate-700"
              >
                Mobile Number
              </label>

              <input
                id="mobile_number"
                type="tel"
                name="mobile_number"
                defaultValue={contactDetails?.mobile_number ?? ""}
                placeholder="+234 800 000 0000"
                autoComplete="tel"
                required
                className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3"
              />

              <p className="mt-1 text-xs text-slate-500">
                Include your country code, for example +234.
              </p>
            </div>

            <div>
              <label
                htmlFor="preferred_contact_method"
                className="block text-sm font-semibold text-slate-700"
              >
                Preferred Contact Method
              </label>

              <select
                id="preferred_contact_method"
                name="preferred_contact_method"
                defaultValue={
                  contactDetails?.preferred_contact_method ?? "phone"
                }
                required
                className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3"
              >
                <option value="phone">Phone Call</option>
                <option value="sms">SMS</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="email">Email</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="preferred_contact_time"
                className="block text-sm font-semibold text-slate-700"
              >
                Preferred Contact Time
              </label>

              <input
                id="preferred_contact_time"
                type="text"
                name="preferred_contact_time"
                defaultValue={
                  contactDetails?.preferred_contact_time ?? ""
                }
                placeholder="e.g. Weekdays, 10am - 4pm"
                className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3"
              />
            </div>

            <div>
              <label
                htmlFor="preferred_language"
                className="block text-sm font-semibold text-slate-700"
              >
                Preferred Language
              </label>

              <select
                id="preferred_language"
                name="preferred_language"
                defaultValue={
                  contactDetails?.preferred_language ?? "English"
                }
                required
                className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3"
              >
                <option value="English">English</option>
                <option value="Yoruba">Yoruba</option>
                <option value="Hausa">Hausa</option>
                <option value="Igbo">Igbo</option>
                <option value="Pidgin">Nigerian Pidgin</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="rounded-lg bg-slate-50 p-4">
              <label className="flex items-start gap-3">
                <input
                  type="checkbox"
                  name="contact_consent"
                  defaultChecked={
                    contactDetails?.contact_consent ?? false
                  }
                  className="mt-1"
                />

                <span className="text-sm text-slate-700">
                  I consent to my healthcare team contacting me
                  using my preferred contact method to discuss
                  appointments, reported attendance barriers,
                  and support or follow-up arrangements.
                </span>
              </label>

              <p className="mt-3 text-xs text-slate-500">
                You can leave this unchecked. Your contact details
                will be saved, but the team must respect your
                communication consent.
              </p>
            </div>

            <div className="border-t border-slate-200 pt-6">
              <h2 className="text-lg font-semibold text-slate-800">
                Optional Alternative Contact
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Only provide another person's details if they
                have agreed and you want your healthcare team
                to contact them when necessary.
              </p>

              <div className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="alternative_contact_name"
                    className="sr-only"
                  >
                    Alternative contact name
                  </label>

                  <input
                    id="alternative_contact_name"
                    type="text"
                    name="alternative_contact_name"
                    defaultValue={
                      contactDetails?.alternative_contact_name ?? ""
                    }
                    placeholder="Contact person's name"
                    className="w-full rounded-lg border border-slate-300 px-4 py-3"
                  />
                </div>

                <div>
                  <label
                    htmlFor="alternative_contact_number"
                    className="sr-only"
                  >
                    Alternative contact phone number
                  </label>

                  <input
                    id="alternative_contact_number"
                    type="tel"
                    name="alternative_contact_number"
                    defaultValue={
                      contactDetails?.alternative_contact_number ?? ""
                    }
                    placeholder="Contact person's phone number"
                    autoComplete="tel"
                    className="w-full rounded-lg border border-slate-300 px-4 py-3"
                  />
                </div>

                <div>
                  <label
                    htmlFor="alternative_contact_relationship"
                    className="sr-only"
                  >
                    Relationship to patient
                  </label>

                  <input
                    id="alternative_contact_relationship"
                    type="text"
                    name="alternative_contact_relationship"
                    defaultValue={
                      contactDetails?.alternative_contact_relationship ?? ""
                    }
                    placeholder="Relationship to you"
                    className="w-full rounded-lg border border-slate-300 px-4 py-3"
                  />
                </div>

                <label className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    name="alternative_contact_consent"
                    defaultChecked={
                      contactDetails?.alternative_contact_consent ?? false
                    }
                    className="mt-1"
                  />

                  <span className="text-sm text-slate-700">
                    I confirm that this person has agreed to be
                    an alternative contact and understands that
                    their information will be used for this purpose.
                  </span>
                </label>
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-blue-900 px-5 py-3 font-semibold text-white transition hover:bg-blue-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 focus-visible:ring-offset-2"
            >
              Save Contact Details
            </button>

            <p className="text-xs text-slate-500">
              Your information is intended for appointment coordination
              and support. It will not automatically trigger calls or
              messages.
            </p>
          </form>
        </section>
      </div>
    </main>
  );
}
