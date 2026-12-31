"use client";
import { signOut } from "next-auth/react";
import { Button } from "~/components/ui/button";
interface LogoutButtonProps {
  children?: React.ReactNode;
}

export const LogoutButton = ({ children }: LogoutButtonProps) => {
  const onClick = () => {
    signOut({ callbackUrl: "/practice" }).catch((e) => console.log(e));
  };

  // When embedded in a menu, children is the (non-button) menu item.
  if (children) {
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={onClick}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") onClick();
        }}
      >
        {children}
      </div>
    );
  }

  return (
    <Button onClick={onClick} variant={"ghost"}>
      Logout
    </Button>
  );
};
