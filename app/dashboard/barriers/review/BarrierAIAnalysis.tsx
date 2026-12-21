
"use client";

import { useState } from "react";
import { analyzeBarrier } from "../ai-actions";

type Assessment = {
  identified_barrier: string;
  staff_summary: string;
  contributing_factors: string[];
  recommended_interventions: string[];
  follow_up_priority: "low" | "moderate" | "high";
  uncertainties: string[];
  needs_human_review: boolean;
};

export default function BarrierAIAnalysis({
  barrierId,
}: {
  barrierId: string;
}) {
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleAnalysis() {
    setLoading(true);
    setError("");
    setAssessment(null);

    try {
      const result = await analyzeBarrier(barrierId);

      if (result.error) {
        setError(result.error);
        return;
      }

      if (result.success && result.assessment) {
        setAssessment(result.assessment as Assessment);
      } else {
        setError("No assessment was returned.");
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mt-5 rounded-xl border border-teal-200 bg-teal-50 p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-bold text-teal-900">
            BaraCare AI Assessment
          </h3>
          <p className="mt-1 text-sm text-teal-800">
            Analyse this reported barrier and suggest possible support actions.
          </p>
        </div>

        <button
          type="button"
          onClick={handleAnalysis}
          disabled={loading}
          className="rounded-lg bg-teal-800 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-900 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Analysing..." : "Analyse with BaraCare AI"}
        </button>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {assessment && (
        <div className="mt-5 space-y-4 border-t border-teal-200 pt-5">
          <div>
            <h4 className="text-sm font-bold text-slate-800">
              Identified barrier
            </h4>
            <p className="mt-1 text-sm text-slate-700">
              {assessment.identified_barrier}
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-800">
              Staff summary
            </h4>
            <p className="mt-1 text-sm leading-6 text-slate-700">
              {assessment.staff_summary}
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-800">
              Contributing factors
            </h4>
            {assessment.contributing_factors.length > 0 ? (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
                {assessment.contributing_factors.map((factor, index) => (
                  <li key={index}>{factor}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm text-slate-500">
                No additional factors identified.
              </p>
            )}
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-800">
              Recommended interventions
            </h4>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
              {assessment.recommended_interventions.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-800">
              Administrative follow-up priority
            </h4>
            <p className="mt-1 text-sm capitalize text-slate-700">
              {assessment.follow_up_priority}
            </p>
          </div>

          {assessment.uncertainties.length > 0 && (
            <div>
              <h4 className="text-sm font-bold text-slate-800">
                Information requiring clarification
              </h4>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
                {assessment.uncertainties.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            Human review required. These are AI-generated suggestions,
            not clinical advice or automatic instructions.
          </p>
        </div>
      )}
    </section>
  );
}
