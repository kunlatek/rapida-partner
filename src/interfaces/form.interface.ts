import type { TTranslatable } from "./translatable.interface";
import type { IFormArray } from "./form-array.interface";
import type { IFormAutocomplete } from "./form-autocomplete.interface";
import type { IFormButton } from "./form-button.interface";
import type { IFormCheckbox } from "./form-checkbox.interface";
import type { IFormDatePicker } from "./form-datepicker.interface";
import type { IFormFieldset } from "./form-fieldset.interface";
import type { IFormFile } from "./form-file.interface";
import type { IFormInheritance } from "./form-inheritance.interface";
import type { IFormInput } from "./form-input.interface";
import type { IFormMapPoint } from "./form-map-point.interface";
import type { IFormRadio } from "./form-radio.interface";
import type { IFormSelect } from "./form-select.interface";
import type { IFormSwitch } from "./form-switch.interface";
import type { IFormTab } from "./form-tab.interface";
import type { IBusinessRule } from "./project.interface";
import type { IFlowChart } from "./form-flowchart.interface";
import type { IContract, IPublicContract } from "./form-contract.interface";
import type { IRecordReminder } from "./record-reminder.interface";
import type { IStatusFlow } from "./status-flow.interface";

export interface IForm {
  componentType: "form";
  id: string;
  title: TTranslatable;
  elements: IFormElement[];
  subtitle?: TTranslatable;
  icon?: string;
  guards?: "isAuthenticated" | "isAuthorized";
  // Cadastro de registro único por workspace (ex.: configuração da loja): o
  // gerador cria só a tela de edição direta, na rota da entidade, sem listagem
  // nem "novo". A tela lê o registro pelo "get" (a lista do workspace tem no
  // máximo um item), cria no primeiro salvamento ("create") e atualiza depois
  // ("update"); o contrato precisa dessas três ações.
  isSingleRecord?: boolean;
  // Dado geral de referência (ex.: países, estados, cidades e bairros): os
  // registros são carregados uma vez, sem workspace, e todo workspace os lê
  // (os registros sem workspace e os do próprio). Quem consulta de dentro de um
  // workspace só lê: criar, alterar e excluir exigem uma sessão sem workspace
  // (a plataforma). O contrato continua declarando as ações normalmente.
  isSharedReference?: boolean;
  businessRules?: IBusinessRule[];
  /** Propósito da tela, em linguagem de negócio, para quem decide o que o formulário faz. O documento funcional mostra este texto. */
  userStory?: string;
  contracts: IContract[];
  publicContracts?: IPublicContract[];
  flowChart?: IFlowChart;
  // Ciclo de vida do registro: transições permitidas, exigências de entrada, situações que
  // travam o registro e campos que só o sistema escreve. Ver IStatusFlow.
  statusFlow?: IStatusFlow;
  /**
   * @experimental o gerador não lê IForm.sendMessage, então nenhuma mensagem é enviada
   * (ver `src/utils/support-matrix.ts`); a montagem avisa e segue.
   */
  sendMessage?: {
    type: "email" | "whatsapp" | "sms" | "discord" | "teams" | "push";
    actions: "create" | "update" | "delete";
    to: {
      field: string;
      property?: string;
    };
    subject?: string;
    message: string;
  }[];
  reminders?: IRecordReminder[];
}

export type IFormElement =
  | IFormInput
  | IFormSelect
  | IFormAutocomplete
  | IFormArray
  | IFormTab
  | IFormFieldset
  | IFormButton
  | IFormFile
  | IFormDatePicker
  | IFormInheritance
  | IFormCheckbox
  | IFormRadio
  | IFormSwitch
  | IFormMapPoint;
