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
import { useActionState, useState } from "react";

export function LoginForm() {
  const router = useRouter();
  const t = useTranslations("Login");

  const [email, setEmail] = useState("");
  const [rememberMe, setRememberMe] = useState(false);

  const [error, formAction, isPending] = useActionState(
    async (_previousError: string | null, formData: FormData) => {
      try {
        const result = await authClient.signIn.email({
          email: String(formData.get("email")),
          password: String(formData.get("password")),
          rememberMe: formData.get("rememberMe") === "on",
          callbackURL: "/",
        });

        if (result.error) throw new Error(result.error.message);

        router.push("/");
        return null;
      } catch (error) {
        return error instanceof Error ? error.message : t("error");
      }
    },
    null,
  );

  return (
    <Form action={formAction}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="email">{t("email")}</FieldLabel>
          <Input
            required
            autoComplete="email"
            id="email"
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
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
            checked={rememberMe}
            id="remember-me"
            name="rememberMe"
            onCheckedChange={(checked) => setRememberMe(checked === true)}
          />
          <Label htmlFor="remember-me" className="text-muted-foreground">
            {t("rememberMe")}
          </Label>
        </Field>
        <Field>
          <Button disabled={isPending} type="submit">
            {isPending ? t("signingIn") : t("signIn")}
          </Button>
          {error && (
            <FieldDescription className="text-destructive">
              {error}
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
