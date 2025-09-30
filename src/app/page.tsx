
'use client';

import { useState, useEffect } from 'react';
import type { HealthReportInput, HealthReportOutput } from '@/ai/flows/generate-health-report';
import { HealthReportForm } from '@/components/health-report-form';
import { ReportDisplay } from '@/components/report-display';
import { handleGenerateReport, isApiKeySet } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';

export default function Home() {
  const [report, setReport] = useState<HealthReportOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasApiKey, setHasApiKey] = useState<boolean | null>(null);
  const [patientName, setPatientName] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    async function checkKey() {
      const { isSet } = await isApiKeySet();
      setHasApiKey(isSet);
    }
    checkKey();
  }, []);

  const handleFormSubmit = async (data: HealthReportInput) => {
    setIsLoading(true);
    setReport(null);
    setPatientName(data.name);
    try {
      const result = await handleGenerateReport(data);
      if (result.error) {
        toast({
          variant: 'destructive',
          title: 'An error occurred',
          description: result.error,
        });
      } else {
        setReport(result.data);
      }
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'An error occurred',
        description: 'Failed to generate health report. Please try again.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">
          Swasthya Sahayak
        </h1>
      </div>
      <p className="text-muted-foreground">
        Enter your health data below to generate a comprehensive health report in Hindi.
      </p>
      
      {hasApiKey === null && (
         <Card>
          <CardContent className="p-6">
            <Skeleton className="h-8 w-1/2 mb-4" />
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          </CardContent>
        </Card>
      )}
      {hasApiKey === true && <HealthReportForm onSubmit={handleFormSubmit} isLoading={isLoading} />}
      
      {(isLoading || report) && hasApiKey && <Separator className="my-8" />}

      {isLoading && (
        <Card>
          <CardContent className="p-6">
            <div className="space-y-4">
              <Skeleton className="h-8 w-1/2" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          </CardContent>
        </Card>
      )}

      {report && <ReportDisplay report={report} name={patientName} />}
    </div>
  );
}
