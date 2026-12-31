import type { TTranslatable } from "./translatable.interface";
import type { EDataType } from "../enums/form.enum";
import type { IFormCondition } from "./condition.interface";
import type { IBusinessRule } from "./project.interface";

export interface IStorageConfig {
  path: string;
  fileNameStrategy: "uuid" | "original" | "timestamp";
  visibility: "public" | "private";
}

export interface IFormFile {
  type: "file";
  name: string;
  dataType: EDataType;
  label: TTranslatable;
  placeholder?: TTranslatable;
  tooltip?: TTranslatable;
  accept?: Record<string, string[]>;
  isMultiple?: boolean;
  isProfilePicture?: boolean;
  // Tamanho máximo de cada arquivo, em bytes (5 MB = 5242880).
  maxSize?: number;
  // Duração máxima de cada arquivo de vídeo/áudio, em segundos (ex.: 30).
  maxDurationSeconds?: number;
  isDisabled?: boolean;
  isDisabledOnUpdate?: boolean;
  isHidden?: boolean;
  isRequired?: boolean;
  conditions?: IFormCondition;
  todo?: string;
  validators?: ("onlyImages" | "png" | "jpg" | "pdf")[];
  storageConfig: IStorageConfig;
  businessRules?: IBusinessRule[];
  /** Ajuda do campo: uma frase em linguagem de negócio. Aparece para o usuário na tela e no documento funcional. */
  elementDescription?: string;
  space?: 1 | 2 | 3 | 4;
}
