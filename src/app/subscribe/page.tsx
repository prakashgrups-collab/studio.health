
'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { doc, updateDoc } from 'firebase/firestore';
import { useFirebase } from '@/firebase';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Loader2, CreditCard } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';

export default function SubscribePage() {
  const { isUserLoading, user, firestore } = useFirebase();
  const router = useRouter();
  const { toast } = useToast();
  const [isActivating, setIsActivating] = useState(false);
  const upiId = 'shlokshukla1001@okaxis';
  const upiUrl = `upi://pay?pa=${upiId}&pn=Swasthya%20Sahayak&am=200&cu=INR&tn=Swasthya%20Sahayak%20Subscription`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiUrl)}`;


  useEffect(() => {
    // If the user is logged in and already has an active subscription, redirect them.
    if (!isUserLoading && user) {
      const userDocRef = doc(firestore, 'users', user.uid);
      // This is a simplified check. A real app might have this on the user object already.
      // For now, we assume if they land here, they need to subscribe unless proven otherwise.
      // A full implementation would involve reading the user profile document.
    } else if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [isUserLoading, user, router, firestore]);

  const handleActivateSubscription = async () => {
    if (!user) {
      toast({
        variant: 'destructive',
        title: 'Not Logged In',
        description: 'You must be logged in to activate a subscription.',
      });
      return;
    }
    setIsActivating(true);
    try {
      const userDocRef = doc(firestore, 'users', user.uid);
      // In a real app, this would be triggered after a successful payment via a webhook.
      // Here, we simulate it on button click.
      await updateDoc(userDocRef, { hasActiveSubscription: true });
      toast({
        title: 'Subscription Activated!',
        description: 'Welcome! You now have full access.',
      });
      router.push('/');
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Activation Failed',
        description: error.message || 'Could not activate the subscription.',
      });
    } finally {
      setIsActivating(false);
    }
  };

  if (isUserLoading || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen p-4">
        <Card className="w-[400px]">
          <CardHeader>
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-10 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CreditCard className="mx-auto h-12 w-12 text-primary" />
          <CardTitle className="mt-4 text-2xl font-bold">Activate Your Subscription</CardTitle>
          <CardDescription>
            Scan the QR code or use the UPI ID to pay.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4">
           <div className="p-4 bg-muted/50 rounded-lg w-full">
                <div className="flex justify-center">
                   <Image 
                     src={qrCodeUrl}
                     alt="UPI QR Code" 
                     width={200}
                     height={200}
                     className="rounded-md"
                     data-ai-hint="qr code"
                    />
                </div>
                <div className="text-center mt-4">
                    <p className="text-sm text-muted-foreground">Or pay to UPI ID:</p>
                    <p className="font-mono text-lg font-semibold">{upiId}</p>
                </div>
            </div>
            <div className="text-center w-full">
                <p className="text-sm text-muted-foreground">Monthly Plan</p>
                <p className="text-4xl font-bold">₹200<span className="text-lg font-normal text-muted-foreground">/month</span></p>
            </div>
        </CardContent>
        <CardFooter className="flex-col gap-4">
          <p className="text-xs text-muted-foreground text-center">After payment, click the button below to activate your subscription.</p>
          <Button onClick={handleActivateSubscription} className="w-full" disabled={isActivating}>
            {isActivating ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              'Activate Subscription'
            )}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
