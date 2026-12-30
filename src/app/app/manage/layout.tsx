import { redirect } from "next/navigation";
import { getCurrentUser } from "~/actions/profile";
import { ManageTabs } from "~/components/manage/ManageTabs";

const ManageLayout = async ({ children }: { children: React.ReactNode }) => {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login");

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Manage
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Create and organize content for your organization.
        </p>
      </div>
      <ManageTabs />
      {children}
    </div>
  );
};

export default ManageLayout;
