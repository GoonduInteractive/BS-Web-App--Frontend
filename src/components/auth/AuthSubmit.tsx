import { BracketButton } from "@/components/ui/BracketButton";

export function AuthSubmit({ pending, children }: { pending: boolean; children: string }) {
  return (
    <BracketButton
      type="submit"
      brackets={false}
      disabled={pending}
      aria-busy={pending}
      className="px-4 py-3.25 font-medium tracking-normal whitespace-nowrap"
    >
      {children}
    </BracketButton>
  );
}
