import ProtectedNavBar from "~/components/ProtectedNavBar";
import NavBar from "~/components/NavBar";
import { getCurrentUser } from "~/actions/profile";
import { getAllUserOrganizations } from "~/server/db/calls/auth";
import { ProfileProvider } from "~/components/profile-provider";

const ProtectedHomeLayout = async ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const user = await getCurrentUser();
  if (user) {
    const userOrgs = await getAllUserOrganizations(user.id);
    return (
      <div className="flex min-h-svh flex-col">
        <ProfileProvider initialValue={user}>
          <ProtectedNavBar userOrgs={userOrgs} />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-8 sm:px-6">
            {children}
          </main>
        </ProfileProvider>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col">
      <NavBar />
      <main className="flex flex-1 items-center justify-center">
        {children}
      </main>
    </div>
  );
};

export default ProtectedHomeLayout;
