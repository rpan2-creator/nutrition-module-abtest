import LunchBallet from "@/components/home/LunchBallet";
import { AbChooser } from "@/components/ab/AbChooser";
import { Facts, FourRoles, Route, Statement } from "@/components/home/Story";
import { BigIdeas } from "@/components/home/BigIdeas";

export default function Home() {
  return (
    <main>
      <LunchBallet />
      <BigIdeas />
      <AbChooser />
      <Statement />
      <Facts />
      <FourRoles />
      <Route />
    </main>
  );
}
