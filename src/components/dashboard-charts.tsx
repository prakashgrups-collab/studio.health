'use client';

import { Bar, BarChart, Line, LineChart, XAxis, YAxis } from 'recharts';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartConfig,
  ChartLegend,
  ChartLegendContent,
} from '@/components/ui/chart';

const weightChartData = [
  { month: 'January', weight: 80 },
  { month: 'February', weight: 79.5 },
  { month: 'March', weight: 79 },
  { month: 'April', weight: 78 },
  { month: 'May', weight: 77.5 },
  { month: 'June', weight: 77 },
];

const weightChartConfig = {
  weight: {
    label: 'Weight (kg)',
    color: 'hsl(var(--chart-1))',
  },
} satisfies ChartConfig;

const compositionChartData = [
  { metric: 'Body Fat', percentage: 22, fill: 'var(--color-fat)' },
  { metric: 'Muscle', percentage: 45, fill: 'var(--color-muscle)' },
  { metric: 'Water', percentage: 55, fill: 'var(--color-water)' },
  { metric: 'Bone', percentage: 4, fill: 'var(--color-bone)' },
];

const compositionChartConfig = {
  percentage: {
    label: 'Percentage (%)',
  },
  fat: {
    label: 'Body Fat',
    color: 'hsl(var(--chart-2))',
  },
  muscle: {
    label: 'Muscle',
    color: 'hsl(var(--chart-1))',
  },
  water: {
    label: 'Water',
    color: 'hsl(var(--chart-3))',
  },
  bone: {
    label: 'Bone',
    color: 'hsl(var(--chart-4))',
  },
} satisfies ChartConfig;

export function DashboardCharts() {
  return (
    <div className="grid gap-6 sm:grid-cols-1 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Weight Trend</CardTitle>
          <CardDescription>Your weight change over the last 6 months.</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={weightChartConfig} className="h-[250px] w-full">
            <LineChart
              accessibilityLayer
              data={weightChartData}
              margin={{
                left: 12,
                right: 12,
              }}
            >
              <XAxis
                dataKey="month"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                tickFormatter={(value) => value.slice(0, 3)}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                domain={['dataMin - 2', 'dataMax + 2']}
              />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent indicator="line" />}
              />
              <Line
                dataKey="weight"
                type="natural"
                stroke="var(--color-weight)"
                strokeWidth={2}
                dot={{
                  fill: 'var(--color-weight)',
                }}
                activeDot={{
                  r: 6,
                }}
              />
            </LineChart>
          </ChartContainer>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Body Composition</CardTitle>
          <CardDescription>A breakdown of your current body composition.</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={compositionChartConfig} className="h-[250px] w-full">
            <BarChart accessibilityLayer data={compositionChartData} layout="vertical">
              <XAxis type="number" hide />
              <YAxis
                dataKey="metric"
                type="category"
                tickLine={false}
                tickMargin={10}
                axisLine={false}
                className="capitalize"
              />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent hideLabel />}
              />
               <ChartLegend content={<ChartLegendContent />} />
              <Bar
                dataKey="percentage"
                radius={5}
                layout="vertical"
              />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  );
}
