
'use client';

import { useRef, useState } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, Share2, Loader2 } from 'lucide-react';
import type { HealthReportOutput } from '@/ai/flows/generate-health-report';
import { useToast } from '@/hooks/use-toast';

interface ReportDisplayProps {
  report: HealthReportOutput;
  name: string;
}

export function ReportDisplay({ report, name }: ReportDisplayProps) {
  const reportContentRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState<string | null>(null);

  const generatePdf = async (): Promise<Blob> => {
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const tempDiv = document.createElement('div');
    if (reportContentRef.current) {
        tempDiv.innerHTML = reportContentRef.current.innerHTML;
    } else {
        throw new Error('Report content ref not found');
    }
    
    // Find all section elements to process them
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

      // Take three sections at a time
      const chunk = sections.slice(i, i + 3);
      chunk.forEach(section => container.appendChild(section.cloneNode(true)));
      
      document.body.appendChild(container);

      // Apply styles for PDF
      container.querySelectorAll('*').forEach((el: any) => {
          el.style.color = 'black';
          if (el.classList.contains('text-primary')) {
              el.style.color = '#16a34a'; // Use a specific color for PDF consistency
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


  const handleSavePdf = async () => {
    setIsProcessing('download');
    try {
      const pdfBlob = await generatePdf();
      const url = URL.createObjectURL(pdfBlob);
      const a = document.createElement('a');
      a.href = url;
      const fileName = `${name.toLowerCase().replace(/\s/g, '-')}-health-report.pdf`;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast({
        title: 'Download Started',
        description: 'Your report is being downloaded.',
      });
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast({
        variant: 'destructive',
        title: 'Error generating PDF',
        description: 'Could not generate the PDF. Please try again.',
      });
    } finally {
        setIsProcessing(null);
    }
  };

  const handleShare = async () => {
    setIsProcessing('share');
    try {
      const pdfBlob = await generatePdf();
      const fileName = `${name.toLowerCase().replace(/\s/g, '-')}-health-report.pdf`;
      const pdfFile = new File([pdfBlob], fileName, { type: 'application/pdf' });

      if (navigator.share && navigator.canShare({ files: [pdfFile] })) {
        await navigator.share({
          title: `Health Report for ${name}`,
          text: `Here is the health report for ${name}.`,
          files: [pdfFile],
        });
      } else {
        toast({
          title: 'Sharing not supported',
          description: "Your browser doesn't support file sharing. The PDF will be downloaded instead.",
        });
        handleSavePdf();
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
    <Card>
      <CardHeader className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <CardTitle className="font-headline">Your Health Report</CardTitle>
          <CardDescription>
            Generated in Hindi.
          </CardDescription>
        </div>
        <div className="flex gap-2 shrink-0">
          <Button variant="outline" onClick={handleSavePdf} disabled={!!isProcessing}>
            {isProcessing === 'download' ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
                <Download className="mr-2" />
            )}
            Save as PDF
          </Button>
          <Button variant="outline" onClick={handleShare} disabled={true}>
            {isProcessing === 'share' ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
                <Share2 className="mr-2" />
            )}
            Share
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div ref={reportContentRef} className="prose dark:prose-invert max-w-none" dangerouslySetInnerHTML={{ __html: report.report }} />
      </CardContent>
    </Card>
  );
}
