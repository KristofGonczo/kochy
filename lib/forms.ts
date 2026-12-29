export type ActionState<TValues> = {
  errorMessage: string | null;
  values: TValues | null;
  submissionCount: number;
};
