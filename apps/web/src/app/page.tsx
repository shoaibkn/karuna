import Link from "next/link";

const PRINCIPLES = [
  {
    title: "Report in under a minute",
    body: "A photo, a condition, a location. Structured reports replace the WhatsApp messages that get lost.",
  },
  {
    title: "Someone commits, publicly",
    body: "Every case shows who is helping and what they promised. No more wondering whether anyone went.",
  },
  {
    title: "The timeline is the record",
    body: "Notes, vet visits and status changes stay attached to the case, so the next person does not start from zero.",
  },
];

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-16">
      <header className="mb-16">
        <p className="text-sm font-semibold uppercase tracking-widest text-[#D98324]">
          Community animal rescue
        </p>
        <h1 className="mt-4 text-5xl font-bold leading-tight text-[#1B4332]">
          Neighbours helping animals in distress
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-[#5C5A54]">
          Karuna connects people who spot an animal in trouble with the volunteers,
          shelters and NGOs who can actually reach it. Report it, follow it, and see
          the rescue through.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/map"
            className="rounded-full bg-[#1B4332] px-6 py-3 font-semibold text-white hover:bg-[#2D6A4F]"
          >
            See the live map
          </Link>
          <Link
            href="/signin"
            className="rounded-full border border-[#E3DFD6] bg-white px-6 py-3 font-semibold text-[#1B4332] hover:border-[#D98324]"
          >
            Join the community
          </Link>
        </div>
      </header>

      <section className="grid gap-6 md:grid-cols-3">
        {PRINCIPLES.map((principle) => (
          <article
            key={principle.title}
            className="rounded-2xl border border-[#E3DFD6] bg-white p-6"
          >
            <h2 className="text-lg font-semibold text-[#1B4332]">{principle.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#5C5A54]">{principle.body}</p>
          </article>
        ))}
      </section>

      <section className="mt-16 rounded-2xl bg-[#1B4332] p-8 text-white">
        <h2 className="text-2xl font-bold">For shelters and NGOs</h2>
        <p className="mt-3 max-w-2xl text-[#D9E5DE]">
          Get a queue of open cases in your service areas, accept what you can handle,
          and post updates that the reporter and the public see instantly.
        </p>
        <Link
          href="/orgs"
          className="mt-6 inline-block rounded-full bg-[#D98324] px-6 py-3 font-semibold text-[#1A1A18]"
        >
          Register your organisation
        </Link>
      </section>
    </main>
  );
}
