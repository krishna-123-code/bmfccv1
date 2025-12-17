import { Card } from "@/components/ui/card";
import {
  UserPlus,
  FileText,
  AlertCircle,
  CheckCircle,
  MessageCircle,
  BarChart,
} from "lucide-react";

const WorkflowSection = () => {
  const steps = [
    { icon: UserPlus, title: "Registration", description: "Users register on the platform" },
    { icon: FileText, title: "Budget Posting", description: "Authorities post budgets" },
    { icon: AlertCircle, title: "Complaint Submission", description: "Citizens report issues" },
    { icon: CheckCircle, title: "Authority Action", description: "Officials respond and act" },
    { icon: MessageCircle, title: "Feedback", description: "Continuous communication" },
    { icon: BarChart, title: "NGO Reports", description: "Independent monitoring" },
  ];

  return (
    <section id="workflow" className="py-20 bg-muted">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-bold mb-4 text-foreground">
            How It Works
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            A transparent workflow from registration to resolution
          </p>
        </div>

        <div className="relative">
          {/* Desktop Grid Layout */}
          <div className="hidden lg:grid lg:grid-cols-6 gap-4">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <Card key={index} className="p-6 text-center hover:shadow-lg transition-all duration-300 hover:-translate-y-1 bg-card">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
                    <Icon className="w-8 h-8 text-primary" />
                  </div>
                  <h3 className="text-lg font-bold mb-2 text-card-foreground">
                    {step.title}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {step.description}
                  </p>
                </Card>
              );
            })}
          </div>

          {/* Tablet 3-column Grid */}
          <div className="hidden md:grid md:grid-cols-3 lg:hidden gap-6">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <Card key={index} className="p-6 text-center hover:shadow-lg transition-all duration-300 bg-card">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
                    <Icon className="w-8 h-8 text-primary" />
                  </div>
                  <h3 className="text-lg font-bold mb-2 text-card-foreground">
                    {step.title}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {step.description}
                  </p>
                </Card>
              );
            })}
          </div>

          {/* Mobile 2-column Grid */}
          <div className="grid grid-cols-2 md:hidden gap-4">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <Card key={index} className="p-4 text-center hover:shadow-lg transition-all duration-300 bg-card">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mb-3">
                    <Icon className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="text-base font-bold mb-2 text-card-foreground">
                    {step.title}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {step.description}
                  </p>
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default WorkflowSection;
