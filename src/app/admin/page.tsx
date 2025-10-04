'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { collectionGroup, doc, getDocs, query, serverTimestamp, where } from 'firebase/firestore';
import { useFirebase } from '@/firebase';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { FirestorePermissionError, errorEmitter } from '@/firebase';

// This is the UID of the admin user account.
const ADMIN_UID = "7IM30viO1Dc1FQJdmsQqtY3BNf03";

interface PendingSubscription {
    id: string; // user id
    email: string;
    name: string;
    requestDate: string;
    subscriptionId: string;
}

export default function AdminPage() {
    const { firestore, user, isUserLoading } = useFirebase();
    const router = useRouter();
    const { toast } = useToast();
    const [isLoading, setIsLoading] = useState(true);
    const [pendingSubscriptions, setPendingSubscriptions] = useState<PendingSubscription[]>([]);

    useEffect(() => {
        if (!isUserLoading) {
            if (!user) {
                router.push('/login');
                return;
            }
            if (user.uid !== ADMIN_UID) {
                toast({ variant: 'destructive', title: 'Unauthorized', description: 'You do not have access to this page.' });
                router.push('/');
            } else {
                fetchPendingSubscriptions();
            }
        }
    }, [isUserLoading, user, router, toast]);

    const fetchPendingSubscriptions = async () => {
        if (!firestore) return;
        setIsLoading(true);
        
        const subscriptionsQuery = query(
            collectionGroup(firestore, 'subscriptions'),
            where('status', '==', 'pending')
        );

        getDocs(subscriptionsQuery).then(querySnapshot => {
            const pending: PendingSubscription[] = [];
            for (const docSnapshot of querySnapshot.docs) {
                const data = docSnapshot.data();
                const userId = docSnapshot.ref.parent.parent?.id;
                if (userId) {
                    pending.push({
                        id: userId,
                        email: data.userEmail || 'No Email',
                        name: data.userName || 'No Name',
                        requestDate: data.requestDate?.toDate().toLocaleDateString() || 'N/A',
                        subscriptionId: docSnapshot.id,
                    });
                }
            }
            setPendingSubscriptions(pending);
            setIsLoading(false);
        }).catch(serverError => {
            const contextualError = new FirestorePermissionError({
                operation: 'list',
                path: 'subscriptions (collection group)',
            });
            errorEmitter.emit('permission-error', contextualError);
            setIsLoading(false);
        });
    };
    
    const handleApprove = (userId: string, subscriptionId: string) => {
        if (!firestore) return;

        const userProfileRef = doc(firestore, 'users', userId);
        const subscriptionRef = doc(firestore, 'users', userId, 'subscriptions', subscriptionId);

        const endDate = new Date();
        endDate.setMonth(endDate.getMonth() + 1);

        updateDocumentNonBlocking(userProfileRef, { hasActiveSubscription: true });
        updateDocumentNonBlocking(subscriptionRef, { 
            status: 'active',
            startDate: serverTimestamp(),
            endDate,
         });

        toast({ title: 'Success', description: 'Subscription approved.' });
        // Refresh list after approval
        setPendingSubscriptions(prev => prev.filter(sub => sub.id !== userId));
    };

    if (isLoading || isUserLoading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <Loader2 className="h-12 w-12 animate-spin" />
            </div>
        );
    }
    
    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
            <Card>
                <CardHeader>
                    <CardTitle>Admin Dashboard</CardTitle>
                    <CardDescription>Manage pending subscription requests.</CardDescription>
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
                            {pendingSubscriptions.length > 0 ? (
                                pendingSubscriptions.map((sub) => (
                                <TableRow key={sub.id}>
                                    <TableCell>{sub.name}</TableCell>
                                    <TableCell>{sub.email}</TableCell>
                                    <TableCell>{sub.requestDate}</TableCell>
                                    <TableCell><Badge variant="secondary">Pending</Badge></TableCell>
                                    <TableCell className="text-right">
                                        <Button size="sm" onClick={() => handleApprove(sub.id, sub.subscriptionId)}>Approve</Button>
                                    </TableCell>
                                </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center">No pending requests.</TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
