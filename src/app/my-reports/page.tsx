
'use client';

import { useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Eye, FolderClock, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';

type HealthReport = {
  id: string;
  patientName: string;
  createdAt: {
    seconds: number;
    nanoseconds: number;
  } | null;
};

export default function MyReportsPage() {
  const { user, firestore, isUserLoading } = useFirebase();

  const reportsQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return query(collection(firestore, `users/${user.uid}/healthReports`), orderBy('createdAt', 'desc'));
  }, [user, firestore]);

  const { data: reports, isLoading: areReportsLoading, error } = useCollection<HealthReport>(reportsQuery);

  const isLoading = isUserLoading || areReportsLoading;

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline flex items-center gap-2">
          <FolderClock className="w-8 h-8" />
          My Saved Reports
        </h1>
      </div>
      <p className="text-muted-foreground">
        Here are all the health reports you have generated and saved.
      </p>

      <Card>
        <CardHeader>
          <CardTitle>Report History</CardTitle>
          <CardDescription>A list of all your past health reports.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading && (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          )}

          {!isLoading && error && (
            <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>
                    Failed to load reports. Please try again later.
                </AlertDescription>
            </Alert>
          )}

          {!isLoading && !error && reports && reports.length === 0 && (
            <div className="text-center py-8">
                <p className="text-muted-foreground">You haven't generated any reports yet.</p>
                <Button asChild className="mt-4">
                    <Link href="/">Generate a Report</Link>
                </Button>
            </div>
          )}

          {!isLoading && !error && reports && reports.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Patient Name</TableHead>
                  <TableHead>Date Generated</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reports.map((report) => (
                  <TableRow key={report.id}>
                    <TableCell className="font-medium">{report.patientName}</TableCell>
                    <TableCell>
                      {report.createdAt
                        ? format(new Date(report.createdAt.seconds * 1000), 'PPP p')
                        : 'Date not available'}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/my-reports/${report.id}`}>
                          <Eye className="mr-2 h-4 w-4" />
                          View
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
