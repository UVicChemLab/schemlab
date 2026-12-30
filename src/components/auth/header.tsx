import Image from "next/image";
import { appName } from "~/lib/types";

interface HeaderProps {
  label: string;
}

const Header = ({ label }: HeaderProps) => {
  return (
    <div className="flex w-full flex-col items-center justify-center gap-y-3">
      <Image
        src="/compound.png"
        alt=""
        width={48}
        height={48}
        className="rounded-xl"
      />
      <h1 className="text-2xl font-bold tracking-tight">{appName}</h1>
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
};

export default Header;
