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
}

export function ReportDisplay({ report }: ReportDisplayProps) {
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
          <Button variant="outline">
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
        <div className="prose prose-blue dark:prose-invert max-w-none p-4 bg-muted/30 rounded-lg">
            <pre className="whitespace-pre-wrap font-body text-base bg-transparent p-0 border-0">
                {report.report}
            </pre>
        </div>
      </CardContent>
    </Card>
  );
}
