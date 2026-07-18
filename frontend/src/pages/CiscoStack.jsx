import Logo from "../components/Logo.jsx";
import BackLink from "../components/BackLink.jsx";
import CiscoStackTicker from "../components/CiscoStackTicker.jsx";

// Full-page live feed of real outbound calls to Meraki/Webex/Duo/Splunk -
// pulled off the dashboard so it has room to breathe as its own view.
export default function CiscoStack() {
  return (
    <div className="mx-auto max-w-3xl p-6 lg:p-8">
      <header className="mb-6 flex flex-col gap-4 border-b border-hairline pb-6 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <BackLink to="/">Officials dashboard</BackLink>
          <div className="mt-2">
            <Logo />
          </div>
          <p className="mt-2 text-sm text-ink-secondary">
            Live feed of real outbound calls to Meraki, Webex, Duo, and Splunk.
          </p>
        </div>
      </header>

      <div className="card">
        <CiscoStackTicker />
      </div>
    </div>
  );
}
