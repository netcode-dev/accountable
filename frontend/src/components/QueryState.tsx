import type { ReactNode } from "react";
import { Empty } from "./ui";

// Shows loading and failure states, then the data
export default function QueryState<T>({
  query,
  children,
}: {
  query: { data?: T; error: Error | null };
  children: (data: T) => ReactNode;
}) {
  if (query.data !== undefined) return children(query.data);
  if (query.error)
    return (
      <p role="alert" className="panel font-semibold">
        {query.error.message}
      </p>
    );
  return <Empty>Loading</Empty>;
}
