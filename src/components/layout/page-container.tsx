import { cn } from "@/lib/utils";

export function PageContainer({
  className,
  ...props
}: React.ComponentProps<"main">) {
  return (
    <main
      className={cn(
        "mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 pt-6 pb-24 sm:px-6 lg:px-8 lg:py-8",
        className
      )}
      {...props}
    />
  );
}
