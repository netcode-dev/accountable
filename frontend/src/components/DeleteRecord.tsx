import { useEffect, useEffectEvent, useState } from "react";
import { api } from "../api/client";
import { useRemove } from "../api/hooks";
import { deleteMessage, type DeleteTarget } from "../lib/deleteMessage";
import { Confirm } from "./Modal";
import { useNotify } from "./Notices";

// Fetches the linked records afresh, then asks before deleting
export default function DeleteRecord({
  resource,
  record,
  onClose,
}: {
  resource: DeleteTarget["resource"];
  record: { id: number; name: string };
  onClose: () => void;
}) {
  const [message, setMessage] = useState<string>();
  const remove = useRemove(resource);
  const notify = useNotify();

  const fail = useEffectEvent((error: Error) => {
    notify(error.message, "error");
    onClose();
  });

  // Runs once for the record being deleted
  useEffect(() => {
    api
      .get<DeleteTarget["record"]>(`${resource}/${record.id}`)
      .then((detail) => setMessage(deleteMessage({ resource, record: detail } as DeleteTarget)))
      .catch(fail);
  }, [resource, record.id]);

  if (message === undefined) return null;

  const confirm = () =>
    remove.mutate(record.id, {
      onSuccess: onClose,
      onError: (error) => {
        notify(error.message, "error");
        onClose();
      },
    });

  return (
    <Confirm
      title={`Delete ${record.name}?`}
      message={message}
      busy={remove.isPending}
      onConfirm={confirm}
      onClose={onClose}
    />
  );
}
