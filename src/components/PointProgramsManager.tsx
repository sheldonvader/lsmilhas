import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";

// Catálogo de programas conhecidos (label exibido)
export const KNOWN_POINT_PROGRAMS: { key: string; label: string }[] = [
  { key: "livelo", label: "Livelo" },
  { key: "esfera", label: "Esfera" },
  { key: "allaccor", label: "All Accor" },
  { key: "c6", label: "C6 Bank" },
  { key: "uau", label: "UAU" },
];

interface Props {
  userId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

interface Row {
  program_name: string;
  is_active: boolean;
  exists: boolean;
}

export function PointProgramsManager({ userId, open, onOpenChange, onSaved }: Props) {
  const [rows, setRows] = useState<Row[]>([]);
  const [customName, setCustomName] = useState("");
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("user_point_programs")
      .select("program_name, is_active")
      .eq("user_id", userId);
    if (error) {
      toast.error("Erro ao carregar programas");
      setLoading(false);
      return;
    }
    const existing = new Map<string, boolean>();
    (data || []).forEach((r: any) => existing.set(r.program_name, r.is_active));

    // Combina catálogo conhecido + qualquer programa customizado já existente
    const keys = new Set<string>(KNOWN_POINT_PROGRAMS.map(p => p.key));
    (data || []).forEach((r: any) => keys.add(r.program_name));

    const merged: Row[] = Array.from(keys).map(k => ({
      program_name: k,
      is_active: existing.get(k) ?? false,
      exists: existing.has(k),
    }));
    setRows(merged);
    setLoading(false);
  };

  useEffect(() => {
    if (open && userId) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, userId]);

  const toggle = (program_name: string, checked: boolean) => {
    setRows(prev => prev.map(r => r.program_name === program_name ? { ...r, is_active: checked } : r));
  };

  const addCustom = () => {
    const key = customName.trim().toLowerCase().replace(/\s+/g, "_");
    if (!key) return;
    if (rows.some(r => r.program_name === key)) {
      toast.info("Programa já está na lista");
      return;
    }
    setRows(prev => [...prev, { program_name: key, is_active: true, exists: false }]);
    setCustomName("");
  };

  const removeRow = (program_name: string) => {
    // Apenas remove da UI se ainda não existe no banco; se existe, marca inativo
    setRows(prev => prev.map(r => r.program_name === program_name
      ? (r.exists ? { ...r, is_active: false } : r)
      : r
    ).filter(r => r.exists || r.program_name !== program_name));
  };

  const save = async () => {
    setLoading(true);
    try {
      // upsert por (user_id, program_name)
      const payload = rows.map(r => ({
        user_id: userId,
        program_name: r.program_name,
        is_active: r.is_active,
      }));
      const { error } = await supabase
        .from("user_point_programs")
        .upsert(payload, { onConflict: "user_id,program_name" });
      if (error) throw error;
      toast.success("Programas atualizados");
      onSaved();
      onOpenChange(false);
    } catch (e: any) {
      toast.error("Erro ao salvar: " + (e?.message || ""));
    } finally {
      setLoading(false);
    }
  };

  const labelFor = (key: string) =>
    KNOWN_POINT_PROGRAMS.find(p => p.key === key)?.label ||
    key.charAt(0).toUpperCase() + key.slice(1);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Gerenciar Programas de Pontos</DialogTitle>
        </DialogHeader>
        <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
          {rows.map(r => (
            <div key={r.program_name} className="flex items-center justify-between gap-2 p-2 rounded border">
              <label className="flex items-center gap-2 flex-1 cursor-pointer">
                <Checkbox
                  checked={r.is_active}
                  onCheckedChange={(c) => toggle(r.program_name, !!c)}
                />
                <span>{labelFor(r.program_name)}</span>
                <span className="text-xs text-muted-foreground">({r.program_name})</span>
              </label>
              {!r.exists && (
                <Button size="icon" variant="ghost" onClick={() => removeRow(r.program_name)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          ))}
        </div>
        <div className="flex gap-2 pt-2 border-t">
          <Input
            placeholder="Adicionar programa (ex: c6)"
            value={customName}
            onChange={e => setCustomName(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") addCustom(); }}
          />
          <Button type="button" variant="outline" onClick={addCustom}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={save} disabled={loading}>Salvar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}