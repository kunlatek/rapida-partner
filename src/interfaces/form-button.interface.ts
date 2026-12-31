import type { TTranslatable } from "./translatable.interface";
import type { IFormCondition } from "./condition.interface";
import type { IApiRequest } from "./form-input.interface";
import type { IBusinessRule, IComponent } from "./project.interface";

export interface IFormButton {
  type: "button";
  id: string;
  label: TTranslatable;
  actionType: "submit" | "reset" | "link" | "apiRequest" | "modal";
  todo?: string;
  icon?: string;
  tooltip?: TTranslatable;
  isDisabled?: boolean;
  isDisabledOnUpdate?: boolean;
  isHidden?: boolean;
  conditions?: IFormCondition;
  /** Chamadas em ordem: a seguinte só é tentada se a anterior falhar (chamada reserva). */
  apiRequest?: IApiRequest[];
  onSuccessRedirect?: {
    url: string;
    openIn: "sameTab" | "newTab" | "newWindow";
  };
  onFailRedirect?: {
    url: string;
    openIn: "sameTab" | "newTab" | "newWindow";
  };
  modal?: {
    id: string;
    title: string;
    modal: IComponent;
    size?: "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "4xl" | "5xl" | "6xl" | "7xl";
    closeButtonLabel?: string;
    actionButtonLabel?: string;
    actionButtonType?: "submit" | "reset" | "link" | "apiRequest" | "modal";
    actionButtonApiRequest?: IApiRequest[];
    actionButtonBusinessRules?: IBusinessRule[];
    conditions?: IFormCondition;
  },
  toast?: {
    id: string;
    title: string;
    subtitle?: string;
    icon: string;
    size?: "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "4xl" | "5xl" | "6xl" | "7xl";
    type: "success" | "error" | "warning" | "info";
    businessRules?: IBusinessRule[];
    conditions: IFormCondition;
  },
  link?: {
    url: string;
    openInNewTab?: boolean;
  };
  /** Com `actionType: "apiRequest"`: ação sobre o registro aberto (emitir, cancelar, baixar arquivo). */
  recordAction?: IFormButtonRecordAction;
  businessRules?: IBusinessRule[];
  /** Ajuda do campo: uma frase em linguagem de negócio. Aparece para o usuário na tela e no documento funcional. */
  elementDescription?: string;
}

export interface IFormButtonRecordAction {
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** Caminho da API; `{id}` vira o id do registro aberto. Ex.: `/fiscal-documents/billing/nfe/invoices/{id}/emit`. */
  endpoint: string;
  /** Corpo enviado (valores simples). Sem ele, vai corpo vazio. */
  body?: Record<string, string | number | boolean | null>;
  /** Pergunta de confirmação antes de chamar a API; sem ela, chama direto. */
  confirm?: TTranslatable;
  /** `message`: mostra o texto devolvido pela API (`message`); `download`: baixa o arquivo devolvido. Padrão: `message`. */
  response?: "message" | "download";
  /** Só com `response: "download"`: nome do arquivo; `{id}` vira o id do registro. */
  downloadFileName?: string;
  /** Texto de sucesso quando a API não devolve `message`. */
  successMessage?: TTranslatable;
  /** Texto de falha quando a API não devolve `message`. */
  errorMessage?: TTranslatable;
  /** Mostra o botão só com o registro já salvo (edição). Padrão: `true`. */
  onlyWhenEditing?: boolean;
}
