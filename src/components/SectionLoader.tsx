import loadingIcon from "@/assets/loading-icon.png";

interface SectionLoaderProps {
  message?: string;
  submessage?: string;
}

const SectionLoader = ({ 
  message = "Processing...", 
  submessage = "Please wait while we handle your request" 
}: SectionLoaderProps) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
      <div className="flex flex-col items-center space-y-6 p-8 rounded-lg bg-card shadow-lg">
        <div className="relative">
          {/* Outer spinning circle */}
          <div className="absolute inset-0 -m-8">
            <div className="w-32 h-32 rounded-full border-4 border-primary/20 border-t-primary animate-spin-fast" />
          </div>
          
          {/* Middle spinning circle */}
          <div className="absolute inset-0 -m-6">
            <div 
              className="w-28 h-28 rounded-full border-4 border-accent/20 border-t-accent animate-spin-fast" 
              style={{ animationDirection: 'reverse' }} 
            />
          </div>
          
          {/* Center icon */}
          <div className="relative w-16 h-16 flex items-center justify-center">
            <img
              src={loadingIcon}
              alt="Loading"
              className="w-full h-full object-contain"
            />
          </div>
        </div>
        
        {/* Message */}
        <div className="text-center space-y-2">
          <h3 className="text-xl font-serif font-semibold text-foreground">
            {message}
          </h3>
          <p className="text-sm text-muted-foreground max-w-xs">
            {submessage}
          </p>
        </div>
      </div>
    </div>
  );
};

export default SectionLoader;
