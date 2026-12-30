"use client";

import { BeatLoader } from "react-spinners";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { newVerification } from "~/actions/new-verification";
import CardWrapper from "~/components/auth/card-wrapper";
import { FormError } from "~/components/ui/form-error";
import { FormSucess } from "~/components/ui/form-success";

const NewVerificationForm = () => {
  const [error, setError] = useState<string | undefined>();
  const [success, setSuccess] = useState<string | undefined>();

  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  useEffect(() => {
    if (!token || success || error) return;

    let cancelled = false;

    newVerification(token)
      .then((data) => {
        if (cancelled) return;
        setSuccess(data.success);
        setError(data.error);
      })
      .catch(() => {
        if (cancelled) return;
        setError("Something went wrong!");
      });

    return () => {
      cancelled = true;
    };
  }, [token, success, error]);

  return (
    <CardWrapper
      headerLabel="Confirming your verification"
      backButtonLabel="Back to login"
      backButtonHref="/auth/login"
    >
      <div className="flex w-full items-center justify-center">
        {!success && !error && token && <BeatLoader />}
        {!token && <FormError message="Missing token!" />}
        <FormSucess message={success} />
        {!success && token && <FormError message={error} />}
      </div>
    </CardWrapper>
  );
};

export default NewVerificationForm;
