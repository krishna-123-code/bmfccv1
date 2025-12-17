import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const CHANNEL_ID = 'UCsBvpoRJq8uzz_lDAyfBhbA'; // Ministry of Finance India

interface Video {
  videoId: string;
  title: string;
  thumbnail: string;
  duration: string;
  views: string;
  publishedAt: string;
}

async function scrapeVideoDetails(videoId: string): Promise<{ duration: string; views: string } | null> {
  try {
    console.log(`Scraping details for video: ${videoId}`);
    const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
    
    const response = await fetch(videoUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    });

    if (!response.ok) {
      console.error(`Failed to fetch video page: ${response.status}`);
      return null;
    }

    const html = await response.text();
    
    // Extract view count
    const viewMatch = html.match(/"viewCount":"(\d+)"/);
    const views = viewMatch ? parseInt(viewMatch[1]) : 0;
    const viewsFormatted = views > 0 ? formatViews(views) : 'N/A';
    
    // Extract duration
    const durationMatch = html.match(/"lengthSeconds":"(\d+)"/);
    const duration = durationMatch ? formatDuration(parseInt(durationMatch[1])) : 'Unknown';
    
    console.log(`Video ${videoId}: ${viewsFormatted} views, ${duration}`);
    
    return { duration, views: viewsFormatted };
  } catch (error) {
    console.error(`Error scraping video ${videoId}:`, error);
    return null;
  }
}

function formatViews(count: number): string {
  if (count >= 1000000) {
    return `${(count / 1000000).toFixed(1)}M views`;
  } else if (count >= 1000) {
    return `${(count / 1000).toFixed(0)}K views`;
  }
  return `${count} views`;
}

function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

Deno.serve(async () => {
  console.log('Running daily YouTube video update...');
  
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  try {
    // Fetch from RSS feed
    const rssUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;
    const response = await fetch(rssUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; BudgetBot/1.0)',
      },
    });

    if (!response.ok) {
      throw new Error(`RSS fetch failed: ${response.status}`);
    }

    const xmlText = await response.text();
    console.log('Successfully fetched RSS feed');
    
    // Parse XML
    const videoIdMatches = xmlText.matchAll(/<yt:videoId>([^<]+)<\/yt:videoId>/g);
    const titleMatches = xmlText.matchAll(/<title>([^<]+)<\/title>/g);
    const publishedMatches = xmlText.matchAll(/<published>([^<]+)<\/published>/g);
    
    const videoIds = Array.from(videoIdMatches).map(m => m[1]);
    const titles = Array.from(titleMatches).map(m => m[1]);
    const publishedDates = Array.from(publishedMatches).map(m => m[1]);
    
    const videos: Video[] = [];
    
    // Skip first title (channel name)
    for (let i = 1; i < Math.min(videoIds.length, titles.length) && videos.length < 8; i++) {
      const videoId = videoIds[i - 1];
      const title = titles[i];
      const published = publishedDates[i];
      
      // Filter for budget-related videos
      if (title.toLowerCase().includes('budget') || 
          title.toLowerCase().includes('finance') ||
          title.toLowerCase().includes('economic') ||
          title.toLowerCase().includes('union')) {
        
        const publishedDate = new Date(published);
        const now = new Date();
        const monthsAgo = Math.floor((now.getTime() - publishedDate.getTime()) / (1000 * 60 * 60 * 24 * 30));
        const publishedText = monthsAgo > 0 ? `${monthsAgo} month${monthsAgo > 1 ? 's' : ''} ago` : 'Recently';
        
        // Scrape video details
        const details = await scrapeVideoDetails(videoId);
        
        videos.push({
          videoId,
          title,
          thumbnail: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
          duration: details?.duration || 'Unknown',
          views: details?.views || 'N/A',
          publishedAt: publishedText,
        });
        
        // Add delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }

    console.log(`Scraped ${videos.length} videos`);

    // Store in database
    for (const video of videos) {
      const { error } = await supabase
        .from('youtube_budget_videos')
        .upsert({
          video_id: video.videoId,
          title: video.title,
          thumbnail_url: video.thumbnail,
          duration: video.duration,
          view_count: video.views,
          published_at: video.publishedAt,
          scraped_at: new Date().toISOString(),
        }, {
          onConflict: 'video_id',
        });

      if (error) {
        console.error(`Error storing video ${video.videoId}:`, error);
      }
    }

    console.log('Successfully updated YouTube videos in database');
    
    return new Response(
      JSON.stringify({ 
        success: true, 
        count: videos.length,
        message: 'Videos updated successfully'
      }),
      { headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error updating videos:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      }),
      { 
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
});
