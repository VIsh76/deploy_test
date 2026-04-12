import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft, FileText, Home, Scale, ChevronRight, HandCoins } from "lucide-react";

/**
 * Start / Path Selection Page
 *
 * Users pick their claim type here.
 * Currently live:
 *   - Security Deposit (Small Claims, ≤ $10k)  → /intake/deposit
 *   - HP Action (Repairs / Conditions)          → /intake/hp-action
 *
 * Coming soon (disabled):
 *   - Larger Money Dispute (Civil Court)
 */

interface PathCardProps {
  icon: React.ReactNode;
  tag: string;
  title: string;
  description: string;
  onClick: () => void;
  available?: boolean;
}

const PathCard = ({
  icon,
  tag,
  title,
  description,
  onClick,
  available = true,
}: PathCardProps) => (
  <button
    onClick={onClick}
    disabled={!available}
    className={`group premium-card text-left w-full transition-all duration-200 ${
      available
        ? "hover:-translate-y-0.5 hover:shadow-medium cursor-pointer"
        : "opacity-50 cursor-not-allowed"
    }`}
  >
    <div className="flex items-start gap-4">
      {/* Icon */}
      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 transition-colors group-hover:bg-primary/15">
        {icon}
      </div>

      {/* Text */}
      <div className="flex-1 min-w-0">
        <span className="inline-flex items-center text-xs font-black text-primary-dark bg-primary/10 border border-primary/18 px-2 py-1 rounded-full mb-2">
          {tag}
        </span>
        <h3 className="font-black text-lg tracking-tight mb-1">{title}</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">
          {description}
        </p>
        {!available && (
          <span className="text-xs text-muted-foreground/50 mt-2 block">
            Coming soon
          </span>
        )}
      </div>

      {/* Arrow */}
      {available && (
        <ChevronRight className="w-5 h-5 text-muted-foreground/40 group-hover:text-primary shrink-0 mt-1 transition-colors" />
      )}
    </div>
  </button>
);

const Start = () => {
  const navigate = useNavigate();

  const handlePathSelect = (path: string) => {
    switch (path) {
      case "deposit":
        navigate("/intake/deposit");
        break;
      case "hp_action":
        navigate("/intake/hp-action");
        break;
      default:
        // Civil court — coming soon, do nothing (button is disabled)
        break;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-2xl py-8">

        {/* Back link */}
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground mb-8 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to home
        </Link>

        <h1 className="text-hero text-foreground mb-3">
          Choose your claim type
        </h1>
        <p className="text-lg text-muted-foreground leading-relaxed mb-8 max-w-xl">
          Select the option that best describes your situation. We'll guide you
          through the right process step by step.
        </p>

        <div className="space-y-4">
          {/* Security Deposit — live */}
          <PathCard
            icon={<FileText className="w-6 h-6 text-primary" />}
            tag="Money · ≤ $10k"
            title="Security deposit claim"
            description="Your landlord didn't return your deposit, made improper deductions, or returned it late. File in Small Claims Court."
            onClick={() => handlePathSelect("deposit")}
          />

          {/* HP Action — live */}
          <PathCard
            icon={<Home className="w-6 h-6 text-muted-foreground" />}
            tag="Repairs · Conditions"
            title="Unsafe or unlivable conditions (HP Action)"
            description="No heat, mold, leaks, lead paint, or other code violations. Request an HPD inspection and prepare for Housing Court."
            onClick={() => handlePathSelect("hp_action")}
            available={false}
          />

          {/* Larger Amount - not considered
          <PathCard
            icon={<Scale className="w-6 h-6 text-muted-foreground" />}
            tag="Money · $10k–$50k"
            title="Larger money dispute"
            description="For claims above the Small Claims limit. Unpaid wages, contract disputes, or other money owed. Civil Court process."
            onClick={() => handlePathSelect("civil_court")}
            available={false}
          />
          */}
          {/* Civil Court — coming soon */}
          <PathCard
            icon={<HandCoins className="w-6 h-6 text-muted-foreground" />}
            tag="Money · $10k–$50k"
            title="Wage Theft money dispute"
            description="Occurs when employers illegally withhold earned pay or benefits, violating federal minimum wage, overtime, or record-keeping standards, disputed with the Department of Labor"
            onClick={() => handlePathSelect("civil_court")}
            available={false}
          />
        </div>

        <p className="text-xs text-muted-foreground/60 mt-8 leading-relaxed">
          Recourse is not a law firm and does not provide legal advice. We
          provide document preparation and procedural guidance.
        </p>
      </div>
    </div>
  );
};

export default Start;