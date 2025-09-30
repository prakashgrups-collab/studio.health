
'use client';

import { useState, useEffect } from 'react';
import type { HealthReportInput, HealthReportOutput } from '@/ai/flows/generate-health-report';
import { HealthReportForm } from '@/components/health-report-form';
import { ReportDisplay } from '@/components/report-display';
import { handleGenerateReport, isApiKeySet } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Terminal } from 'lucide-react';

export default function Home() {
  const [report, setReport] = useState<HealthReportOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasApiKey, setHasApiKey] = useState<boolean | null>(null);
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
  
  const ApiKeyMissing = () => (
    <Alert variant="destructive">
      <Terminal className="h-4 w-4" />
      <AlertTitle>Missing Gemini API Key</AlertTitle>
      <AlertDescription>
        <p>To use the AI features of this app, you need a Gemini API key.</p>
        <ol className="list-decimal pl-5 mt-2 space-y-1">
            <li>
              Visit{' '}
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium underline"
              >
                Google AI Studio
              </a>{' '}
              to create an API key.
            </li>
            <li>
              Create a file named <code>.env.local</code> in the root of your project.
            </li>
            <li>
              Add the following line to your <code>.env.local</code> file:
              <pre className="p-2 my-2 rounded-md bg-gray-800 text-white font-mono text-sm">
                GEMINI_API_KEY=YOUR_API_KEY_HERE
              </pre>
            </li>
            <li>Restart your development server.</li>
          </ol>
      </AlertDescription>
    </Alert>
  );

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">
          Swasthya Sahayak
        </h1>
      </div>
      <p className="text-muted-foreground">
        Enter your health data below to generate a comprehensive, AI-powered
        health report in Hindi.
      </p>
      
      {hasApiKey === false && <ApiKeyMissing />}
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

      {report && <ReportDisplay report={report} />}
    </div>
  );
}
