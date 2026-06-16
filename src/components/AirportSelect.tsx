import { useState, useRef, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Plane } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Airport {
  code: string;
  city: string;
  name: string;
}

const airports: Airport[] = [
  // Brasil
  { code: "GRU", city: "São Paulo", name: "Guarulhos" },
  { code: "CGH", city: "São Paulo", name: "Congonhas" },
  { code: "VCP", city: "Campinas", name: "Viracopos" },
  { code: "GIG", city: "Rio de Janeiro", name: "Galeão" },
  { code: "SDU", city: "Rio de Janeiro", name: "Santos Dumont" },
  { code: "BSB", city: "Brasília", name: "Juscelino Kubitschek" },
  { code: "CNF", city: "Belo Horizonte", name: "Confins" },
  { code: "PLU", city: "Belo Horizonte", name: "Pampulha" },
  { code: "SSA", city: "Salvador", name: "Dep. Luís Eduardo Magalhães" },
  { code: "REC", city: "Recife", name: "Guararapes" },
  { code: "FOR", city: "Fortaleza", name: "Pinto Martins" },
  { code: "POA", city: "Porto Alegre", name: "Salgado Filho" },
  { code: "CWB", city: "Curitiba", name: "Afonso Pena" },
  { code: "FLN", city: "Florianópolis", name: "Hercílio Luz" },
  { code: "MAO", city: "Manaus", name: "Eduardo Gomes" },
  { code: "BEL", city: "Belém", name: "Val-de-Cans" },
  { code: "NAT", city: "Natal", name: "São Gonçalo do Amarante" },
  { code: "MCZ", city: "Maceió", name: "Zumbi dos Palmares" },
  { code: "AJU", city: "Aracaju", name: "Santa Maria" },
  { code: "SLZ", city: "São Luís", name: "Marechal Cunha Machado" },
  { code: "THE", city: "Teresina", name: "Senador Petrônio Portella" },
  { code: "CGB", city: "Cuiabá", name: "Marechal Rondon" },
  { code: "CGR", city: "Campo Grande", name: "Internacional" },
  { code: "GYN", city: "Goiânia", name: "Santa Genoveva" },
  { code: "VIX", city: "Vitória", name: "Eurico de Aguiar Salles" },
  { code: "JPA", city: "João Pessoa", name: "Castro Pinto" },
  { code: "PMW", city: "Palmas", name: "Brigadeiro Lysias Rodrigues" },
  { code: "PVH", city: "Porto Velho", name: "Governador Jorge Teixeira" },
  { code: "RBR", city: "Rio Branco", name: "Plácido de Castro" },
  { code: "MCP", city: "Macapá", name: "Alberto Alcolumbre" },
  { code: "BVB", city: "Boa Vista", name: "Atlas Brasil Cantanhede" },
  { code: "IGU", city: "Foz do Iguaçu", name: "Cataratas" },
  { code: "NVT", city: "Navegantes", name: "Ministro Victor Konder" },
  { code: "LDB", city: "Londrina", name: "Governador José Richa" },
  { code: "UDI", city: "Uberlândia", name: "Ten. Cel. Aviador César Bombonato" },
  { code: "JOI", city: "Joinville", name: "Lauro Carneiro de Loyola" },
  { code: "IOS", city: "Ilhéus", name: "Jorge Amado" },
  { code: "BPS", city: "Porto Seguro", name: "Porto Seguro" },
  { code: "CPV", city: "Campina Grande", name: "Presidente João Suassuna" },
  { code: "STM", city: "Santarém", name: "Maestro Wilson Fonseca" },
  // Internacional - América do Norte
  { code: "MIA", city: "Miami", name: "Miami International" },
  { code: "JFK", city: "Nova York", name: "John F. Kennedy" },
  { code: "EWR", city: "Newark", name: "Newark Liberty" },
  { code: "LAX", city: "Los Angeles", name: "Los Angeles International" },
  { code: "MCO", city: "Orlando", name: "Orlando International" },
  { code: "ATL", city: "Atlanta", name: "Hartsfield-Jackson" },
  { code: "DFW", city: "Dallas", name: "Dallas/Fort Worth" },
  { code: "ORD", city: "Chicago", name: "O'Hare" },
  { code: "SFO", city: "São Francisco", name: "San Francisco International" },
  { code: "IAH", city: "Houston", name: "George Bush" },
  { code: "FLL", city: "Fort Lauderdale", name: "Fort Lauderdale-Hollywood" },
  { code: "YYZ", city: "Toronto", name: "Pearson" },
  { code: "MEX", city: "Cidade do México", name: "Benito Juárez" },
  { code: "CUN", city: "Cancún", name: "Cancún International" },
  // América do Sul
  { code: "EZE", city: "Buenos Aires", name: "Ezeiza" },
  { code: "AEP", city: "Buenos Aires", name: "Aeroparque" },
  { code: "SCL", city: "Santiago", name: "Arturo Merino Benítez" },
  { code: "BOG", city: "Bogotá", name: "El Dorado" },
  { code: "LIM", city: "Lima", name: "Jorge Chávez" },
  { code: "MVD", city: "Montevidéu", name: "Carrasco" },
  { code: "ASU", city: "Assunção", name: "Silvio Pettirossi" },
  // Europa
  { code: "LIS", city: "Lisboa", name: "Humberto Delgado" },
  { code: "OPO", city: "Porto", name: "Francisco Sá Carneiro" },
  { code: "MAD", city: "Madri", name: "Barajas" },
  { code: "BCN", city: "Barcelona", name: "El Prat" },
  { code: "CDG", city: "Paris", name: "Charles de Gaulle" },
  { code: "LHR", city: "Londres", name: "Heathrow" },
  { code: "FCO", city: "Roma", name: "Fiumicino" },
  { code: "FRA", city: "Frankfurt", name: "Frankfurt" },
  { code: "AMS", city: "Amsterdã", name: "Schiphol" },
  { code: "ZRH", city: "Zurique", name: "Zurich" },
  // Oriente Médio e Ásia
  { code: "DXB", city: "Dubai", name: "Dubai International" },
  { code: "DOH", city: "Doha", name: "Hamad International" },
  { code: "IST", city: "Istambul", name: "Istanbul" },
  { code: "NRT", city: "Tóquio", name: "Narita" },
  { code: "HND", city: "Tóquio", name: "Haneda" },
  // África
  { code: "JNB", city: "Joanesburgo", name: "O.R. Tambo" },
  { code: "CPT", city: "Cidade do Cabo", name: "Cape Town International" },
];

interface AirportSelectProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export const AirportSelect = ({ value, onChange, placeholder = "Digite cidade ou código" }: AirportSelectProps) => {
  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);
  const [filtered, setFiltered] = useState<Airport[]>([]);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleInput = (text: string) => {
    setQuery(text);
    onChange(text);
    if (text.length < 2) {
      setFiltered([]);
      setOpen(false);
      return;
    }
    const lower = text.toLowerCase();
    const results = airports.filter(
      (a) =>
        a.code.toLowerCase().includes(lower) ||
        a.city.toLowerCase().includes(lower) ||
        a.name.toLowerCase().includes(lower)
    ).slice(0, 8);
    setFiltered(results);
    setOpen(results.length > 0);
  };

  const selectAirport = (a: Airport) => {
    const label = `${a.code} - ${a.city}`;
    setQuery(label);
    onChange(label);
    setOpen(false);
  };

  return (
    <div ref={wrapperRef} className="relative">
      <Input
        value={query}
        onChange={(e) => handleInput(e.target.value)}
        onFocus={() => { if (filtered.length > 0) setOpen(true); }}
        placeholder={placeholder}
        autoComplete="off"
      />
      {open && (
        <div className="absolute z-50 mt-1 w-full rounded-md border border-border bg-popover shadow-lg max-h-60 overflow-auto">
          {filtered.map((a) => (
            <button
              key={`${a.code}-${a.name}`}
              type="button"
              onClick={() => selectAirport(a)}
              className={cn(
                "flex items-center gap-3 w-full px-3 py-2.5 text-left text-sm hover:bg-accent transition-colors",
                "border-b border-border/50 last:border-b-0"
              )}
            >
              <Plane className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-primary">{a.code}</span>
                  <span className="text-foreground">{a.city}</span>
                </div>
                <span className="text-xs text-muted-foreground truncate block">{a.name}</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
