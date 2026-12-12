import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, Pencil, Search, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Empty } from "./ui";

interface Props<T> {
  data: T[];
  // Columns hold different value types, which TanStack Table's types only accept as any
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columns: ColumnDef<T, any>[];
  label: string;
  rowName: (row: T) => string;
  onEdit: (row: T) => void;
  onDelete: (row: T) => void;
  emptyText: string;
  filters?: ReactNode;
}

export default function DataTable<T>({
  data,
  columns,
  label,
  rowName,
  onEdit,
  onDelete,
  emptyText,
  filters,
}: Props<T>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [search, setSearch] = useState("");

  // The React Compiler is not used, so skipping this component costs nothing
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter: search },
    onSortingChange: setSorting,
    onGlobalFilterChange: setSearch,
    // A column with an empty first value is still searched
    getColumnCanGlobalFilter: () => true,
    globalFilterFn: "includesString",
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });
  const rows = table.getRowModel().rows;

  return (
    <section className="panel">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <label className="relative w-72">
          <Search className="text-slate absolute top-2.5 left-2.5 size-4" aria-hidden />
          <input
            type="search"
            className="input pl-9"
            placeholder={`Search ${label}`}
            aria-label={`Search ${label}`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        {filters}
      </div>
      <table className="w-full text-left">
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => {
                const sorted = header.column.getIsSorted();
                return (
                  <th
                    key={header.id}
                    className="hint px-2 py-2"
                    aria-sort={
                      sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined
                    }
                  >
                    <button
                      className="flex items-center gap-1 font-semibold"
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {sorted === "asc" && <ArrowUp className="size-3" aria-hidden />}
                      {sorted === "desc" && <ArrowDown className="size-3" aria-hidden />}
                    </button>
                  </th>
                );
              })}
              <th className="w-20">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          ))}
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="odd:bg-page/60">
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id} className="px-2 py-2 first:rounded-l-lg">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
              <td className="rounded-r-lg px-2 py-1 text-right whitespace-nowrap">
                <button
                  className="hover:bg-hover rounded-md p-1.5"
                  aria-label={`Edit ${rowName(row.original)}`}
                  title="Edit"
                  onClick={() => onEdit(row.original)}
                >
                  <Pencil className="size-4" aria-hidden />
                </button>
                <button
                  className="text-raspberry hover:bg-late rounded-md p-1.5"
                  aria-label={`Delete ${rowName(row.original)}`}
                  title="Delete"
                  onClick={() => onDelete(row.original)}
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && (
        <Empty>{data.length === 0 ? emptyText : "Nothing matches your search"}</Empty>
      )}
    </section>
  );
}
