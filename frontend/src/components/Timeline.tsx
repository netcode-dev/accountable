import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { useRemove, useSave } from "../api/hooks";
import type { Activity } from "../api/types";
import { formatDate, todayISO } from "../lib/format";
import AddedBy from "./AddedBy";
import ActivityForm, { type ActivityParent } from "./forms/ActivityForm";
import { Confirm } from "./Modal";
import { useNotify } from "./Notices";
import { Empty, KindBadge, LateBadge, Panel } from "./ui";

function FollowUp({ activity }: { activity: Activity }) {
  const save = useSave("activities", activity.id);
  const notify = useNotify();
  if (!activity.follow_up_date) return null;
  if (activity.done) return <p className="hint mt-1">Follow-up done</p>;
  return (
    <div className="mt-1 flex items-center gap-2">
      <span className="hint">Follow up {formatDate(activity.follow_up_date)}</span>
      {activity.follow_up_date < todayISO() && <LateBadge label="Overdue" />}
      <button
        className="btn btn-quiet btn-small"
        onClick={() => save.mutate({ done: true }, { onError: (e) => notify(e.message, "error") })}
      >
        Mark done
      </button>
    </div>
  );
}

// Everything that has happened, newest first
export default function Timeline({
  activities,
  parent,
  showDeal,
}: {
  activities: Activity[];
  parent: ActivityParent;
  showDeal?: boolean;
}) {
  const [form, setForm] = useState<{ activity?: Activity }>();
  const [deleting, setDeleting] = useState<Activity>();
  const remove = useRemove("activities");
  const notify = useNotify();
  const sorted = [...activities].sort(
    (a, b) => b.occurred_at.localeCompare(a.occurred_at) || b.id - a.id,
  );

  return (
    <Panel
      title="Timeline"
      hint={
        <button className="btn btn-secondary btn-small" onClick={() => setForm({})}>
          Log activity
        </button>
      }
    >
      <ul>
        {sorted.map((activity) => (
          <li key={activity.id} className="flex items-start gap-3 py-2">
            <KindBadge type={activity.type} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold break-words">{activity.description}</p>
              {showDeal && activity.deal_id && (
                <Link className="hint hover:underline" to={`/deals/${activity.deal_id}`}>
                  {activity.deal_name}
                </Link>
              )}
              <AddedBy name={activity.added_by} />
              <FollowUp activity={activity} />
            </div>
            <span className="num hint whitespace-nowrap">{formatDate(activity.occurred_at)}</span>
            <div className="flex w-14 shrink-0 justify-end">
              {activity.type !== "stage_change" && (
                <>
                  <button
                    className="hover:bg-hover rounded-md p-1"
                    aria-label={`Edit ${activity.description}`}
                    title="Edit"
                    onClick={() => setForm({ activity })}
                  >
                    <Pencil className="size-4" aria-hidden />
                  </button>
                  <button
                    className="text-raspberry hover:bg-late rounded-md p-1"
                    aria-label={`Delete ${activity.description}`}
                    title="Delete"
                    onClick={() => setDeleting(activity)}
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
      {sorted.length === 0 && <Empty>No activity yet</Empty>}

      {form && (
        <ActivityForm activity={form.activity} parent={parent} onClose={() => setForm(undefined)} />
      )}
      {deleting && (
        <Confirm
          title="Delete this activity?"
          message="Only this activity will be deleted."
          busy={remove.isPending}
          onClose={() => setDeleting(undefined)}
          onConfirm={() =>
            remove.mutate(deleting.id, {
              onSuccess: () => setDeleting(undefined),
              onError: (e) => {
                notify(e.message, "error");
                setDeleting(undefined);
              },
            })
          }
        />
      )}
    </Panel>
  );
}
