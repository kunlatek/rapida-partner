export const DEFAULT_MIN_SUBDOMAIN = 3;
export const DEFAULT_MAX_SUBDOMAIN = 40;

// Nomes que nunca podem virar endereço de loja (infraestrutura e confusão com a plataforma).
export const DEFAULT_RESERVED_SUBDOMAINS = [
  "www", "app", "api", "admin", "mail", "email", "smtp", "ftp", "static", "cdn", "assets", "painel", "login",
  "cadastro", "suporte", "ajuda", "blog", "status", "docs", "loja", "sualoja", "backoffice", "webhook",
];

export type TSubdomainError = "tooShort" | "tooLong" | "invalidFormat" | "reserved";

export interface ISubdomainRules {
  minLength?: number;
  maxLength?: number;
  reserved?: string[];
  // Nome da própria plataforma, também reservado (ex.: "gustumo").
  platformName?: string;
}

const FORMAT = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Corrige enquanto a pessoa digita: minúsculo, sem acento, espaço e símbolos viram hífen. */
export const normalizeSubdomain = (value: string, maxLength: number = DEFAULT_MAX_SUBDOMAIN): string =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/&/g, "e")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-/, "")
    .slice(0, maxLength);

/** Tira o hífen que sobrou no fim (mantido enquanto a pessoa digita). */
export const finalizeSubdomain = (value: string): string => value.replace(/-$/, "");

/**
 * Regras do servidor: o texto precisa já estar no formato final (o servidor não corrige, recusa).
 * Devolve o motivo da recusa, ou null se o endereço é aceito. A unicidade é checada no banco.
 */
export const validateSubdomain = (value: string, rules: ISubdomainRules = {}): TSubdomainError | null => {
  const min = rules.minLength ?? DEFAULT_MIN_SUBDOMAIN;
  const max = rules.maxLength ?? DEFAULT_MAX_SUBDOMAIN;
  if (value.length < min) return "tooShort";
  if (value.length > max) return "tooLong";
  if (!FORMAT.test(value)) return "invalidFormat";
  const reserved = new Set([...DEFAULT_RESERVED_SUBDOMAINS, ...(rules.reserved ?? []), ...(rules.platformName ? [rules.platformName] : [])]);
  if (reserved.has(value)) return "reserved";
  return null;
};
