type Props = {
  plan: string;
  status: string;
};

export default function PlanBadge({ plan, status }: Props) {
  const isPro = plan === "pro" && status === "active";
  return (
    <span
      className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
        isPro
          ? "bg-yellow-400/20 text-yellow-400"
          : "bg-gray-700 text-gray-400"
      }`}
    >
      {isPro ? "Pro" : "Free"}
    </span>
  );
}
