
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon, Loader2, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, parse, isValid } from 'date-fns';
import type { HealthReportInput } from '@/ai/flows/generate-health-report';
import React from 'react';

const formSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters.'),
  dateOfBirth: z.date({
    required_error: 'A date of birth is required.',
  }),
  gender: z.enum(['Male', 'Female', 'Other']),
  height: z.coerce.number().positive('Height must be a positive number.').optional().or(z.literal('')),
  weight: z.coerce.number().positive('Weight must be a positive number.').optional().or(z.literal('')),
  bodyFatPercentage: z.coerce.number().min(0, 'Cannot be negative.').max(100, 'Cannot exceed 100.').optional().or(z.literal('')),
  subcutaneousFat: z.coerce.number().min(0, 'Cannot be negative.').max(100, 'Cannot exceed 100.').optional().or(z.literal('')),
  bmi: z.coerce.number().positive('BMI must be a positive number.').optional().or(z.literal('')),
  bmr: z.coerce.number().int().positive('BMR must be a positive number.').optional().or(z.literal('')),
  visceralFat: z.coerce.number().positive('Visceral Fat must be a positive number.').optional().or(z.literal('')),
  bodyAge: z.coerce.number().int().positive('Body Age must be a positive number.').optional().or(z.literal('')),
  skeletalMusclePercentage: z.coerce.number().min(0, 'Cannot be negative.').max(100, 'Cannot exceed 100.').optional().or(z.literal('')),
  bloodSugar: z.coerce.number().positive('Blood Sugar must be a positive number.').optional().or(z.literal('')),
  systolicBP: z.coerce.number().int().positive('Systolic BP must be a positive integer.').optional().or(z.literal('')),
  diastolicBP: z.coerce.number().int().positive('Diastolic BP must be a positive integer.').optional().or(z.literal('')),
});

type FormValues = z.infer<typeof formSchema>;

interface HealthReportFormProps {
  onSubmit: (data: HealthReportInput) => void;
  isLoading: boolean;
}

function calculateAge(dob: Date) {
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age;
}

export function HealthReportForm({ onSubmit, isLoading }: HealthReportFormProps) {
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      gender: undefined,
      height: '',
      weight: '',
      bodyFatPercentage: '',
      subcutaneousFat: '',
      bmi: '',
      bmr: '',
      visceralFat: '',
      bodyAge: '',
      skeletalMusclePercentage: '',
      bloodSugar: '',
      systolicBP: '',
      diastolicBP: '',
    },
  });

  const handleFormSubmit = (values: FormValues) => {
    const age = calculateAge(values.dateOfBirth);
    const submissionData: HealthReportInput = {
      ...values,
      age,
      height: values.height || 0,
      weight: values.weight || 0,
      bodyFatPercentage: values.bodyFatPercentage || 0,
      subcutaneousFat: values.subcutaneousFat || 0,
      bmi: values.bmi || 0,
      bmr: values.bmr || 0,
      visceralFat: values.visceralFat || 0,
      bodyAge: values.bodyAge || 0,
      skeletalMusclePercentage: values.skeletalMusclePercentage || 0,
      bloodSugar: values.bloodSugar || 0,
      systolicBP: values.systolicBP || 0,
      diastolicBP: values.diastolicBP || 0,
    };
    onSubmit(submissionData);
  };

  return (
    <Card>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleFormSubmit)}>
          <CardHeader>
            <CardTitle>Health Data Input</CardTitle>
            <CardDescription>
              Fields marked with * are required. Others are optional.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name *</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Jane Doe" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="dateOfBirth"
              render={({ field }) => {
                const [inputValue, setInputValue] = React.useState(
                  field.value ? format(field.value, 'dd-MM-yyyy') : ''
                );

                React.useEffect(() => {
                  if (field.value) {
                    const formattedDate = format(field.value, 'dd-MM-yyyy');
                    if (inputValue !== formattedDate) {
                      setInputValue(formattedDate);
                    }
                  } else {
                     setInputValue('');
                  }
                }, [field.value]);

                const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
                  let value = e.target.value.replace(/[^0-9]/g, '');
                  if (inputValue.length > value.length && inputValue.slice(-1) === '-') {
                      // Handle backspace over hyphen
                      value = value.slice(0, value.length);
                  }
                  
                  if (value.length > 2 && value.length <= 4) {
                    value = `${value.slice(0, 2)}-${value.slice(2)}`;
                  } else if (value.length > 4) {
                    value = `${value.slice(0, 2)}-${value.slice(2, 4)}-${value.slice(4, 8)}`;
                  }

                  setInputValue(value);

                  const parsedDate = parse(value, 'dd-MM-yyyy', new Date());
                  if (isValid(parsedDate) && value.length === 10) {
                    field.onChange(parsedDate);
                  } else if (!value) {
                    field.onChange(undefined);
                  }
                };
                 const handleCalendarSelect = (date: Date | undefined) => {
                  field.onChange(date);
                  if (date) {
                    setInputValue(format(date, 'dd-MM-yyyy'));
                  }
                };

                return (
                  <FormItem>
                    <FormLabel>Date of Birth *</FormLabel>
                    <div className="relative">
                      <FormControl>
                        <Input
                          placeholder="DD-MM-YYYY"
                          value={inputValue}
                          onChange={handleInputChange}
                        />
                      </FormControl>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="ghost"
                            className={cn(
                              'absolute right-0 top-0 h-full px-3',
                              !field.value && 'text-muted-foreground'
                            )}
                          >
                            <CalendarIcon className="h-4 w-4 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={handleCalendarSelect}
                            disabled={(date) =>
                              date > new Date() || date < new Date('1900-01-01')
                            }
                            captionLayout="dropdown-buttons"
                            fromYear={1900}
                            toYear={new Date().getFullYear()}
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
                    <FormMessage />
                  </FormItem>
                );
              }}
            />
            <FormField
              control={form.control}
              name="gender"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Gender *</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select gender" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="Male">Male</SelectItem>
                      <SelectItem value="Female">Female</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="height"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Height (cm)</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="e.g., 175" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="weight"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Weight (kg)</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="e.g., 70" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="bodyFatPercentage"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Body Fat %</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="e.g., 22" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="subcutaneousFat"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Subcutaneous Fat %</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="e.g., 15" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="bmi"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>BMI</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="e.g., 22.9" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="bmr"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>BMR</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="e.g., 1600" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="visceralFat"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Visceral Fat</FormLabel>
                  <FormControl>
                    <Input type="number" step="0.1" placeholder="e.g., 8" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="bodyAge"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Body Age</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="e.g., 28" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="skeletalMusclePercentage"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Skeletal Muscle %</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="e.g., 35" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="bloodSugar"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Blood Sugar (Fasting) mg/dL</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="e.g., 90" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="systolicBP"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Systolic BP (mmHg)</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="e.g., 120" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="diastolicBP"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Diastolic BP (mmHg)</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="e.g., 80" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
          <CardFooter>
            <Button type="submit" disabled={isLoading} size="lg">
              {isLoading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="mr-2 h-4 w-4" />
              )}
              Generate Report
            </Button>
          </CardFooter>
        </form>
      </Form>
    </Card>
  );
}

    