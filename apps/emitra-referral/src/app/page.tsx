import { redirect } from "next/navigation";

export default function Root() {
  // Real auth will route via /access (screen 4). Until then start at Welcome.
  redirect("/welcome");
}
