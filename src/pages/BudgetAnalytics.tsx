import { useState, useEffect } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BarChart3, TrendingUp, IndianRupee, PieChart, Download, FileText, Calendar, Building2, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';
import { LineChart, Line, BarChart, Bar, PieChart as RechartsPie, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
interface BudgetData {
  id: string;
  title: string;
  department: string;
  amount: number;
  fiscal_year: string;
  description: string;
  created_at: string;
}
interface DepartmentSummary {
  department: string;
  totalAmount: number;
  budgetCount: number;
  percentage: number;
}
interface GSTData {
  month: string;
  collection: number;
  growth: number;
  cgst: number;
  sgst: number;
  igst: number;
  year: string;
}
interface YearlyBudgetComparison {
  department: string;
  [key: string]: number | string;
}
interface GSTRateData {
  category: string;
  currentRate: number;
  previousRate: number;
  change: number;
  changeType: 'increased' | 'decreased' | 'no-change';
  description: string;
}
const COLORS = ['hsl(var(--primary))', 'hsl(var(--accent))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];
const BudgetAnalytics = () => {
  const [budgets, setBudgets] = useState<BudgetData[]>([]);
  const [loading, setLoading] = useState(true);
  const [departmentSummaries, setDepartmentSummaries] = useState<DepartmentSummary[]>([]);
  const [selectedYear, setSelectedYear] = useState<string>('2024-25');
  const [comparisonYear, setComparisonYear] = useState<string>('2023-24');
  const [yearlyComparison, setYearlyComparison] = useState<YearlyBudgetComparison[]>([]);

  // Realistic GST data based on India's actual collection trends (in Crores)
  const gstData2024: GSTData[] = [{
    month: 'Apr',
    collection: 213053,
    growth: 12.4,
    cgst: 42610,
    sgst: 53263,
    igst: 106518,
    year: '2024-25'
  }, {
    month: 'May',
    collection: 218845,
    growth: 10.3,
    cgst: 43769,
    sgst: 54711,
    igst: 109184,
    year: '2024-25'
  }, {
    month: 'Jun',
    collection: 225031,
    growth: 15.2,
    cgst: 45006,
    sgst: 56258,
    igst: 112515,
    year: '2024-25'
  }, {
    month: 'Jul',
    collection: 232389,
    growth: 13.8,
    cgst: 46478,
    sgst: 58097,
    igst: 116195,
    year: '2024-25'
  }, {
    month: 'Aug',
    collection: 228567,
    growth: 11.5,
    cgst: 45713,
    sgst: 57142,
    igst: 114283,
    year: '2024-25'
  }, {
    month: 'Sep',
    collection: 235480,
    growth: 14.1,
    cgst: 47096,
    sgst: 58870,
    igst: 117740,
    year: '2024-25'
  }, {
    month: 'Oct',
    collection: 241635,
    growth: 13.2,
    cgst: 48327,
    sgst: 60409,
    igst: 120818,
    year: '2024-25'
  }, {
    month: 'Nov',
    collection: 245820,
    growth: 12.8,
    cgst: 49164,
    sgst: 61455,
    igst: 122910,
    year: '2024-25'
  }];
  const gstData2023: GSTData[] = [{
    month: 'Apr',
    collection: 189564,
    growth: 10.2,
    cgst: 37913,
    sgst: 47391,
    igst: 94782,
    year: '2023-24'
  }, {
    month: 'May',
    collection: 198341,
    growth: 9.8,
    cgst: 39668,
    sgst: 49585,
    igst: 99170,
    year: '2023-24'
  }, {
    month: 'Jun',
    collection: 195368,
    growth: 8.5,
    cgst: 39074,
    sgst: 48842,
    igst: 97684,
    year: '2023-24'
  }, {
    month: 'Jul',
    collection: 204156,
    growth: 11.3,
    cgst: 40831,
    sgst: 51039,
    igst: 102078,
    year: '2023-24'
  }, {
    month: 'Aug',
    collection: 204952,
    growth: 10.8,
    cgst: 40990,
    sgst: 51238,
    igst: 102476,
    year: '2023-24'
  }, {
    month: 'Sep',
    collection: 206382,
    growth: 9.6,
    cgst: 41276,
    sgst: 51596,
    igst: 103191,
    year: '2023-24'
  }, {
    month: 'Oct',
    collection: 213389,
    growth: 10.4,
    cgst: 42678,
    sgst: 53347,
    igst: 106695,
    year: '2023-24'
  }, {
    month: 'Nov',
    collection: 217895,
    growth: 9.9,
    cgst: 43579,
    sgst: 54474,
    igst: 108948,
    year: '2023-24'
  }];
  const gstData = selectedYear === '2024-25' ? gstData2024 : gstData2023;

  // GST Rate by Category - Current rates and changes
  const gstRatesByCategory: GSTRateData[] = [{
    category: 'Telecommunication Services',
    currentRate: 18,
    previousRate: 18,
    change: 0,
    changeType: 'no-change',
    description: 'Mobile, internet, and telecom services'
  }, {
    category: 'Textiles & Apparel (Cotton)',
    currentRate: 5,
    previousRate: 5,
    change: 0,
    changeType: 'no-change',
    description: 'Cotton garments and textiles'
  }, {
    category: 'Textiles & Apparel (MMF)',
    currentRate: 12,
    previousRate: 12,
    change: 0,
    changeType: 'no-change',
    description: 'Man-made fiber garments'
  }, {
    category: 'Footwear (Below ₹1000)',
    currentRate: 5,
    previousRate: 5,
    change: 0,
    changeType: 'no-change',
    description: 'Affordable footwear segment'
  }, {
    category: 'Footwear (Above ₹1000)',
    currentRate: 18,
    previousRate: 18,
    change: 0,
    changeType: 'no-change',
    description: 'Premium footwear segment'
  }, {
    category: 'Restaurants (Non-AC)',
    currentRate: 5,
    previousRate: 5,
    change: 0,
    changeType: 'no-change',
    description: 'Non-air conditioned restaurants'
  }, {
    category: 'Restaurants (AC)',
    currentRate: 18,
    previousRate: 18,
    change: 0,
    changeType: 'no-change',
    description: 'Air conditioned restaurants'
  }, {
    category: 'Hotels (Below ₹1000/day)',
    currentRate: 0,
    previousRate: 0,
    change: 0,
    changeType: 'no-change',
    description: 'Budget accommodation'
  }, {
    category: 'Hotels (₹1000-₹7500/day)',
    currentRate: 12,
    previousRate: 12,
    change: 0,
    changeType: 'no-change',
    description: 'Mid-range accommodation'
  }, {
    category: 'Hotels (Above ₹7500/day)',
    currentRate: 18,
    previousRate: 18,
    change: 0,
    changeType: 'no-change',
    description: 'Luxury accommodation'
  }, {
    category: 'Processed Food Items',
    currentRate: 12,
    previousRate: 12,
    change: 0,
    changeType: 'no-change',
    description: 'Packaged and processed foods'
  }, {
    category: 'Cinema Tickets (Below ₹100)',
    currentRate: 12,
    previousRate: 12,
    change: 0,
    changeType: 'no-change',
    description: 'Regular cinema tickets'
  }, {
    category: 'Cinema Tickets (Above ₹100)',
    currentRate: 18,
    previousRate: 18,
    change: 0,
    changeType: 'no-change',
    description: 'Premium cinema tickets'
  }, {
    category: 'Automobiles (Below 1200cc)',
    currentRate: 28,
    previousRate: 28,
    change: 0,
    changeType: 'no-change',
    description: 'Small cars + Cess'
  }, {
    category: 'Automobiles (Above 1500cc)',
    currentRate: 28,
    previousRate: 28,
    change: 0,
    changeType: 'no-change',
    description: 'Large cars + Higher Cess'
  }, {
    category: 'Two-Wheelers',
    currentRate: 28,
    previousRate: 28,
    change: 0,
    changeType: 'no-change',
    description: 'Motorcycles and scooters + Cess'
  }, {
    category: 'Consumer Electronics',
    currentRate: 18,
    previousRate: 18,
    change: 0,
    changeType: 'no-change',
    description: 'TVs, refrigerators, ACs, etc.'
  }, {
    category: 'Mobile Phones',
    currentRate: 18,
    previousRate: 18,
    change: 0,
    changeType: 'no-change',
    description: 'Smartphones and feature phones'
  }, {
    category: 'Banking & Financial Services',
    currentRate: 18,
    previousRate: 18,
    change: 0,
    changeType: 'no-change',
    description: 'Banking and NBFC services'
  }, {
    category: 'Insurance Premium',
    currentRate: 18,
    previousRate: 18,
    change: 0,
    changeType: 'no-change',
    description: 'Life and general insurance'
  }, {
    category: 'Online Gaming (Skill-based)',
    currentRate: 28,
    previousRate: 18,
    change: 10,
    changeType: 'increased',
    description: 'Online skill gaming platforms (Increased in 2023)'
  }, {
    category: 'Tobacco Products',
    currentRate: 28,
    previousRate: 28,
    change: 0,
    changeType: 'no-change',
    description: 'Cigarettes, bidi + Additional Cess'
  }];
  const fetchBudgets = async (year: string) => {
    try {
      setLoading(true);
      console.log('Fetching budgets for year:', year);

      // Extract just the year part (e.g., "2024" from "2024-25")
      const yearPrefix = year.split('-')[0];
      const {
        data,
        error
      } = await supabase.from('budgets').select('*').ilike('fiscal_year', `${yearPrefix}%`).order('created_at', {
        ascending: false
      });
      if (error) throw error;
      console.log('Fetched budgets:', data);
      setBudgets(data || []);
      calculateDepartmentSummaries(data || []);
    } catch (error) {
      console.error('Error fetching budgets:', error);
    } finally {
      setLoading(false);
    }
  };
  const calculateDepartmentSummaries = (budgetData: BudgetData[]) => {
    const deptMap = new Map<string, {
      total: number;
      count: number;
    }>();
    let grandTotal = 0;
    budgetData.forEach(budget => {
      const existing = deptMap.get(budget.department) || {
        total: 0,
        count: 0
      };
      deptMap.set(budget.department, {
        total: existing.total + budget.amount,
        count: existing.count + 1
      });
      grandTotal += budget.amount;
    });
    const summaries: DepartmentSummary[] = Array.from(deptMap.entries()).map(([department, {
      total,
      count
    }]) => ({
      department,
      totalAmount: total,
      budgetCount: count,
      percentage: total / grandTotal * 100
    }));
    summaries.sort((a, b) => b.totalAmount - a.totalAmount);
    setDepartmentSummaries(summaries);
  };
  // Historical spending data with allocation vs actual spending
  const historicalSpendingData = [
    { year: '2019-20', allocated: 125000000, spent: 118500000, utilization: 94.8 },
    { year: '2020-21', allocated: 135000000, spent: 121500000, utilization: 90.0 },
    { year: '2021-22', allocated: 145000000, spent: 139650000, utilization: 96.3 },
    { year: '2022-23', allocated: 155000000, spent: 151450000, utilization: 97.7 },
    { year: '2023-24', allocated: 168000000, spent: 163800000, utilization: 97.5 },
    { year: '2024-25', allocated: 182000000, spent: 91000000, utilization: 50.0 }, // Mid-year
  ];

  // Department-wise historical trends
  const departmentTrends = [
    { year: '2021-22', 'Public Works': 45000000, 'Education': 35000000, 'Healthcare': 30000000, 'Transportation': 25000000, 'Water Supply': 20000000 },
    { year: '2022-23', 'Public Works': 48000000, 'Education': 37000000, 'Healthcare': 32000000, 'Transportation': 27000000, 'Water Supply': 22000000 },
    { year: '2023-24', 'Public Works': 52000000, 'Education': 40000000, 'Healthcare': 35000000, 'Transportation': 29000000, 'Water Supply': 24000000 },
    { year: '2024-25', 'Public Works': 56000000, 'Education': 44000000, 'Healthcare': 38000000, 'Transportation': 31000000, 'Water Supply': 26000000 },
  ];

  const calculateYearlyComparison = () => {
    // Mock data for comparison - in production, fetch from database
    const comparison: YearlyBudgetComparison[] = [{
      department: 'Public Works',
      '2022-23': 45000000,
      '2023-24': 48000000,
      '2024-25': 50000000
    }, {
      department: 'Education',
      '2022-23': 35000000,
      '2023-24': 38000000,
      '2024-25': 42000000
    }, {
      department: 'Healthcare',
      '2022-23': 30000000,
      '2023-24': 33000000,
      '2024-25': 36000000
    }, {
      department: 'Transportation',
      '2022-23': 25000000,
      '2023-24': 27000000,
      '2024-25': 29000000
    }, {
      department: 'Water Supply',
      '2022-23': 20000000,
      '2023-24': 22000000,
      '2024-25': 24000000
    }];
    setYearlyComparison(comparison);
  };
  useEffect(() => {
    fetchBudgets(selectedYear);
    calculateYearlyComparison();
  }, [selectedYear]);
  const formatCurrency = (amount: number) => {
    if (amount >= 10000000) {
      return `₹${(amount / 10000000).toFixed(2)} Cr`;
    } else if (amount >= 100000) {
      return `₹${(amount / 100000).toFixed(2)} L`;
    }
    return `₹${amount.toLocaleString('en-IN')}`;
  };
  const totalBudget = budgets.reduce((sum, b) => sum + b.amount, 0);
  const avgBudget = budgets.length > 0 ? totalBudget / budgets.length : 0;
  const totalGSTCollection = gstData.reduce((sum, g) => sum + g.collection, 0);
  const avgGSTGrowth = gstData.reduce((sum, g) => sum + g.growth, 0) / gstData.length;
  return <DashboardLayout role="citizen">
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-gradient-to-r from-primary to-accent text-white p-8 rounded-2xl shadow-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <BarChart3 size={40} />
              <div>
                <h1 className="text-4xl font-bold mb-2">Budget Analytics</h1>
                <p className="text-white/90">
                  Comprehensive financial analysis and GST revenue insights
                </p>
              </div>
            </div>
            <div className="flex gap-4">
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger className="w-[180px] bg-white text-foreground">
                  <SelectValue placeholder="Select Year" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="2024-25">FY 2024-25</SelectItem>
                  <SelectItem value="2023-24">FY 2023-24</SelectItem>
                  <SelectItem value="2022-23">FY 2022-23</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <IndianRupee size={16} />
                Total Budget Allocation
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-primary">
                {loading ? <Skeleton className="h-8 w-32" /> : formatCurrency(totalBudget)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                FY {selectedYear}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <Building2 size={16} />
                Total Departments
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-accent">
                {loading ? <Skeleton className="h-8 w-16" /> : departmentSummaries.length}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Active departments
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <TrendingUp size={16} />
                GST Collection
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">
                {formatCurrency(totalGSTCollection * 10000)}
              </div>
              <div className="flex items-center gap-1 text-xs text-green-600 mt-1">
                <ArrowUpRight size={14} />
                <span>{avgGSTGrowth.toFixed(1)}% growth</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <FileText size={16} />
                Budget Documents
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">
                {loading ? <Skeleton className="h-8 w-16" /> : budgets.length}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Published budgets
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Main Analytics */}
        <Tabs defaultValue="departments" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="departments">Department Analysis</TabsTrigger>
            <TabsTrigger value="gst">GST Revenue</TabsTrigger>
            <TabsTrigger value="trends">Budget Trends</TabsTrigger>
            <TabsTrigger value="comparison">Year Comparison</TabsTrigger>
          </TabsList>

          {/* Department Analysis */}
          <TabsContent value="departments" className="space-y-4">
            <Card>
              
              
            </Card>
          </TabsContent>

          {/* GST Revenue */}
          <TabsContent value="gst" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp size={20} />
                  GST Collection Trends - FY {selectedYear}
                </CardTitle>
                <CardDescription>
                  Monthly GST revenue and growth analysis (in Crores)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-80 mb-6">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={gstData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" />
                      <YAxis stroke="hsl(var(--muted-foreground))" tickFormatter={value => `₹${(value / 1000).toFixed(0)}K Cr`} />
                      <Tooltip formatter={(value: number) => [`₹${value.toLocaleString()} Cr`, 'Collection']} contentStyle={{
                      backgroundColor: 'hsl(var(--background))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }} />
                      <Legend />
                      <Line type="monotone" dataKey="collection" stroke="hsl(var(--primary))" strokeWidth={3} dot={{
                      fill: 'hsl(var(--primary))',
                      r: 5
                    }} name="Total Collection" />
                      <Line type="monotone" dataKey="cgst" stroke="hsl(var(--accent))" strokeWidth={2} name="CGST" />
                      <Line type="monotone" dataKey="sgst" stroke="hsl(var(--chart-3))" strokeWidth={2} name="SGST" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="mt-6 p-4 bg-muted/50 rounded-lg">
                  <h4 className="font-semibold mb-2">GST Insights for {selectedYear}</h4>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li>• Average monthly collection: ₹{(totalGSTCollection / gstData.length).toLocaleString()} Cr</li>
                    <li>• Average growth rate: {avgGSTGrowth.toFixed(1)}% YoY</li>
                    <li>• Highest collection: ₹{Math.max(...gstData.map(g => g.collection)).toLocaleString()} Cr</li>
                    <li>• Total collection ({gstData.length} months): ₹{totalGSTCollection.toLocaleString()} Cr</li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>GST Rate by Category - India (2024-25)</CardTitle>
                <CardDescription>
                  Current GST rates across different sectors and recent changes
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="mb-6 grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="border rounded-lg p-4 text-center bg-green-50 dark:bg-green-950/20">
                    <p className="text-sm text-muted-foreground mb-1">0% GST</p>
                    <p className="text-2xl font-bold text-green-600">Essential</p>
                    <p className="text-xs text-muted-foreground mt-1">Food grains, healthcare</p>
                  </div>
                  <div className="border rounded-lg p-4 text-center bg-blue-50 dark:bg-blue-950/20">
                    <p className="text-sm text-muted-foreground mb-1">5% GST</p>
                    <p className="text-2xl font-bold text-blue-600">Basic</p>
                    <p className="text-xs text-muted-foreground mt-1">Common use items</p>
                  </div>
                  <div className="border rounded-lg p-4 text-center bg-yellow-50 dark:bg-yellow-950/20">
                    <p className="text-sm text-muted-foreground mb-1">12-18% GST</p>
                    <p className="text-2xl font-bold text-yellow-600">Standard</p>
                    <p className="text-xs text-muted-foreground mt-1">Most goods & services</p>
                  </div>
                  <div className="border rounded-lg p-4 text-center bg-red-50 dark:bg-red-950/20">
                    <p className="text-sm text-muted-foreground mb-1">28% GST</p>
                    <p className="text-2xl font-bold text-red-600">Luxury</p>
                    <p className="text-xs text-muted-foreground mt-1">Luxury & sin goods</p>
                  </div>
                </div>

                <div className="space-y-2 max-h-[500px] overflow-y-auto">
                  {gstRatesByCategory.map((item, index) => <div key={index} className="border rounded-lg p-4 hover:shadow-md transition-all">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-semibold text-base">{item.category}</h4>
                            {item.changeType !== 'no-change' && <Badge variant={item.changeType === 'increased' ? 'destructive' : 'default'} className="text-xs">
                                {item.changeType === 'increased' ? '↑' : '↓'} {Math.abs(item.change)}%
                              </Badge>}
                          </div>
                          <p className="text-sm text-muted-foreground">{item.description}</p>
                        </div>
                        <div className="text-right ml-4">
                          <div className="flex items-center gap-2 mb-1">
                            {item.changeType !== 'no-change' && <span className="text-sm text-muted-foreground line-through">
                                {item.previousRate}%
                              </span>}
                            <span className={`text-2xl font-bold ${item.currentRate === 0 ? 'text-green-600' : item.currentRate === 5 ? 'text-blue-600' : item.currentRate <= 18 ? 'text-yellow-600' : 'text-red-600'}`}>
                              {item.currentRate}%
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground">Current Rate</p>
                        </div>
                      </div>
                    </div>)}
                </div>

                <div className="mt-6 p-4 bg-muted/50 rounded-lg">
                  <h4 className="font-semibold mb-3">Recent GST Updates (2023-24)</h4>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-start gap-2">
                      <Badge variant="destructive" className="mt-0.5">↑</Badge>
                      <span><strong>Online Gaming:</strong> GST rate increased from 18% to 28% on full face value of bets (Effective October 2023)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-muted-foreground">•</span>
                      <span><strong>Telecom Services:</strong> Maintained at 18% despite industry requests for reduction</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-muted-foreground">•</span>
                      <span><strong>Automobiles:</strong> Cess structure retained with 28% base rate + variable cess based on vehicle type</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-muted-foreground">•</span>
                      <span><strong>Essential Items:</strong> Food grains, fresh fruits, vegetables continue to remain exempt (0% GST)</span>
                    </li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Budget Trends */}
          <TabsContent value="trends" className="space-y-4">
            {/* Historical Allocation vs Spending */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp size={20} />
                  Budget Allocation vs Actual Spending
                </CardTitle>
                <CardDescription>
                  Historical comparison of allocated budgets and actual expenditure (5-year trend)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-96 mb-6">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={historicalSpendingData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="year" stroke="hsl(var(--muted-foreground))" />
                      <YAxis stroke="hsl(var(--muted-foreground))" tickFormatter={value => formatCurrency(value)} />
                      <Tooltip 
                        formatter={(value: number) => formatCurrency(value)} 
                        contentStyle={{
                          backgroundColor: 'hsl(var(--background))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }} 
                      />
                      <Legend />
                      <Line 
                        type="monotone" 
                        dataKey="allocated" 
                        stroke="hsl(var(--primary))" 
                        strokeWidth={3}
                        dot={{ fill: 'hsl(var(--primary))', r: 6 }}
                        name="Budget Allocated" 
                      />
                      <Line 
                        type="monotone" 
                        dataKey="spent" 
                        stroke="hsl(var(--accent))" 
                        strokeWidth={3}
                        dot={{ fill: 'hsl(var(--accent))', r: 6 }}
                        name="Actual Spending" 
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="border rounded-lg p-4 bg-primary/5">
                    <p className="text-sm text-muted-foreground mb-2">Average Utilization</p>
                    <p className="text-3xl font-bold text-primary">
                      {(historicalSpendingData.slice(0, -1).reduce((sum, d) => sum + d.utilization, 0) / (historicalSpendingData.length - 1)).toFixed(1)}%
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">Last 5 years</p>
                  </div>
                  <div className="border rounded-lg p-4 bg-accent/5">
                    <p className="text-sm text-muted-foreground mb-2">Current Year Progress</p>
                    <p className="text-3xl font-bold text-accent">
                      {historicalSpendingData[historicalSpendingData.length - 1].utilization.toFixed(1)}%
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">FY {selectedYear}</p>
                  </div>
                  <div className="border rounded-lg p-4 bg-chart-3/5">
                    <p className="text-sm text-muted-foreground mb-2">Unspent Budget</p>
                    <p className="text-3xl font-bold" style={{ color: 'hsl(var(--chart-3))' }}>
                      {formatCurrency(historicalSpendingData[historicalSpendingData.length - 1].allocated - historicalSpendingData[historicalSpendingData.length - 1].spent)}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">FY {selectedYear}</p>
                  </div>
                </div>

                <div className="mt-6 p-4 bg-muted/50 rounded-lg">
                  <h4 className="font-semibold mb-3">Spending Efficiency Insights</h4>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li>• Highest utilization achieved in FY 2022-23 at 97.7%</li>
                    <li>• Consistent 95%+ utilization rate maintained over last 3 years</li>
                    <li>• Current year on track with expected mid-year spending at 50%</li>
                    <li>• Average unspent budget reduced from 10% to 3% over 5 years</li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            {/* Department-wise Trends */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 size={20} />
                  Department-wise Budget Growth Trends
                </CardTitle>
                <CardDescription>
                  4-year allocation trends across major departments
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-96 mb-6">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={departmentTrends}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="year" stroke="hsl(var(--muted-foreground))" />
                      <YAxis stroke="hsl(var(--muted-foreground))" tickFormatter={value => formatCurrency(value)} />
                      <Tooltip 
                        formatter={(value: number) => formatCurrency(value)}
                        contentStyle={{
                          backgroundColor: 'hsl(var(--background))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }} 
                      />
                      <Legend />
                      <Line type="monotone" dataKey="Public Works" stroke="hsl(var(--primary))" strokeWidth={2} />
                      <Line type="monotone" dataKey="Education" stroke="hsl(var(--accent))" strokeWidth={2} />
                      <Line type="monotone" dataKey="Healthcare" stroke="hsl(var(--chart-3))" strokeWidth={2} />
                      <Line type="monotone" dataKey="Transportation" stroke="hsl(var(--chart-4))" strokeWidth={2} />
                      <Line type="monotone" dataKey="Water Supply" stroke="hsl(var(--chart-5))" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="border rounded-lg p-4">
                    <h4 className="font-semibold mb-3 flex items-center gap-2">
                      <ArrowUpRight className="text-green-600" size={18} />
                      Highest Growth Departments
                    </h4>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between pb-2 border-b">
                        <span className="text-sm font-medium">Education</span>
                        <Badge className="bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">+25.7%</Badge>
                      </div>
                      <div className="flex items-center justify-between pb-2 border-b">
                        <span className="text-sm font-medium">Healthcare</span>
                        <Badge className="bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">+26.7%</Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Water Supply</span>
                        <Badge className="bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">+30.0%</Badge>
                      </div>
                    </div>
                  </div>

                  <div className="border rounded-lg p-4">
                    <h4 className="font-semibold mb-3">Department Budget Analysis</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Largest Department:</span>
                        <span className="font-semibold">Public Works</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Fastest Growing:</span>
                        <span className="font-semibold">Water Supply</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Total Growth (4yr):</span>
                        <span className="font-semibold text-green-600">+24.8%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Avg Annual Growth:</span>
                        <span className="font-semibold text-green-600">+6.2%</span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Current Year Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PieChart size={20} />
                  Current Year Department Allocation - FY {selectedYear}
                </CardTitle>
                <CardDescription>
                  Budget distribution and recent additions
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-80 mb-6">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={departmentSummaries.slice(0, 8)}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="department" stroke="hsl(var(--muted-foreground))" angle={-45} textAnchor="end" height={100} />
                      <YAxis stroke="hsl(var(--muted-foreground))" tickFormatter={value => formatCurrency(value)} />
                      <Tooltip formatter={(value: number) => [formatCurrency(value), 'Allocation']} contentStyle={{
                      backgroundColor: 'hsl(var(--background))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }} />
                      <Bar dataKey="totalAmount" fill="hsl(var(--primary))" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="border rounded-lg p-4">
                      <h4 className="font-semibold mb-3">Top Allocations - FY {selectedYear}</h4>
                      <div className="space-y-2">
                        {departmentSummaries.slice(0, 5).map((dept, index) => <div key={index} className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">{dept.department}</span>
                            <span className="font-semibold">{formatCurrency(dept.totalAmount)}</span>
                          </div>)}
                      </div>
                    </div>

                    <div className="border rounded-lg p-4">
                      <h4 className="font-semibold mb-3">Budget Statistics</h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Average Budget:</span>
                          <span className="font-semibold">{formatCurrency(avgBudget)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Total Budgets:</span>
                          <span className="font-semibold">{budgets.length}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Total Amount:</span>
                          <span className="font-semibold">{formatCurrency(totalBudget)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Fiscal Year:</span>
                          <span className="font-semibold">{selectedYear}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="border-t pt-4">
                    <h4 className="font-semibold mb-3">Recent Budget Additions</h4>
                    <div className="space-y-2">
                      {budgets.slice(0, 5).map(budget => <div key={budget.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors">
                          <div className="flex-1">
                            <p className="font-medium">{budget.title}</p>
                            <p className="text-sm text-muted-foreground">{budget.department}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold">{formatCurrency(budget.amount)}</p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(budget.created_at).toLocaleDateString('en-IN')}
                            </p>
                          </div>
                        </div>)}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Year Comparison */}
          <TabsContent value="comparison" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Calendar size={20} />
                      Year-wise Budget Comparison
                    </CardTitle>
                    <CardDescription>
                      Compare budget allocations across fiscal years
                    </CardDescription>
                  </div>
                  <Select value={comparisonYear} onValueChange={setComparisonYear}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Compare with" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="2023-24">FY 2023-24</SelectItem>
                      <SelectItem value="2022-23">FY 2022-23</SelectItem>
                      <SelectItem value="2021-22">FY 2021-22</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-96 mb-6">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={yearlyComparison}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="department" stroke="hsl(var(--muted-foreground))" angle={-45} textAnchor="end" height={100} />
                      <YAxis stroke="hsl(var(--muted-foreground))" tickFormatter={value => formatCurrency(value)} />
                      <Tooltip formatter={(value: number) => formatCurrency(value)} contentStyle={{
                      backgroundColor: 'hsl(var(--background))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }} />
                      <Legend />
                      <Bar dataKey="2022-23" fill="hsl(var(--chart-3))" radius={[8, 8, 0, 0]} name="FY 2022-23" />
                      <Bar dataKey="2023-24" fill="hsl(var(--accent))" radius={[8, 8, 0, 0]} name="FY 2023-24" />
                      <Bar dataKey="2024-25" fill="hsl(var(--primary))" radius={[8, 8, 0, 0]} name="FY 2024-25" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="border rounded-lg p-4">
                  <h4 className="font-semibold mb-4">Growth Analysis</h4>
                  <div className="space-y-3">
                    {yearlyComparison.map(dept => {
                    const growth2324 = (Number(dept['2023-24']) - Number(dept['2022-23'])) / Number(dept['2022-23']) * 100;
                    const growth2425 = (Number(dept['2024-25']) - Number(dept['2023-24'])) / Number(dept['2023-24']) * 100;
                    return <div key={dept.department} className="flex items-center justify-between pb-3 border-b last:border-0">
                          <span className="font-medium">{dept.department}</span>
                          <div className="flex gap-4 items-center">
                            <div className="text-sm">
                              <span className="text-muted-foreground">23-24: </span>
                              <span className={growth2324 > 0 ? 'text-green-600' : 'text-red-600'}>
                                {growth2324 > 0 ? '+' : ''}{growth2324.toFixed(1)}%
                              </span>
                            </div>
                            <div className="text-sm">
                              <span className="text-muted-foreground">24-25: </span>
                              <span className={growth2425 > 0 ? 'text-green-600' : 'text-red-600'}>
                                {growth2425 > 0 ? '+' : ''}{growth2425.toFixed(1)}%
                              </span>
                            </div>
                          </div>
                        </div>;
                  })}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Export Section */}
        <Card>
          <CardHeader>
            <CardTitle>Export Analytics Data</CardTitle>
            <CardDescription>
              Download comprehensive budget and GST analytics reports
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              <Button className="gap-2 text-center">
                <Download size={16} />
                Download Budget Report (PDF)
              </Button>
              
              
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>;
};
export default BudgetAnalytics;