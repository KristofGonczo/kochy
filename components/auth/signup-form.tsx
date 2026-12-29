"use client";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { useTranslations } from "next-intl";
import Form from "next/form";
import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "../ui/field";
import { Input } from "../ui/input";

type SignupActionState = {
  errorMessage: string | null;
  values: {
    name: string;
    email: string;
  } | null;
  submissionCount: number;
};

const initialActionState: SignupActionState = {
  errorMessage: null,
  values: null,
  submissionCount: 0,
};

const getFormValue = (formData: FormData, name: string) => {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
};

export function SignupForm() {
  const router = useRouter();
  const t = useTranslations("SignUp");

  const [actionState, formAction, isPending] = useActionState(
    async (
      previousState: SignupActionState,
      formData: FormData,
    ): Promise<SignupActionState> => {
      const values = {
        name: getFormValue(formData, "name"),
        email: getFormValue(formData, "email"),
      };

      try {
        const password = getFormValue(formData, "password");
        const confirmPassword = getFormValue(formData, "confirmPassword");
        if (password !== confirmPassword)
          throw new Error(t("passwordsDoNotMatch"));

        const result = await authClient.signUp.email({
          name: values.name,
          email: values.email,
          password,
          callbackURL: "/",
        });

        if (result.error) throw new Error(result.error.message ?? t("error"));

        router.push("/");
        router.refresh();
        return {
          errorMessage: null,
          values: null,
          submissionCount: previousState.submissionCount + 1,
        };
      } catch (error) {
        return {
          errorMessage: error instanceof Error ? error.message : t("error"),
          values,
          submissionCount: previousState.submissionCount + 1,
        };
      }
    },
    initialActionState,
  );

  return (
    <Form action={formAction} key={actionState.submissionCount}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="name">{t("displayName")}</FieldLabel>
          <Input
            required
            autoComplete="name"
            id="name"
            name="name"
            type="text"
            defaultValue={actionState.values?.name ?? ""}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="email">{t("email")}</FieldLabel>
          <Input
            required
            autoComplete="email"
            id="email"
            name="email"
            type="email"
            defaultValue={actionState.values?.email ?? ""}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="password">{t("password")}</FieldLabel>
          <Input
            required
            autoComplete="new-password"
            id="password"
            name="password"
            type="password"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="confirmPassword">
            {t("confirmPassword")}
          </FieldLabel>
          <Input
            required
            id="confirmPassword"
            name="confirmPassword"
            type="password"
          />
        </Field>
        <Field>
          <Button disabled={isPending} type="submit">
            {isPending ? t("creatingAccount") : t("signUp")}
          </Button>
          {actionState.errorMessage && (
            <FieldDescription className="text-destructive">
              {actionState.errorMessage}
            </FieldDescription>
          )}
        </Field>
        <p className="text-center text-sm text-muted-foreground">
          {t("haveAccount")}{" "}
          <Button
            variant="link"
            className="px-0"
            onClick={() => router.push("/login")}
          >
            {t("signIn")}
          </Button>
        </p>
      </FieldGroup>
    </Form>
  );
}
