import { useQueryClient } from "@tanstack/react-query";
import { Link, useRouter } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { googleError, loginError } from "@/features/login/errors";
import { LoginLayout, loginLinkClass } from "@/features/login/login-layout";
import { clearUserData, useLoginMethod, useSignIn, useSignInWithGoogle } from "@/features/login/queries";
import { SaveError } from "@/features/settings/messages";
import { useForget } from "@/features/settings/use-forget";
import { checkEmail } from "@/features/user/check";
import { text } from "@/utils/text";

const t = text.loginPage;

const PasswordLogin = ({ from }: { from: string }) => {
  const client = useQueryClient();
  const router = useRouter();
  const signIn = useSignIn();
  const forget = useForget();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [tried, setTried] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const emailError = checkEmail(email);
  const passwordError = password ? null : t.passwordMissing;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    setProblem(null);
    if (emailError || passwordError) return;
    const values = { email: email.trim(), password };
    signIn.mutate(values, {
      onSuccess: () => {
        // Nothing of the person who used this browser before may stay.
        clearUserData(client);
        router.history.replace(from);
      },
      onError: (error) => setProblem(loginError(error)),
      onSettled: () => forget(({ variables }) => variables === values),
    });
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <Field label={t.email} error={(tried && emailError) || undefined}>
        <Input
          type="email"
          name="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="next"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </Field>
      <Field label={t.password} error={(tried && passwordError) || undefined}>
        <Input
          type="password"
          name="password"
          autoComplete="current-password"
          enterKeyHint="go"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </Field>
      {problem && <SaveError>{problem}</SaveError>}
      <Button type="submit" block loading={signIn.isPending}>
        {t.signIn}
      </Button>
      <Link to="/forgot-password" className={`${loginLinkClass} self-center`}>
        {t.forgot}
      </Link>
    </form>
  );
};

const GoogleLogin = ({ from, error }: { from: string; error?: string }) => {
  const google = useSignInWithGoogle();
  const start = () =>
    google.mutate(window.location.origin + from, { onSuccess: (url) => window.location.assign(url) });
  const problem = google.isError ? loginError(google.error) : error && googleError(error);

  return (
    <div className="flex flex-col gap-4">
      {problem && <SaveError>{problem}</SaveError>}
      {/* Stays busy after the answer too, until Google's page opens. */}
      <Button block onClick={start} loading={google.isPending || google.isSuccess}>
        {t.google}
      </Button>
    </div>
  );
};

type LoginPageProps = {
  /** The page to open after the login. */
  from: string;
  /** Why Google sent someone back. */
  error?: string;
};

export const LoginPage = ({ from, error }: LoginPageProps) => {
  const method = useLoginMethod();
  const withPassword = method.data === "password";

  return (
    <LoginLayout
      title={t.title}
      description={t.description}
      footer={
        withPassword && (
          <>
            {t.noAccount}
            <Link to="/create-account" className={loginLinkClass}>
              {t.create}
            </Link>
          </>
        )
      }
    >
      {method.data ? (
        withPassword ? (
          <PasswordLogin from={from} />
        ) : (
          <GoogleLogin from={from} error={error} />
        )
      ) : method.isError ? (
        <div className="flex flex-col gap-4">
          <SaveError>{t.failed}</SaveError>
          <Button variant="outline" block onClick={() => void method.refetch()} loading={method.isFetching}>
            {text.settingsPage.retry}
          </Button>
        </div>
      ) : (
        <Skeleton role="status" aria-label={text.loading} className="h-12" />
      )}
    </LoginLayout>
  );
};
