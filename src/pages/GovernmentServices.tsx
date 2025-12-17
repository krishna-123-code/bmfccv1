import { ExternalLink, Building2, FileText, Lock, Briefcase, Smartphone } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const servicePortals = [
  {
    name: "Open Data Portal",
    description: "Access government data and statistics for transparency and research purposes",
    url: "https://www.data.gov.in/",
    icon: FileText,
    color: "text-blue-500"
  },
  {
    name: "RTI Portal",
    description: "File Right to Information requests and track application status online",
    url: "https://rtionline.gov.in/",
    icon: Lock,
    color: "text-green-500"
  },
  {
    name: "MyGov",
    description: "Participate in governance, share ideas, and engage with government initiatives",
    url: "https://www.mygov.in/",
    icon: Building2,
    color: "text-orange-500"
  },
  {
    name: "DigiLocker",
    description: "Store and access your official documents digitally in a secure cloud locker",
    url: "https://www.digilocker.gov.in/",
    icon: Briefcase,
    color: "text-purple-500"
  },
  {
    name: "UMANG",
    description: "Access multiple government services through a unified mobile app platform",
    url: "https://web.umang.gov.in/",
    icon: Smartphone,
    color: "text-indigo-500"
  },
];

const GovernmentServices = () => {
  return (
    <DashboardLayout role="citizen">
      <div className="space-y-8">
        <div>
          <h1 className="text-4xl font-bold text-foreground mb-2">Government Services</h1>
          <p className="text-muted-foreground">
            Quick access to essential government portals and services
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {servicePortals.map((portal) => (
            <Card 
              key={portal.name} 
              className="hover:shadow-lg transition-all duration-300 hover:scale-105 border-2 hover:border-primary/50"
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className={`p-3 rounded-lg bg-muted ${portal.color}`}>
                    <portal.icon size={24} />
                  </div>
                </div>
                <CardTitle className="mt-4">{portal.name}</CardTitle>
                <CardDescription className="min-h-[48px]">
                  {portal.description}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button 
                  className="w-full gap-2" 
                  onClick={() => window.open(portal.url, '_blank', 'noopener,noreferrer')}
                >
                  Visit Portal
                  <ExternalLink size={16} />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="border-primary/20 bg-muted/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="text-primary" size={20} />
              About Government Services
            </CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-2">
            <p>
              These portals provide direct access to various government services and information. 
              Each portal is maintained by respective government departments and offers secure, 
              authenticated services to citizens.
            </p>
            <p className="text-sm">
              <strong>Note:</strong> You will be redirected to external government websites. 
              Please ensure you're accessing official government domains only.
            </p>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default GovernmentServices;
