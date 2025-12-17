import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface SkeletonCardProps {
  hasIcon?: boolean;
  hasValue?: boolean;
  hasDescription?: boolean;
}

export const SkeletonCard = ({ 
  hasIcon = true, 
  hasValue = true, 
  hasDescription = true 
}: SkeletonCardProps) => {
  return (
    <Card className="animate-fade-in">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-32" />
            {hasDescription && <Skeleton className="h-3 w-48" />}
          </div>
          {hasIcon && (
            <div className="p-3 bg-muted rounded-full">
              <Skeleton className="h-6 w-6" />
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {hasValue && <Skeleton className="h-8 w-24 mb-2" />}
        <Skeleton className="h-3 w-36" />
      </CardContent>
    </Card>
  );
};

export const SkeletonStatsCards = ({ count = 3 }: { count?: number }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <Card key={i} className="animate-fade-in" style={{ animationDelay: `${i * 100}ms` }}>
          <CardContent className="p-6">
            <Skeleton className="h-4 w-24 mb-2" />
            <Skeleton className="h-8 w-16" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export const SkeletonReportCard = () => {
  return (
    <Card className="animate-fade-in">
      <CardContent className="p-6">
        <div className="flex justify-between items-start">
          <div className="flex-1 space-y-3">
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-32" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-9 w-20" />
            <Skeleton className="h-9 w-9" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
