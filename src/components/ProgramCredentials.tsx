import { User } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { User as UserIcon, Mail, Phone, Lock, CreditCard } from "lucide-react";

interface ProgramCredentialsProps {
  user: User;
  program: string;
}

export function ProgramCredentials({ user, program }: ProgramCredentialsProps) {
  // Map program to user fields
  const getProgramCredentials = () => {
    switch (program.toLowerCase()) {
      case 'latam':
        return {
          name: 'LATAM Pass',
          email: user.latam_email_cadastrado,
          login: user.latam_login,
          senha: user.latam_senha,
          telefone: user.latam_telefone_cadastrado,
          clube: user.latam_clube_contratado,
          dataInicio: user.latam_data_inicio,
        };
      case 'smiles':
        return {
          name: 'Smiles',
          email: user.smiles_email_cadastrado,
          login: user.smiles_login,
          senha: user.smiles_senha,
          telefone: user.smiles_telefone_cadastrado,
          clube: user.smiles_clube_contratado,
          dataInicio: user.smiles_data_inicio,
        };
      case 'azul':
        return {
          name: 'TudoAzul',
          email: user.azul_email_cadastrado,
          login: user.azul_login,
          senha: user.azul_senha,
          telefone: user.azul_telefone_cadastrado,
          clube: user.azul_clube_contratado,
          dataInicio: user.azul_data_inicio,
        };
      case 'livelo':
        return {
          name: 'Livelo',
          email: user.livelo_email_cadastrado,
          login: user.livelo_login,
          senha: user.livelo_senha,
          telefone: user.livelo_telefone_cadastrado,
          clube: user.livelo_clube_contratado,
          dataInicio: user.livelo_data_inicio,
        };
      case 'esfera':
        return {
          name: 'Esfera',
          email: user.esfera_email_cadastrado,
          login: user.esfera_login,
          senha: user.esfera_senha,
          telefone: user.esfera_telefone_cadastrado,
          clube: user.esfera_clube_contratado,
          dataInicio: user.esfera_data_inicio,
        };
      case 'allaccor':
        return {
          name: 'All Accor',
          email: user.allaccor_email_cadastrado,
          login: user.allaccor_login,
          senha: user.allaccor_senha,
          telefone: user.allaccor_telefone_cadastrado,
          clube: user.allaccor_clube_contratado,
          dataInicio: user.allaccor_data_inicio,
        };
      case 'c6':
        return {
          name: 'C6 Bank',
          email: (user as any).c6_email_cadastrado,
          login: (user as any).c6_login,
          senha: (user as any).c6_senha,
          telefone: (user as any).c6_telefone_cadastrado,
          clube: (user as any).c6_clube_contratado,
          dataInicio: (user as any).c6_data_inicio,
        };
      case 'uau':
        return {
          name: 'UAU',
          email: (user as any).uau_email_cadastrado,
          login: (user as any).uau_login,
          senha: (user as any).uau_senha,
          telefone: (user as any).uau_telefone_cadastrado,
          clube: (user as any).uau_clube_contratado,
          dataInicio: (user as any).uau_data_inicio,
        };
      default:
        return null;
    }
  };

  const credentials = getProgramCredentials();

  if (!credentials) return null;

  // Check if there's any data to display
  const hasData = credentials.email || credentials.login || credentials.senha || 
                  credentials.telefone || credentials.clube;

  if (!hasData) return null;

  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return null;
    const date = new Date(dateString + 'T00:00:00');
    return date.toLocaleDateString('pt-BR');
  };

  return (
    <Card className="bg-[hsl(var(--table-header))] text-[hsl(var(--table-header-foreground))]">
      <CardContent className="py-3 px-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <span className="font-semibold text-base">{credentials.name}</span>

          {user.nome_completo && (
            <div className="flex items-center gap-1.5">
              <UserIcon className="h-4 w-4 opacity-70" />
              <span className="font-semibold">{user.nome_completo}</span>
            </div>
          )}
          
          {user.cpf && (
            <div className="flex items-center gap-1.5">
              <CreditCard className="h-4 w-4 opacity-70" />
              <span>CPF: {user.cpf}</span>
            </div>
          )}
          
          {credentials.email && (
            <div className="flex items-center gap-1.5">
              <Mail className="h-4 w-4 opacity-70" />
              <span>{credentials.email}</span>
            </div>
          )}
          
          {credentials.login && (
            <div className="flex items-center gap-1.5">
              <UserIcon className="h-4 w-4 opacity-70" />
              <span>Login: {credentials.login}</span>
            </div>
          )}
          
          {credentials.senha && (
            <div className="flex items-center gap-1.5">
              <Lock className="h-4 w-4 opacity-70" />
              <span>Senha: {credentials.senha}</span>
            </div>
          )}
          
          {credentials.telefone && (
            <div className="flex items-center gap-1.5">
              <Phone className="h-4 w-4 opacity-70" />
              <span>{credentials.telefone}</span>
            </div>
          )}
          
          {credentials.clube && (
            <div className="flex items-center gap-1.5">
              <span className="text-xs bg-white/20 px-2 py-0.5 rounded">
                {credentials.clube}
                {credentials.dataInicio && ` (desde ${formatDate(credentials.dataInicio)})`}
              </span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
