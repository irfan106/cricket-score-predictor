import { Link } from "react-router-dom";

import { usePageTitle } from "lib/hooks";

export default function NotFoundPage() {
  usePageTitle("Page not found");
  return (
    <div className="page py-24">
      <h1 className="heading text-4xl">This page does not exist</h1>
      <p className="mt-3 text-lg text-slate">The link may be old or mistyped.</p>
      <Link to="/predict" className="btn-primary mt-7">
        Open the predictor
      </Link>
    </div>
  );
}
