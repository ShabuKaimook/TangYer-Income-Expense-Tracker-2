import { Link } from "@tanstack/react-router";
import { MailCheck } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { loginError } from "@/features/login/errors";
import { LoginLayout, loginLinkClass } from "@/features/login/login-layout";
import { useRequestLink } from "@/features/login/queries";
import { SaveError } from "@/features/settings/messages";
import { checkEmail } from "@/features/user/check";
import { text } from "@/utils/text";

const t = text.loginPage;

/**
 * "Create account" and "forgot password" both send a link to set a password. The answer is the same for
 * every email, so nobody can find out who uses the app.
 */
export const RequestLinkPage = ({ purpose }: { purpose: "create" | "forgot" }) => {
  const request = useRequestLink();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [tried, setTried] = useState(false);

  const creating = purpose === "create";
  const nameError = creating && !name.trim() ? t.nameMissing : null;
  const emailError = checkEmail(email);
  const back = (
    <Link to="/login" className={loginLinkClass}>
      {t.back}
    </Link>
  );

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (nameError || emailError) return;
    request.mutate({ email: email.trim(), name: creating ? name.trim() : undefined });
  };

  if (request.isSuccess) {
    return (
      <LoginLayout title={t.sentTitle} footer={back}>
        <div role="status" className="flex gap-3">
          <MailCheck aria-hidden className="mt-0.5 size-6 shrink-0 text-primary" />
          <p className="min-w-0 break-words">{t.sent(email.trim())}</p>
        </div>
        <p className="text-sm text-muted-foreground">{t.sentHint}</p>
        <Button variant="outline" block onClick={() => request.reset()}>
          {t.otherEmail}
        </Button>
      </LoginLayout>
    );
  }

  return (
    <LoginLayout
      title={creating ? t.create : t.forgot}
      description={creating ? t.createDescription : t.forgotDescription}
      footer={back}
    >
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        {creating && (
          <Field label={t.name} error={(tried && nameError) || undefined}>
            <Input
              name="name"
              autoComplete="name"
              enterKeyHint="next"
              maxLength={60}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </Field>
        )}
        <Field label={t.email} error={(tried && emailError) || undefined}>
          <Input
            type="email"
            name="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="send"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </Field>
        {request.isError && <SaveError>{loginError(request.error)}</SaveError>}
        <Button type="submit" block loading={request.isPending}>
          {t.send}
        </Button>
      </form>
    </LoginLayout>
  );
};
