import { useState, useEffect } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Newspaper, ExternalLink, RefreshCw, Clock, Search, Filter, Download } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/use-toast';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface FeedItem {
  title: string;
  pubDate: string;
  link: string;
  description: string;
  author: string;
  content?: string;
  enclosure?: any;
  categories?: string[];
}

interface RSSResponse {
  status: string;
  feed: {
    url: string;
    title: string;
    link: string;
    description: string;
    image: string;
  };
  items: FeedItem[];
}

const BudgetUpdates = () => {
  const [allUpdates, setAllUpdates] = useState<FeedItem[]>([]);
  const [filteredUpdates, setFilteredUpdates] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'latest' | 'oldest'>('latest');
  const [displayCount, setDisplayCount] = useState(20);
  const { toast } = useToast();

  const fetchBudgetUpdates = async () => {
    try {
      setError(null);
      
      // Use our Supabase edge function with cached data
      const functionUrl = 'https://felmkymspbhydbhrqxog.supabase.co/functions/v1/fetch-budget-rss';
      
      console.log('Fetching budget updates from cache...');
      
      const response = await fetch(functionUrl, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      });
      
      console.log('Response status:', response.status);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log('Data received:', data);
      
      if (data.status !== 'ok') {
        throw new Error(data.error || 'Invalid response');
      }

      if (!data.items || data.items.length === 0) {
        setAllUpdates([]);
        setFilteredUpdates([]);
        setLoading(false);
        return;
      }

      setAllUpdates(data.items);
      setFilteredUpdates(data.items);
      setLastUpdated(new Date());
      setLoading(false);
    } catch (err) {
      console.error('Error fetching budget updates:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to load budget updates';
      setError(errorMessage);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBudgetUpdates();
    const interval = setInterval(fetchBudgetUpdates, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let filtered = [...allUpdates];

    // Apply search filter
    if (searchQuery) {
      filtered = filtered.filter(
        (item) =>
          item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.description.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply sorting
    if (sortBy === 'latest') {
      filtered.sort((a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime());
    } else {
      filtered.sort((a, b) => new Date(a.pubDate).getTime() - new Date(b.pubDate).getTime());
    }

    setFilteredUpdates(filtered);
  }, [searchQuery, sortBy, allUpdates]);

  const handleManualRefresh = () => {
    setLoading(true);
    fetchBudgetUpdates();
    toast({
      title: 'Refreshing',
      description: 'Fetching latest budget updates...',
      duration: 2000,
    });
  };

  const handleExport = () => {
    const dataStr = JSON.stringify(filteredUpdates, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
    const exportFileDefaultName = `budget-updates-${new Date().toISOString().split('T')[0]}.json`;
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
    toast({
      title: 'Export Successful',
      description: `Downloaded ${filteredUpdates.length} budget updates`,
    });
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateString;
    }
  };

  const formatLastUpdated = () => {
    const now = new Date();
    const diff = Math.floor((now.getTime() - lastUpdated.getTime()) / 1000);
    
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)} minutes ago`;
    return lastUpdated.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  };

  const displayedUpdates = filteredUpdates.slice(0, displayCount);

  return (
    <DashboardLayout role="citizen">
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-gradient-to-r from-primary to-accent text-white p-8 rounded-2xl shadow-lg animate-fade-in">
          <div className="flex items-center gap-4 mb-2">
            <Newspaper size={32} />
            <div>
              <h1 className="text-3xl font-bold">Budget Updates</h1>
              <p className="text-white/90 mt-1">
                Real-time updates from Press Information Bureau (PIB)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 mt-4 text-sm">
            <Clock size={14} />
            <span>Last updated: {formatLastUpdated()}</span>
            <Badge variant="secondary" className="ml-2 gap-1">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
              </span>
              Live
            </Badge>
          </div>
        </div>

        {/* Controls */}
        <Card className="p-6">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={18} />
                <Input
                  type="text"
                  placeholder="Search budget updates by title or content..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            {/* Sort */}
            <div className="flex gap-2">
              <Select value={sortBy} onValueChange={(value: 'latest' | 'oldest') => setSortBy(value)}>
                <SelectTrigger className="w-[150px]">
                  <Filter size={16} className="mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="latest">Latest First</SelectItem>
                  <SelectItem value="oldest">Oldest First</SelectItem>
                </SelectContent>
              </Select>

              <Button onClick={handleManualRefresh} variant="outline" disabled={loading}>
                <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
              </Button>

              <Button onClick={handleExport} variant="outline">
                <Download size={16} />
              </Button>
            </div>
          </div>

          {/* Stats */}
          <div className="flex items-center gap-6 mt-4 pt-4 border-t">
            <div className="text-sm">
              <span className="text-muted-foreground">Total Updates:</span>
              <span className="font-semibold ml-2">{allUpdates.length}</span>
            </div>
            <div className="text-sm">
              <span className="text-muted-foreground">Filtered Results:</span>
              <span className="font-semibold ml-2">{filteredUpdates.length}</span>
            </div>
            <div className="text-sm">
              <span className="text-muted-foreground">Showing:</span>
              <span className="font-semibold ml-2">{displayedUpdates.length}</span>
            </div>
          </div>
        </Card>

        {/* Loading State */}
        {loading && allUpdates.length === 0 && (
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <Card key={i} className="p-6">
                <Skeleton className="h-6 w-3/4 mb-3" />
                <Skeleton className="h-4 w-1/2 mb-3" />
                <Skeleton className="h-20 w-full" />
              </Card>
            ))}
          </div>
        )}

        {/* Error State */}
        {error && (
          <Card className="p-8 text-center">
            <p className="text-destructive mb-4">{error}</p>
            <Button onClick={handleManualRefresh} variant="outline">
              <RefreshCw size={16} className="mr-2" />
              Try Again
            </Button>
          </Card>
        )}

        {/* Updates List */}
        {!loading && !error && displayedUpdates.length === 0 && (
          <Card className="p-12 text-center">
            <Newspaper size={48} className="mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">
              {searchQuery ? 'No budget updates match your search' : 'No budget updates available'}
            </p>
          </Card>
        )}

        {!loading && !error && displayedUpdates.length > 0 && (
          <div className="space-y-4">
            {displayedUpdates.map((item, index) => (
              <Card
                key={index}
                className="p-6 hover:shadow-lg transition-all duration-300 group"
              >
                <div className="flex flex-col gap-4">
                  {/* Header */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <h2 className="text-xl font-bold text-foreground group-hover:text-primary transition-colors mb-2">
                        {item.title}
                      </h2>
                      <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Clock size={14} />
                          <span>{formatDate(item.pubDate)}</span>
                        </div>
                        {item.author && (
                          <>
                            <span>•</span>
                            <span>{item.author}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <Badge variant={index < 3 ? 'default' : 'secondary'}>
                      {index === 0 ? '🔥 Latest' : `#${index + 1}`}
                    </Badge>
                  </div>

                  {/* Description */}
                  {item.description && (
                    <div className="text-muted-foreground leading-relaxed">
                      <p className="line-clamp-3">
                        {item.description.replace(/<[^>]*>/g, '')}
                      </p>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center gap-3 pt-2">
                    <Button
                      variant="default"
                      size="sm"
                      className="gap-2"
                      onClick={() => window.open(item.link, '_blank')}
                    >
                      Read Full Press Release
                      <ExternalLink size={14} />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}

            {/* Load More */}
            {displayCount < filteredUpdates.length && (
              <div className="text-center pt-4">
                <Button
                  variant="outline"
                  onClick={() => setDisplayCount(displayCount + 20)}
                  className="gap-2"
                >
                  Load More Updates
                  <span className="text-muted-foreground">
                    ({filteredUpdates.length - displayCount} remaining)
                  </span>
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Footer Info */}
        <Card className="p-4">
          <p className="text-xs text-muted-foreground text-center">
            Budget updates from Press Information Bureau (PIB) • Auto-refreshes every 30 seconds •
            All times in IST
          </p>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default BudgetUpdates;
