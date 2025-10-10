
'use client';

import { useState, useMemo } from 'react';
import { useFirebase, useCollection, useMemoFirebase, deleteDocumentNonBlocking } from '@/firebase';
import { collection, query, orderBy, doc } from 'firebase/firestore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Eye, FolderClock, AlertCircle, Download, Share2, Package, Loader2, Search, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Checkbox } from '@/components/ui/checkbox';
import JSZip from 'jszip';
import { Input } from '@/components/ui/input';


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
  const [selectedReports, setSelectedReports] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [reportsToDelete, setReportsToDelete] = useState<string[]>([]);


  const reportsQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return query(collection(firestore, `users/${user.uid}/healthReports`), orderBy('createdAt', 'desc'));
  }, [user, firestore]);

  const { data: reports, isLoading: areReportsLoading, error } = useCollection<HealthReport>(reportsQuery);

  const filteredReports = useMemo(() => {
    if (!reports) return [];
    return reports.filter(report => 
      report.patientName.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [reports, searchTerm]);

  const isLoading = isUserLoading || areReportsLoading;

  const handleSelectAll = (checked: boolean) => {
    if (checked && filteredReports) {
      setSelectedReports(filteredReports.map(r => r.id));
    } else {
      setSelectedReports([]);
    }
  };

  const handleSelectOne = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedReports(prev => [...prev, id]);
    } else {
      setSelectedReports(prev => prev.filter(reportId => reportId !== id));
    }
  };

  const generatePdf = async (report: HealthReport): Promise<Blob> => {
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = report.report;
  
    const sections = Array.from(tempDiv.querySelectorAll('.report-section'));
  
    for (let i = 0; i < sections.length; i += 3) {
      if (i > 0) {
        pdf.addPage();
      }
      const container = document.createElement('div');
      container.style.position = 'absolute';
      container.style.left = '-9999px';
      container.style.width = '800px';
      container.style.padding = '20px';
      container.style.backgroundColor = 'white';
      container.style.fontFamily = "'PT Sans', sans-serif";
      
      const chunk = sections.slice(i, i + 3);
      chunk.forEach(section => container.appendChild(section.cloneNode(true)));
      
      document.body.appendChild(container);
  
      container.querySelectorAll('*').forEach((el: any) => {
        el.style.color = 'black';
        if (el.classList.contains('text-primary')) {
          el.style.color = '#16a34a';
        }
        if (el.tagName === 'PRE') {
          el.style.whiteSpace = 'pre-wrap';
          el.style.wordWrap = 'break-word';
        }
      });
  
      const canvas = await html2canvas(container, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        windowWidth: container.scrollWidth,
        windowHeight: container.scrollHeight,
      });
  
      document.body.removeChild(container);
  
      const imgData = canvas.toDataURL('image/png');
      const imgProps = pdf.getImageProperties(imgData);
      const imgHeight = (imgProps.height * pdfWidth) / imgProps.width;
      const pdfHeight = pdf.internal.pageSize.getHeight();
      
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
    }
    
    return pdf.output('blob');
  };

  const handleDownload = async (report: HealthReport) => {
    setIsProcessing(report.id);
    try {
      const pdfBlob = await generatePdf(report);
      const url = URL.createObjectURL(pdfBlob);
      const a = document.createElement('a');
      a.href = url;
      const fileName = `${report.patientName.toLowerCase().replace(/\s/g, '-')}-health-report.pdf`;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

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
      const pdfBlob = await generatePdf(report);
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
        const url = URL.createObjectURL(pdfBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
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

  const handleBulkDownload = async () => {
    if (selectedReports.length === 0 || !reports) return;
    setIsProcessing('bulk-download');
    
    try {
      const zip = new JSZip();
      for (const reportId of selectedReports) {
        const report = reports.find(r => r.id === reportId);
        if (report) {
          const pdfBlob = await generatePdf(report);
          const fileName = `${report.patientName.toLowerCase().replace(/\s/g, '-')}-health-report.pdf`;
          zip.file(fileName, pdfBlob);
        }
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'health-reports.zip';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({ title: 'Success', description: `${selectedReports.length} reports downloaded.` });

    } catch (error) {
       console.error("Error generating zip:", error);
      toast({
        variant: 'destructive',
        title: 'Error creating zip file',
        description: 'Could not download the reports. Please try again.',
      });
    } finally {
      setIsProcessing(null);
      setSelectedReports([]);
    }
  };

  const handleDeleteRequest = (reportIds: string[]) => {
    setReportsToDelete(reportIds);
    setIsDeleteDialogOpen(true);
  };

  const handleConfirmDelete = () => {
    if (!user || !firestore || reportsToDelete.length === 0) return;

    reportsToDelete.forEach(reportId => {
      const reportRef = doc(firestore, `users/${user.uid}/healthReports`, reportId);
      deleteDocumentNonBlocking(reportRef);
    });

    toast({
      title: `${reportsToDelete.length} report(s) deleted.`,
      description: 'The selected reports have been removed.',
    });

    // Reset states
    setIsDeleteDialogOpen(false);
    setSelectedReports(prev => prev.filter(id => !reportsToDelete.includes(id)));
    setReportsToDelete([]);
  };


  return (
    <>
    <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. This will permanently delete{' '}
            {reportsToDelete.length} report(s).
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleConfirmDelete} className="bg-destructive hover:bg-destructive/90">
            Yes, delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline flex items-center gap-2">
          <FolderClock className="w-8 h-8" />
          My Saved Reports
        </h1>
        <div className="flex gap-2">
            {selectedReports.length > 0 && (
              <>
              <Button onClick={handleBulkDownload} disabled={!!isProcessing}>
                {isProcessing === 'bulk-download' ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                    <Package className="mr-2 h-4 w-4" />
                )}
                Download ({selectedReports.length})
              </Button>
               <Button variant="destructive" onClick={() => handleDeleteRequest(selectedReports)} disabled={!!isProcessing}>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete ({selectedReports.length})
                </Button>
              </>
            )}
        </div>
      </div>
      <p className="text-muted-foreground">
        Here are all the health reports you have generated and saved.
      </p>

      <Card>
        <CardHeader>
          <CardTitle>Report History</CardTitle>
          <CardDescription>A list of all your past health reports.</CardDescription>
           <div className="relative pt-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search by patient name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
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
          
          {!isLoading && !error && filteredReports.length === 0 && reports && reports.length > 0 && (
            <div className="text-center py-8">
                <p className="text-muted-foreground">No reports found for "{searchTerm}".</p>
            </div>
          )}

          {!isLoading && !error && filteredReports.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                   <TableHead className="w-[50px]">
                    <Checkbox
                      checked={selectedReports.length === filteredReports.length && filteredReports.length > 0}
                      onCheckedChange={handleSelectAll}
                      aria-label="Select all"
                    />
                  </TableHead>
                  <TableHead>Patient Name</TableHead>
                  <TableHead>Date Generated</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredReports.map((report) => (
                  <TableRow key={report.id} data-state={selectedReports.includes(report.id) && "selected"}>
                     <TableCell>
                      <Checkbox
                        checked={selectedReports.includes(report.id)}
                        onCheckedChange={(checked) => handleSelectOne(report.id, !!checked)}
                        aria-label={`Select report for ${report.patientName}`}
                      />
                    </TableCell>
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
                          disabled={isProcessing === report.id || isProcessing === 'bulk-download'}
                        >
                          <Download className="mr-2 h-4 w-4" />
                           {isProcessing === report.id ? 'Downloading...' : 'Download'}
                      </Button>
                      <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleShare(report)}
                          disabled={true}
                        >
                          <Share2 className="mr-2 h-4 w-4" />
                          {isProcessing === report.id ? 'Sharing...' : 'Share'}
                      </Button>
                      <Button 
                          variant="destructive" 
                          size="sm"
                          onClick={() => handleDeleteRequest([report.id])}
                          disabled={!!isProcessing}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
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
    </>
  );
}
