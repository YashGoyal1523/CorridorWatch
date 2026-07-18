import BackLink from "../components/BackLink.jsx";
import Logo from "../components/Logo.jsx";

// Status per step reflects what's actually demoed today vs. the target
// deployment we're pitching (mirrors the same live/concept honesty the
// dashboard's badge-simulated / merakiMapped tags already use elsewhere).
// "existing" = infrastructure that's already deployed and we're building on
// top of, not something the app itself demonstrates or had to invent.
const HOW_IT_WORKS = [
  {
    step: "Sensors mesh to a solar-powered village hub.",
    status: "existing",
  },
  {
    step: "The hub connects to the cloud over a cellular gateway.",
    status: "existing",
  },
  {
    step: "Pattern analysis flags hotspots and sensor failures.",
    status: "live",
  },
  {
    step: "Alerts reach villagers through app, SMS, or siren, and herders through an offline, on-device check. No waiting for a signal that may never come.",
    status: "concept",
  },
];

const STATUS_LABEL = {
  live: "Live in this demo",
  existing: "Existing infrastructure",
  concept: "Concept",
};
const STATUS_BADGE = {
  live: "badge-green",
  existing: "bg-accent/15 text-accent",
  concept: "badge-simulated",
};

export default function About() {
  return (
    <div className="mx-auto max-w-3xl p-6 lg:p-8">
      <header className="mb-8 border-b border-hairline pb-6">
        <BackLink to="/">Officials dashboard</BackLink>
        <div className="mt-3">
          <Logo />
        </div>
      </header>

      <h1 className="mb-2">Protecting people and tigers, together.</h1>
      <p className="mb-8 text-lg text-ink-secondary">Not one at the cost of the other.</p>

      <section className="mb-8">
        <h4 className="mb-2">The problem</h4>
        <p className="text-sm leading-relaxed text-ink-secondary">
          Every year, the forests around Tadoba Tiger Reserve in Maharashtra see dozens of
          human-tiger encounters, some fatal. Most victims aren't caught off guard at home:
          they're herders and firewood collectors who wander into a tiger's path without
          warning. Existing detection systems alert forest rangers, but by the time help
          arrives, it's often too late for the person already in the field.
        </p>
      </section>

      <section className="mb-8">
        <h4 className="mb-2">What we're building</h4>
        <p className="mb-3 text-sm leading-relaxed text-ink-secondary">
          We're designing a low-cost, Cisco-powered early-warning network for the Chandrapur
          buffer zone: one system with two jobs. First, it watches its own sensors, so a dead
          camera trap or a broken relay node gets flagged the moment it goes silent, instead of
          being discovered weeks later on a routine patrol.
        </p>
        <p className="text-sm leading-relaxed text-ink-secondary">
          Second, it protects the people most exposed to risk directly, herders and cattle
          grazers, with a wearable concept that checks their location against known danger
          zones and alerts them instantly, even with no internet in the moment.
        </p>
      </section>

      <section className="mb-8">
        <h4 className="mb-2">Why it matters</h4>
        <p className="text-sm leading-relaxed text-ink-secondary">
          This isn't about tracking tigers to catch them. It's about giving both people and
          wildlife room to coexist: faster warnings mean fewer retaliatory killings, less fear
          for families near the forest edge, and a model that scales to other conflict zones
          across India.
        </p>
      </section>

      <section>
        <h4 className="mb-3">How it works</h4>
        <ol className="flex flex-col gap-3">
          {HOW_IT_WORKS.map((item, i) => (
            <li key={i} className="card flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/8 text-xs font-semibold text-ink-secondary">
                {i + 1}
              </span>
              <p className="flex-1 text-sm text-ink-secondary">{item.step}</p>
              <span className={`badge ${STATUS_BADGE[item.status]} shrink-0`}>{STATUS_LABEL[item.status]}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
