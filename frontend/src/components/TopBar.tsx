import Search from "./Search";
import UserMenu from "./UserMenu";

export default function TopBar() {
  return (
    <div className="mb-5 flex h-9 items-center justify-between gap-4">
      <Search />
      <UserMenu />
    </div>
  );
}
