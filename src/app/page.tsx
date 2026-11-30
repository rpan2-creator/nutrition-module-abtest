import LunchBallet from "@/components/home/LunchBallet";
import { Facts, FourRoles, Route, Statement } from "@/components/home/Story";
import { BigIdeas } from "@/components/home/BigIdeas";

export default function Home() {
  return (
    <main>
      <LunchBallet />
      <BigIdeas />
      <Statement />
      <Facts />
      <FourRoles />
      <Route />
    </main>
  );
}
