
import Image from "next/image";
import Link from "next/link";

const stages = [
  {
    number: "01",
    title: "Appointment",
    description: "A patient has a scheduled visit.",
    color: "bg-slate-950",
  },
  {
    number: "02",
    title: "Barrier",
    description: "Something makes attendance difficult.",
    color: "bg-slate-950",
  },
  {
    number: "03",
    title: "Patient voice",
    description: "The patient explains the challenge.",
    color: "bg-slate-950",
  },
  {
    number: "04",
    title: "AI insight",
    description: "AI identifies possible support needs.",
    color: "bg-blue-600",
  },
  {
    number: "05",
    title: "Intervention",
    description: "Staff review and coordinate support.",
    color: "bg-rose-700",
  },
  {
    number: "06",
    title: "Follow-through",
    description: "Actions and outcomes are recorded.",
    color: "bg-slate-950",
  },
];

const barriers = [
  {
    number: "01",
    title: "Transport difficulties",
    description:
      "Transport costs, distance and limited access to reliable journeys can prevent patients reaching care.",
    tag: "ACCESS TO CARE",
  },
  {
    number: "02",
    title: "Financial pressure",
    description:
      "Healthcare expenses and everyday household responsibilities can compete for limited resources.",
    tag: "FINANCIAL BARRIERS",
  },
  {
    number: "03",
    title: "Long waiting times",
    description:
      "Unpredictable clinic queues can make attending appointments difficult, especially for working patients.",
    tag: "SERVICE EXPERIENCE",
  },
  {
    number: "04",
    title: "Family responsibilities",
    description:
      "Caregiving, work schedules and family commitments can disrupt planned healthcare visits.",
    tag: "LIFE CIRCUMSTANCES",
  },
  {
    number: "05",
    title: "Communication gaps",
    description:
      "Patients may need clearer appointment information or an accessible way to communicate their circumstances.",
    tag: "COMMUNICATION",
  },
  {
    number: "06",
    title: "Missed follow-ups",
    description:
      "Without an organised follow-up process, opportunities to reconnect with patients can be lost.",
    tag: "CONTINUITY OF CARE",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#f7f8f6] font-sans text-[#171a20]">

      {/* NAVIGATION */}
      <header className="relative z-20 border-b border-slate-200/70 bg-[#f7f8f6]/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 lg:px-10">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/baracare-logo.png"
              alt="BaraCare AI"
              width={48}
              height={48}
              priority
              className="h-11 w-11 object-contain"
            />
            <div>
              <p className="text-sm font-black tracking-[0.14em]">
                BARACARE AI
              </p>
              <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.19em] text-slate-500">
                Better continuity of care
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-semibold text-slate-600 md:flex">
            <a href="#approach" className="hover:text-teal-800">
              Our approach
            </a>
            <a href="#continuity" className="hover:text-teal-800">
              How it works
            </a>
            <a href="#barriers" className="hover:text-teal-800">
              Patient barriers
            </a>
          </nav>

          <Link
            href="/login"
            className="rounded-full bg-[#171a20] px-6 py-3 text-xs font-bold text-white transition hover:bg-teal-800 sm:text-sm"
          >
            Access platform <span className="ml-2">↗</span>
          </Link>
        </div>
      </header>

      {/* HERO */}
      <section className="px-6 pb-16 pt-12 lg:px-10 lg:pb-24 lg:pt-20">
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[1fr_1fr] lg:gap-14">

          <div>
            <div className="mb-7 inline-flex items-center gap-3 rounded-full border border-rose-100 bg-white px-4 py-2">
              <span className="h-2 w-2 rounded-full bg-rose-700" />
              <span className="text-[10px] font-black uppercase tracking-[0.17em] text-rose-800">
                The problem behind the appointment
              </span>
            </div>

            <h1 className="max-w-2xl text-5xl font-black leading-[1.04] tracking-[-0.055em] text-slate-950 sm:text-6xl lg:text-[68px]">
              A missed appointment is a signal.
              <span className="mt-3 block text-teal-800">
                Not the whole story.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-slate-600 sm:text-lg">
              Behind every missed visit, there may be a barrier that
              could have been addressed. BaraCare AI helps healthcare
              teams understand those barriers, coordinate support and
              close the loop on patient follow-up.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/login"
                className="group flex items-center justify-center gap-4 rounded-xl bg-blue-600 px-7 py-4 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-1 hover:bg-blue-700"
              >
                Explore BaraCare AI
                <span className="transition group-hover:translate-x-1">
                  →
                </span>
              </Link>

              <a
                href="#continuity"
                className="flex items-center justify-center rounded-xl border border-slate-300 bg-white px-7 py-4 text-sm font-bold text-slate-800 transition hover:border-teal-700 hover:text-teal-800"
              >
                Discover our approach
              </a>
            </div>

            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-xs font-semibold text-slate-500">
              <span>✓ Patient-centred</span>
              <span>✓ AI-assisted</span>
              <span>✓ Human-reviewed</span>
            </div>
          </div>

          {/* HERO IMAGE */}
          <div className="relative">
            <div className="absolute -right-8 -top-8 h-48 w-48 rounded-full bg-teal-200/40 blur-3xl" />
            <div className="absolute -bottom-8 -left-8 h-48 w-48 rounded-full bg-rose-200/30 blur-3xl" />

            <div className="relative overflow-hidden rounded-[30px] bg-[#dce9e2] shadow-2xl shadow-slate-900/10">
              <div className="relative aspect-[4/4.3] sm:aspect-[5/4] lg:aspect-[4/4.5]">
                <div
                  className="absolute inset-0 bg-cover bg-center"
                  style={{
                    backgroundImage: "url('/assets/baracare-hero.jpeg')",
                  }}
                />

                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-slate-950/10" />

                <div className="absolute left-6 top-6 rounded-full border border-white/30 bg-white/90 px-4 py-2 backdrop-blur">
                  <p className="text-[10px] font-black uppercase tracking-[0.15em] text-teal-900">
                    Healthcare with understanding
                  </p>
                </div>

                <div className="absolute bottom-0 left-0 right-0 p-7 sm:p-9">
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-200">
                    Beyond the appointment
                  </p>
                  <h2 className="mt-3 max-w-md text-3xl font-black leading-tight text-white sm:text-4xl">
                    Every patient's circumstances deserve to be understood.
                  </h2>
                  <p className="mt-4 max-w-sm text-sm leading-6 text-white/80">
                    Better care starts by listening to the people who
                    need it.
                  </p>
                </div>
              </div>
            </div>

            <div className="relative mx-4 -mt-7 rounded-2xl border border-slate-100 bg-white p-5 shadow-xl sm:absolute sm:-bottom-8 sm:-left-8 sm:mx-0 sm:mt-0 sm:max-w-[280px]">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-100 text-xl text-teal-800">
                  ♡
                </div>
                <div>
                  <p className="text-sm font-black text-slate-900">
                    Support beyond the clinic
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Understand. Respond. Follow up.
                  </p>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* TRUST STRIP */}
      <section className="border-y border-slate-200 bg-white px-6 py-7 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 text-center sm:flex-row sm:text-left">
          <p className="text-xs font-black uppercase tracking-[0.17em] text-slate-500">
            Designed around the realities of accessing healthcare
          </p>
          <div className="flex flex-wrap justify-center gap-5 text-xs font-bold text-slate-700 sm:gap-8">
            <span>Patient voice</span>
            <span>AI-assisted insight</span>
            <span>Staff-led support</span>
            <span>Recorded follow-up</span>
          </div>
        </div>
      </section>

      {/* CONTINUITY LOOP */}
      <section id="continuity" className="scroll-mt-10 px-6 py-20 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-7xl rounded-[28px] border border-white bg-white p-7 shadow-[0_20px_70px_rgba(15,23,42,0.045)] sm:p-10 lg:p-12">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.2em] text-rose-800">
                The BaraCare approach
              </p>
              <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
                Close the continuity loop.
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-6 text-slate-500">
              Six connected stages. One clearer path from an
              appointment barrier to meaningful follow-up.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-6">
            {stages.map((stage, index) => (
              <div key={stage.number} className="relative text-center">
                {index !== stages.length - 1 && (
                  <div className="absolute left-[65%] top-7 hidden h-px w-[80%] bg-slate-200 lg:block" />
                )}

                <div
                  className={`relative mx-auto flex h-14 w-14 items-center justify-center rounded-full text-sm font-black text-white ${stage.color}`}
                >
                  {stage.number}
                </div>

                <h3 className="mt-4 text-base font-black text-slate-950">
                  {stage.title}
                </h3>
                <p className="mx-auto mt-2 max-w-[155px] text-xs leading-5 text-slate-500">
                  {stage.description}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-12 flex flex-col gap-3 rounded-2xl bg-[#f5f6f4] p-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <p className="text-sm font-semibold text-slate-700">
              The objective is not simply to record missed appointments.
            </p>
            <p className="text-sm font-black text-teal-800">
              It is to make the next step possible. →
            </p>
          </div>
        </div>
      </section>

      {/* BARRIERS */}
      <section id="barriers" className="scroll-mt-10 px-6 py-20 lg:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-end">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.2em] text-rose-800">
                Understanding the human problem
              </p>
              <h2 className="mt-4 max-w-lg text-4xl font-black leading-tight tracking-[-0.04em] text-slate-950 sm:text-5xl">
                Attendance is shaped by life outside the clinic.
              </h2>
            </div>

            <p className="max-w-xl text-base leading-8 text-slate-600 lg:justify-self-end">
              Across Northern Nigeria and beyond, patients can face
              different barriers to accessing care. Understanding the
              reason is the first step towards providing useful support.
            </p>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {barriers.map((barrier) => (
              <article
                key={barrier.number}
                className="group rounded-2xl border border-slate-200/80 bg-white p-7 transition duration-300 hover:-translate-y-1 hover:border-teal-200 hover:shadow-xl hover:shadow-slate-900/5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black tracking-[0.16em] text-rose-800">
                    {barrier.number}
                  </span>
                  <span className="text-xl text-slate-300 transition group-hover:text-teal-700">
                    ↗
                  </span>
                </div>

                <p className="mt-7 text-[9px] font-black tracking-[0.15em] text-teal-800">
                  {barrier.tag}
                </p>

                <h3 className="mt-2 text-xl font-black tracking-tight text-slate-950">
                  {barrier.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-slate-500">
                  {barrier.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* PLATFORM CAPABILITIES */}
      <section id="approach" className="scroll-mt-10 bg-[#171a20] px-6 py-20 text-white lg:px-10 lg:py-24">
        <div className="mx-auto grid max-w-7xl gap-14 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-teal-300">
              From insight to action
            </p>

            <h2 className="mt-5 text-4xl font-black leading-tight tracking-[-0.04em] sm:text-5xl">
              Technology should help people deliver better care.
            </h2>

            <p className="mt-6 max-w-xl text-base leading-8 text-slate-300">
              BaraCare AI brings patient-reported barriers,
              AI-assisted understanding and staff follow-up into one
              connected workflow. The goal is practical support,
              not another layer of administrative complexity.
            </p>

            <Link
              href="/login"
              className="mt-9 inline-flex items-center gap-3 rounded-xl bg-white px-7 py-4 text-sm font-black text-slate-950 transition hover:bg-teal-100"
            >
              Enter the platform <span>↗</span>
            </Link>
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-6">
              <p className="text-xs font-black uppercase tracking-[0.16em] text-teal-300">
                01 / Patient voice
              </p>
              <h3 className="mt-3 text-xl font-bold">
                Give barriers a place to be heard.
              </h3>
              <p className="mt-2 text-sm leading-7 text-slate-400">
                Patients can report challenges affecting their ability
                to attend healthcare appointments.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-6">
              <p className="text-xs font-black uppercase tracking-[0.16em] text-blue-300">
                02 / AI-assisted insight
              </p>
              <h3 className="mt-3 text-xl font-bold">
                Make complex barriers easier to understand.
              </h3>
              <p className="mt-2 text-sm leading-7 text-slate-400">
                AI can help identify possible risk factors and
                interventions for staff to review.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-6">
              <p className="text-xs font-black uppercase tracking-[0.16em] text-rose-300">
                03 / Human-led action
              </p>
              <h3 className="mt-3 text-xl font-bold">
                Turn understanding into follow-up.
              </h3>
              <p className="mt-2 text-sm leading-7 text-slate-400">
                Staff review assessments, coordinate appropriate
                support and record outcomes.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* INCLUSION AND COMMUNITY */}
      <section className="px-6 py-20 lg:px-10">
        <div className="mx-auto grid max-w-7xl gap-14 lg:grid-cols-2 lg:items-center">

          {/* IMAGE COMPOSITION */}
          <div className="relative pb-12 pr-5 sm:pr-10">
            <div className="relative aspect-[5/4] overflow-hidden rounded-[28px] bg-[#e6eee9] shadow-xl shadow-slate-900/10">
              <Image
                src="/assets/baracare-inclusion.jpeg"
                alt="Healthcare inclusion and patient-centred support"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>

            <div className="absolute -bottom-1 right-0 z-10 w-[56%] overflow-hidden rounded-2xl border-[6px] border-[#f7f8f6] bg-white shadow-2xl shadow-slate-900/15 sm:w-[52%]">
              <div className="relative aspect-[4/3]">
                <Image
                  src="/assets/baracare-community.jpeg"
                  alt="Community members representing the people BaraCare AI aims to support"
                  fill
                  sizes="(max-width: 1024px) 56vw, 26vw"
                  className="object-cover"
                />
              </div>
              <div className="bg-white px-3 py-3 sm:px-4">
                <p className="text-[9px] font-black uppercase tracking-[0.13em] text-teal-800 sm:text-[10px]">
                  Community matters
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-700">
                  Care begins with understanding people.
                </p>
              </div>
            </div>
          </div>

          {/* INCLUSION COPY */}
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-rose-800">
              Designed with people in mind
            </p>
            <h2 className="mt-4 text-4xl font-black leading-tight tracking-[-0.04em] text-slate-950 sm:text-5xl">
              Healthcare support must make room for everyone.
            </h2>
            <p className="mt-6 text-base leading-8 text-slate-600">
              Patients have different languages, responsibilities,
              abilities and circumstances. BaraCare AI is intended to
              support a more inclusive approach to understanding and
              responding to those differences.
            </p>

            <div className="mt-8 grid grid-cols-2 gap-5">
              <div>
                <p className="text-sm font-black text-teal-800">
                  Patient-centred
                </p>
                <p className="mt-1 text-xs leading-6 text-slate-500">
                  Respecting individual circumstances and preferences.
                </p>
              </div>
              <div>
                <p className="text-sm font-black text-teal-800">
                  Culturally aware
                </p>
                <p className="mt-1 text-xs leading-6 text-slate-500">
                  Recognising the diversity of Nigerian communities.
                </p>
              </div>
              <div>
                <p className="text-sm font-black text-teal-800">
                  Accessible
                </p>
                <p className="mt-1 text-xs leading-6 text-slate-500">
                  Keeping the experience clear and straightforward.
                </p>
              </div>
              <div>
                <p className="text-sm font-black text-teal-800">
                  Human-led
                </p>
                <p className="mt-1 text-xs leading-6 text-slate-500">
                  Keeping healthcare staff involved in decisions.
                </p>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* HUMAN OVERSIGHT */}
      <section className="px-6 py-12 lg:px-10 lg:py-16">
        <div className="mx-auto grid max-w-7xl gap-8 rounded-[28px] border border-teal-100 bg-[#eaf4f0] p-8 sm:p-12 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-teal-800">
              A principle we do not compromise
            </p>
            <h2 className="mt-4 max-w-2xl text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
              AI can support the decision. People remain responsible for it.
            </h2>
            <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-600">
              AI-generated assessments require human review. BaraCare AI
              supports healthcare teams in understanding patient
              barriers; it does not replace professional judgement or
              clinical decision-making.
            </p>
          </div>

          <div className="flex h-24 w-24 items-center justify-center rounded-full border border-teal-200 bg-white text-4xl text-teal-800">
            ✓
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="px-6 pb-20 pt-10 lg:px-10 lg:pb-24">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-[28px] bg-blue-600 px-8 py-16 text-center text-white sm:px-14">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-blue-100">
            The next step starts here
          </p>

          <h2 className="mx-auto mt-5 max-w-3xl text-4xl font-black leading-tight tracking-[-0.04em] sm:text-5xl">
            Better attendance begins with better understanding.
          </h2>

          <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-blue-100">
            Help make the barriers to healthcare visible,
            understandable and easier to address.
          </p>

          <Link
            href="/login"
            className="mt-9 inline-flex items-center gap-3 rounded-xl bg-white px-8 py-4 text-sm font-black text-blue-700 transition hover:-translate-y-1 hover:bg-blue-50"
          >
            Access BaraCare AI <span>→</span>
          </Link>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-slate-200 px-6 py-8 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 sm:flex-row">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/baracare-logo.png"
              alt="BaraCare AI"
              width={36}
              height={36}
              className="h-15 w-15 object-contain"
            />
            <span className="text-sm font-black tracking-[0.12em]">
              BARACARE AI
            </span>
          </Link>

          <p className="text-center text-xs text-slate-500">
            Supporting better healthcare attendance through understanding
            and action.
          </p>

          <p className="text-xs text-slate-400">
            © 2026 BaraCare AI
          </p>
        </div>
      </footer>
    </main>
  );
}
