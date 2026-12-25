import { Link, NavLink, Outlet, ScrollRestoration } from "react-router-dom";

import { FORMAT_CODES, FORMAT_NAMES } from "lib/match-state";

const LINKS = [
  { to: "/predict", label: "Predictor" },
  { to: "/stats", label: "Stats" },
  { to: "/history", label: "Saved" },
  { to: "/about", label: "How it works" },
];

export function AppShell() {
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="btn-primary absolute left-4 top-3 z-50 -translate-y-20 focus:translate-y-0">
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-line bg-white">
        <div className="page flex h-16 items-stretch justify-between gap-4">
          <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label="Cricket Predictor home">
            <img src="/favicon.svg" alt="" width="34" height="34" />
            <span className="heading hidden text-[1.6rem] md:block">Cricket Predictor</span>
          </Link>
          <nav aria-label="Main" className="flex items-stretch gap-4 overflow-x-auto sm:gap-7">
            {LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `flex items-center whitespace-nowrap border-y-[3px] border-t-transparent text-[15px] font-semibold -outline-offset-2 ${
                    isActive ? "border-b-turf text-turf" : "border-b-transparent text-ink hover:text-turf"
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <footer className="bg-turf-deep text-white/80">
        <div className="page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
          <div>
            <p className="heading text-3xl text-white">Cricket Predictor</p>
            <p className="mt-3 max-w-[38ch]">
              First-innings projections from thousands of past innings. Estimates only, not betting advice.
            </p>
          </div>
          <FooterList title="Predict" links={FORMAT_CODES.map((code) => [FORMAT_NAMES[code], `/predict/${code}`])} />
          <FooterList title="Stats" links={FORMAT_CODES.map((code) => [FORMAT_NAMES[code], `/stats/${code}`])} />
          <FooterList
            title="More"
            links={[
              ["Saved projections", "/history"],
              ["How it works", "/about"],
              ["Contact", "/about#contact"],
            ]}
          />
        </div>
      </footer>
      <ScrollRestoration />
    </div>
  );
}

function FooterList({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <nav aria-label={title}>
      <h2 className="font-semibold text-white">{title}</h2>
      <ul className="mt-3 space-y-2">
        {links.map(([label, to]) => (
          <li key={to}>
            <Link to={to} className="hover:text-white hover:underline">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
