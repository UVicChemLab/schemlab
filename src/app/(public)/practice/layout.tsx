import NavBar from "~/components/NavBar";

const PracticeLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div>
      <NavBar />
      {children}
    </div>
  );
};

export default PracticeLayout;
