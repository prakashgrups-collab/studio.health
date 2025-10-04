'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { collectionGroup, doc, query, where, serverTimestamp } from 'firebase/firestore';
import { useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

// This is the UID of the admin user account.
const ADMIN_UID = "7IM30viO1Dc1FQJdmsQqtY3BNf03";

interface PendingSubscription {
    id: string; // This is the subscription document ID
    userId: string;
    email: string;
    name: string;
    requestDate: string;
}

export default function AdminPage() {
    const { firestore, user, isUserLoading } = useFirebase();
    const router = useRouter();
    const { toast } = useToast();
    const [pendingSubscriptions, setPendingSubscriptions] = useState<PendingSubscription[]>([]);

    // Only run this if we are the admin user
    const subscriptionsQuery = useMemoFirebase(() => {
        if (!firestore || !user || user.uid !== ADMIN_UID) return null;
        return query(
            collectionGroup(firestore, 'subscriptions'),
            where('status', '==', 'pending')
        );
    }, [firestore, user]);

    const { data: subscriptionDocs, isLoading: isSubscriptionsLoading } = useCollection(subscriptionsQuery);

    useEffect(() => {
        if (!isUserLoading) {
            if (!user) {
                router.push('/login');
                return;
            }
            if (user.uid !== ADMIN_UID) {
                toast({ variant: 'destructive', title: 'Unauthorized', description: 'You do not have access to this page.' });
                router.push('/');
            }
        }
    }, [isUserLoading, user, router, toast]);
    
    useEffect(() => {
        if (subscriptionDocs) {
            const pending = subscriptionDocs.map(doc => {
                 const userId = doc.ref.parent.parent?.id;
                 return {
                    id: doc.id,
                    userId: userId!,
                    email: doc.userEmail || 'No Email',
                    name: doc.userName || 'No Name',
                    requestDate: doc.requestDate?.toDate().toLocaleDateString() || 'N/A',
                }
            }).filter(sub => sub.userId); // Ensure we have a userId
            setPendingSubscriptions(pending);
        } else {
            setPendingSubscriptions([]);
        }
    }, [subscriptionDocs]);

    const handleApprove = (userId: string, subscriptionId: string) => {
        if (!firestore) return;

        const userProfileRef = doc(firestore, 'users', userId);
        const subscriptionRef = doc(firestore, 'users', userId, 'subscriptions', subscriptionId);

        const endDate = new Date();
        endDate.setFullYear(endDate.getFullYear() + 1);

        updateDocumentNonBlocking(userProfileRef, { hasActiveSubscription: true });
        updateDocumentNonBlocking(subscriptionRef, {
            status: 'active',
            startDate: serverTimestamp(),
            endDate,
         });

        toast({ title: 'Success', description: 'Subscription approved.' });
        // Optimistically remove from local state for instant UI update
        setPendingSubscriptions(prev => prev.filter(sub => sub.id !== subscriptionId));
    };

    const isLoading = isUserLoading || (user?.uid === ADMIN_UID && isSubscriptionsLoading);

    if (isLoading && pendingSubscriptions.length === 0) {
        return (
            <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
                <Card>
                    <CardHeader>
                        <Skeleton className="h-8 w-1/3" />
                        <Skeleton className="h-4 w-1/2" />
                    </CardHeader>
                    <CardContent>
                       <div className="space-y-2">
                           <Skeleton className="h-12 w-full" />
                           <Skeleton className="h-12 w-full" />
                           <Skeleton className="h-12 w-full" />
                       </div>
                    </CardContent>
                </Card>
            </div>
        );
    }
    
    // Non-admin users are redirected, but we can show a message just in case.
    if (!isUserLoading && user?.uid !== ADMIN_UID) {
        return (
             <div className="flex items-center justify-center min-h-screen">
                <p>Redirecting...</p>
            </div>
        );
    }
    
    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
            <Card>
                <CardHeader>
                    <CardTitle>Admin Dashboard</CardTitle>
                    <CardDescription>Manage pending subscription requests. New requests will appear here in real-time.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Email</TableHead>
                                <TableHead>Request Date</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Action</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading && pendingSubscriptions.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5}>
                                         <div className="space-y-2">
                                           <Skeleton className="h-12 w-full" />
                                       </div>
                                    </TableCell>
                                </TableRow>
                            ) : pendingSubscriptions.length > 0 ? (
                                pendingSubscriptions.map((sub) => (
                                <TableRow key={sub.id}>
                                    <TableCell className="font-medium">{sub.name}</TableCell>
                                    <TableCell>{sub.email}</TableCell>
                                    <TableCell>{sub.requestDate}</TableCell>
                                    <TableCell><Badge variant="secondary">Pending</Badge></TableCell>
                                    <TableCell className="text-right">
                                        <Button size="sm" onClick={() => handleApprove(sub.userId, sub.id)}>Approve</Button>
                                    </TableCell>
                                </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center h-24">No pending requests.</TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
