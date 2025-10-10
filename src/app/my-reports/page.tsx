
'use client';

import { useState } from 'react';
import { useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Eye, FolderClock, AlertCircle, Download, Share2 } from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

type HealthReport = {
  id: string;
  patientName: string;
  report: string;
  createdAt: {
    seconds: number;
    nanoseconds: number;
  } | null;
};

export default function MyReportsPage() {
  const { user, firestore, isUserLoading } = useFirebase();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState<string | null>(null);


  const reportsQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return query(collection(firestore, `users/${user.uid}/healthReports`), orderBy('createdAt', 'desc'));
  }, [user, firestore]);

  const { data: reports, isLoading: areReportsLoading, error } = useCollection<HealthReport>(reportsQuery);

  const isLoading = isUserLoading || areReportsLoading;

  const generatePdf = async (report: HealthReport): Promise<jsPDF> => {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = report.report;
    tempDiv.style.position = 'absolute';
    tempDiv.style.left = '-9999px';
    tempDiv.style.width = '800px'; 
    tempDiv.style.padding = '20px';
    tempDiv.style.backgroundColor = 'white';
    document.body.appendChild(tempDiv);
  
    // Ensure all styles are applied
    const elements = tempDiv.querySelectorAll('*');
    elements.forEach((el: any) => {
      el.style.color = 'black';
      if (el.classList.contains('text-primary')) {
        el.style.color = '#16a34a';
      }
    });

    const canvas = await html2canvas(tempDiv, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
    });
    
    document.body.removeChild(tempDiv);

    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const imgData = canvas.toDataURL('image/png');
    const imgProps = pdf.getImageProperties(imgData);
    const imgHeight = (imgProps.height * pdfWidth) / imgProps.width;
    let heightLeft = imgHeight;
    let position = 0;
    
    pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
    heightLeft -= pdfHeight;

    while (heightLeft > 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
      heightLeft -= pdfHeight;
    }
    
    return pdf;
  };

  const handleDownload = async (report: HealthReport) => {
    setIsProcessing(report.id);
    try {
      const pdf = await generatePdf(report);
      const fileName = `${report.patientName.toLowerCase().replace(/\s/g, '-')}-health-report.pdf`;
      pdf.save(fileName);
      toast({ title: 'Success', description: 'Report downloaded.' });
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast({
        variant: 'destructive',
        title: 'Error generating PDF',
        description: 'Could not download the report. Please try again.',
      });
    } finally {
      setIsProcessing(null);
    }
  };

  const handleShare = async (report: HealthReport) => {
    setIsProcessing(report.id);
     try {
      const pdf = await generatePdf(report);
      const pdfBlob = pdf.output('blob');
      const fileName = `${report.patientName.toLowerCase().replace(/\s/g, '-')}-health-report.pdf`;
      const pdfFile = new File([pdfBlob], fileName, { type: 'application/pdf' });

      if (navigator.share && navigator.canShare({ files: [pdfFile] })) {
        await navigator.share({
          title: `Health Report for ${report.patientName}`,
          text: `Here is the health report for ${report.patientName}.`,
          files: [pdfFile],
        });
      } else {
        toast({
          title: 'Sharing not supported',
          description: "Your browser doesn't support file sharing. The PDF will be downloaded instead.",
        });
        handleDownload(report);
      }
    } catch (error: any) {
        if (error.name !== 'AbortError') { 
            console.error("Error sharing report:", error);
            toast({
                variant: 'destructive',
                title: 'Error sharing report',
                description: 'Could not share the report. Please try again.',
            });
        }
    } finally {
      setIsProcessing(null);
    }
  };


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
                    <TableCell className="text-right space-x-2">
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/my-reports/${report.id}`}>
                          <Eye className="mr-2 h-4 w-4" />
                          View
                        </Link>
                      </Button>
                       <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => handleDownload(report)}
                          disabled={isProcessing === report.id}
                        >
                          <Download className="mr-2 h-4 w-4" />
                           {isProcessing === report.id ? 'Downloading...' : 'Download'}
                      </Button>
                      <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleShare(report)}
                          disabled={isProcessing === report.id}
                        >
                          <Share2 className="mr-2 h-4 w-4" />
                          {isProcessing === report.id ? 'Sharing...' : 'Share'}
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

    