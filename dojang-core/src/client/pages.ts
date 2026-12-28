import { useInfiniteQuery } from "@tanstack/react-query";
export function usePages<T>(
  keys: readonly unknown[],
  fetchPage: (
    cursor?: string,
  ) => Promise<{ items: T[]; nextCursor: string | null }>,
  enabled = true,
  refresh?: number,
) {
  const result = useInfiniteQuery({
    queryKey: keys,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => fetchPage(pageParam),
    getNextPageParam: (p) => p.nextCursor,
    enabled,
    refetchInterval: refresh,
    staleTime: refresh ?? 30000,
  });
  return {
    ...result,
    items: result.data?.pages.flatMap((page) => page.items) ?? [],
    more: {
      next: result.data?.pages.at(-1)?.nextCursor,
      busy: result.isFetchingNextPage,
      blocked: !enabled || result.isFetching,
      failed: result.isError,
      onClick: () => void result.fetchNextPage({ cancelRefetch: false }),
    },
  };
}
