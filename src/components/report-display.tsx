
'use client';

import { useRef, Fragment } from 'react';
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

interface ReportDisplayProps {
  report: HealthReportOutput;
  name: string;
}

export function ReportDisplay({ report, name }: ReportDisplayProps) {
  const reportContentRef = useRef<HTMLDivElement>(null);

  const handleSavePdf = () => {
    const input = reportContentRef.current;
    if (input) {
      // Temporarily change style for PDF generation to avoid issues with dark mode
      const originalBackgroundColor = input.style.backgroundColor;
      const originalColor = input.style.color;
      input.style.backgroundColor = 'white';
      input.style.color = 'black';
      
      const preElement = input.querySelector('pre');
      let originalPreBg = '';
      if(preElement) {
        originalPreBg = preElement.style.backgroundColor;
        preElement.style.backgroundColor = 'transparent';
      }

      html2canvas(input, {
         scale: 2, // Increase scale for better resolution
         useCORS: true,
         backgroundColor: '#ffffff'
        }).then((canvas) => {
        // Restore original styles
        input.style.backgroundColor = originalBackgroundColor;
        input.style.color = originalColor;
        if(preElement) {
            preElement.style.backgroundColor = originalPreBg;
        }

        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        const imgWidth = canvas.width;
        const imgHeight = canvas.height;
        const ratio = imgWidth / imgHeight;
        
        const widthInPdf = pdfWidth - 20; // margin 10mm on each side
        const heightInPdf = widthInPdf / ratio;

        let heightLeft = heightInPdf;
        let position = 10; // top margin

        pdf.addImage(imgData, 'PNG', 10, position, widthInPdf, heightInPdf);
        heightLeft -= (pdfHeight - 20); // page height with margin

        while (heightLeft > 0) {
          position = heightLeft - heightInPdf + 10; // move to next content block
          pdf.addPage();
          pdf.addImage(imgData, 'PNG', 10, position, widthInPdf, heightInPdf);
          heightLeft -= (pdfHeight - 20);
        }
        
        const fileName = `${name.toLowerCase().replace(/\s/g, '-')}-health-report.pdf`;
        pdf.save(fileName);
      });
    }
  };
  
  const renderReportContent = () => {
    const parts = report.report.split(/(<H>|<\/H>|<div.*?>|<\/div>)/g);
    let isDiv = false;
    let divStyle: React.CSSProperties = {};

    return parts.map((part, index) => {
      if (part.startsWith('<div')) {
        isDiv = true;
        const styleMatch = part.match(/style="([^"]*)"/);
        const style: React.CSSProperties = {};
        if (styleMatch) {
            styleMatch[1].split(';').forEach(s => {
                const [key, value] = s.split(':');
                if (key && value) {
                    (style as any)[key.trim().replace(/-([a-z])/g, g => g[1].toUpperCase())] = value.trim();
                }
            });
        }
        divStyle = style;
        return null;
      }
      if (part === '</div>') {
        isDiv = false;
        divStyle = {};
        return null;
      }
      if (isDiv) {
        // This is a simplified parser, might need to be more robust
        const content = part.replace(/<\/?b>/g, '').replace(/<\/?strong>/g, '');
        return <div key={index} style={divStyle}><strong>{content}</strong></div>
      }

      if (part === '<H>') {
        return null;
      }
      if (part === '</H>') {
        return null;
      }
      // Check if the previous part was <H>
      if (index > 0 && parts[index - 1] === '<H>') {
         return <strong key={index} className="text-primary">{part}</strong>;
      }
      return <Fragment key={index}>{part}</Fragment>;
    });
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
          <Button variant="outline">
            <Share2 className="mr-2" />
            Share
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div ref={reportContentRef} className="prose dark:prose-invert max-w-none p-4 bg-muted/30 rounded-lg">
            <pre className="whitespace-pre-wrap font-body text-base bg-transparent p-0 border-0">
                {renderReportContent()}
            </pre>
        </div>
      </CardContent>
    </Card>
  );
}
