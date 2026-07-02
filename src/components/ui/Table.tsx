import { type ReactNode, type ComponentPropsWithoutRef } from "react";

interface Column<T> {
  key: string;
  header: string;
  render: (item: T) => ReactNode;
  align?: "left" | "center" | "right";
  hide?: "sm" | "md" | "lg";
  sticky?: boolean;
}

interface TableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyField: string;
  emptyMessage?: string;
  className?: string;
}

export default function Table<T extends Record<string, unknown>>({
  columns,
  data,
  keyField,
  emptyMessage = "No data available",
  className,
  ...props
}: TableProps<T>) {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-24 text-text-secondary text-sm font-mono">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <table className={`w-full border-collapse ${className ?? ""}`} {...props}>
        <thead>
          <tr className="text-[11px] font-bold uppercase tracking-widest text-text-secondary border-b border-border-strong">
            {columns.map((col) => (
              <th
                key={col.key}
                className={`py-3 px-3 ${col.align === "right" ? "text-right" : col.align === "center" ? "text-center" : "text-left"} ${col.hide === "sm" ? "hidden sm:table-cell" : col.hide === "md" ? "hidden md:table-cell" : col.hide === "lg" ? "hidden lg:table-cell" : ""} ${col.sticky ? "sticky left-0 bg-bg-base z-10" : ""}`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {data.map((item, idx) => (
            <tr
              key={String(item[keyField])}
              className={`transition-colors hover:bg-bg-elevated ${idx % 2 === 1 ? "" : ""}`}
              style={{ backgroundColor: idx % 2 === 1 ? "var(--app-glass)" : "transparent" }}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`py-3 px-3 text-sm text-text-primary ${col.align === "right" ? "text-right" : col.align === "center" ? "text-center" : "text-left"} ${col.hide === "sm" ? "hidden sm:table-cell" : col.hide === "md" ? "hidden md:table-cell" : col.hide === "lg" ? "hidden lg:table-cell" : ""} ${col.sticky ? "sticky left-0 bg-bg-base z-10" : ""}`}
                  style={{ height: 48 }}
                >
                  {col.render(item)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
