import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Newspaper, ExternalLink, RefreshCw, Clock } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/use-toast';

interface FeedItem {
  title: string;
  pubDate: string;
  link: string;
  description: string;
  author: string;
}

interface RSSResponse {
  status: string;
  feed: {
    url: string;
    title: string;
    link: string;
    description: string;
  };
  items: FeedItem[];
}

const BudgetUpdatesRSS = () => {
  const [updates, setUpdates] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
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
      console.log('RSS data received:', data);
      
      if (data.status !== 'ok') {
        throw new Error(data.error || 'Invalid RSS feed response');
      }

      if (!data.items || data.items.length === 0) {
        throw new Error('No updates available from the cache');
      }

      // Get latest items
      const latestItems = data.items.slice(0, 10);
      setUpdates(latestItems);
      setLastUpdated(new Date());
      setLoading(false);
    } catch (err) {
      console.error('Error fetching budget updates:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to load budget updates';
      setError(`${errorMessage}. The data may be temporarily unavailable.`);
      setLoading(false);
    }
  };

  useEffect(() => {
    // Initial fetch
    fetchBudgetUpdates();

    // Set up auto-refresh every 30 seconds
    const interval = setInterval(() => {
      fetchBudgetUpdates();
    }, 30000);

    // Cleanup interval on unmount
    return () => clearInterval(interval);
  }, []);

  const handleManualRefresh = () => {
    setLoading(true);
    fetchBudgetUpdates();
    toast({
      title: 'Refreshing',
      description: 'Fetching latest budget updates...',
      duration: 2000,
    });
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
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

  if (loading && updates.length === 0) {
    return (
      <Card className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Newspaper className="text-primary" size={24} />
            <h2 className="text-2xl font-serif font-bold">Budget Updates</h2>
          </div>
          <Badge variant="outline">Loading...</Badge>
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-4 border border-border rounded-lg">
              <Skeleton className="h-6 w-3/4 mb-2" />
              <Skeleton className="h-4 w-1/2 mb-2" />
              <Skeleton className="h-4 w-full" />
            </div>
          ))}
        </div>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="p-6">
        <div className="flex items-center gap-3 mb-4">
          <Newspaper className="text-destructive" size={24} />
          <h2 className="text-2xl font-serif font-bold">Budget Updates</h2>
        </div>
        <div className="text-center py-8">
          <p className="text-destructive mb-4">{error}</p>
          <Button onClick={handleManualRefresh} variant="outline">
            <RefreshCw size={16} className="mr-2" />
            Try Again
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <Newspaper className="text-primary" size={24} />
          <div>
            <h2 className="text-2xl font-serif font-bold">Budget Updates</h2>
            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
              <Clock size={12} />
              Last updated: {formatLastUpdated()}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="gap-1">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
            </span>
            Live
          </Badge>
          <Button 
            onClick={handleManualRefresh} 
            variant="ghost" 
            size="sm"
            disabled={loading}
            className="gap-2"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Refresh
          </Button>
        </div>
      </div>

      {updates.length === 0 ? (
        <div className="text-center py-12 bg-muted/30 rounded-lg">
          <Newspaper size={48} className="mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">No budget updates available</p>
        </div>
      ) : (
        <div className="space-y-3">
          {updates.map((item, index) => (
            <div
              key={index}
              className="group p-4 border border-border rounded-lg hover:shadow-md hover:border-primary/50 transition-all duration-300 bg-card"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors line-clamp-2">
                    {item.title}
                  </h3>
                  <Badge variant="secondary" className="shrink-0 text-xs">
                    {index === 0 ? 'Latest' : `#${index + 1}`}
                  </Badge>
                </div>
                
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <Clock size={12} />
                  <span>{formatDate(item.pubDate)}</span>
                  {item.author && (
                    <>
                      <span>•</span>
                      <span>{item.author}</span>
                    </>
                  )}
                </div>

                {item.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {item.description.replace(/<[^>]*>/g, '').substring(0, 150)}...
                  </p>
                )}

                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2 w-fit mt-2"
                  onClick={() => window.open(item.link, '_blank')}
                >
                  Read Full Update
                  <ExternalLink size={14} />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-6 pt-4 border-t border-border">
        <p className="text-xs text-muted-foreground text-center">
          Updates from Press Information Bureau (PIB) • Auto-refreshes every 30 seconds
        </p>
      </div>
    </Card>
  );
};

export default BudgetUpdatesRSS;
