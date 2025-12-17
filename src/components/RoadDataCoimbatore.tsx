import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MapPin, Construction, AlertCircle, ExternalLink } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface RoadData {
  [key: string]: any;
}

const RoadDataCoimbatore = () => {
  const [roadData, setRoadData] = useState<RoadData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [totalRecords, setTotalRecords] = useState(0);

  const API_KEY = '579b464db66ec23bdd0000018943b2e8eae9439370c4fba9793cf964';
  const RESOURCE_ID = 'c832bcaf-4d2c-40b9-8e49-80ed1fef0d10';

  useEffect(() => {
    fetchRoadData();
  }, []);

  const fetchRoadData = async () => {
    try {
      setLoading(true);
      const response = await fetch(
        `https://api.data.gov.in/resource/${RESOURCE_ID}?api-key=${API_KEY}&format=json&limit=10`,
        {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch road data');
      }

      const data = await response.json();
      setRoadData(data.records || []);
      setTotalRecords(data.total || 0);
      setError(null);
    } catch (err) {
      console.error('Error fetching road data:', err);
      setError('Failed to load road data. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card className="p-6">
        <div className="flex items-center gap-3 mb-6">
          <Construction className="text-primary" size={24} />
          <h2 className="text-2xl font-serif font-bold">Road Data - Coimbatore</h2>
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-4 border border-border rounded-lg">
              <Skeleton className="h-6 w-3/4 mb-2" />
              <Skeleton className="h-4 w-1/2" />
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
          <AlertCircle className="text-destructive" size={24} />
          <h2 className="text-2xl font-serif font-bold">Road Data - Coimbatore</h2>
        </div>
        <div className="text-center py-8">
          <p className="text-destructive">{error}</p>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="bg-primary text-primary-foreground p-4 rounded-t-lg">
        <h2 className="text-xl font-bold">
          Preview of 'Road Data - Coimbatore' (First 10 Records)
        </h2>
      </div>

      {/* Record Count */}
      <div className="px-4">
        <p className="text-sm font-medium">
          Showing {roadData.length} out of {totalRecords.toLocaleString()} records
        </p>
      </div>

      {/* TN Government Link */}
      <div className="px-4">
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          onClick={() => window.open('https://www.tn.gov.in/', '_blank')}
        >
          <ExternalLink size={16} />
          Visit TN Government Portal
        </Button>
      </div>

      {/* Table */}
      <div className="border rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="font-bold">RDSI ID</TableHead>
                <TableHead className="font-bold">Road Type</TableHead>
                <TableHead className="font-bold">Road Name</TableHead>
                <TableHead className="font-bold">Road Width (M)</TableHead>
                <TableHead className="font-bold">Road Length (M)</TableHead>
                <TableHead className="font-bold">Road Median Available</TableHead>
                <TableHead className="font-bold">Road Pedestrian Available</TableHead>
                <TableHead className="font-bold">Road Street Light Available</TableHead>
                <TableHead className="font-bold">Road Under Ground Available</TableHead>
                <TableHead className="font-bold">Road Bus Shelter Available</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {roadData.map((road, index) => (
                <TableRow key={index} className={index % 2 === 0 ? 'bg-background' : 'bg-muted/20'}>
                  <TableCell>{road.rdsi_id || 'N/A'}</TableCell>
                  <TableCell>{road.road_type || 'N/A'}</TableCell>
                  <TableCell className="font-medium">{road.road_name || 'N/A'}</TableCell>
                  <TableCell>{road.road_width__m_ || 'N/A'}</TableCell>
                  <TableCell>{road.road_length__m_ || 'N/A'}</TableCell>
                  <TableCell>{road.road_median_available || 'N/A'}</TableCell>
                  <TableCell>{road.road_pedestrian_available || 'N/A'}</TableCell>
                  <TableCell>{road.road_street_light_available || 'N/A'}</TableCell>
                  <TableCell>{road.road_under_ground_available || 'N/A'}</TableCell>
                  <TableCell>{road.road_bus_shelter_available || 'N/A'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
};

export default RoadDataCoimbatore;
