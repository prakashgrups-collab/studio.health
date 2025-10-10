
'use client';

import { useParams } from 'next/navigation';
import { useFirebase, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { ReportDisplay } from '@/components/report-display';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import type { HealthReportOutput } from '@/ai/flows/generate-health-report';

type StoredReport = HealthReportOutput & {
  patientName: string;
};

export default function ReportViewerPage() {
  const { reportId } = useParams();
  const { user, firestore, isUserLoading } = useFirebase();

  const reportRef = useMemoFirebase(() => {
    if (!user || !firestore || !reportId) return null;
    return doc(firestore, `users/${user.uid}/healthReports`, reportId as string);
  }, [user, firestore, reportId]);

  const { data: report, isLoading: isReportLoading, error } = useDoc<StoredReport>(reportRef);

  const isLoading = isUserLoading || isReportLoading;

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <Button asChild variant="outline">
          <Link href="/my-reports">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to My Reports
          </Link>
        </Button>
      </div>

      {isLoading && (
        <div className="space-y-4">
          <Skeleton className="h-12 w-1/4" />
          <Skeleton className="h-8 w-1/3" />
          <Skeleton className="h-64 w-full" />
        </div>
      )}

      {!isLoading && error && (
         <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error Loading Report</AlertTitle>
            <AlertDescription>
                Could not load the requested report. It may have been deleted or you may not have permission to view it.
            </AlertDescription>
        </Alert>
      )}

      {!isLoading && !report && !error && (
        <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Report Not Found</AlertTitle>
            <AlertDescription>
                The report you are looking for does not exist.
            </AlertDescription>
        </Alert>
      )}

      {!isLoading && report && (
        <ReportDisplay report={{ report: report.report }} name={report.patientName} />
      )}
    </div>
  );
}
