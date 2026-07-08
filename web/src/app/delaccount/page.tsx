import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ShieldAlert, Trash2 } from "lucide-react";

export const metadata: Metadata = {
  title: "Delete Your Interview Axis Account",
  description:
    "Learn how to request deletion of your Interview Axis account and what happens to your data after the request.",
};

const steps = [
  "Open the Interview Axis app and sign in to the account you want to remove.",
  "Go to your Profile or Settings section and choose Delete Account.",
  "Follow the confirmation steps to submit your deletion request.",
];

const retentionNotes = [
  "Your profile, resumes, interview history, and other account-linked content are scheduled for removal after verification of the request.",
  "We may retain limited records when required for fraud prevention, dispute handling, billing, tax, or other legal compliance obligations.",
];

export default function DeleteAccountPage() {
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,#f7f2e5_0%,#efe7d8_45%,#e7ded0_100%)] px-6 py-10 text-slate-900">
      <div className="mx-auto max-w-5xl">
        <section className="overflow-hidden rounded-[32px] border border-black/5 bg-white/85 shadow-[0_24px_80px_rgba(28,36,59,0.12)] backdrop-blur">
          <div className="grid gap-8 p-8 md:grid-cols-[1.2fr_0.8fr] md:p-12">
            <div>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-[#375C53]/10 px-4 py-2 text-sm font-semibold text-[#375C53]">
                <ShieldAlert className="h-4 w-4" />
                Google Play account deletion information
              </div>
              <h1 className="max-w-2xl text-4xl font-black tracking-tight text-[#1C243B] md:text-5xl">
                Delete your Interview Axis account
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600 md:text-lg">
                Interview Axis allows users to request deletion of their account and associated data.
                This page explains where to raise the request and what happens after you submit it.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-full bg-[#375C53] px-6 py-3 font-semibold text-white transition hover:bg-[#2A4740]"
                >
                  Open Login
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-6 py-3 font-semibold text-slate-800 transition hover:border-slate-500"
                >
                  Create Account
                </Link>
              </div>
            </div>

            <div className="rounded-[28px] bg-[#1C243B] p-6 text-white">
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10">
                <Trash2 className="h-7 w-7" />
              </div>
              <h2 className="text-2xl font-bold">Request steps</h2>
              <ol className="mt-5 space-y-4">
                {steps.map((step, index) => (
                  <li key={step} className="flex gap-4">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-sm font-bold">
                      {index + 1}
                    </span>
                    <span className="text-sm leading-6 text-slate-200">{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section className="mt-8 grid gap-6 md:grid-cols-2">
          <article className="rounded-[28px] bg-white p-8 shadow-[0_18px_60px_rgba(28,36,59,0.08)]">
            <h2 className="text-2xl font-bold text-[#1C243B]">What is deleted</h2>
            <p className="mt-4 text-sm leading-7 text-slate-600">
              When your deletion request is approved, we work to remove your account and personal
              data linked to Interview Axis services.
            </p>
            <ul className="mt-5 space-y-3 text-sm leading-7 text-slate-700">
              <li>Profile information and account details</li>
              <li>Uploaded resumes and saved preferences</li>
              <li>Interview-related history associated with your account</li>
            </ul>
          </article>

          <article className="rounded-[28px] bg-[#f8f4ec] p-8 shadow-[0_18px_60px_rgba(28,36,59,0.08)]">
            <h2 className="text-2xl font-bold text-[#1C243B]">What may be retained</h2>
            <ul className="mt-5 space-y-3 text-sm leading-7 text-slate-700">
              {retentionNotes.map(note => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </article>
        </section>
      </div>
    </main>
  );
}
