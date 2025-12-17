import { useEffect, useState } from "react";
import loadingIcon from "@/assets/loading-icon.png";

interface LoadingScreenProps {
  onLoadingComplete: () => void;
}

const LoadingScreen = ({ onLoadingComplete }: LoadingScreenProps) => {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    // Start fade-out after 4.5 seconds (5s total - 0.5s fade)
    const fadeTimer = setTimeout(() => {
      setIsVisible(false);
    }, 4500);

    // Complete loading after fade-out
    const completeTimer = setTimeout(() => {
      onLoadingComplete();
    }, 5000);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(completeTimer);
    };
  }, [onLoadingComplete]);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-background ${
        !isVisible ? "animate-fade-out" : ""
      }`}
    >
      <div className="relative">
        {/* Outer spinning circle */}
        <div className="absolute inset-0 -m-8">
          <div className="w-32 h-32 rounded-full border-4 border-primary/20 border-t-primary animate-spin-fast" />
        </div>
        
        {/* Middle spinning circle */}
        <div className="absolute inset-0 -m-6">
          <div className="w-28 h-28 rounded-full border-4 border-accent/20 border-t-accent animate-spin-fast" style={{ animationDirection: 'reverse' }} />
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
      
      {/* Welcome message */}
      <div className="absolute bottom-1/4 left-1/2 -translate-x-1/2 text-center">
        <h2 className="text-2xl font-serif font-bold text-foreground mb-2">
          Welcome to BMFCC
        </h2>
        <p className="text-muted-foreground">
          Empowering Transparency, Fighting Corruption
        </p>
      </div>
    </div>
  );
};

export default LoadingScreen;
