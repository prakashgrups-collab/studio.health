
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { doc } from 'firebase/firestore';
import type { HealthReportInput, HealthReportOutput } from '@/ai/flows/generate-health-report';
import { HealthReportForm } from '@/components/health-report-form';
import { ReportDisplay } from '@/components/report-display';
import { handleGenerateReport } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { useFirebase, useDoc, useMemoFirebase } from '@/firebase';

export default function Home() {
  const [report, setReport] = useState<HealthReportOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [patientName, setPatientName] = useState('');
  const { toast } = useToast();
  const { isUserLoading, user, firestore } = useFirebase();
  const router = useRouter();
  const [isSubscriptionLoading, setSubscriptionLoading] = useState(true);

  const userProfileRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const { data: userProfile, isLoading: isUserProfileLoading } = useDoc(userProfileRef);

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [isUserLoading, user, router]);

  useEffect(() => {
    if (!isUserProfileLoading) {
      setSubscriptionLoading(false);
      if (userProfile && !userProfile.hasActiveSubscription) {
        router.push('/subscribe');
      }
    }
  }, [isUserProfileLoading, userProfile, router]);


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
  
  if (isUserLoading || isSubscriptionLoading || isUserProfileLoading || !userProfile?.hasActiveSubscription) {
    return (
      <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
        <div className="flex items-center justify-between space-y-2">
          <Skeleton className="h-8 w-1/3" />
        </div>
        <Skeleton className="h-4 w-1/2" />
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
      </div>
    );
  }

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
      
      <HealthReportForm onSubmit={handleFormSubmit} isLoading={isLoading} />
      
      {(isLoading || report) && <Separator className="my-8" />}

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
