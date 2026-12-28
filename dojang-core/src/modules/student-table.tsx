import { ArrowDown, ArrowUp, ChevronRight } from "lucide-react";
import { Belt } from "../components/ui/belt";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableHeader,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { useRef } from "react";
import {
  columnVisibilityFeature,
  columnResizingFeature,
  columnSizingFeature,
  tableFeatures,
  useTable,
  flexRender,
  type ColumnDef,
} from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Avatar, More } from "../components/ui/common";
import type { Student } from "../client/client";
import { full } from "../lib/format";
type TableProps = {
  items: Student[];
  more: Parameters<typeof More>[0];
  sort: (field: "name" | "rank") => void;
  sortBy: "name" | "rank";
  canSortRank: boolean;
  ascending: boolean;
  select: (id: string) => void;
};
const features = tableFeatures({
  columnVisibilityFeature,
  columnSizingFeature,
  columnResizingFeature,
});
export default function StudentTable(props: TableProps) {
  const scroll = useRef<HTMLDivElement>(null);
  const header = (field: "name" | "rank", title: string) => (
    <Button variant="plain" onClick={() => props.sort(field)}>
      {title}{" "}
      {props.sortBy === field &&
        (props.ascending ? (
          <ArrowUp size={15} aria-hidden />
        ) : (
          <ArrowDown size={15} aria-hidden />
        ))}
    </Button>
  );
  const columns: ColumnDef<typeof features, Student>[] = [
    {
      id: "Alumno",
      size: 210,
      minSize: 146,
      header: () => header("name", "Alumno"),
      cell: ({ row }) => (
        <Button
          variant="plain"
          className="student-link"
          onClick={() => props.select(row.original.studentId)}
        >
          <Avatar name={full(row.original)} image={row.original.photoUrl} />
          <span>{full(row.original)}</span>
        </Button>
      ),
    },
    {
      id: "Código",
      size: 146,
      minSize: 134,
      header: "Código",
      cell: ({ row }) => <code>{row.original.studentId}</code>,
    },
    {
      id: "Grado",
      size: 148,
      header: () => (props.canSortRank ? header("rank", "Grado") : "Grado"),
      cell: ({ row }) => <Belt name={row.original.rankName} />,
    },
    {
      id: "Grupo",
      size: 145,
      header: "Grupo",
      cell: ({ row }) => (
        <div className="group-cell">
          <span>{row.original.groupNames || "Sin grupo"}</span>
          <ChevronRight size={16} aria-hidden />
        </div>
      ),
    },
  ];
  const table = useTable({
    features,
    columns,
    data: props.items,
    getRowId: (r) => r.studentId,
    enableColumnResizing: true,
    columnResizeMode: "onChange",
  });
  const rows = table.getRowModel().rows;
  const virtual = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scroll.current,
    estimateSize: () => 60,
    overscan: 8,
  });
  const parts = virtual.getVirtualItems();
  return (
    <>
      <Table
        containerClassName="scroll-table"
        aria-label="Directorio de alumnos"
        containerRef={scroll}
        className="table-fixed"
        style={{ minWidth: table.getTotalSize() }}
      >
        <TableHeader>
          <TableRow>
            {table.getHeaderGroups()[0]?.headers.map((h) => (
              <TableHead
                key={h.id}
                scope="col"
                aria-sort={
                  h.column.id === (props.sortBy === "name" ? "Alumno" : "Grado")
                    ? props.ascending
                      ? "ascending"
                      : "descending"
                    : undefined
                }
                style={{ width: h.getSize() }}
              >
                {flexRender(h.column.columnDef.header, h.getContext())}
                <Button
                  variant="plain"
                  className="column-resizer"
                  aria-label={"Cambiar ancho de " + h.id}
                  onDoubleClick={() => h.column.resetSize()}
                  onTouchStart={h.getResizeHandler()}
                  onMouseDown={h.getResizeHandler()}
                  onKeyDown={(e) => {
                    if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
                    e.preventDefault();
                    table.setColumnSizing((prev) => ({
                      ...prev,
                      [h.column.id]: Math.max(
                        h.column.columnDef.minSize ?? 100,
                        h.getSize() + (e.key === "ArrowRight" ? 16 : -16),
                      ),
                    }));
                  }}
                />
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow aria-hidden>
            <TableCell
              colSpan={4}
              style={{ height: parts[0]?.start ?? 0, padding: 0 }}
            />
          </TableRow>
          {parts.map((part) => {
            const row = rows[part.index]!;
            return (
              <TableRow
                ref={virtual.measureElement}
                onClick={(event) => {
                  if (
                    !(event.target as Element).closest("button") &&
                    !window.getSelection()?.toString()
                  )
                    props.select(row.id);
                }}
                data-index={part.index}
                key={row.id}
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            );
          })}
          <TableRow aria-hidden>
            <TableCell
              colSpan={4}
              style={{
                height: virtual.getTotalSize() - (parts.at(-1)?.end ?? 0),
                padding: 0,
              }}
            />
          </TableRow>
        </TableBody>
      </Table>
      <More {...props.more} atEnd={parts.at(-1)?.index === rows.length - 1} />
    </>
  );
}
