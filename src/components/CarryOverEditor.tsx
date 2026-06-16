import { useState } from "react";
import { Dialog, DialogContent, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveCarryOverAdjustment, deleteCarryOverAdjustment } from "@/lib/carryOverUtils";
import { toast } from "sonner";

interface CarryOverEditorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  account: string;
  year: number;
  currentQty: number;
  currentValue: number;
  isManual: boolean;
  onSaved: () => void;
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);

export function CarryOverEditor({
  open,
  onOpenChange,
  userId,
  account,
  year,
  currentQty,
  currentValue,
  isManual,
  onSaved,
}: CarryOverEditorProps) {
  const [qty, setQty] = useState(String(currentQty));
  const [value, setValue] = useState(String(currentValue));
  const [saving, setSaving] = useState(false);

  const parsedQty = parseFloat(qty.replace(",", ".")) || 0;
  const parsedValue = parseFloat(value.replace(",", ".")) || 0;
  const cpm = parsedQty > 0 ? (parsedValue / parsedQty) * 1000 : 0;

  const handleSave = async () => {
    setSaving(true);
    const success = await saveCarryOverAdjustment(userId, account, year, parsedQty, parsedValue);
    setSaving(false);
    if (success) {
      toast.success("Saldo anterior ajustado com sucesso!");
      onSaved();
      onOpenChange(false);
    } else {
      toast.error("Erro ao salvar ajuste");
    }
  };

  const handleReset = async () => {
    setSaving(true);
    const success = await deleteCarryOverAdjustment(userId, account, year);
    setSaving(false);
    if (success) {
      toast.success("Ajuste manual removido. Usando cálculo automático.");
      onSaved();
      onOpenChange(false);
    } else {
      toast.error("Erro ao remover ajuste");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogTitle>Editar Saldo Ano Anterior ({year})</DialogTitle>
        <div className="space-y-4 pt-4">
          <div>
            <Label>Quantidade de Pontos/Milhas</Label>
            <Input
              type="text"
              value={qty}
              onChange={(e) => setQty(e.target.value.replace(",", "."))}
              placeholder="0"
            />
          </div>
          <div>
            <Label>Valor Total (R$)</Label>
            <Input
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value.replace(",", "."))}
              placeholder="0.00"
            />
          </div>
          <div className="text-sm text-muted-foreground">
            CPM calculado: <strong>{formatCurrency(cpm)}</strong>
          </div>
        </div>
        <DialogFooter className="gap-2">
          {isManual && (
            <Button variant="outline" onClick={handleReset} disabled={saving}>
              Restaurar Automático
            </Button>
          )}
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Salvando..." : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
