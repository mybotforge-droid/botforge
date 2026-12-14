type Props = {
  className?: string;
  variant?: "default" | "auth" | "auth-light";
};

export function AmbientBackground({ className = "", variant = "default" }: Props) {
  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      aria-hidden
    >
      <div
        className={`absolute inset-0 bg-cover bg-center ${
          variant === "auth-light" ? "opacity-[0.12]" : variant === "auth" ? "opacity-25" : "opacity-[0.14]"
        }`}
        style={{ backgroundImage: "url(/assets/ui/ambient-mesh.jpg)" }}
      />
      <div
        className={`absolute inset-0 bg-gradient-to-b ${
          variant === "auth-light"
            ? "from-slate-50 via-white to-slate-100"
            : variant === "auth"
              ? "from-[#0f172a]/30 via-[#020617]/85 to-[#020617]"
              : "from-slate-50 via-white to-slate-100"
        }`}
      />
      {variant === "auth-light" ? (
        <>
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_55%_at_50%_20%,rgba(99,102,241,0.12),transparent_65%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_80%_90%,rgba(236,72,153,0.08),transparent_60%)]" />
        </>
      ) : variant === "auth" ? (
        <>
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_85%_65%_at_50%_40%,rgba(37,99,235,0.45),rgba(15,23,42,0.2)_50%,rgba(2,6,23,0.95)_100%)]" />
          <div className="absolute left-1/2 top-0 h-56 w-[120%] -translate-x-1/2 bg-[radial-gradient(ellipse_at_top,rgba(34,211,238,0.18),transparent_60%)]" />
        </>
      ) : (
        <>
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_85%_50%_at_50%_0%,rgba(99,102,241,0.1),transparent_60%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_45%_at_100%_100%,rgba(236,72,153,0.07),transparent_55%)]" />
        </>
      )}
      <div className="absolute inset-0 opacity-[0.04] [background-image:url('data:image/svg+xml;utf8,%3Csvg viewBox=%220 0 256 256%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22n%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.9%22 numOctaves=%224%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22/%3E%3C/svg%3E')]" />
    </div>
  );
}