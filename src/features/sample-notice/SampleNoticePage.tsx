import { Workspace } from "../Workspace";
import { Diagnostics } from "./Diagnostics";

export function SampleNoticePage() {
  const privatePage = window.location.pathname === "/private.html";
  return (
    <>
      <a className="skip" href="#main">
        Skip to notice
      </a>
      <header className="masthead">
        <div className="wrap brand">
          <span className="mark" aria-hidden="true">
            R
          </span>
          RightReach
        </div>
      </header>
      <main id="main" className="wrap" tabIndex={-1}>
        <p className="source-label">Understand. Act. Access.</p>
        <h1>Your notice, step by step.</h1>
        <p className="intro">
          Turn an assistance letter into a checklist. Review the original
          wording before you act.
        </p>
        <Workspace privatePage={privatePage} />
        {!privatePage && <Diagnostics />}
        <footer>
          RightReach helps you organize paperwork. Your issuing office decides
          eligibility.
        </footer>
      </main>
    </>
  );
}
