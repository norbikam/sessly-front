export type ListPresentation = 'loading' | 'error' | 'empty' | 'ready';

export function listPresentation(input: {
  loading: boolean;
  error: string | null | undefined;
  count: number;
}): ListPresentation {
  if (input.loading && input.count === 0 && !input.error) return 'loading';
  if (input.error) return 'error';
  if (input.count === 0) return 'empty';
  return 'ready';
}
