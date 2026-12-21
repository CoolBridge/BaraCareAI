
"use client";

import { useState } from "react";
import { reviewAIBarrierAssessment } from "./review-actions";

type Assessment = {
  identified_barrier: string;
  staff_summary: string;
  contributing_factors: string[];
  recommended_interventions: string[];
  follow_up_priority: "low" | "moderate" | "high";
  uncertainties: string[];
  needs_human_review: true;
};

type Props = {
  assessmentId: string;
  assessment: Assessment;
  reviewStatus: string;
  reviewNotes: string | null;
  reviewedAt: string | null;
};

export default function AIAssessmentReview({
  assessmentId,
  assessment,
  reviewStatus,
  reviewNotes,
  reviewedAt,
}: Props) {
  const [notes, setNotes] = useState(reviewNotes || "");
  const [assessmentJson, setAssessmentJson] = useState(
    JSON.stringify(assessment, null, 2)
  );
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const isPending = reviewStatus === "pending_review";

  const formattedDate = reviewedAt
    ? new Intl.DateTimeFormat("en-NG", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(reviewedAt))
    : null;

  async function handleReview(formData: FormData) {
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const result = await reviewAIBarrierAssessment(formData);

      if (result.error) {
        setError(result.error);
        return;
      }

      if (result.success) {
        setSuccess(result.message || "Review saved successfully.");
        window.location.reload();
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mt-5 rounded-xl border border-purple-200 bg-purple-50/40 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 className="font-bold text-slate-800">
          Staff Review of AI Assessment
        </h4>

        <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold capitalize text-purple-800">
          {reviewStatus.replaceAll("_", " ")}
        </span>
      </div>

      <div className="mt-4 space-y-3">
        <div>
          <p className="text-xs font-semibold uppercase text-slate-500">
            Identified Barrier
          </p>
          <p className="mt-1 text-sm text-slate-800">
            {assessment.identified_barrier}
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase text-slate-500">
            Staff Summary
          </p>
          <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">
            {assessment.staff_summary}
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase text-slate-500">
            Contributing Factors
          </p>
          {assessment.contributing_factors.length > 0 ? (
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-700">
              {assessment.contributing_factors.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-slate-500">None identified.</p>
          )}
        </div>

        <div>
          <p className="text-xs font-semibold uppercase text-slate-500">
            Recommended Interventions
          </p>
          {assessment.recommended_interventions.length > 0 ? (
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-700">
              {assessment.recommended_interventions.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-slate-500">
              No interventions suggested.
            </p>
          )}
        </div>

        <div>
          <p className="text-xs font-semibold uppercase text-slate-500">
            Suggested Follow-up Priority
          </p>
          <p className="mt-1 text-sm font-semibold capitalize text-slate-800">
            {assessment.follow_up_priority}
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase text-slate-500">
            Uncertainties
          </p>
          {assessment.uncertainties.length > 0 ? (
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-700">
              {assessment.uncertainties.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-slate-500">
              No uncertainties recorded.
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
        AI-generated suggestions require human judgement. Approval
        records your review; it does not authorise an automated
        clinical decision or intervention.
      </div>

      {isPending ? (
        <form
          action={handleReview}
          className="mt-5 space-y-4"
        >
          <input
            type="hidden"
            name="assessment_id"
            value={assessmentId}
          />

          <div>
            <label
              htmlFor={`assessment-json-${assessmentId}`}
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Edit Assessment (JSON)
            </label>

            <textarea
              id={`assessment-json-${assessmentId}`}
              name="assessment"
              value={assessmentJson}
              onChange={(event) => setAssessmentJson(event.target.value)}
              rows={12}
              maxLength={12000}
              spellCheck={false}
              className="w-full rounded-lg border border-slate-300 bg-white p-3 font-mono text-xs text-slate-800 outline-none focus:border-purple-600"
            />

            <p className="mt-1 text-xs text-slate-500">
              Only change this when necessary. The assessment must
              retain all required fields and valid JSON.
            </p>
          </div>

          <div>
            <label
              htmlFor={`review-notes-${assessmentId}`}
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Review Notes
            </label>

            <textarea
              id={`review-notes-${assessmentId}`}
              name="review_notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              maxLength={2000}
              rows={3}
              placeholder="Record your review, corrections or reason for rejection..."
              className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-800 outline-none focus:border-purple-600"
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}

          {success && (
            <p role="status" className="text-sm text-green-700">
              {success}
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              name="review_status"
              value="approved"
              disabled={loading}
              className="rounded-lg bg-green-700 px-5 py-3 text-sm font-bold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Saving..." : "Approve Assessment"}
            </button>

            <button
              type="submit"
              name="review_status"
              value="edited"
              disabled={loading}
              className="rounded-lg bg-blue-700 px-5 py-3 text-sm font-bold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Saving..." : "Save Edited Assessment"}
            </button>

            <button
              type="submit"
              name="review_status"
              value="rejected"
              disabled={loading}
              className="rounded-lg bg-red-700 px-5 py-3 text-sm font-bold text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Saving..." : "Reject Assessment"}
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-5 rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-sm font-semibold text-slate-800">
            Review completed
          </p>

          {reviewNotes && (
            <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">
              {reviewNotes}
            </p>
          )}

          {formattedDate && (
            <p className="mt-2 text-xs text-slate-500">
              Reviewed: {formattedDate}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
