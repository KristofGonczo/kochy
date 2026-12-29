"use client";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { useTranslations } from "next-intl";
import Form from "next/form";
import { useRouter } from "next/navigation";
import { useActionState } from "react";

type SubmittedValues = {
  email: string;
  rememberMe: boolean;
};

type LoginActionState = {
  errorMessage: string | null;
  values: SubmittedValues | null;
  submissionCount: number;
};

const initialActionState: LoginActionState = {
  errorMessage: null,
  values: null,
  submissionCount: 0,
};

const getFormValue = (formData: FormData, name: string) => {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
};

export function LoginForm() {
  const router = useRouter();
  const t = useTranslations("Login");

  const [actionState, formAction, isPending] = useActionState(
    async (previousState: LoginActionState, formData: FormData) => {
      const values = {
        email: getFormValue(formData, "email"),
        rememberMe: formData.get("rememberMe") === "on",
      };

      try {
        const result = await authClient.signIn.email({
          email: values.email,
          password: getFormValue(formData, "password"),
          rememberMe: values.rememberMe,
          callbackURL: "/",
        });

        if (result.error) throw new Error(result.error.message);

        router.push("/");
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
            autoComplete="current-password"
            id="password"
            name="password"
            type="password"
          />
        </Field>
        <Field orientation="horizontal">
          <Checkbox
            defaultChecked={actionState.values?.rememberMe ?? false}
            id="remember-me"
            name="rememberMe"
          />
          <Label htmlFor="remember-me" className="text-muted-foreground">
            {t("rememberMe")}
          </Label>
        </Field>
        <Field>
          <Button disabled={isPending} type="submit">
            {isPending ? t("signingIn") : t("signIn")}
          </Button>
          {actionState.errorMessage && (
            <FieldDescription className="text-destructive">
              {actionState.errorMessage}
            </FieldDescription>
          )}
        </Field>
        <p className="text-center text-sm text-muted-foreground">
          {t("noAccount")}{" "}
          <Button
            variant="link"
            className="px-0"
            onClick={() => router.push("/signup")}
          >
            {t("signUp")}
          </Button>
        </p>
      </FieldGroup>
    </Form>
  );
}
