import type { TTranslatable } from "./translatable.interface";
import type { IFormCondition } from "./condition.interface";
import type { IBusinessRule } from "./project.interface";

export interface IFormSwitch {
  type: "switch";
  name: string;
  label: TTranslatable;
  tooltip?: TTranslatable;
  isDisabled?: boolean;
  isDisabledOnUpdate?: boolean;
  isHidden?: boolean;
  isRequired?: boolean;
  conditions?: IFormCondition;
  todo?: string;
  businessRules?: IBusinessRule[];
  /** Ajuda do campo: uma frase em linguagem de negócio. Aparece para o usuário na tela e no documento funcional. */
  elementDescription?: string;
  space?: 1 | 2 | 3 | 4;
  // Valor inicial do switch num registro novo (ausente: false). Também vira o default do campo no
  // banco: registro antigo sem o campo é lido como ligado na consulta por documento, mas não em
  // listagens e filtros. Não combina true com recordTimestamp: consentimento precisa de ação da
  // pessoa (LGPD), então o schema reprova essa combinação.
  defaultValue?: boolean;
  // Switch travado: mostra sempre este valor e não responde ao clique, mesmo que o registro
  // salvo diga outro. O valor continua no formulário (vale em condições e é gravado ao salvar),
  // diferente de isDisabled, que o tira dos dois.
  lockedValue?: boolean;
  // Consentimento: guarda o último aceite e a última revogação, não um histórico completo. Ao
  // ligar, o backend grava a data e o usuário em <name>At e <name>By; ao desligar, grava a
  // revogação em <name>RevokedAt e <name>RevokedBy, sem apagar o aceite. Ligar de novo troca o
  // aceite e limpa a revogação. Evite names que gerem campos já existentes (e.g.: "created"
  // vira createdAt).
  recordTimestamp?: boolean;
}
