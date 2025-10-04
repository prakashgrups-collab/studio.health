
'use client';

import React, { useMemo, type ReactNode } from 'react';
import { FirebaseProvider } from '@/firebase/provider';
import { initializeFirebase } from '@/firebase';

interface FirebaseClientProviderProps {
  children: ReactNode;
}

export function FirebaseClientProvider({ children }: FirebaseClientProviderProps) {
  const firebaseServices = useMemo(() => {
    // Initialize Firebase on the client side, once per component mount.
    return initializeFirebase();
  }, []); // Empty dependency array ensures this runs only once on mount

  // Since we removed login, we don't need the FirebaseProvider to manage user state.
  // However, other parts of the app might still use firestore, so we'll keep the provider
  // but we can simplify it if we are sure no firebase services are needed.
  // For now, we return children directly as we removed firebase dependencies from pages.
  return <>{children}</>;
}
