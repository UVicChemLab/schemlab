"use client";

import { BeatLoader } from "react-spinners";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { newVerification } from "~/actions/new-verification";
import CardWrapper from "~/components/auth/card-wrapper";
import { FormError } from "~/components/ui/form-error";
import { FormSuccess } from "~/components/ui/form-success";

const NewVerificationForm = () => {
  const [error, setError] = useState<string | undefined>();
  const [success, setSuccess] = useState<string | undefined>();

  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  // Verification tokens are single-use. React StrictMode runs effects twice in
  // development, so share the in-flight call instead of consuming the token
  // twice (the second call would report "Token does not exist!").
  const verificationRef = useRef<Promise<
    Awaited<ReturnType<typeof newVerification>>
  > | null>(null);

  useEffect(() => {
    if (!token) return;

    let active = true;
    verificationRef.current ??= newVerification(token);
    verificationRef.current
      .then((data) => {
        if (!active || !data) return;
        setSuccess(data.success);
        setError(data.error);
      })
      .catch(() => {
        if (!active) return;
        setError("Something went wrong!");
      });

    return () => {
      active = false;
    };
  }, [token]);

  return (
    <CardWrapper
      headerLabel="Confirming your verification"
      backButtonLabel="Back to login"
      backButtonHref="/auth/login"
    >
      <div className="flex w-full items-center justify-center">
        {!success && !error && token && <BeatLoader />}
        {!token && <FormError message="Missing token!" />}
        <FormSuccess message={success} />
        {!success && token && <FormError message={error} />}
      </div>
    </CardWrapper>
  );
};

export default NewVerificationForm;
