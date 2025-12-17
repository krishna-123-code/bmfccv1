import { ReactNode, useState, useEffect } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";
import { Grid3x3, List } from "lucide-react";
import { SkeletonTable } from "@/components/ui/skeleton-table";
import { SkeletonCard } from "@/components/ui/skeleton-card";

interface Column<T> {
  key: keyof T | string;
  label: string;
  render?: (item: T) => ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  onRowClick?: (item: T) => void;
  emptyMessage?: string;
  className?: string;
  loading?: boolean;
}

function DataTable<T extends { id: string | number }>({
  data,
  columns,
  onRowClick,
  emptyMessage = "No data available",
  className,
  loading = false,
}: DataTableProps<T>) {
  const isMobile = useIsMobile();
  const [viewMode, setViewMode] = useState<"table" | "card">("table");

  // Auto-switch to card view on mobile on initial load
  useEffect(() => {
    if (isMobile) {
      setViewMode("card");
    }
  }, [isMobile]);

  const ViewToggle = () => (
    <div className="flex justify-end">
      <div className="flex gap-1 p-1 bg-muted rounded-lg">
        <Button
          variant={viewMode === "card" ? "default" : "ghost"}
          size="sm"
          onClick={() => setViewMode("card")}
          className="h-8 px-3"
        >
          <Grid3x3 size={16} />
        </Button>
        <Button
          variant={viewMode === "table" ? "default" : "ghost"}
          size="sm"
          onClick={() => setViewMode("table")}
          className="h-8 px-3"
        >
          <List size={16} />
        </Button>
      </div>
    </div>
  );

  const CardView = () => {
    if (loading) {
      return (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      );
    }

    return (
      <>
        {data.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            {emptyMessage}
          </CardContent>
        </Card>
      ) : (
        data.map((item) => (
          <Card 
            key={item.id}
            onClick={() => onRowClick?.(item)}
            className={cn(
              "transition-colors hover:bg-muted/50",
              onRowClick && "cursor-pointer active:scale-[0.98]"
            )}
          >
            <CardContent className="p-4 space-y-3">
              {columns.map((column) => (
                <div key={String(column.key)} className="flex justify-between items-start gap-2">
                  <span className="text-sm text-muted-foreground font-medium min-w-[100px]">
                    {column.label}
                  </span>
                  <span className="text-sm text-right flex-1">
                    {column.render
                      ? column.render(item)
                      : String(item[column.key as keyof T] || "-")}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        ))
      )}
    </>
    );
  };

  const TableView = () => {
    if (loading) {
      return <SkeletonTable rows={5} columns={columns.length} />;
    }

    return (
      <div className={cn("rounded-lg border border-border overflow-hidden", className)}>
        <div className="overflow-x-auto">
          <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              {columns.map((column) => (
                <TableHead
                  key={String(column.key)}
                  className={cn("font-semibold whitespace-nowrap", column.className)}
                >
                  {column.label}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="text-center text-muted-foreground py-8"
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              data.map((item) => (
                <TableRow
                  key={item.id}
                  onClick={() => onRowClick?.(item)}
                  className={cn(
                    "transition-colors hover:bg-muted/50",
                    onRowClick && "cursor-pointer"
                  )}
                >
                  {columns.map((column) => (
                    <TableCell key={String(column.key)} className={cn("whitespace-nowrap", column.className)}>
                      {column.render
                        ? column.render(item)
                        : String(item[column.key as keyof T] || "")}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
    );
  };

  return (
    <div className="space-y-3">
      {isMobile && <ViewToggle />}
      {viewMode === "card" ? <CardView /> : <TableView />}
    </div>
  );
}

export default DataTable;
