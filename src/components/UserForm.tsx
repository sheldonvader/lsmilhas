import { useState, useEffect } from "react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "./ui/card";
import { Input } from "./ui/input";
import { PasswordInput } from "./ui/password-input";
import { Label } from "./ui/label";
import { Button } from "./ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Checkbox } from "./ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Textarea } from "./ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "./ui/use-toast";
import { DatePicker } from "./ui/date-picker";
import { User } from "@/types";
import { KNOWN_POINT_PROGRAMS } from "./PointProgramsManager";
interface UserFormProps {
  onUserAdded: () => void;
  editingUser?: User;
  onCancel?: () => void;
}
export function UserForm({
  onUserAdded,
  editingUser,
  onCancel
}: UserFormProps) {
  // Programas ativos do usuário (vindos de user_point_programs)
  const [activePrograms, setActivePrograms] = useState<string[]>([]);

  useEffect(() => {
    const loadActivePrograms = async () => {
      if (!editingUser?.id) {
        setActivePrograms([]);
        return;
      }
      const { data } = await supabase
        .from("user_point_programs")
        .select("program_name, is_active")
        .eq("user_id", editingUser.id)
        .eq("is_active", true);
      setActivePrograms((data || []).map((r: any) => r.program_name));
    };
    loadActivePrograms();
  }, [editingUser?.id]);

  // Estados para dados pessoais
  const [nomeCompleto, setNomeCompleto] = useState(editingUser?.nome_completo || "");
  const [email, setEmail] = useState(editingUser?.email || "");
  const [phone, setPhone] = useState(editingUser?.phone || "");
  const [address, setAddress] = useState(editingUser?.address || "");
  const [birthDate, setBirthDate] = useState<Date | null>(
    editingUser?.birth_date ? new Date(editingUser.birth_date.split('-').map(Number).join('/')) : null
  );
  const [cpf, setCpf] = useState(editingUser?.cpf || "");
  const [motherName, setMotherName] = useState(editingUser?.mother_name || "");
  const [fatherName, setFatherName] = useState(editingUser?.father_name || "");
  const [comentario, setComentario] = useState(editingUser?.comentario || "");

  // Estados para programa Livelo
  const [liveloLogin, setLiveloLogin] = useState(editingUser?.livelo_login || "");
  const [liveloSenha, setLiveloSenha] = useState(editingUser?.livelo_senha || "");
  const [liveloDataInicio, setLiveloDataInicio] = useState<Date | null>(
    editingUser?.livelo_data_inicio ? new Date(editingUser.livelo_data_inicio.split('-').map(Number).join('/')) : null
  );
  const [liveloClubeContratado, setLiveloClubeContratado] = useState(editingUser?.livelo_clube_contratado || "");
  const [liveloEmailCadastrado, setLiveloEmailCadastrado] = useState(editingUser?.livelo_email_cadastrado || editingUser?.email || "");
  const [liveloTelefoneCadastrado, setLiveloTelefoneCadastrado] = useState(editingUser?.livelo_telefone_cadastrado || "");
  const [liveloEmailEdited, setLiveloEmailEdited] = useState(!!editingUser?.livelo_email_cadastrado);

  // Estados para programa Esfera
  const [esferaLogin, setEsferaLogin] = useState(editingUser?.esfera_login || "");
  const [esferaSenha, setEsferaSenha] = useState(editingUser?.esfera_senha || "");
  const [esferaDataInicio, setEsferaDataInicio] = useState<Date | null>(
    editingUser?.esfera_data_inicio ? new Date(editingUser.esfera_data_inicio.split('-').map(Number).join('/')) : null
  );
  const [esferaClubeContratado, setEsferaClubeContratado] = useState(editingUser?.esfera_clube_contratado || "");
  const [esferaEmailCadastrado, setEsferaEmailCadastrado] = useState(editingUser?.esfera_email_cadastrado || editingUser?.email || "");
  const [esferaTelefoneCadastrado, setEsferaTelefoneCadastrado] = useState(editingUser?.esfera_telefone_cadastrado || "");
  const [esferaEmailEdited, setEsferaEmailEdited] = useState(!!editingUser?.esfera_email_cadastrado);

  // Estados para programa LATAM
  const [latamLogin, setLatamLogin] = useState(editingUser?.latam_login || "");
  const [latamSenha, setLatamSenha] = useState(editingUser?.latam_senha || "");
  const [latamDataInicio, setLatamDataInicio] = useState<Date | null>(
    editingUser?.latam_data_inicio ? new Date(editingUser.latam_data_inicio.split('-').map(Number).join('/')) : null
  );
  const [latamClubeContratado, setLatamClubeContratado] = useState(editingUser?.latam_clube_contratado || "");
  const [latamEmailCadastrado, setLatamEmailCadastrado] = useState(editingUser?.latam_email_cadastrado || editingUser?.email || "");
  const [latamTelefoneCadastrado, setLatamTelefoneCadastrado] = useState(editingUser?.latam_telefone_cadastrado || "");
  const [latamEmailEdited, setLatamEmailEdited] = useState(!!editingUser?.latam_email_cadastrado);

  // Estados para programa Smiles
  const [smilesLogin, setSmilesLogin] = useState(editingUser?.smiles_login || "");
  const [smilesSenha, setSmilesSenha] = useState(editingUser?.smiles_senha || "");
  const [smilesDataInicio, setSmilesDataInicio] = useState<Date | null>(
    editingUser?.smiles_data_inicio ? new Date(editingUser.smiles_data_inicio.split('-').map(Number).join('/')) : null
  );
  const [smilesClubeContratado, setSmilesClubeContratado] = useState(editingUser?.smiles_clube_contratado || "");
  const [smilesEmailCadastrado, setSmilesEmailCadastrado] = useState(editingUser?.smiles_email_cadastrado || editingUser?.email || "");
  const [smilesTelefoneCadastrado, setSmilesTelefoneCadastrado] = useState(editingUser?.smiles_telefone_cadastrado || "");
  const [smilesEmailEdited, setSmilesEmailEdited] = useState(!!editingUser?.smiles_email_cadastrado);

  // Estados para programa Azul
  const [azulLogin, setAzulLogin] = useState(editingUser?.azul_login || "");
  const [azulSenha, setAzulSenha] = useState(editingUser?.azul_senha || "");
  const [azulDataInicio, setAzulDataInicio] = useState<Date | null>(
    editingUser?.azul_data_inicio ? new Date(editingUser.azul_data_inicio.split('-').map(Number).join('/')) : null
  );
  const [azulClubeContratado, setAzulClubeContratado] = useState(editingUser?.azul_clube_contratado || "");
  const [azulEmailCadastrado, setAzulEmailCadastrado] = useState(editingUser?.azul_email_cadastrado || editingUser?.email || "");
  const [azulTelefoneCadastrado, setAzulTelefoneCadastrado] = useState(editingUser?.azul_telefone_cadastrado || "");
  const [azulEmailEdited, setAzulEmailEdited] = useState(!!editingUser?.azul_email_cadastrado);

  // Estados para programa All Accor (apenas para Sheldon)
  const [allaccorLogin, setAllaccorLogin] = useState(editingUser?.allaccor_login || "");
  const [allaccorSenha, setAllaccorSenha] = useState(editingUser?.allaccor_senha || "");
  const [allaccorDataInicio, setAllaccorDataInicio] = useState<Date | null>(
    editingUser?.allaccor_data_inicio ? new Date(editingUser.allaccor_data_inicio.split('-').map(Number).join('/')) : null
  );
  const [allaccorClubeContratado, setAllaccorClubeContratado] = useState(editingUser?.allaccor_clube_contratado || "");
  const [allaccorEmailCadastrado, setAllaccorEmailCadastrado] = useState(editingUser?.allaccor_email_cadastrado || editingUser?.email || "");
  const [allaccorTelefoneCadastrado, setAllaccorTelefoneCadastrado] = useState(editingUser?.allaccor_telefone_cadastrado || "");
  const [allaccorEmailEdited, setAllaccorEmailEdited] = useState(!!editingUser?.allaccor_email_cadastrado);

  // Estados para programa C6 Bank
  const eu = editingUser as any;
  const [c6Login, setC6Login] = useState(eu?.c6_login || "");
  const [c6Senha, setC6Senha] = useState(eu?.c6_senha || "");
  const [c6DataInicio, setC6DataInicio] = useState<Date | null>(
    eu?.c6_data_inicio ? new Date(eu.c6_data_inicio.split('-').map(Number).join('/')) : null
  );
  const [c6ClubeContratado, setC6ClubeContratado] = useState(eu?.c6_clube_contratado || "");
  const [c6EmailCadastrado, setC6EmailCadastrado] = useState(eu?.c6_email_cadastrado || editingUser?.email || "");
  const [c6TelefoneCadastrado, setC6TelefoneCadastrado] = useState(eu?.c6_telefone_cadastrado || "");
  const [c6EmailEdited, setC6EmailEdited] = useState(!!eu?.c6_email_cadastrado);
  const [c6Comentario, setC6Comentario] = useState(eu?.c6_comentario || "");

  // Estados para programa UAU
  const [uauLogin, setUauLogin] = useState(eu?.uau_login || "");
  const [uauSenha, setUauSenha] = useState(eu?.uau_senha || "");
  const [uauDataInicio, setUauDataInicio] = useState<Date | null>(
    eu?.uau_data_inicio ? new Date(eu.uau_data_inicio.split('-').map(Number).join('/')) : null
  );
  const [uauClubeContratado, setUauClubeContratado] = useState(eu?.uau_clube_contratado || "");
  const [uauEmailCadastrado, setUauEmailCadastrado] = useState(eu?.uau_email_cadastrado || editingUser?.email || "");
  const [uauTelefoneCadastrado, setUauTelefoneCadastrado] = useState(eu?.uau_telefone_cadastrado || "");
  const [uauEmailEdited, setUauEmailEdited] = useState(!!eu?.uau_email_cadastrado);
  const [uauComentario, setUauComentario] = useState(eu?.uau_comentario || "");

  // Estados para comentários por programa
  const [liveloComentario, setLiveloComentario] = useState(editingUser?.livelo_comentario || "");
  const [esferaComentario, setEsferaComentario] = useState(editingUser?.esfera_comentario || "");
  const [latamComentario, setLatamComentario] = useState(editingUser?.latam_comentario || "");
  const [latamBonusPercent, setLatamBonusPercent] = useState<number>(
    (editingUser as any)?.latam_bonus_percent ?? 35
  );
  const [latamActive, setLatamActive] = useState<boolean>(
    (editingUser as any)?.latam_active ?? true
  );
  // Programas ativos do usuário (has_*)
  const [hasLivelo, setHasLivelo] = useState<boolean>((editingUser as any)?.has_livelo ?? false);
  const [hasEsfera, setHasEsfera] = useState<boolean>((editingUser as any)?.has_esfera ?? false);
  const [hasLatam, setHasLatam] = useState<boolean>((editingUser as any)?.has_latam ?? false);
  const [hasSmiles, setHasSmiles] = useState<boolean>((editingUser as any)?.has_smiles ?? false);
  const [hasAzul, setHasAzul] = useState<boolean>((editingUser as any)?.has_azul ?? false);
  const [smilesComentario, setSmilesComentario] = useState(editingUser?.smiles_comentario || "");
  const [azulComentario, setAzulComentario] = useState(editingUser?.azul_comentario || "");
  const [allaccorComentario, setAllaccorComentario] = useState(editingUser?.allaccor_comentario || "");

  const [isLoading, setIsLoading] = useState(false);

  // Check if user is Sheldon for All Accor access
  const isSheldon = editingUser?.nome_completo?.toLowerCase().includes('sheldon') || false;

  // Sync email principal with program emails when not manually edited
  useEffect(() => {
    if (!liveloEmailEdited) setLiveloEmailCadastrado(email);
  }, [email, liveloEmailEdited]);

  useEffect(() => {
    if (!esferaEmailEdited) setEsferaEmailCadastrado(email);
  }, [email, esferaEmailEdited]);

  useEffect(() => {
    if (!latamEmailEdited) setLatamEmailCadastrado(email);
  }, [email, latamEmailEdited]);

  useEffect(() => {
    if (!smilesEmailEdited) setSmilesEmailCadastrado(email);
  }, [email, smilesEmailEdited]);

  useEffect(() => {
    if (!azulEmailEdited) setAzulEmailCadastrado(email);
  }, [email, azulEmailEdited]);

  useEffect(() => {
    if (!allaccorEmailEdited) setAllaccorEmailCadastrado(email);
  }, [email, allaccorEmailEdited]);
  useEffect(() => {
    if (!c6EmailEdited) setC6EmailCadastrado(email);
  }, [email, c6EmailEdited]);
  useEffect(() => {
    if (!uauEmailEdited) setUauEmailCadastrado(email);
  }, [email, uauEmailEdited]);
  const formatDateForDB = (date: Date | null) => {
    if (!date) return null;
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const userData = {
        nome_completo: nomeCompleto,
        email,
        phone,
        address,
        birth_date: formatDateForDB(birthDate),
        cpf,
        mother_name: motherName,
        father_name: fatherName,
        comentario,
        // Dados do programa Livelo
        livelo_login: liveloLogin,
        livelo_senha: liveloSenha,
        livelo_data_inicio: formatDateForDB(liveloDataInicio),
        livelo_clube_contratado: liveloClubeContratado,
        livelo_email_cadastrado: liveloEmailCadastrado,
        livelo_telefone_cadastrado: liveloTelefoneCadastrado,
        // Dados do programa Esfera
        esfera_login: esferaLogin,
        esfera_senha: esferaSenha,
        esfera_data_inicio: formatDateForDB(esferaDataInicio),
        esfera_clube_contratado: esferaClubeContratado,
        esfera_email_cadastrado: esferaEmailCadastrado,
        esfera_telefone_cadastrado: esferaTelefoneCadastrado,
        // Dados do programa LATAM
        latam_login: latamLogin,
        latam_senha: latamSenha,
        latam_data_inicio: formatDateForDB(latamDataInicio),
        latam_clube_contratado: latamClubeContratado,
        latam_email_cadastrado: latamEmailCadastrado,
        latam_telefone_cadastrado: latamTelefoneCadastrado,
        // Dados do programa Smiles
        smiles_login: smilesLogin,
        smiles_senha: smilesSenha,
        smiles_data_inicio: formatDateForDB(smilesDataInicio),
        smiles_clube_contratado: smilesClubeContratado,
        smiles_email_cadastrado: smilesEmailCadastrado,
        smiles_telefone_cadastrado: smilesTelefoneCadastrado,
        // Dados do programa Azul
        azul_login: azulLogin,
        azul_senha: azulSenha,
        azul_data_inicio: formatDateForDB(azulDataInicio),
        azul_clube_contratado: azulClubeContratado,
        azul_email_cadastrado: azulEmailCadastrado,
        azul_telefone_cadastrado: azulTelefoneCadastrado,
        // Dados do programa All Accor (apenas para Sheldon)
        allaccor_login: allaccorLogin,
        allaccor_senha: allaccorSenha,
        allaccor_data_inicio: formatDateForDB(allaccorDataInicio),
        allaccor_clube_contratado: allaccorClubeContratado,
        allaccor_email_cadastrado: allaccorEmailCadastrado,
        allaccor_telefone_cadastrado: allaccorTelefoneCadastrado,
        // Comentários por programa
        livelo_comentario: liveloComentario,
        esfera_comentario: esferaComentario,
        latam_comentario: latamComentario,
        latam_bonus_percent: latamBonusPercent,
        latam_active: latamActive,
        has_livelo: hasLivelo,
        has_esfera: hasEsfera,
        has_latam: hasLatam,
        has_smiles: hasSmiles,
        has_azul: hasAzul,
        smiles_comentario: smilesComentario,
        azul_comentario: azulComentario,
        allaccor_comentario: allaccorComentario,
        // Dados do programa C6 Bank
        c6_login: c6Login,
        c6_senha: c6Senha,
        c6_data_inicio: formatDateForDB(c6DataInicio),
        c6_clube_contratado: c6ClubeContratado,
        c6_email_cadastrado: c6EmailCadastrado,
        c6_telefone_cadastrado: c6TelefoneCadastrado,
        c6_comentario: c6Comentario,
        // Dados do programa UAU
        uau_login: uauLogin,
        uau_senha: uauSenha,
        uau_data_inicio: formatDateForDB(uauDataInicio),
        uau_clube_contratado: uauClubeContratado,
        uau_email_cadastrado: uauEmailCadastrado,
        uau_telefone_cadastrado: uauTelefoneCadastrado,
        uau_comentario: uauComentario,
      } as any;
      if (editingUser) {
        await supabase.from("users").update(userData).eq("id", editingUser.id);
        toast({
          title: "Usuário atualizado",
          description: "Os dados do usuário foram atualizados com sucesso"
        });
      } else {
        const { data: newUser, error: insertError } = await supabase
          .from("users")
          .insert(userData)
          .select("id")
          .single();
        if (insertError) throw insertError;
        // Cria automaticamente as contas no Clube de Milhas com status "SEM CLUBE"
        if (newUser?.id) {
          const programas = ["LATAM PASS", "SMILES", "LIVELO", "TUDO AZUL"];
          await supabase.from("clubes_milhas").insert(
            programas.map((programa) => ({
              usuario_id: newUser.id,
              programa_milhas: programa,
              status_pagamento_mes: "SEM CLUBE",
            }))
          );
        }
        toast({
          title: "Usuário adicionado",
          description: "Novo usuário foi adicionado com sucesso"
        });
      }
      onUserAdded();
      if (!editingUser) {
        // Reset form
        setNomeCompleto("");
        setEmail("");
        setPhone("");
        setAddress("");
        setBirthDate(null);
        setCpf("");
        setMotherName("");
        setFatherName("");
        setComentario("");
        // Reset programa Livelo
        setLiveloLogin("");
        setLiveloSenha("");
        setLiveloDataInicio(null);
        setLiveloClubeContratado("");
        setLiveloEmailCadastrado("");
        setLiveloTelefoneCadastrado("");
        // Reset programa Esfera
        setEsferaLogin("");
        setEsferaSenha("");
        setEsferaDataInicio(null);
        setEsferaClubeContratado("");
        setEsferaEmailCadastrado("");
        setEsferaTelefoneCadastrado("");
        // Reset programa LATAM
        setLatamLogin("");
        setLatamSenha("");
        setLatamDataInicio(null);
        setLatamClubeContratado("");
        setLatamEmailCadastrado("");
        setLatamTelefoneCadastrado("");
        // Reset programa Smiles
        setSmilesLogin("");
        setSmilesSenha("");
        setSmilesDataInicio(null);
        setSmilesClubeContratado("");
        setSmilesEmailCadastrado("");
        setSmilesTelefoneCadastrado("");
        // Reset programa Azul
        setAzulLogin("");
        setAzulSenha("");
        setAzulDataInicio(null);
        setAzulClubeContratado("");
        setAzulEmailCadastrado("");
        setAzulTelefoneCadastrado("");
        // Reset programa All Accor
        setAllaccorLogin("");
        setAllaccorSenha("");
        setAllaccorDataInicio(null);
        setAllaccorClubeContratado("");
        setAllaccorEmailCadastrado("");
        setAllaccorTelefoneCadastrado("");
        // Reset comentários por programa
        setLiveloComentario("");
        setEsferaComentario("");
        setLatamComentario("");
        setSmilesComentario("");
        setAzulComentario("");
        setAllaccorComentario("");
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Ocorreu um erro ao salvar os dados do usuário",
        variant: "destructive"
      });
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };
  const renderProgramFields = (programa: string, login: string, setLogin: (value: string) => void, dataInicio: Date | null, setDataInicio: (date: Date | null) => void, clubeContratado: string, setClubeContratado: (value: string) => void, emailCadastrado: string, setEmailCadastrado: (value: string) => void, telefoneCadastrado: string, setTelefoneCadastrado: (value: string) => void, showSenha = false, senha = "", setSenha?: (value: string) => void, onEmailEdited?: () => void, programComentario = "", setProgramComentario?: (value: string) => void) => <div className="space-y-4">
      <h3 className="text-lg font-semibold mb-4">Programa {programa}</h3>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor={`${programa.toLowerCase()}_login`}>Login</Label>
          <Input id={`${programa.toLowerCase()}_login`} value={login} onChange={e => setLogin(e.target.value)} placeholder="Login (número ou letras)" />
        </div>

        {showSenha && setSenha && <div className="space-y-2">
            <Label htmlFor={`${programa.toLowerCase()}_senha`}>Senha</Label>
            <PasswordInput id={`${programa.toLowerCase()}_senha`} value={senha} onChange={e => setSenha(e.target.value)} placeholder="Senha" />
          </div>}

        <div className="space-y-2">
          <Label htmlFor={`${programa.toLowerCase()}_data_inicio`}>Data de Início</Label>
          <DatePicker 
            date={dataInicio} 
            onSelect={(date) => setDataInicio(date || null)} 
            placeholder="DD/MM/AAAA" 
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor={`${programa.toLowerCase()}_clube_contratado`}>Clube Contratado</Label>
          <Input id={`${programa.toLowerCase()}_clube_contratado`} value={clubeContratado} onChange={e => setClubeContratado(e.target.value)} placeholder="Clube contratado" />
        </div>

        <div className="space-y-2">
          <Label htmlFor={`${programa.toLowerCase()}_email_cadastrado`}>Email Cadastrado</Label>
          <Input id={`${programa.toLowerCase()}_email_cadastrado`} type="email" value={emailCadastrado} onChange={e => {
            setEmailCadastrado(e.target.value);
            onEmailEdited?.();
          }} placeholder="Email cadastrado no programa" />
        </div>

        <div className="space-y-2">
          <Label htmlFor={`${programa.toLowerCase()}_telefone_cadastrado`}>Telefone Cadastrado</Label>
          <Input id={`${programa.toLowerCase()}_telefone_cadastrado`} value={telefoneCadastrado} onChange={e => setTelefoneCadastrado(e.target.value)} placeholder="Telefone cadastrado no programa" />
        </div>

        {setProgramComentario && (
          <div className="space-y-2 col-span-2">
            <Label htmlFor={`${programa.toLowerCase()}_comentario`}>Comentários</Label>
            <Textarea
              id={`${programa.toLowerCase()}_comentario`}
              value={programComentario}
              onChange={e => setProgramComentario(e.target.value)}
              placeholder="Ex: 27/03/2026 - cancelado clube; conta usada para emissão pessoal"
              rows={4}
              className="min-h-[100px]"
            />
          </div>
        )}
      </div>
    </div>;
  return <Card className="w-full max-w-5xl mx-auto">
      <CardHeader>
        <CardTitle>{editingUser ? "Editar Usuário" : "Adicionar Novo Usuário"}</CardTitle>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="rounded-lg">
          {(() => {
            // Programas para mostrar como abas:
            // - Mostrar apenas programas ativos para esse usuário (has_*); allaccor para Sheldon
            // - Adicionar quaisquer programas extras ativos do usuário (c6, uau, etc)
            const fixedPrograms = [
              ...(hasLivelo ? ['livelo'] : []),
              ...(hasEsfera ? ['esfera'] : []),
              ...(hasLatam ? ['latam'] : []),
              ...(hasSmiles ? ['smiles'] : []),
              ...(hasAzul ? ['azul'] : []),
              ...(isSheldon ? ['allaccor'] : []),
            ];
            const extraPrograms = activePrograms.filter(p => !fixedPrograms.includes(p));
            const programsToShow = [...fixedPrograms, ...extraPrograms];
            const programLabel = (key: string) =>
              KNOWN_POINT_PROGRAMS.find(p => p.key === key)?.label ||
              key.charAt(0).toUpperCase() + key.slice(1);
            const totalCols = programsToShow.length + 1; // +1 para Dados Pessoais
            return (
          <Tabs defaultValue="dados-pessoais" className="w-full">
            <TabsList className="grid w-full h-12 mb-6" style={{ gridTemplateColumns: `repeat(${totalCols}, minmax(0, 1fr))` }}>
              <TabsTrigger value="dados-pessoais" className="text-xs px-2">Dados Pessoais</TabsTrigger>
              {programsToShow.map(p => (
                <TabsTrigger key={p} value={p} className="text-xs px-2">{programLabel(p)}</TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="dados-pessoais" className="mt-6 space-y-4">
              <h3 className="text-lg font-semibold mb-6 pt-4">Dados Pessoais</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2 col-span-2">
                  <Label htmlFor="nome_completo">Nome Completo</Label>
                  <Input id="nome_completo" value={nomeCompleto} onChange={e => setNomeCompleto(e.target.value)} placeholder="Nome completo do usuário" />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email do usuário" />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Telefone</Label>
                  <Input id="phone" value={phone} onChange={e => setPhone(e.target.value)} placeholder="Telefone do usuário" />
                </div>

                <div className="space-y-2 col-span-2">
                  <Label htmlFor="address">Endereço</Label>
                  <Input id="address" value={address} onChange={e => setAddress(e.target.value)} placeholder="Endereço do usuário" />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="birth_date">Data de Nascimento</Label>
                  <DatePicker 
                    date={birthDate} 
                    onSelect={(date) => setBirthDate(date || null)} 
                    placeholder="DD/MM/AAAA" 
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="cpf">CPF</Label>
                  <Input id="cpf" value={cpf} onChange={e => setCpf(e.target.value)} placeholder="000.000.000-00" />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="mother_name">Nome da Mãe</Label>
                  <Input id="mother_name" value={motherName} onChange={e => setMotherName(e.target.value)} placeholder="Nome da mãe" />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="father_name">Nome do Pai</Label>
                  <Input id="father_name" value={fatherName} onChange={e => setFatherName(e.target.value)} placeholder="Nome do pai" />
                </div>

                <div className="space-y-2 col-span-2">
                  <Label htmlFor="comentario">Comentário</Label>
                  <Textarea 
                    id="comentario" 
                    value={comentario} 
                    onChange={e => setComentario(e.target.value)} 
                    placeholder="Anotações sobre o usuário..."
                    rows={4}
                  />
                </div>

                <div className="space-y-3 col-span-2 pt-4 border-t border-border">
                  <Label className="text-base font-semibold">Programas do usuário</Label>
                  <p className="text-xs text-muted-foreground">
                    Marque apenas os programas que este usuário possui. Apenas os marcados aparecerão como aba e nos painéis.
                  </p>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-1">
                    {[
                      { key: 'livelo', label: 'Livelo', value: hasLivelo, set: setHasLivelo },
                      { key: 'esfera', label: 'Esfera', value: hasEsfera, set: setHasEsfera },
                      { key: 'latam', label: 'LATAM', value: hasLatam, set: setHasLatam },
                      { key: 'smiles', label: 'Smiles', value: hasSmiles, set: setHasSmiles },
                      { key: 'azul', label: 'Azul', value: hasAzul, set: setHasAzul },
                    ].map(p => (
                      <label key={p.key} className="flex items-center gap-2 cursor-pointer">
                        <Checkbox checked={p.value} onCheckedChange={v => p.set(!!v)} />
                        <span className="text-sm">{p.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="livelo" className="space-y-4">
              {renderProgramFields("Livelo", liveloLogin, setLiveloLogin, liveloDataInicio, setLiveloDataInicio, liveloClubeContratado, setLiveloClubeContratado, liveloEmailCadastrado, setLiveloEmailCadastrado, liveloTelefoneCadastrado, setLiveloTelefoneCadastrado, true,
            liveloSenha, setLiveloSenha, () => setLiveloEmailEdited(true), liveloComentario, setLiveloComentario)}
            </TabsContent>

            <TabsContent value="esfera" className="space-y-4">
              {renderProgramFields("Esfera", esferaLogin, setEsferaLogin, esferaDataInicio, setEsferaDataInicio, esferaClubeContratado, setEsferaClubeContratado, esferaEmailCadastrado, setEsferaEmailCadastrado, esferaTelefoneCadastrado, setEsferaTelefoneCadastrado, true,
            esferaSenha, setEsferaSenha, () => setEsferaEmailEdited(true), esferaComentario, setEsferaComentario)}
            </TabsContent>

            <TabsContent value="latam" className="space-y-4">
              {renderProgramFields("LATAM", latamLogin, setLatamLogin, latamDataInicio, setLatamDataInicio, latamClubeContratado, setLatamClubeContratado, latamEmailCadastrado, setLatamEmailCadastrado, latamTelefoneCadastrado, setLatamTelefoneCadastrado, true,
            latamSenha, setLatamSenha, () => setLatamEmailEdited(true), latamComentario, setLatamComentario)}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>LATAM ativa</Label>
                  <div className="flex items-center gap-2 h-10">
                    <input
                      type="checkbox"
                      checked={latamActive}
                      onChange={(e) => setLatamActive(e.target.checked)}
                      className="h-4 w-4 rounded border-input accent-primary"
                    />
                    <span className="text-sm text-muted-foreground">
                      {latamActive ? 'Conta LATAM ativa (limite mensal monitorado)' : 'Conta LATAM inativa (sem monitoramento)'}
                    </span>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Tipo de bônus LATAM</Label>
                  <Select value={String(latamBonusPercent)} onValueChange={(v) => setLatamBonusPercent(Number(v))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="30">30%</SelectItem>
                      <SelectItem value="35">35%</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Limite mensal: {Math.floor(30000 / (latamBonusPercent / 100)).toLocaleString('pt-BR')} milhas (teto bônus 30.000)
                  </p>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="smiles" className="space-y-4">
              {renderProgramFields("Smiles", smilesLogin, setSmilesLogin, smilesDataInicio, setSmilesDataInicio, smilesClubeContratado, setSmilesClubeContratado, smilesEmailCadastrado, setSmilesEmailCadastrado, smilesTelefoneCadastrado, setSmilesTelefoneCadastrado, true,
            smilesSenha, setSmilesSenha, () => setSmilesEmailEdited(true), smilesComentario, setSmilesComentario)}
            </TabsContent>

            <TabsContent value="azul" className="space-y-4">
              {renderProgramFields("Azul", azulLogin, setAzulLogin, azulDataInicio, setAzulDataInicio, azulClubeContratado, setAzulClubeContratado, azulEmailCadastrado, setAzulEmailCadastrado, azulTelefoneCadastrado, setAzulTelefoneCadastrado, true,
            azulSenha, setAzulSenha, () => setAzulEmailEdited(true), azulComentario, setAzulComentario)}
            </TabsContent>

            {isSheldon && (
              <TabsContent value="allaccor" className="space-y-4">
                {renderProgramFields("All Accor", allaccorLogin, setAllaccorLogin, allaccorDataInicio, setAllaccorDataInicio, allaccorClubeContratado, setAllaccorClubeContratado, allaccorEmailCadastrado, setAllaccorEmailCadastrado, allaccorTelefoneCadastrado, setAllaccorTelefoneCadastrado, true,
              allaccorSenha, setAllaccorSenha, () => setAllaccorEmailEdited(true), allaccorComentario, setAllaccorComentario)}
              </TabsContent>
            )}

            {/* C6 Bank — exibido se usuário tiver o programa ativo */}
            {extraPrograms.includes('c6') && (
              <TabsContent value="c6" className="space-y-4">
                {renderProgramFields("C6 Bank", c6Login, setC6Login, c6DataInicio, setC6DataInicio, c6ClubeContratado, setC6ClubeContratado, c6EmailCadastrado, setC6EmailCadastrado, c6TelefoneCadastrado, setC6TelefoneCadastrado, true,
                c6Senha, setC6Senha, () => setC6EmailEdited(true), c6Comentario, setC6Comentario)}
              </TabsContent>
            )}

            {/* UAU — exibido se usuário tiver o programa ativo */}
            {extraPrograms.includes('uau') && (
              <TabsContent value="uau" className="space-y-4">
                {renderProgramFields("UAU", uauLogin, setUauLogin, uauDataInicio, setUauDataInicio, uauClubeContratado, setUauClubeContratado, uauEmailCadastrado, setUauEmailCadastrado, uauTelefoneCadastrado, setUauTelefoneCadastrado, true,
                uauSenha, setUauSenha, () => setUauEmailEdited(true), uauComentario, setUauComentario)}
              </TabsContent>
            )}
          </Tabs>
            );
          })()}
        </CardContent>
        <CardFooter className="flex justify-between">
          {onCancel && <Button type="button" variant="outline" onClick={onCancel}>
              Cancelar
            </Button>}
          <Button type="submit" disabled={isLoading}>
            {isLoading ? "Salvando..." : editingUser ? "Atualizar" : "Adicionar"}
          </Button>
        </CardFooter>
      </form>
    </Card>;
}