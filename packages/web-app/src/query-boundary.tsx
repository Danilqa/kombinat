import { Suspense, useEffect, useEffectEvent, type ReactNode } from 'react';
import { QueryErrorResetBoundary, useQueryClient, type Query } from '@tanstack/react-query';
import { ErrorBoundary, type FallbackProps } from 'react-error-boundary';
import { isMatching } from 'ts-pattern';
import { ErrorState, LoadingState } from 'design-system';
import { getErrorMessage } from 'utils/error';
import { IDLE_POLL_MS } from './polling';

type ErrorRenderer = (error: Error) => ReactNode;

function renderErrorState(error: Error) {
  return <ErrorState message={error.message} />;
}

function toError(thrown: unknown): Error {
  return thrown instanceof Error ? thrown : new Error(getErrorMessage(thrown));
}

function checkHasFailedWithoutData(query: Query): boolean {
  return isMatching('error', query.state.status) && query.state.data === undefined;
}

interface QueryErrorFallbackProps extends FallbackProps {
  renderError: ErrorRenderer;
}

function QueryErrorFallback({ error, resetErrorBoundary, renderError }: QueryErrorFallbackProps) {
  const queryClient = useQueryClient();
  const recover = useEffectEvent(() => resetErrorBoundary());

  useEffect(() => {
    const queryCache = queryClient.getQueryCache();
    const failedHashes = new Set(
      queryCache.findAll({ predicate: checkHasFailedWithoutData }).map(query => query.queryHash),
    );
    const refetchFailedQueries = () =>
      void queryClient.refetchQueries(
        { predicate: query => failedHashes.has(query.queryHash) },
        { cancelRefetch: false },
      );
    const unsubscribe = queryCache.subscribe(event => {
      if (isMatching({ type: 'updated', action: { type: 'invalidate' } }, event)) {
        refetchFailedQueries();
      }
      if (
        isMatching({ type: 'updated', action: { type: 'success' } }, event) &&
        failedHashes.has(event.query.queryHash)
      ) {
        recover();
      }
    });
    const interval = setInterval(refetchFailedQueries, IDLE_POLL_MS);
    return () => {
      clearInterval(interval);
      unsubscribe();
    };
  }, [queryClient]);

  return renderError(toError(error));
}

interface QueryErrorBoundaryProps {
  children: ReactNode;
  renderError?: ErrorRenderer;
  resetKeys?: unknown[];
}

export function QueryErrorBoundary({
  children,
  renderError = renderErrorState,
  resetKeys = [],
}: QueryErrorBoundaryProps) {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <ErrorBoundary
          onReset={reset}
          resetKeys={resetKeys}
          fallbackRender={props => <QueryErrorFallback {...props} renderError={renderError} />}
        >
          {children}
        </ErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  );
}

interface QueryBoundaryProps extends QueryErrorBoundaryProps {
  fallback?: ReactNode;
}

export function QueryBoundary({ children, fallback, ...props }: QueryBoundaryProps) {
  return (
    <QueryErrorBoundary {...props}>
      <Suspense fallback={fallback === undefined ? <LoadingState /> : fallback}>
        {children}
      </Suspense>
    </QueryErrorBoundary>
  );
}
