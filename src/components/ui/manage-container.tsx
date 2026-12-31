"use client";

import type * as React from "react";
import { cn } from "~/lib/utils";

const ManageContainer = ({
  id,
  children,
  heading,
}: {
  id?: string;
  children: React.ReactNode;
  heading?: string;
}) => {
  return (
    <section className="flex flex-col" id={id}>
      {heading && (
        <h2 className="text-lg font-semibold tracking-tight">{heading}</h2>
      )}
      <div
        className={cn(
          "grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
          heading && "mt-4",
        )}
      >
        {children}
      </div>
    </section>
  );
};

export default ManageContainer;
