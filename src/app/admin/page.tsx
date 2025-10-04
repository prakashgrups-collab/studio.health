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
    const [isAdmin, setIsAdmin] = useState(false);

    // Effect to check user status and admin privileges
    useEffect(() => {
        if (!isUserLoading) {
            if (!user) {
                router.push('/login');
                return;
            }
            if (user.uid === ADMIN_UID) {
                setIsAdmin(true);
            } else {
                toast({ variant: 'destructive', title: 'Unauthorized', description: 'You do not have access to this page.' });
                router.push('/');
            }
        }
    }, [isUserLoading, user, router, toast]);

    // Construct the query ONLY when we are sure the user is an admin.
    const subscriptionsQuery = useMemoFirebase(() => {
        // Return null if not admin, preventing the query from running prematurely.
        if (!firestore || !isAdmin) return null;
        return query(
            collectionGroup(firestore, 'subscriptions'),
            where('status', '==', 'pending')
        );
    }, [firestore, isAdmin]); // This now correctly depends on `isAdmin`.

    // The useCollection hook will now wait until `subscriptionsQuery` is not null.
    const { data: subscriptionDocs, isLoading: isSubscriptionsLoading } = useCollection(subscriptionsQuery);
    
    // Effect to process the documents returned from the real-time query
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
    };

    // Combined loading state
    const isLoading = isUserLoading || (isAdmin && isSubscriptionsLoading && pendingSubscriptions.length === 0);

    // Initial loading skeleton before we know if the user is an admin
    if (isUserLoading || !isAdmin) {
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
                            {isLoading ? (
                                 Array.from({ length: 3 }).map((_, i) => (
                                    <TableRow key={i}>
                                        <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                                        <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                                        <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                                        <TableCell><Skeleton className="h-6 w-16 rounded-full" /></TableCell>
                                        <TableCell className="text-right"><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                                    </TableRow>
                                ))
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
