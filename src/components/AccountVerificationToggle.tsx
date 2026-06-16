import { useState } from "react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { User } from "@/types";

interface AccountVerificationToggleProps {
  user: User;
  program: 'latam' | 'smiles' | 'azul' | 'livelo' | 'esfera';
  onUpdate?: (verified: boolean) => void;
}

export function AccountVerificationToggle({ user, program, onUpdate }: AccountVerificationToggleProps) {
  const fieldMap: Record<string, keyof User> = {
    latam: 'latam_verificado',
    smiles: 'smiles_verificado',
    azul: 'azul_verificado',
    livelo: 'livelo_verificado',
    esfera: 'esfera_verificado',
  };

  const programNames: Record<string, string> = {
    latam: 'LATAM Pass',
    smiles: 'Smiles',
    azul: 'TudoAzul',
    livelo: 'Livelo',
    esfera: 'Esfera',
  };

  const field = fieldMap[program];
  const currentValue = user[field] as boolean | null;
  const [isVerified, setIsVerified] = useState(currentValue ?? false);
  const [isUpdating, setIsUpdating] = useState(false);

  const handleToggle = async (checked: boolean) => {
    setIsUpdating(true);
    try {
      const { error } = await supabase
        .from('users')
        .update({ [field]: checked })
        .eq('id', user.id);

      if (error) throw error;

      setIsVerified(checked);
      onUpdate?.(checked);
      toast.success(
        checked 
          ? `Conta ${programNames[program]} marcada como verificada` 
          : `Conta ${programNames[program]} marcada como não verificada`
      );
    } catch (error) {
      console.error('Erro ao atualizar verificação:', error);
      toast.error('Erro ao atualizar status de verificação');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
      <div className="flex items-center gap-2">
        {isVerified ? (
          <CheckCircle2 className="h-5 w-5 text-green-600" />
        ) : (
          <AlertCircle className="h-5 w-5 text-amber-500" />
        )}
        <Label htmlFor={`verify-${program}`} className="text-sm font-medium cursor-pointer">
          Saldo conferido com o site
        </Label>
      </div>
      <Switch
        id={`verify-${program}`}
        checked={isVerified}
        onCheckedChange={handleToggle}
        disabled={isUpdating}
      />
      <Badge variant={isVerified ? "default" : "secondary"} className={isVerified ? "bg-green-600" : ""}>
        {isVerified ? "Verificado" : "Não verificado"}
      </Badge>
    </div>
  );
}
