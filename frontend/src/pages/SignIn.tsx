import { useState } from "react";
import { useForm } from "react-hook-form";
import { Field } from "../components/forms/fields";
import { SignInError } from "../lib/auth";

interface Props {
  onSignIn: (email: string, password: string) => Promise<void>;
}

export default function SignIn({ onSignIn }: Props) {
  const { register, handleSubmit, formState } = useForm({
    defaultValues: { email: "", password: "" },
  });
  const [failure, setFailure] = useState<SignInError>();

  const submit = handleSubmit(async ({ email, password }) => {
    setFailure(undefined);
    try {
      await onSignIn(email.trim(), password);
    } catch (error) {
      setFailure(error as SignInError);
    }
  });

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="panel w-[min(24rem,100%)] py-7">
        <h1>Accountable</h1>
        <p className="text-slate mb-5 font-serif text-[19px] italic">Sign in to see your sales.</p>
        <form onSubmit={submit} noValidate className="flex flex-col gap-3">
          <Field label="Email" error={formState.errors.email}>
            <input
              className="input"
              type="email"
              autoComplete="username"
              {...register("email", { required: "Enter your email" })}
            />
          </Field>
          <Field label="Password" error={formState.errors.password}>
            <input
              className="input"
              type="password"
              autoComplete="current-password"
              {...register("password", { required: "Enter your password" })}
            />
          </Field>
          {failure && <Failure error={failure} />}
          <button type="submit" className="btn btn-primary mt-2" disabled={formState.isSubmitting}>
            Sign in
          </button>
        </form>
      </div>
    </main>
  );
}

// A service that can't be reached is a notice, not a mistake by the person
function Failure({ error }: { error: SignInError }) {
  const style = error.unreachable
    ? "bg-cerulean text-on-cerulean rounded-xl px-4 py-3 font-semibold"
    : "text-raspberry font-bold";
  return (
    <p role="alert" className={style}>
      {error.message}
    </p>
  );
}
