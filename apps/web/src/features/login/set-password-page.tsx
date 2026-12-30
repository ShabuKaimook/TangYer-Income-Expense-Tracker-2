import { Link } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { loginError } from "@/features/login/errors";
import { LoginLayout } from "@/features/login/login-layout";
import { useSetPassword } from "@/features/login/queries";
import { SaveError, SaveSuccess } from "@/features/settings/messages";
import { useForget } from "@/features/settings/use-forget";
import { checkNewPassword, PASSWORD_MIN } from "@/features/user/check";
import { text } from "@/utils/text";

const t = text.loginPage;

/** Opened from the link in the email, which holds the token. */
export const SetPasswordPage = ({ token }: { token: string | null }) => {
  const save = useSetPassword();
  const forget = useForget();
  const [draft, setDraft] = useState({ next: "", confirm: "" });
  const [tried, setTried] = useState(false);
  const [problem, setProblem] = useState<string | null>(token ? null : t.linkExpired);
  const [saved, setSaved] = useState(false);

  const errors = checkNewPassword(draft);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (!token || errors.next || errors.confirm) return;
    setProblem(null);
    const values = { token, next: draft.next };
    save.mutate(values, {
      onSuccess: () => setSaved(true),
      onError: (error) => setProblem(loginError(error)),
      onSettled: () => forget(({ variables }) => variables === values),
    });
  };

  if (saved) {
    return (
      <LoginLayout title={t.savedTitle}>
        <SaveSuccess>{t.saved}</SaveSuccess>
        <Button asChild block>
          <Link to="/login" replace>
            {t.signIn}
          </Link>
        </Button>
      </LoginLayout>
    );
  }

  if (problem === t.linkExpired) {
    return (
      <LoginLayout title={t.setTitle}>
        <SaveError>{problem}</SaveError>
        <Button asChild block>
          <Link to="/forgot-password">{t.newLink}</Link>
        </Button>
      </LoginLayout>
    );
  }

  const input = (key: keyof typeof draft) => (
    <Input
      type="password"
      name={key}
      autoComplete="new-password"
      value={draft[key]}
      onChange={(event) => {
        const { value } = event.target;
        setDraft((now) => ({ ...now, [key]: value }));
      }}
    />
  );
  return (
    <LoginLayout title={t.setTitle}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field
          label={t.password}
          hint={text.settingsPage.user.passwordHint(PASSWORD_MIN)}
          error={(tried && errors.next) || undefined}
        >
          {input("next")}
        </Field>
        <Field label={t.confirm} error={(tried && errors.confirm) || undefined}>
          {input("confirm")}
        </Field>
        {problem && <SaveError>{problem}</SaveError>}
        <Button type="submit" block loading={save.isPending}>
          {t.savePassword}
        </Button>
      </form>
    </LoginLayout>
  );
};
