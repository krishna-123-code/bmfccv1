import { useState, useMemo } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { 
  Calculator, 
  IndianRupee, 
  TrendingDown, 
  CheckCircle2, 
  AlertCircle,
  Info,
  FileText,
  PiggyBank,
  Building2,
  Heart,
  GraduationCap,
  Home,
  RefreshCw
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// Tax slabs for FY 2024-25 (New Regime - Default)
const NEW_REGIME_SLABS = [
  { min: 0, max: 300000, rate: 0 },
  { min: 300000, max: 700000, rate: 5 },
  { min: 700000, max: 1000000, rate: 10 },
  { min: 1000000, max: 1200000, rate: 15 },
  { min: 1200000, max: 1500000, rate: 20 },
  { min: 1500000, max: Infinity, rate: 30 },
];

// Tax slabs for FY 2024-25 (Old Regime)
const OLD_REGIME_SLABS = [
  { min: 0, max: 250000, rate: 0 },
  { min: 250000, max: 500000, rate: 5 },
  { min: 500000, max: 1000000, rate: 20 },
  { min: 1000000, max: Infinity, rate: 30 },
];

// Standard deduction under new regime
const NEW_REGIME_STANDARD_DEDUCTION = 75000;
const OLD_REGIME_STANDARD_DEDUCTION = 50000;

// Rebate under section 87A
const NEW_REGIME_REBATE_LIMIT = 700000;
const OLD_REGIME_REBATE_LIMIT = 500000;

interface Deductions {
  section80C: number;
  section80D: number;
  section80E: number;
  section80G: number;
  section24b: number;
  hra: number;
  lta: number;
  nps80CCD: number;
  otherDeductions: number;
}

interface TaxBreakdown {
  grossIncome: number;
  standardDeduction: number;
  totalDeductions: number;
  taxableIncome: number;
  taxBeforeRebate: number;
  rebate: number;
  taxAfterRebate: number;
  cess: number;
  totalTax: number;
  effectiveRate: number;
  slabBreakdown: { slab: string; tax: number }[];
}

const TaxCalculator = () => {
  const [grossIncome, setGrossIncome] = useState<number>(0);
  const [ageGroup, setAgeGroup] = useState<"below60" | "60to80" | "above80">("below60");
  const [deductions, setDeductions] = useState<Deductions>({
    section80C: 0,
    section80D: 0,
    section80E: 0,
    section80G: 0,
    section24b: 0,
    hra: 0,
    lta: 0,
    nps80CCD: 0,
    otherDeductions: 0,
  });

  const calculateTax = (
    income: number,
    isNewRegime: boolean,
    deductionsObj: Deductions
  ): TaxBreakdown => {
    const slabs = isNewRegime ? NEW_REGIME_SLABS : OLD_REGIME_SLABS;
    const standardDeduction = isNewRegime
      ? NEW_REGIME_STANDARD_DEDUCTION
      : OLD_REGIME_STANDARD_DEDUCTION;
    const rebateLimit = isNewRegime ? NEW_REGIME_REBATE_LIMIT : OLD_REGIME_REBATE_LIMIT;

    // Calculate total deductions (only for old regime)
    let totalDeductions = 0;
    if (!isNewRegime) {
      totalDeductions =
        Math.min(deductionsObj.section80C, 150000) +
        Math.min(deductionsObj.section80D, ageGroup === "below60" ? 25000 : 50000) +
        deductionsObj.section80E +
        deductionsObj.section80G +
        Math.min(deductionsObj.section24b, 200000) +
        deductionsObj.hra +
        deductionsObj.lta +
        Math.min(deductionsObj.nps80CCD, 50000) +
        deductionsObj.otherDeductions;
    }

    // Calculate taxable income
    const taxableIncome = Math.max(
      0,
      income - standardDeduction - totalDeductions
    );

    // Calculate tax based on slabs
    let taxBeforeRebate = 0;
    let remainingIncome = taxableIncome;
    const slabBreakdown: { slab: string; tax: number }[] = [];

    for (const slab of slabs) {
      if (remainingIncome <= 0) break;

      const taxableInSlab = Math.min(
        remainingIncome,
        slab.max === Infinity ? remainingIncome : slab.max - slab.min
      );

      const taxInSlab = (taxableInSlab * slab.rate) / 100;
      taxBeforeRebate += taxInSlab;

      if (taxInSlab > 0) {
        slabBreakdown.push({
          slab: `₹${slab.min.toLocaleString("en-IN")} - ${
            slab.max === Infinity
              ? "Above"
              : `₹${slab.max.toLocaleString("en-IN")}`
          } @ ${slab.rate}%`,
          tax: taxInSlab,
        });
      }

      remainingIncome -= taxableInSlab;
    }

    // Apply rebate under section 87A
    let rebate = 0;
    if (taxableIncome <= rebateLimit) {
      rebate = Math.min(taxBeforeRebate, isNewRegime ? 25000 : 12500);
    }

    const taxAfterRebate = Math.max(0, taxBeforeRebate - rebate);

    // Health and Education Cess (4%)
    const cess = taxAfterRebate * 0.04;

    const totalTax = taxAfterRebate + cess;
    const effectiveRate = income > 0 ? (totalTax / income) * 100 : 0;

    return {
      grossIncome: income,
      standardDeduction,
      totalDeductions,
      taxableIncome,
      taxBeforeRebate,
      rebate,
      taxAfterRebate,
      cess,
      totalTax,
      effectiveRate,
      slabBreakdown,
    };
  };

  const newRegimeTax = useMemo(
    () => calculateTax(grossIncome, true, deductions),
    [grossIncome, deductions, ageGroup]
  );

  const oldRegimeTax = useMemo(
    () => calculateTax(grossIncome, false, deductions),
    [grossIncome, deductions, ageGroup]
  );

  const savings = newRegimeTax.totalTax - oldRegimeTax.totalTax;
  const recommendedRegime = savings > 0 ? "old" : "new";

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const handleReset = () => {
    setGrossIncome(0);
    setAgeGroup("below60");
    setDeductions({
      section80C: 0,
      section80D: 0,
      section80E: 0,
      section80G: 0,
      section24b: 0,
      hra: 0,
      lta: 0,
      nps80CCD: 0,
      otherDeductions: 0,
    });
    toast.success("Calculator reset successfully");
  };

  const TaxBreakdownCard = ({
    breakdown,
    regime,
    isRecommended,
  }: {
    breakdown: TaxBreakdown;
    regime: "new" | "old";
    isRecommended: boolean;
  }) => (
    <Card className={cn(isRecommended && "border-primary ring-2 ring-primary/20")}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            {regime === "new" ? "New Tax Regime" : "Old Tax Regime"}
            {isRecommended && (
              <Badge className="gap-1">
                <CheckCircle2 className="h-3 w-3" />
                Recommended
              </Badge>
            )}
          </CardTitle>
          <Badge variant="outline" className="text-lg font-bold">
            {formatCurrency(breakdown.totalTax)}
          </Badge>
        </div>
        <CardDescription>
          {regime === "new"
            ? "Default regime with standard deduction of ₹75,000"
            : "Traditional regime with multiple deductions"}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Gross Income</span>
            <span>{formatCurrency(breakdown.grossIncome)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Standard Deduction</span>
            <span className="text-chart-1">
              - {formatCurrency(breakdown.standardDeduction)}
            </span>
          </div>
          {regime === "old" && breakdown.totalDeductions > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Chapter VI-A Deductions</span>
              <span className="text-chart-1">
                - {formatCurrency(breakdown.totalDeductions)}
              </span>
            </div>
          )}
          <Separator />
          <div className="flex justify-between font-medium">
            <span>Taxable Income</span>
            <span>{formatCurrency(breakdown.taxableIncome)}</span>
          </div>
        </div>

        {breakdown.slabBreakdown.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium">Tax Slab Breakdown</p>
            {breakdown.slabBreakdown.map((item, index) => (
              <div key={index} className="flex justify-between text-sm">
                <span className="text-muted-foreground">{item.slab}</span>
                <span>{formatCurrency(item.tax)}</span>
              </div>
            ))}
          </div>
        )}

        <div className="space-y-2 pt-2 border-t">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Tax Before Rebate</span>
            <span>{formatCurrency(breakdown.taxBeforeRebate)}</span>
          </div>
          {breakdown.rebate > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Rebate u/s 87A</span>
              <span className="text-chart-1">
                - {formatCurrency(breakdown.rebate)}
              </span>
            </div>
          )}
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Health & Education Cess (4%)</span>
            <span>{formatCurrency(breakdown.cess)}</span>
          </div>
          <Separator />
          <div className="flex justify-between font-bold text-lg">
            <span>Total Tax Payable</span>
            <span className="text-primary">{formatCurrency(breakdown.totalTax)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Effective Tax Rate</span>
            <span>{breakdown.effectiveRate.toFixed(2)}%</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <DashboardLayout role="citizen">
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-background rounded-lg p-8 border">
          <div className="flex items-center gap-3 mb-2">
            <Calculator className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold">Income Tax Calculator</h1>
          </div>
          <p className="text-muted-foreground">
            Calculate your income tax liability for FY 2024-25 (AY 2025-26) based on Union Budget 2024
          </p>
          <div className="flex items-center gap-2 mt-4">
            <Badge variant="outline">Updated for Budget 2024-25</Badge>
            <Badge variant="outline">New Regime Default</Badge>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Input Section */}
          <div className="lg:col-span-1 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <IndianRupee className="h-5 w-5" />
                  Income Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="grossIncome">Annual Gross Income (₹)</Label>
                  <Input
                    id="grossIncome"
                    type="number"
                    placeholder="Enter your annual income"
                    value={grossIncome || ""}
                    onChange={(e) => setGrossIncome(Number(e.target.value) || 0)}
                    className="text-lg"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="ageGroup">Age Group</Label>
                  <Select value={ageGroup} onValueChange={(v: any) => setAgeGroup(v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="below60">Below 60 years</SelectItem>
                      <SelectItem value="60to80">60 to 80 years (Senior)</SelectItem>
                      <SelectItem value="above80">Above 80 years (Super Senior)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button onClick={handleReset} variant="outline" className="w-full gap-2">
                  <RefreshCw className="h-4 w-4" />
                  Reset Calculator
                </Button>
              </CardContent>
            </Card>

            {/* Deductions (Old Regime) */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PiggyBank className="h-5 w-5" />
                  Deductions (Old Regime)
                </CardTitle>
                <CardDescription>
                  These deductions apply only to Old Tax Regime
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="80c">
                    <AccordionTrigger className="text-sm">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4" />
                        Section 80C (Max ₹1.5L)
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="space-y-3">
                      <p className="text-xs text-muted-foreground">
                        PPF, ELSS, LIC, NSC, Tax Saver FD, etc.
                      </p>
                      <Input
                        type="number"
                        placeholder="Enter amount"
                        value={deductions.section80C || ""}
                        onChange={(e) =>
                          setDeductions({
                            ...deductions,
                            section80C: Number(e.target.value) || 0,
                          })
                        }
                      />
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="80d">
                    <AccordionTrigger className="text-sm">
                      <div className="flex items-center gap-2">
                        <Heart className="h-4 w-4" />
                        Section 80D (Health Insurance)
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="space-y-3">
                      <p className="text-xs text-muted-foreground">
                        Max ₹25K (self) + ₹25K (parents) or ₹50K for seniors
                      </p>
                      <Input
                        type="number"
                        placeholder="Enter amount"
                        value={deductions.section80D || ""}
                        onChange={(e) =>
                          setDeductions({
                            ...deductions,
                            section80D: Number(e.target.value) || 0,
                          })
                        }
                      />
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="80e">
                    <AccordionTrigger className="text-sm">
                      <div className="flex items-center gap-2">
                        <GraduationCap className="h-4 w-4" />
                        Section 80E (Education Loan)
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="space-y-3">
                      <p className="text-xs text-muted-foreground">
                        Interest on education loan (no limit)
                      </p>
                      <Input
                        type="number"
                        placeholder="Enter interest amount"
                        value={deductions.section80E || ""}
                        onChange={(e) =>
                          setDeductions({
                            ...deductions,
                            section80E: Number(e.target.value) || 0,
                          })
                        }
                      />
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="24b">
                    <AccordionTrigger className="text-sm">
                      <div className="flex items-center gap-2">
                        <Home className="h-4 w-4" />
                        Section 24(b) (Home Loan Interest)
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="space-y-3">
                      <p className="text-xs text-muted-foreground">
                        Interest on home loan (Max ₹2L for self-occupied)
                      </p>
                      <Input
                        type="number"
                        placeholder="Enter interest amount"
                        value={deductions.section24b || ""}
                        onChange={(e) =>
                          setDeductions({
                            ...deductions,
                            section24b: Number(e.target.value) || 0,
                          })
                        }
                      />
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="hra">
                    <AccordionTrigger className="text-sm">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4" />
                        HRA Exemption
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="space-y-3">
                      <p className="text-xs text-muted-foreground">
                        House Rent Allowance exemption
                      </p>
                      <Input
                        type="number"
                        placeholder="Enter HRA exemption"
                        value={deductions.hra || ""}
                        onChange={(e) =>
                          setDeductions({
                            ...deductions,
                            hra: Number(e.target.value) || 0,
                          })
                        }
                      />
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="nps">
                    <AccordionTrigger className="text-sm">
                      <div className="flex items-center gap-2">
                        <PiggyBank className="h-4 w-4" />
                        Section 80CCD(1B) (NPS)
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="space-y-3">
                      <p className="text-xs text-muted-foreground">
                        Additional NPS contribution (Max ₹50K)
                      </p>
                      <Input
                        type="number"
                        placeholder="Enter NPS amount"
                        value={deductions.nps80CCD || ""}
                        onChange={(e) =>
                          setDeductions({
                            ...deductions,
                            nps80CCD: Number(e.target.value) || 0,
                          })
                        }
                      />
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </CardContent>
            </Card>
          </div>

          {/* Results Section */}
          <div className="lg:col-span-2 space-y-6">
            {/* Summary Card */}
            {grossIncome > 0 && (
              <Card className={cn(
                "border-2",
                recommendedRegime === "new" ? "border-chart-1 bg-chart-1/5" : "border-chart-2 bg-chart-2/5"
              )}>
                <CardContent className="pt-6">
                  <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      {Math.abs(savings) > 0 ? (
                        <TrendingDown className="h-8 w-8 text-chart-1" />
                      ) : (
                        <CheckCircle2 className="h-8 w-8 text-chart-1" />
                      )}
                      <div>
                        <p className="text-sm text-muted-foreground">
                          {recommendedRegime === "new" ? "New Regime" : "Old Regime"} saves you
                        </p>
                        <p className="text-2xl font-bold">
                          {formatCurrency(Math.abs(savings))}
                        </p>
                      </div>
                    </div>
                    <div className="text-center md:text-right">
                      <p className="text-sm text-muted-foreground">Recommended Regime</p>
                      <Badge className="text-lg px-4 py-1">
                        {recommendedRegime === "new" ? "New Tax Regime" : "Old Tax Regime"}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Tax Comparison */}
            <Tabs defaultValue="comparison" className="space-y-4">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="comparison">Comparison</TabsTrigger>
                <TabsTrigger value="new">New Regime</TabsTrigger>
                <TabsTrigger value="old">Old Regime</TabsTrigger>
              </TabsList>

              <TabsContent value="comparison" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <TaxBreakdownCard
                    breakdown={newRegimeTax}
                    regime="new"
                    isRecommended={recommendedRegime === "new"}
                  />
                  <TaxBreakdownCard
                    breakdown={oldRegimeTax}
                    regime="old"
                    isRecommended={recommendedRegime === "old"}
                  />
                </div>
              </TabsContent>

              <TabsContent value="new">
                <TaxBreakdownCard
                  breakdown={newRegimeTax}
                  regime="new"
                  isRecommended={recommendedRegime === "new"}
                />
              </TabsContent>

              <TabsContent value="old">
                <TaxBreakdownCard
                  breakdown={oldRegimeTax}
                  regime="old"
                  isRecommended={recommendedRegime === "old"}
                />
              </TabsContent>
            </Tabs>

            {/* Tax Slabs Reference */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Info className="h-5 w-5" />
                  Tax Slab Reference (FY 2024-25)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-semibold mb-3 flex items-center gap-2">
                      <Badge>New Regime</Badge>
                      (Default)
                    </h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between p-2 bg-muted/50 rounded">
                        <span>Up to ₹3,00,000</span>
                        <span className="font-medium">Nil</span>
                      </div>
                      <div className="flex justify-between p-2 bg-muted/50 rounded">
                        <span>₹3,00,001 - ₹7,00,000</span>
                        <span className="font-medium">5%</span>
                      </div>
                      <div className="flex justify-between p-2 bg-muted/50 rounded">
                        <span>₹7,00,001 - ₹10,00,000</span>
                        <span className="font-medium">10%</span>
                      </div>
                      <div className="flex justify-between p-2 bg-muted/50 rounded">
                        <span>₹10,00,001 - ₹12,00,000</span>
                        <span className="font-medium">15%</span>
                      </div>
                      <div className="flex justify-between p-2 bg-muted/50 rounded">
                        <span>₹12,00,001 - ₹15,00,000</span>
                        <span className="font-medium">20%</span>
                      </div>
                      <div className="flex justify-between p-2 bg-muted/50 rounded">
                        <span>Above ₹15,00,000</span>
                        <span className="font-medium">30%</span>
                      </div>
                    </div>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-3 flex items-center gap-2">
                      <Badge variant="secondary">Old Regime</Badge>
                    </h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between p-2 bg-muted/50 rounded">
                        <span>Up to ₹2,50,000</span>
                        <span className="font-medium">Nil</span>
                      </div>
                      <div className="flex justify-between p-2 bg-muted/50 rounded">
                        <span>₹2,50,001 - ₹5,00,000</span>
                        <span className="font-medium">5%</span>
                      </div>
                      <div className="flex justify-between p-2 bg-muted/50 rounded">
                        <span>₹5,00,001 - ₹10,00,000</span>
                        <span className="font-medium">20%</span>
                      </div>
                      <div className="flex justify-between p-2 bg-muted/50 rounded">
                        <span>Above ₹10,00,000</span>
                        <span className="font-medium">30%</span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Disclaimer */}
            <Card className="bg-muted/30">
              <CardContent className="pt-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                  <div className="text-sm text-muted-foreground">
                    <p className="font-medium mb-1">Disclaimer</p>
                    <p>
                      This calculator provides an estimate based on FY 2024-25 tax slabs. 
                      Actual tax liability may vary based on specific circumstances, surcharges, 
                      and other factors. Please consult a qualified tax professional for accurate 
                      tax planning. For official information, visit{" "}
                      <a
                        href="https://www.incometax.gov.in/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary underline"
                      >
                        incometax.gov.in
                      </a>
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default TaxCalculator;
