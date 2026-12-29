export type ActionState<TValues> = {
  errorMessage: string | null;
  values: TValues | null;
  submissionCount: number;
};

export const getFormValue = (formData: FormData, name: string): string => {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
};

export const getFormBooleanValue = (
  formData: FormData,
  name: string,
): boolean => formData.get(name) === "on";
