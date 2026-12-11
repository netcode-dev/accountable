import { Link } from "react-router";
import { PageHeader } from "../components/ui";

export default function NotFound() {
  return (
    <>
      <PageHeader title="Page not found" />
      <Link className="link" to="/">
        Go to the dashboard
      </Link>
    </>
  );
}
