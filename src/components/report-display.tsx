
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
    
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    
    const reportSections = Array.from(input.querySelectorAll('.report-section')) as HTMLElement[];

    for (let i = 0; i < reportSections.length; i += 2) {
        const container = document.createElement('div');
        container.style.width = `${input.offsetWidth}px`;
        
        const section1 = reportSections[i].cloneNode(true) as HTMLElement;
        container.appendChild(section1);

        if (i + 1 < reportSections.length) {
            const section2 = reportSections[i + 1].cloneNode(true) as HTMLElement;
            container.appendChild(section2);
        }
        
        document.body.appendChild(container);
        
        container.style.backgroundColor = 'white';
        container.style.color = 'black';
        container.querySelectorAll('*').forEach((el: any) => {
            el.style.color = 'black';
        });
         container.querySelectorAll('.text-primary').forEach((el: any) => {
            el.style.color = '#16a34a';
        });

        const canvas = await html2canvas(container, {
            scale: 2,
            useCORS: true,
            backgroundColor: '#ffffff',
        });
        
        document.body.removeChild(container);
        
        const imgData = canvas.toDataURL('image/png');
        const imgWidth = canvas.width;
        const imgHeight = canvas.height;
        const ratio = imgWidth / imgHeight;

        let widthInPdf = pdfWidth - 20;
        let heightInPdf = widthInPdf / ratio;
        
        if (i > 0) {
            pdf.addPage();
        }
        
        if (heightInPdf > pdfHeight - 20) {
            heightInPdf = pdfHeight - 20;
        }

        const y = (pdfHeight - heightInPdf) / 2;

        pdf.addImage(imgData, 'PNG', 10, y > 10 ? y : 10, widthInPdf, heightInPdf);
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
  
  const renderReportContent = () => {
    const mainHeaderMatch = report.report.match(/<H>================================<\/H>[\s\S]*?<H>--------------------------------<\/H>/);
    const mainHeader = mainHeaderMatch ? mainHeaderMatch[0] : '';
    
    const restOfReport = mainHeaderMatch ? report.report.substring(mainHeaderMatch[0].length) : report.report;
    const sections = restOfReport.split('<H>---').filter(s => s.trim() !== '');
    
    const renderStyledPart = (section: string) => {
        const parts = section.split(/(<H>|<\/H>|<div.*?>|<\/div>)/g);
        let isDiv = false;
        let divStyle: React.CSSProperties = {};

        return (
             <pre className="whitespace-pre-wrap font-body text-base bg-transparent p-0 border-0">
                {parts.map((part, index) => {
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
                        const content = part.replace(/<\/?b>/g, '').replace(/<\/?strong>/g, '');
                        return <div key={index} style={divStyle}><strong>{content}</strong></div>
                    }

                    if (part === '<H>') {
                        return null;
                    }
                    if (part === '</H>') {
                        return null;
                    }
                    if (index > 0 && parts[index - 1] === '<H>') {
                        return <strong key={index} className="text-primary">{part}</strong>;
                    }
                    return <Fragment key={index}>{part}</Fragment>;
                })}
            </pre>
        );
    };

    return (
        <>
            <div className="report-section mb-4 p-4 bg-muted/30 rounded-lg">
                {renderStyledPart(mainHeader)}
            </div>
            {sections.map((section, index) => (
                 <div key={index} className="report-section mb-4 p-4 bg-muted/30 rounded-lg">
                    {renderStyledPart(section)}
                 </div>
            ))}
        </>
    );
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
        <div ref={reportContentRef} className="prose dark:prose-invert max-w-none">
            {renderReportContent()}
        </div>
      </CardContent>
    </Card>
  );
}
