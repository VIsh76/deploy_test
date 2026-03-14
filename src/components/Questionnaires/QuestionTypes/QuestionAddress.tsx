import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import type { QuestionField, AddressValue } from "../types";

/**
 * QUESTION TYPE: Address
 *
 * Structured address entry: street, unit (optional), city, state, zip.
 * Emits a typed AddressValue object.
 *
 * US-centric for now. State is a free-text input — a select could be
 * added later without changing the value shape.
 */

interface Props {
  field: QuestionField;
  value: AddressValue | undefined;
  onChange: (value: AddressValue) => void;
  error?: string;
}

const fieldClass =
  "text-base py-3 px-4 rounded-xl border-2 transition-all " +
  "focus:ring-2 focus:ring-primary/20 focus:border-primary border-border";

const errClass = "border-destructive";

const empty: AddressValue = { street: "", unit: "", city: "", state: "", zip: "" };

const QuestionAddress = ({ field, value, onChange, error }: Props) => {
  const val = value ?? empty;

  const update = (patch: Partial<AddressValue>) => onChange({ ...val, ...patch });

  return (
    <div className="space-y-3">
      {/* Street */}
      <div>
        <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">
          Street address <span className="text-destructive">*</span>
        </label>
        <Input
          value={val.street}
          onChange={(e) => update({ street: e.target.value })}
          placeholder="123 Main Street"
          className={cn(fieldClass, error && errClass)}
        />
      </div>

      {/* Unit */}
      <div>
        <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">
          Apartment / Unit <span className="text-muted-foreground font-normal">(optional)</span>
        </label>
        <Input
          value={val.unit ?? ""}
          onChange={(e) => update({ unit: e.target.value })}
          placeholder="Apt 4B"
          className={fieldClass}
        />
      </div>

      {/* City / State / Zip in one row */}
      <div className="grid grid-cols-5 gap-2">
        <div className="col-span-3">
          <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">
            City <span className="text-destructive">*</span>
          </label>
          <Input
            value={val.city}
            onChange={(e) => update({ city: e.target.value })}
            placeholder="New York"
            className={cn(fieldClass, error && errClass)}
          />
        </div>
        <div className="col-span-1">
          <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">
            State <span className="text-destructive">*</span>
          </label>
          <Input
            value={val.state}
            onChange={(e) => update({ state: e.target.value.toUpperCase().slice(0, 2) })}
            placeholder="NY"
            maxLength={2}
            className={cn(fieldClass, error && errClass)}
          />
        </div>
        <div className="col-span-1">
          <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">
            ZIP <span className="text-destructive">*</span>
          </label>
          <Input
            value={val.zip}
            onChange={(e) => update({ zip: e.target.value.replace(/\D/g, "").slice(0, 5) })}
            placeholder="10001"
            inputMode="numeric"
            maxLength={5}
            className={cn(fieldClass, error && errClass)}
          />
        </div>
      </div>
    </div>
  );
};

export default QuestionAddress;
