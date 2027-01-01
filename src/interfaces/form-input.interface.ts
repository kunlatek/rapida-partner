import type { TTranslatable } from "./translatable.interface";
import type { EDataType } from "../enums/form.enum";
import type { IFormCondition } from "./condition.interface";
import type {
  IApiResponseField,
  IApiResponseFieldFilter,
} from "./form-autocomplete.interface";
import type { IBusinessRule } from "./project.interface";
import type { IStorageConfig } from "./form-file.interface";
import type { IFieldSequence } from "./field-sequence.interface";

interface IFormInputBase {
  type: "input";
  name: string;
  label: TTranslatable;
  placeholder?: TTranslatable;
  tooltip?: TTranslatable;
  isAutofocus?: boolean;
  isDisabled?: boolean;
  isDisabledOnUpdate?: boolean;
  isHidden?: boolean;
  isRequired?: boolean;
  isUnique?: boolean;
  conditions?: IFormCondition;
  validators?: ("cep" | "cpf" | "cnpj" | "onlyNumbers" | "phone" | "email")[];
  todo?: string;
  maxLength?: number;
  minLength?: number;
  /**
   * Chamadas feitas ao preencher o campo, em ordem: a seguinte só é tentada se a anterior falhar ou não
   * preencher nenhum campo (chamada reserva). Cada item segue IApiRequest.
   */
  apiRequest?: IApiRequest[];
  businessRules?: IBusinessRule[];
  mask?: string | string[];
  suffix?: string;
  prefix?: string;
  // Botão "Ler QR" ao lado do campo: a câmera do celular lê o código e preenche
  // o valor (onde o navegador não lê, o campo continua para digitar). Fase 5.5.
  scanQrCode?: boolean;
  defaultValue?: string | number | boolean;
  // Código sequencial atribuído pelo sistema ao criar o registro. Só em input de texto. Ver
  // IFieldSequence.
  sequence?: IFieldSequence;
  /** Ajuda do campo: uma frase em linguagem de negócio. Aparece para o usuário na tela e no documento funcional. */
  elementDescription?: string;
  space?: 1 | 2 | 3 | 4;
}

// dataType: "wysiwyg" sobe imagens embutidas no editor via upload real (não
// base64): storageConfig é obrigatório aqui para o gerador saber path/
// fileNameStrategy/visibility do endpoint de upload inline usado pelo editor.
export interface IFormInputWysiwyg extends IFormInputBase {
  dataType: EDataType.WYSIWYG;
  storageConfig: IStorageConfig;
}

export interface IFormInputOther extends IFormInputBase {
  dataType: Exclude<EDataType, EDataType.WYSIWYG>;
  storageConfig?: undefined;
}

export type IFormInput = IFormInputWysiwyg | IFormInputOther;

export interface IApiRequest {
  endpoint: string;
  paramType: "query" | "path";
  isNotKunlatekResponse?: boolean;
  filtersFromOtherFormFields?: IApiResponseFieldFilter[];
  formFieldsFilledByApiResponse?: IApiResponseField[];
  hasAuthentication?: boolean;
  conditions?: IFormCondition;
}
