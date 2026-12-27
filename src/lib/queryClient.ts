import { QueryClient, QueryCache } from '@tanstack/react-query';
import { toast } from '@/hooks/use-toast';
import { createLogger } from '@/lib/logger';

const logger = createLogger('query-client');

/**
 * Configured QueryClient instance for the application
 * 
 * Configuration:
 * - staleTime: 5 minutes - Prevents redundant refetching of fresh data
 * - retry: Conditional - No retry for auth errors, 1 retry for others
 * - retryDelay: Exponential backoff starting at 1s, max 30s
 * - refetchOnWindowFocus: false - Reduces unnecessary network requests
 * - QueryCache onError: Shows user-friendly toast notifications for failed API calls
 */

function isAuthenticationError(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  return /AUTHENTICATION_ERROR|\b401\b|Unauthorized/i.test(message);
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => {
      const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred';
      
      if (isAuthenticationError(error)) {
        logger.warn("Query authentication failed");
        return;
      }

      // Only show toast for errors that aren't silenced by the query
      if (query.meta?.errorToast !== false) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: errorMessage,
        });
      }
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      gcTime: 1000 * 60 * 15, // Keep cached data around for quick back/forward navigation
      retry: (failureCount, error) => {
        // Don't retry authentication errors
        if (isAuthenticationError(error)) return false;
        
        // Retry transient failures with exponential backoff.
        return failureCount < 3;
      },
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000), // Exponential backoff: 1s, 2s, max 30s
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      refetchOnMount: false,
    },
  },
});
