import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { supabase } from "@/integrations/supabase/client";
import { TrendingUp, Download, ExternalLink, Play, DollarSign, Building2, Users, Percent, Eye, Clock, Calendar, RefreshCw, Newspaper } from "lucide-react";
import { toast } from "sonner";
import BudgetCalendar from "@/components/BudgetCalendar";

interface GovernmentScheme {
  id: string;
  scheme_name: string;
  ministry: string;
  allocation_current: number;
  allocation_previous: number;
  fiscal_year: string;
  description: string;
  category: string;
  beneficiaries: string;
  official_url: string;
}

interface GSTData {
  month: string;
  collection: number;
  growth: number;
}

interface YouTubeVideo {
  videoId: string;
  title: string;
  thumbnail: string;
  duration: string;
  views: string;
  publishedAt: string;
}

interface BudgetUpdate {
  id: string;
  title: string;
  description: string;
  link: string;
  pub_date: string;
  author: string;
}

const BudgetInformationHub = () => {
  const navigate = useNavigate();
  const [schemes, setSchemes] = useState<GovernmentScheme[]>([]);
  const [gstData, setGstData] = useState<GSTData[]>([]);
  const [gstLoading, setGstLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [videos, setVideos] = useState<YouTubeVideo[]>([]);
  const [videosLoading, setVideosLoading] = useState(true);
  const [selectedVideo, setSelectedVideo] = useState<YouTubeVideo | null>(null);
  const [budgetUpdates, setBudgetUpdates] = useState<BudgetUpdate[]>([]);
  const [updatesLoading, setUpdatesLoading] = useState(true);
  const [lastUpdateTime, setLastUpdateTime] = useState<Date>(new Date());

  useEffect(() => {
    fetchSchemes();
    fetchGSTData();
    fetchBudgetUpdates();

    // Set up real-time subscription for budget updates
    const channel = supabase
      .channel('budget-updates-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'budget_updates'
        },
        (payload) => {
          console.log('Real-time update received:', payload);
          fetchBudgetUpdates();
          toast.info('New budget update available!');
        }
      )
      .subscribe();

    // Auto-refresh every 30 seconds
    const interval = setInterval(() => {
      fetchBudgetUpdates();
    }, 30000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(interval);
    };
  }, []);

  const fetchBudgetUpdates = async () => {
    try {
      const response = await fetch(
        'https://felmkymspbhydbhrqxog.supabase.co/functions/v1/fetch-budget-rss',
        {
          method: 'GET',
          headers: { 'Accept': 'application/json' },
        }
      );
      
      if (!response.ok) throw new Error('Failed to fetch updates');
      
      const data = await response.json();
      
      if (data.status === 'ok' && data.items) {
        setBudgetUpdates(data.items.slice(0, 10));
        setLastUpdateTime(new Date());
      }
    } catch (error) {
      console.error('Error fetching budget updates:', error);
    } finally {
      setUpdatesLoading(false);
    }
  };

  const fetchSchemes = async () => {
    try {
      const { data, error } = await supabase
        .from('government_schemes')
        .select('*')
        .eq('fiscal_year', '2024-25')
        .order('allocation_current', { ascending: false });

      if (error) throw error;
      setSchemes(data || []);
    } catch (error) {
      console.error('Error fetching schemes:', error);
      toast.error('Failed to load schemes data');
    } finally {
      setLoading(false);
    }
  };

  const fetchGSTData = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('fetch-gst-data');
      
      if (error) throw error;
      
      if (data?.records && Array.isArray(data.records)) {
        setGstData(data.records);
        toast.success('GST data loaded successfully');
      }
    } catch (error) {
      console.error('Error fetching GST data:', error);
      toast.error('Failed to load GST collection data');
    } finally {
      setGstLoading(false);
    }
  };

  const fetchYouTubeVideos = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('fetch-youtube-videos');
      
      if (error) throw error;
      
      if (data?.videos && Array.isArray(data.videos)) {
        setVideos(data.videos);
      }
    } catch (error) {
      console.error('Error fetching YouTube videos:', error);
      toast.error('Failed to load budget videos');
    } finally {
      setVideosLoading(false);
    }
  };

  // Curated Budget Playlist
  const curatedPlaylist: YouTubeVideo[] = [
    {
      videoId: '1qOAt5FddcI',
      title: 'Union Budget 2024-25 Explained',
      thumbnail: `https://img.youtube.com/vi/1qOAt5FddcI/maxresdefault.jpg`,
      duration: 'N/A',
      views: 'N/A',
      publishedAt: 'Curated'
    },
    {
      videoId: 'kf86OHxN2_I',
      title: 'Budget Analysis & Key Highlights',
      thumbnail: `https://img.youtube.com/vi/kf86OHxN2_I/maxresdefault.jpg`,
      duration: 'N/A',
      views: 'N/A',
      publishedAt: 'Curated'
    },
    {
      videoId: 'zYXToRa-NMM',
      title: 'Economic Survey & Budget Overview',
      thumbnail: `https://img.youtube.com/vi/zYXToRa-NMM/maxresdefault.jpg`,
      duration: 'N/A',
      views: 'N/A',
      publishedAt: 'Curated'
    },
    {
      videoId: '5EvT3Yge6S8',
      title: 'Budget Impact on Citizens',
      thumbnail: `https://img.youtube.com/vi/5EvT3Yge6S8/maxresdefault.jpg`,
      duration: 'N/A',
      views: 'N/A',
      publishedAt: 'Curated'
    }
  ];

  // Budget Overview Data
  const budgetOverview = {
    totalExpenditure: 4821000,
    capitalExpenditure: 1111000,
    revenueExpenditure: 3709000,
    fiscalDeficit: 4.9,
  };

  // Ministry-wise allocation data (in crores)
  const ministryData = [
    { name: 'Defence', allocation: 621940, color: 'hsl(var(--chart-1))' },
    { name: 'Roads & Highways', allocation: 278000, color: 'hsl(var(--chart-2))' },
    { name: 'Railways', allocation: 255000, color: 'hsl(var(--chart-3))' },
    { name: 'Consumer Affairs', allocation: 213000, color: 'hsl(var(--chart-4))' },
    { name: 'Home Affairs', allocation: 203000, color: 'hsl(var(--chart-5))' },
    { name: 'Rural Development', allocation: 182000, color: 'hsl(var(--chart-1))' },
    { name: 'Agriculture', allocation: 127000, color: 'hsl(var(--chart-2))' },
    { name: 'Education', allocation: 125000, color: 'hsl(var(--chart-3))' },
  ];

  // Revenue vs Expenditure historical data
  const revenueExpenditure = [
    { year: '2020-21', revenue: 1945000, expenditure: 3473000 },
    { year: '2021-22', revenue: 2271000, expenditure: 3794000 },
    { year: '2022-23', revenue: 2720000, expenditure: 4109000 },
    { year: '2023-24', revenue: 3020000, expenditure: 4500000 },
    { year: '2024-25', revenue: 3380000, expenditure: 4821000 },
  ];

  // Budget documents
  const budgetDocuments = [
    { name: 'Budget Speech 2024-25', url: 'https://www.indiabudget.gov.in/doc/bspeech/bs202425.pdf' },
    { name: 'Annual Financial Statement', url: 'https://www.indiabudget.gov.in/doc/AFS/afs.pdf' },
    { name: 'Budget at a Glance', url: 'https://www.indiabudget.gov.in/doc/bag/bag.pdf' },
    { name: 'Finance Bill 2024', url: 'https://www.indiabudget.gov.in/doc/fb/fb.pdf' },
    { name: 'Expenditure Profile', url: 'https://www.indiabudget.gov.in/doc/eb/eb.pdf' },
  ];

  const formatCurrency = (value: number) => {
    if (value >= 100000) return `₹${(value / 100000).toFixed(2)} Lakh Cr`;
    if (value >= 10000) return `₹${(value / 10000).toFixed(2)} Thousand Cr`;
    return `₹${value.toFixed(0)} Cr`;
  };

  const categoryColors: Record<string, string> = {
    agriculture: 'hsl(var(--chart-1))',
    rural: 'hsl(var(--chart-2))',
    urban: 'hsl(var(--chart-3))',
    health: 'hsl(var(--chart-4))',
    education: 'hsl(var(--chart-5))',
    infrastructure: 'hsl(var(--primary))',
  };

  return (
    <DashboardLayout role="citizen">
      <div className="space-y-8">
        {/* Hero Section */}
        <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-background rounded-lg p-8 border">
          <h1 className="text-4xl font-bold mb-2">Budget Information Hub</h1>
          <p className="text-muted-foreground text-lg">
            Complete access to Indian Government budget data, schemes, and real-time updates
          </p>
        </div>

        {/* Budget Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-primary" />
                Total Expenditure
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(budgetOverview.totalExpenditure)}</div>
              <p className="text-xs text-muted-foreground mt-1">FY 2024-25</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Building2 className="h-4 w-4 text-chart-2" />
                Capital Expenditure
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(budgetOverview.capitalExpenditure)}</div>
              <p className="text-xs text-muted-foreground mt-1">Infrastructure & Assets</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Users className="h-4 w-4 text-chart-3" />
                Revenue Expenditure
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(budgetOverview.revenueExpenditure)}</div>
              <p className="text-xs text-muted-foreground mt-1">Operations & Services</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Percent className="h-4 w-4 text-chart-4" />
                Fiscal Deficit
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{budgetOverview.fiscalDeficit}%</div>
              <p className="text-xs text-muted-foreground mt-1">of GDP Target</p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="updates" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 lg:grid-cols-8">
            <TabsTrigger value="updates" className="gap-1">
              <Newspaper className="h-3 w-3 hidden sm:block" />
              Updates
            </TabsTrigger>
            <TabsTrigger value="calendar" className="gap-1">
              <Calendar className="h-3 w-3 hidden sm:block" />
              Calendar
            </TabsTrigger>
            <TabsTrigger value="schemes">Schemes</TabsTrigger>
            <TabsTrigger value="ministries">Ministries</TabsTrigger>
            <TabsTrigger value="gst">GST Live</TabsTrigger>
            <TabsTrigger value="trends">Trends</TabsTrigger>
            <TabsTrigger value="videos">Videos</TabsTrigger>
            <TabsTrigger value="resources">Resources</TabsTrigger>
          </TabsList>

          {/* Real-time Budget Updates Tab */}
          <TabsContent value="updates" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Newspaper className="h-5 w-5 text-primary" />
                      Real-time Budget Updates
                    </CardTitle>
                    <CardDescription className="flex items-center gap-2 mt-1">
                      <Clock className="h-3 w-3" />
                      Last updated: {lastUpdateTime.toLocaleTimeString('en-IN')}
                      <Badge variant="outline" className="ml-2 gap-1">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                        </span>
                        Live
                      </Badge>
                    </CardDescription>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => {
                      setUpdatesLoading(true);
                      fetchBudgetUpdates();
                      toast.info('Refreshing updates...');
                    }}
                    disabled={updatesLoading}
                  >
                    <RefreshCw className={`h-4 w-4 mr-2 ${updatesLoading ? 'animate-spin' : ''}`} />
                    Refresh
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {updatesLoading && budgetUpdates.length === 0 ? (
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="p-4 border rounded-lg animate-pulse">
                        <div className="h-5 bg-muted rounded w-3/4 mb-2" />
                        <div className="h-4 bg-muted rounded w-1/2 mb-2" />
                        <div className="h-3 bg-muted rounded w-full" />
                      </div>
                    ))}
                  </div>
                ) : budgetUpdates.length === 0 ? (
                  <div className="text-center py-12">
                    <Newspaper className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">No updates available</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {budgetUpdates.map((update, index) => (
                      <Card 
                        key={update.id || index}
                        className="hover:shadow-md transition-all cursor-pointer group"
                        onClick={() => window.open(update.link, '_blank')}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <Badge variant={index === 0 ? "default" : "secondary"}>
                                  {index === 0 ? '🔥 Latest' : `#${index + 1}`}
                                </Badge>
                                {update.author && (
                                  <span className="text-xs text-muted-foreground">{update.author}</span>
                                )}
                              </div>
                              <h3 className="font-semibold group-hover:text-primary transition-colors line-clamp-2">
                                {update.title}
                              </h3>
                              <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                                {update.description?.replace(/<[^>]*>/g, '')}
                              </p>
                              <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                                <Clock className="h-3 w-3" />
                                {new Date(update.pub_date).toLocaleDateString('en-IN', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </div>
                            </div>
                            <ExternalLink className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors flex-shrink-0" />
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
                
                <div className="mt-6 pt-4 border-t">
                  <p className="text-xs text-muted-foreground text-center">
                    Updates from Press Information Bureau (PIB) • Auto-refreshes every 30 seconds • Data from official government sources
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Budget Calendar Tab */}
          <TabsContent value="calendar">
            <BudgetCalendar />
          </TabsContent>

          {/* Government Schemes Tab */}
          <TabsContent value="schemes" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Major Government Schemes 2024-25</CardTitle>
                <CardDescription>
                  Flagship schemes and their budget allocations
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {schemes.map((scheme) => (
                    <Card key={scheme.id} className="hover:shadow-lg transition-shadow">
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between">
                          <CardTitle className="text-base">{scheme.scheme_name}</CardTitle>
                          <div
                            className="h-3 w-3 rounded-full"
                            style={{ backgroundColor: categoryColors[scheme.category] || 'hsl(var(--muted))' }}
                          />
                        </div>
                        <CardDescription className="text-xs">{scheme.ministry}</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        <div className="space-y-1">
                          <p className="text-sm text-muted-foreground">Current Allocation</p>
                          <p className="text-xl font-bold">{formatCurrency(scheme.allocation_current / 100)}</p>
                        </div>
                        <p className="text-sm text-muted-foreground line-clamp-2">{scheme.description}</p>
                        <div className="flex items-center justify-between pt-2">
                          <p className="text-xs text-muted-foreground">
                            Beneficiaries: {scheme.beneficiaries}
                          </p>
                          {scheme.official_url && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8"
                              onClick={() => window.open(scheme.official_url, '_blank')}
                            >
                              <ExternalLink className="h-3 w-3" />
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Ministry Allocation Tab */}
          <TabsContent value="ministries" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Ministry-wise Budget Allocation</CardTitle>
                <CardDescription>Top ministries by budget allocation (₹ Crores)</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer
                  config={{
                    allocation: {
                      label: "Allocation",
                      color: "hsl(var(--primary))",
                    },
                  }}
                  className="h-[400px]"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={ministryData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                      <YAxis />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="allocation" radius={[8, 8, 0, 0]}>
                        {ministryData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </CardContent>
            </Card>
          </TabsContent>

          {/* GST Collections Tab - Real-time Data */}
          <TabsContent value="gst" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="h-5 w-5 text-primary" />
                      Real-time GST Collection Data
                    </CardTitle>
                    <CardDescription>
                      Monthly GST revenue collection trends and growth rates
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={fetchGSTData}
                    disabled={gstLoading}
                  >
                    {gstLoading ? 'Loading...' : 'Refresh Data'}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {gstLoading ? (
                  <div className="flex items-center justify-center h-[400px]">
                    <div className="text-muted-foreground">Loading GST data...</div>
                  </div>
                ) : gstData.length > 0 ? (
                  <>
                    {/* GST Statistics Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                      <Card>
                        <CardHeader className="pb-3">
                          <CardTitle className="text-sm font-medium">Latest Collection</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="text-2xl font-bold">
                            {formatCurrency(gstData[gstData.length - 1]?.collection || 0)}
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            {gstData[gstData.length - 1]?.month || 'N/A'}
                          </p>
                        </CardContent>
                      </Card>
                      
                      <Card>
                        <CardHeader className="pb-3">
                          <CardTitle className="text-sm font-medium">Average Monthly</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="text-2xl font-bold">
                            {formatCurrency(
                              gstData.reduce((sum, item) => sum + item.collection, 0) / gstData.length
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">Last 12 months</p>
                        </CardContent>
                      </Card>
                      
                      <Card>
                        <CardHeader className="pb-3">
                          <CardTitle className="text-sm font-medium">YoY Growth</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="text-2xl font-bold text-chart-1">
                            +{gstData[gstData.length - 1]?.growth?.toFixed(1) || 0}%
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">Latest month</p>
                        </CardContent>
                      </Card>
                    </div>

                    {/* GST Collection Trend Chart */}
                    <ChartContainer
                      config={{
                        collection: {
                          label: "GST Collection",
                          color: "hsl(var(--primary))",
                        },
                        growth: {
                          label: "YoY Growth %",
                          color: "hsl(var(--chart-1))",
                        },
                      }}
                      className="h-[400px]"
                    >
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={gstData}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis
                            dataKey="month"
                            angle={-45}
                            textAnchor="end"
                            height={100}
                            fontSize={12}
                          />
                          <YAxis yAxisId="left" />
                          <YAxis yAxisId="right" orientation="right" />
                          <ChartTooltip content={<ChartTooltipContent />} />
                          <Legend />
                          <Line
                            yAxisId="left"
                            type="monotone"
                            dataKey="collection"
                            stroke="hsl(var(--primary))"
                            strokeWidth={3}
                            dot={{ r: 5, fill: "hsl(var(--primary))" }}
                            name="Collection (₹ Crores)"
                          />
                          <Line
                            yAxisId="right"
                            type="monotone"
                            dataKey="growth"
                            stroke="hsl(var(--chart-1))"
                            strokeWidth={2}
                            dot={{ r: 4, fill: "hsl(var(--chart-1))" }}
                            name="Growth %"
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </ChartContainer>

                    {/* Key Insights */}
                    <div className="mt-6 p-4 bg-muted/50 rounded-lg">
                      <h4 className="font-semibold mb-2">Key Insights</h4>
                      <ul className="space-y-2 text-sm text-muted-foreground">
                        <li>
                          • Highest collection: {formatCurrency(Math.max(...gstData.map(d => d.collection)))} in{' '}
                          {gstData.find(d => d.collection === Math.max(...gstData.map(d => d.collection)))?.month}
                        </li>
                        <li>
                          • Average growth rate:{' '}
                          {(gstData.reduce((sum, item) => sum + item.growth, 0) / gstData.length).toFixed(1)}%
                        </li>
                        <li>
                          • Total collections this year:{' '}
                          {formatCurrency(gstData.reduce((sum, item) => sum + item.collection, 0))}
                        </li>
                        <li>
                          • Data shows consistent growth in GST revenue, indicating strong economic activity and improved compliance
                        </li>
                      </ul>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-center h-[400px]">
                    <div className="text-center">
                      <p className="text-muted-foreground mb-4">No GST data available</p>
                      <Button onClick={fetchGSTData}>Retry</Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* External GST Resources */}
            <Card>
              <CardHeader>
                <CardTitle>GST Resources & Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button
                  variant="outline"
                  className="w-full justify-between"
                  onClick={() => window.open('https://www.gst.gov.in/', '_blank')}
                >
                  <span>Official GST Portal</span>
                  <ExternalLink className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-between"
                  onClick={() => window.open('https://pib.gov.in/', '_blank')}
                >
                  <span>GST Revenue Press Releases</span>
                  <ExternalLink className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-between"
                  onClick={() => window.open('https://data.gov.in/', '_blank')}
                >
                  <span>Government Open Data Portal</span>
                  <ExternalLink className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Budget Trends Tab */}
          <TabsContent value="trends" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Revenue vs Expenditure Trends
                </CardTitle>
                <CardDescription>5-year historical budget data (₹ Lakh Crores)</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer
                  config={{
                    revenue: {
                      label: "Revenue",
                      color: "hsl(var(--chart-1))",
                    },
                    expenditure: {
                      label: "Expenditure",
                      color: "hsl(var(--chart-2))",
                    },
                  }}
                  className="h-[450px]"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart 
                      data={revenueExpenditure}
                      margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                      <XAxis 
                        dataKey="year" 
                        stroke="hsl(var(--foreground))"
                        fontSize={12}
                        tickLine={false}
                        axisLine={{ stroke: 'hsl(var(--border))' }}
                      />
                      <YAxis 
                        stroke="hsl(var(--foreground))"
                        fontSize={12}
                        tickLine={false}
                        axisLine={{ stroke: 'hsl(var(--border))' }}
                        tickFormatter={(value) => `₹${(value / 100000).toFixed(1)}L Cr`}
                      />
                      <Tooltip 
                        content={({ active, payload }) => {
                          if (!active || !payload || payload.length === 0) return null;
                          return (
                            <div className="bg-background/95 border border-border rounded-lg p-3 shadow-lg">
                              <p className="text-sm font-semibold mb-2">{payload[0]?.payload?.year}</p>
                              {payload.map((entry: any, index: number) => (
                                <div key={index} className="flex items-center gap-2 text-sm">
                                  <div 
                                    className="w-3 h-3 rounded-full" 
                                    style={{ backgroundColor: entry.color }}
                                  />
                                  <span className="text-muted-foreground">{entry.name}:</span>
                                  <span className="font-semibold">{formatCurrency(entry.value)}</span>
                                </div>
                              ))}
                            </div>
                          );
                        }}
                      />
                      <Legend 
                        verticalAlign="top" 
                        height={36}
                        iconType="line"
                        wrapperStyle={{ paddingBottom: '20px' }}
                      />
                      <Line
                        type="monotone"
                        dataKey="revenue"
                        stroke="hsl(var(--chart-1))"
                        strokeWidth={3}
                        dot={{ r: 5, fill: 'hsl(var(--chart-1))', strokeWidth: 2, stroke: 'hsl(var(--background))' }}
                        activeDot={{ r: 7 }}
                        name="Revenue"
                      />
                      <Line
                        type="monotone"
                        dataKey="expenditure"
                        stroke="hsl(var(--chart-2))"
                        strokeWidth={3}
                        dot={{ r: 5, fill: 'hsl(var(--chart-2))', strokeWidth: 2, stroke: 'hsl(var(--background))' }}
                        activeDot={{ r: 7 }}
                        name="Expenditure"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </ChartContainer>

                {/* Trend Analysis Summary */}
                <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card className="bg-muted/50">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium">5-Year Revenue Growth</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-2xl font-bold text-chart-1">
                        +{(((revenueExpenditure[4].revenue - revenueExpenditure[0].revenue) / revenueExpenditure[0].revenue) * 100).toFixed(1)}%
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        From {formatCurrency(revenueExpenditure[0].revenue)} to {formatCurrency(revenueExpenditure[4].revenue)}
                      </p>
                    </CardContent>
                  </Card>
                  
                  <Card className="bg-muted/50">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium">5-Year Expenditure Growth</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-2xl font-bold text-chart-2">
                        +{(((revenueExpenditure[4].expenditure - revenueExpenditure[0].expenditure) / revenueExpenditure[0].expenditure) * 100).toFixed(1)}%
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        From {formatCurrency(revenueExpenditure[0].expenditure)} to {formatCurrency(revenueExpenditure[4].expenditure)}
                      </p>
                    </CardContent>
                  </Card>
                  
                  <Card className="bg-muted/50">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium">Fiscal Gap (2024-25)</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-2xl font-bold text-destructive">
                        {formatCurrency(revenueExpenditure[4].expenditure - revenueExpenditure[4].revenue)}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Revenue - Expenditure Deficit
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Budget Videos Tab */}
          <TabsContent value="videos" className="space-y-6">
            {/* Curated Budget Playlist */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Play className="h-5 w-5 text-primary" />
                  Curated Budget Playlist
                </CardTitle>
                <CardDescription>
                  Essential videos to understand India's budget
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {curatedPlaylist.map((video) => (
                    <Card 
                      key={video.videoId} 
                      className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer"
                      onClick={() => setSelectedVideo(video)}
                    >
                      <div className="aspect-video relative group">
                        <img
                          src={video.thumbnail}
                          alt={video.title}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.src = `https://img.youtube.com/vi/${video.videoId}/hqdefault.jpg`;
                          }}
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/50 transition-colors">
                          <Play className="h-16 w-16 text-white drop-shadow-lg" />
                        </div>
                      </div>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base line-clamp-2">{video.title}</CardTitle>
                      </CardHeader>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Video Player Modal */}
            <Dialog open={selectedVideo !== null} onOpenChange={() => setSelectedVideo(null)}>
              <DialogContent className="max-w-4xl p-0">
                <DialogHeader className="p-6 pb-0">
                  <DialogTitle className="text-xl">{selectedVideo?.title}</DialogTitle>
                </DialogHeader>
                <div className="p-6 pt-4">
                  <div className="aspect-video bg-muted rounded-lg overflow-hidden mb-4">
                    <iframe
                      src={selectedVideo ? `https://www.youtube-nocookie.com/embed/${selectedVideo.videoId}?autoplay=1&rel=0` : ''}
                      title={selectedVideo?.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                      referrerPolicy="strict-origin-when-cross-origin"
                      className="w-full h-full border-0"
                    />
                  </div>
                  <div className="flex items-center justify-center">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => selectedVideo && window.open(`https://www.youtube.com/watch?v=${selectedVideo.videoId}`, '_blank')}
                    >
                      <ExternalLink className="h-3 w-3 mr-1" />
                      Open in YouTube
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </TabsContent>

          {/* Resources & Downloads Tab */}
          <TabsContent value="resources" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Download className="h-5 w-5" />
                  Budget Documents & Downloads
                </CardTitle>
                <CardDescription>Official budget documents from Government of India</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {budgetDocuments.map((doc, index) => (
                  <Button
                    key={index}
                    variant="outline"
                    className="w-full justify-between"
                    onClick={() => window.open(doc.url, '_blank')}
                  >
                    <span>{doc.name}</span>
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ExternalLink className="h-5 w-5" />
                  Official Government Portals
                </CardTitle>
                <CardDescription>Links to official budget and data portals</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button
                  variant="outline"
                  className="w-full justify-between"
                  onClick={() => window.open('https://www.indiabudget.gov.in/', '_blank')}
                >
                  <span>India Budget Portal</span>
                  <ExternalLink className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-between"
                  onClick={() => window.open('https://openbudgetsindia.org/', '_blank')}
                >
                  <span>Open Budgets India</span>
                  <ExternalLink className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-between"
                  onClick={() => window.open('https://data.gov.in/', '_blank')}
                >
                  <span>Open Government Data (OGD) Platform</span>
                  <ExternalLink className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-between"
                  onClick={() => window.open('https://pib.gov.in/', '_blank')}
                >
                  <span>Press Information Bureau (PIB)</span>
                  <ExternalLink className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-between"
                  onClick={() => window.open('https://rbi.org.in/', '_blank')}
                >
                  <span>Reserve Bank of India</span>
                  <ExternalLink className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default BudgetInformationHub;
