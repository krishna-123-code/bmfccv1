-- Create table for storing YouTube budget videos
CREATE TABLE IF NOT EXISTS public.youtube_budget_videos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  video_id TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  thumbnail_url TEXT NOT NULL,
  duration TEXT,
  view_count TEXT,
  published_at TEXT,
  scraped_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.youtube_budget_videos ENABLE ROW LEVEL SECURITY;

-- Create policy for public read access (no auth required)
CREATE POLICY "Budget videos are viewable by everyone" 
ON public.youtube_budget_videos 
FOR SELECT 
USING (true);

-- Create index for faster queries
CREATE INDEX idx_youtube_videos_scraped_at ON public.youtube_budget_videos(scraped_at DESC);