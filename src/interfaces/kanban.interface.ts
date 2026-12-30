import type { EDataType } from "../enums/form.enum";
import type { IFormCondition } from "./condition.interface";
import type { IFormAutocomplete } from "./form-autocomplete.interface";
import type { IContract, IPublicContract } from "./form-contract.interface";
import type { IApiRequest } from "./form-input.interface";
import type { IFormSelect } from "./form-select.interface";
import type { IFormElement } from "./form.interface";
import type { IBusinessRule } from "./project.interface";

export interface IKanban {
  componentType: "kanban";
  id: string;
  relatedFormId?: string; // <-- NOVO: ID do formulário relacionado para criar/editar cards
  boardsProperty: IFormAutocomplete;
  /** Propósito do quadro, em linguagem de negócio, para quem decide o que ele faz. O documento funcional mostra este texto. */
  userStory?: string;
  guards?: string[];
  dataSource: IApiRequest;
  kanbanColumnsProperty: IFormAutocomplete | IFormSelect;
  businessRules?: IBusinessRule[];
  kanbanCardItems: {
    property?: string;
    label?: string;
    type?:
      | "title"
      | "subtitle"
      | "description"
      | "video"
      | "image"
      | "images"
      | "icon"
      | "badge"
      | "editable";
    isHtml?: boolean;
    isTimestamp?: boolean;
    callToAction?: {
      link: string;
      usePropertyAsQuery?: boolean;
    };
    dataType: EDataType;
    isExpansible?: boolean;
    conditions?: IFormCondition;
    businessRules?: IBusinessRule[];
    todo?: string;
  }[];
  kanbanFilters?: IFormElement[];
  callsToActionMenu?: {
    icon: string;
    label: string;
    action: {
      linkAfterAction?: {
        endpoint: string;
        propertiesAsQueryParam?: string[];
        propertiesAsPathParam?: string[];
      };
      link?: {
        endpoint: string;
        propertiesAsQueryParam?: string[];
        propertiesAsPathParam?: string[];
      };
      request?: {
        endpoint: string;
        propertiesAsQueryParam?: string[];
        propertiesAsPathParam?: string[];
        verb: "get" | "post" | "put" | "softDelete" | "hardDelete";
        dialog?: {
          title: string;
          message: string;
        };
      };
    };
    businessRules?: IBusinessRule[];
    conditions?: IFormCondition;
    todo?: string;
  }[];
  contracts: IContract[];
  publicContracts?: IPublicContract[];
  archive?: {
    property: string;
    value: string;
    logicalOperator?: "&&" | "!" | "nor" | "||";
  }[];
}
