
'use client';

import { DashboardCharts } from "@/components/dashboard-charts";

export default function DashboardPage() {
  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
       <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">
          Progress Dashboard
        </h1>
      </div>
      <p className="text-muted-foreground">
        Visualize your health journey. Here's a look at your progress over time.
      </p>
      <DashboardCharts />
    </div>
  );
}
