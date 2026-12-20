import { Empty, LinkButton } from "@/components/ui";

export default function NotFound() {
  return <Empty title="Record not found" action={<LinkButton href="/">Back to your workspace</LinkButton>}>It may not exist, or your role may not be allowed to see it.</Empty>;
}
