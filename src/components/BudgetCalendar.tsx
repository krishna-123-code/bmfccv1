import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Calendar, 
  ChevronLeft, 
  ChevronRight, 
  Clock, 
  IndianRupee,
  FileText,
  Bell,
  AlertCircle
} from "lucide-react";
import { cn } from "@/lib/utils";

interface BudgetEvent {
  id: string;
  title: string;
  date: Date;
  type: "budget" | "gst" | "tax" | "policy" | "deadline" | "announcement";
  description: string;
  importance: "high" | "medium" | "low";
  link?: string;
}

// Important budget-related dates for India
const getBudgetEvents = (year: number): BudgetEvent[] => [
  // Budget Events
  {
    id: "budget-presentation",
    title: "Union Budget Presentation",
    date: new Date(year, 1, 1), // February 1
    type: "budget",
    description: "Annual Union Budget presented in Parliament by Finance Minister",
    importance: "high",
    link: "https://www.indiabudget.gov.in/"
  },
  {
    id: "economic-survey",
    title: "Economic Survey Release",
    date: new Date(year, 0, 31), // January 31
    type: "policy",
    description: "Annual Economic Survey of India presented before Budget",
    importance: "high",
    link: "https://www.indiabudget.gov.in/economicsurvey/"
  },
  {
    id: "budget-session-start",
    title: "Budget Session Begins",
    date: new Date(year, 0, 31), // End of January
    type: "policy",
    description: "Parliament Budget Session commences",
    importance: "medium"
  },
  {
    id: "finance-bill-passed",
    title: "Finance Bill Passage Deadline",
    date: new Date(year, 2, 31), // March 31
    type: "deadline",
    description: "Finance Bill must be passed before new fiscal year",
    importance: "high"
  },
  
  // GST Events (Monthly)
  ...Array.from({ length: 12 }, (_, i) => ({
    id: `gst-filing-${i}`,
    title: "GSTR-3B Filing Deadline",
    date: new Date(year, i, 20),
    type: "gst" as const,
    description: "Monthly GST return filing deadline for regular taxpayers",
    importance: "medium" as const,
    link: "https://www.gst.gov.in/"
  })),
  
  // GST Collection Announcements
  ...Array.from({ length: 12 }, (_, i) => ({
    id: `gst-collection-${i}`,
    title: "GST Collection Data Release",
    date: new Date(year, i, 1),
    type: "announcement" as const,
    description: "Monthly GST collection figures announced by Finance Ministry",
    importance: "medium" as const,
    link: "https://pib.gov.in/"
  })),
  
  // Tax Events
  {
    id: "advance-tax-q1",
    title: "Advance Tax - Q1 Deadline",
    date: new Date(year, 5, 15), // June 15
    type: "tax",
    description: "First installment of advance tax (15% of total tax)",
    importance: "high"
  },
  {
    id: "advance-tax-q2",
    title: "Advance Tax - Q2 Deadline",
    date: new Date(year, 8, 15), // September 15
    type: "tax",
    description: "Second installment of advance tax (45% of total tax)",
    importance: "high"
  },
  {
    id: "advance-tax-q3",
    title: "Advance Tax - Q3 Deadline",
    date: new Date(year, 11, 15), // December 15
    type: "tax",
    description: "Third installment of advance tax (75% of total tax)",
    importance: "high"
  },
  {
    id: "advance-tax-q4",
    title: "Advance Tax - Q4 Deadline",
    date: new Date(year, 2, 15), // March 15
    type: "tax",
    description: "Final installment of advance tax (100% of total tax)",
    importance: "high"
  },
  {
    id: "itr-deadline",
    title: "ITR Filing Deadline",
    date: new Date(year, 6, 31), // July 31
    type: "deadline",
    description: "Last date for filing Income Tax Return for individuals",
    importance: "high",
    link: "https://www.incometax.gov.in/"
  },
  {
    id: "itr-audit-deadline",
    title: "ITR Audit Deadline",
    date: new Date(year, 9, 31), // October 31
    type: "deadline",
    description: "ITR filing deadline for accounts requiring audit",
    importance: "medium"
  },
  
  // Fiscal Year Events
  {
    id: "fiscal-year-start",
    title: "New Fiscal Year Begins",
    date: new Date(year, 3, 1), // April 1
    type: "policy",
    description: "Start of new Indian fiscal year",
    importance: "high"
  },
  {
    id: "fiscal-year-end",
    title: "Fiscal Year Ends",
    date: new Date(year, 2, 31), // March 31
    type: "deadline",
    description: "End of current Indian fiscal year",
    importance: "high"
  },
  
  // RBI Policy
  {
    id: "rbi-mpc-apr",
    title: "RBI MPC Meeting",
    date: new Date(year, 3, 5), // April
    type: "policy",
    description: "Reserve Bank of India Monetary Policy Committee meeting",
    importance: "medium",
    link: "https://www.rbi.org.in/"
  },
  {
    id: "rbi-mpc-jun",
    title: "RBI MPC Meeting",
    date: new Date(year, 5, 6), // June
    type: "policy",
    description: "Reserve Bank of India Monetary Policy Committee meeting",
    importance: "medium",
    link: "https://www.rbi.org.in/"
  },
  {
    id: "rbi-mpc-aug",
    title: "RBI MPC Meeting",
    date: new Date(year, 7, 8), // August
    type: "policy",
    description: "Reserve Bank of India Monetary Policy Committee meeting",
    importance: "medium",
    link: "https://www.rbi.org.in/"
  },
  {
    id: "rbi-mpc-oct",
    title: "RBI MPC Meeting",
    date: new Date(year, 9, 9), // October
    type: "policy",
    description: "Reserve Bank of India Monetary Policy Committee meeting",
    importance: "medium",
    link: "https://www.rbi.org.in/"
  },
  {
    id: "rbi-mpc-dec",
    title: "RBI MPC Meeting",
    date: new Date(year, 11, 6), // December
    type: "policy",
    description: "Reserve Bank of India Monetary Policy Committee meeting",
    importance: "medium",
    link: "https://www.rbi.org.in/"
  },
  {
    id: "rbi-mpc-feb",
    title: "RBI MPC Meeting",
    date: new Date(year, 1, 7), // February
    type: "policy",
    description: "Reserve Bank of India Monetary Policy Committee meeting",
    importance: "medium",
    link: "https://www.rbi.org.in/"
  },
];

const BudgetCalendar = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth();

  // Get events for current and next year
  const allEvents = useMemo(() => {
    return [...getBudgetEvents(currentYear), ...getBudgetEvents(currentYear + 1)];
  }, [currentYear]);

  // Get days in month
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();

  // Get events for a specific date
  const getEventsForDate = (date: Date) => {
    return allEvents.filter(
      (event) =>
        event.date.getDate() === date.getDate() &&
        event.date.getMonth() === date.getMonth() &&
        event.date.getFullYear() === date.getFullYear()
    );
  };

  // Get events for selected date or today
  const selectedEvents = selectedDate
    ? getEventsForDate(selectedDate)
    : getEventsForDate(new Date());

  // Get upcoming events
  const upcomingEvents = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return allEvents
      .filter((event) => event.date >= today)
      .sort((a, b) => a.date.getTime() - b.date.getTime())
      .slice(0, 10);
  }, [allEvents]);

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const goToPreviousMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth - 1, 1));
  };

  const goToNextMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth + 1, 1));
  };

  const goToToday = () => {
    setCurrentDate(new Date());
    setSelectedDate(new Date());
  };

  const getEventTypeColor = (type: BudgetEvent["type"]) => {
    switch (type) {
      case "budget":
        return "bg-primary text-primary-foreground";
      case "gst":
        return "bg-chart-2 text-white";
      case "tax":
        return "bg-chart-3 text-white";
      case "policy":
        return "bg-chart-4 text-white";
      case "deadline":
        return "bg-destructive text-destructive-foreground";
      case "announcement":
        return "bg-chart-5 text-white";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const getEventTypeBadge = (type: BudgetEvent["type"]) => {
    switch (type) {
      case "budget":
        return <Badge className="bg-primary">Budget</Badge>;
      case "gst":
        return <Badge className="bg-chart-2">GST</Badge>;
      case "tax":
        return <Badge className="bg-chart-3">Tax</Badge>;
      case "policy":
        return <Badge className="bg-chart-4">Policy</Badge>;
      case "deadline":
        return <Badge variant="destructive">Deadline</Badge>;
      case "announcement":
        return <Badge className="bg-chart-5">Update</Badge>;
      default:
        return <Badge variant="secondary">Event</Badge>;
    }
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-IN", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const isToday = (day: number) => {
    const today = new Date();
    return (
      day === today.getDate() &&
      currentMonth === today.getMonth() &&
      currentYear === today.getFullYear()
    );
  };

  const isSelected = (day: number) => {
    if (!selectedDate) return false;
    return (
      day === selectedDate.getDate() &&
      currentMonth === selectedDate.getMonth() &&
      currentYear === selectedDate.getFullYear()
    );
  };

  return (
    <div className="space-y-6">
      {/* Calendar Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" />
              <CardTitle>Budget Calendar {currentYear}</CardTitle>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={goToToday}>
                Today
              </Button>
              <Button variant="ghost" size="icon" onClick={goToPreviousMonth}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="font-semibold min-w-[140px] text-center">
                {monthNames[currentMonth]} {currentYear}
              </span>
              <Button variant="ghost" size="icon" onClick={goToNextMonth}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <CardDescription>
            Important fiscal dates, tax deadlines, and government announcements
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Day Headers */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {dayNames.map((day) => (
              <div
                key={day}
                className="text-center text-sm font-medium text-muted-foreground py-2"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-1">
            {/* Empty cells for days before month starts */}
            {Array.from({ length: firstDayOfMonth }).map((_, i) => (
              <div key={`empty-${i}`} className="h-24 bg-muted/30 rounded-lg" />
            ))}

            {/* Days of the month */}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const date = new Date(currentYear, currentMonth, day);
              const events = getEventsForDate(date);
              const hasHighImportance = events.some((e) => e.importance === "high");

              return (
                <div
                  key={day}
                  className={cn(
                    "h-24 p-1 rounded-lg border cursor-pointer transition-all hover:bg-muted/50",
                    isToday(day) && "border-primary bg-primary/5",
                    isSelected(day) && "ring-2 ring-primary",
                    events.length > 0 && "bg-muted/30"
                  )}
                  onClick={() => setSelectedDate(date)}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        "text-sm font-medium",
                        isToday(day) && "text-primary font-bold"
                      )}
                    >
                      {day}
                    </span>
                    {hasHighImportance && (
                      <AlertCircle className="h-3 w-3 text-destructive" />
                    )}
                  </div>
                  <div className="mt-1 space-y-0.5 overflow-hidden">
                    {events.slice(0, 2).map((event) => (
                      <div
                        key={event.id}
                        className={cn(
                          "text-[10px] px-1 py-0.5 rounded truncate",
                          getEventTypeColor(event.type)
                        )}
                        title={event.title}
                      >
                        {event.title}
                      </div>
                    ))}
                    {events.length > 2 && (
                      <div className="text-[10px] text-muted-foreground">
                        +{events.length - 2} more
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Selected Date Events */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Clock className="h-4 w-4" />
              {selectedDate ? formatDate(selectedDate) : "Today's Events"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {selectedEvents.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                No events on this date
              </p>
            ) : (
              <div className="space-y-3">
                {selectedEvents.map((event) => (
                  <div
                    key={event.id}
                    className="p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          {getEventTypeBadge(event.type)}
                          {event.importance === "high" && (
                            <Badge variant="outline" className="text-destructive border-destructive">
                              Important
                            </Badge>
                          )}
                        </div>
                        <h4 className="font-semibold">{event.title}</h4>
                        <p className="text-sm text-muted-foreground">
                          {event.description}
                        </p>
                      </div>
                    </div>
                    {event.link && (
                      <Button
                        variant="link"
                        size="sm"
                        className="p-0 h-auto mt-2"
                        onClick={() => window.open(event.link, "_blank")}
                      >
                        Learn More →
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Upcoming Events */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Bell className="h-4 w-4" />
              Upcoming Events
            </CardTitle>
            <CardDescription>Next 10 important dates</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {upcomingEvents.map((event) => (
                <div
                  key={`${event.id}-${event.date.toISOString()}`}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
                  onClick={() => {
                    setCurrentDate(event.date);
                    setSelectedDate(event.date);
                  }}
                >
                  <div className="text-center min-w-[50px]">
                    <div className="text-lg font-bold text-primary">
                      {event.date.getDate()}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {monthNames[event.date.getMonth()].slice(0, 3)}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium truncate">{event.title}</span>
                      {event.importance === "high" && (
                        <AlertCircle className="h-3 w-3 text-destructive flex-shrink-0" />
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {event.description.slice(0, 50)}...
                    </div>
                  </div>
                  {getEventTypeBadge(event.type)}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Legend */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex flex-wrap items-center gap-4 justify-center">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-primary" />
              <span className="text-sm">Budget</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-chart-2" />
              <span className="text-sm">GST</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-chart-3" />
              <span className="text-sm">Tax</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-chart-4" />
              <span className="text-sm">Policy</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-destructive" />
              <span className="text-sm">Deadline</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-chart-5" />
              <span className="text-sm">Announcement</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default BudgetCalendar;
