
'use client';

import { useRef } from 'react';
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
import { Download, Share2 } from 'lucide-react';
import type { HealthReportOutput } from '@/ai/flows/generate-health-report';
import { useToast } from '@/hooks/use-toast';

interface ReportDisplayProps {
  report: HealthReportOutput;
  name: string;
}

export function ReportDisplay({ report, name }: ReportDisplayProps) {
  const reportContentRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const generatePdf = async (): Promise<jsPDF> => {
    const input = reportContentRef.current;
    if (!input) {
      throw new Error('Report content not found.');
    }

    // Clone the node to modify styles without affecting the displayed content
    const clone = input.cloneNode(true) as HTMLDivElement;
    clone.style.position = 'absolute';
    clone.style.left = '-9999px';
    clone.style.width = '800px'; // A fixed width for consistent PDF layout
    clone.style.padding = '20px';
    clone.style.backgroundColor = 'white';
    document.body.appendChild(clone);
    
    // Ensure all text is black for the PDF
    clone.querySelectorAll('*').forEach((el: any) => {
        el.style.color = 'black';
        // Specifically handle the green primary color for headings
        if (el.classList.contains('text-primary')) {
            el.style.color = '#16a34a'; // A standard green
        }
    });
    
    const canvas = await html2canvas(clone, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff'
    });
    
    // Clean up the cloned node
    document.body.removeChild(clone);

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


  const handleSavePdf = async () => {
    try {
      const pdf = await generatePdf();
      const fileName = `${name.toLowerCase().replace(/\s/g, '-')}-health-report.pdf`;
      pdf.save(fileName);
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast({
        variant: 'destructive',
        title: 'Error generating PDF',
        description: 'Could not generate the PDF. Please try again.',
      });
    }
  };

  const handleShare = async () => {
    try {
      const pdf = await generatePdf();
      const pdfBlob = pdf.output('blob');
      const fileName = `${name.toLowerCase().replace(/\s/g, '-')}-health-report.pdf`;
      const pdfFile = new File([pdfBlob], fileName, { type: 'application/pdf' });

      if (navigator.share && navigator.canShare({ files: [pdfFile] })) {
        await navigator.share({
          title: `Health Report for ${name}`,
          text: `Here is the health report for ${name}.`,
          files: [pdfFile],
        });
      } else {
        // Fallback for browsers that don't support sharing files
        toast({
          title: 'Sharing not supported',
          description: "Your browser doesn't support file sharing. The PDF will be downloaded instead.",
        });
        handleSavePdf();
      }
    } catch (error: any) {
        if (error.name !== 'AbortError') { // Don't show error if user cancels share
            console.error("Error sharing report:", error);
            toast({
                variant: 'destructive',
                title: 'Error sharing report',
                description: 'Could not share the report. Please try again.',
            });
        }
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
          <Button variant="outline" onClick={handleSavePdf}>
            <Download className="mr-2" />
            Save as PDF
          </Button>
          <Button variant="outline" onClick={handleShare}>
            <Share2 className="mr-2" />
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

    