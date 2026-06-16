import { Checkbox } from "./ui/checkbox";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";

export interface InstallmentPurchaseValue {
  enabled: boolean;
  card: string;
  installments: string;
  originalAmount: string;
  discount: string;
}

interface Props {
  value: InstallmentPurchaseValue;
  onChange: (v: InstallmentPurchaseValue) => void;
}

const CARD_OPTIONS = ["Nubank", "LATAM Pass", "Outro"];
const INSTALLMENT_OPTIONS = ["1", "2", "3", "6", "10", "12"];

const toNum = (s: string) => {
  const n = parseFloat((s || "").toString().replace(/\./g, "").replace(",", "."));
  return isNaN(n) ? 0 : n;
};

export function computeFinalPaid(v: InstallmentPurchaseValue): number {
  return Math.max(0, toNum(v.originalAmount) - toNum(v.discount));
}

export function InstallmentPurchaseFields({ value, onChange }: Props) {
  const update = (patch: Partial<InstallmentPurchaseValue>) => onChange({ ...value, ...patch });
  const finalPaid = computeFinalPaid(value);

  return (
    <div className="space-y-3 rounded-md border border-border/60 p-3">
      <div className="flex items-center gap-2">
        <Checkbox
          id="is-installment"
          checked={value.enabled}
          onCheckedChange={(v) => update({ enabled: !!v })}
        />
        <Label htmlFor="is-installment" className="cursor-pointer">
          Compra parcelada com antecipação?
        </Label>
      </div>

      {value.enabled && (
        <div className="space-y-3 pt-1">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Cartão utilizado</Label>
              <Select value={value.card || undefined} onValueChange={(v) => update({ card: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {CARD_OPTIONS.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Parcelas</Label>
              <Select value={value.installments || undefined} onValueChange={(v) => update({ installments: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {INSTALLMENT_OPTIONS.map((i) => (
                    <SelectItem key={i} value={i}>{i}x</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Valor original (R$)</Label>
              <Input
                value={value.originalAmount}
                onChange={(e) => update({ originalAmount: e.target.value.replace(/[^\d.,]/g, "") })}
                placeholder="0,00"
              />
            </div>
            <div className="space-y-1">
              <Label>Desconto antecipação (R$)</Label>
              <Input
                value={value.discount}
                onChange={(e) => update({ discount: e.target.value.replace(/[^\d.,]/g, "") })}
                placeholder="0,00"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label>Valor final pago (R$)</Label>
            <Input
              readOnly
              className="bg-muted"
              value={finalPaid.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            />
            <p className="text-xs text-muted-foreground">
              O CPM da entrada será calculado usando o valor final pago.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
