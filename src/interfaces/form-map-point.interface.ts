import type { TTranslatable } from "./translatable.interface";
import type { IFormCondition } from "./condition.interface";
import type { IBusinessRule } from "./project.interface";

/**
 * Ponto marcado no mapa: o valor do elemento. É o mesmo formato de `IStoreSettings.location`.
 */
export interface IMapPointValue {
  // Graus decimais, de -90 a 90.
  latitude: number;
  // Graus decimais, de -180 a 180.
  longitude: number;
}

/**
 * Elemento de ponto no mapa: a pessoa marca um lugar e o form guarda `{ latitude, longitude }` (`IMapPointValue`)
 * no campo `name`. Serve a qualquer form; na configuração da loja, o elemento com `name: "location"` é o que
 * preenche `IStoreSettings.location`, de onde parte o raio de busca de entregadores.
 *
 * Os dois números ficam juntos no mesmo campo: o ponto só existe completo, e com `isRequired` o form não envia
 * sem ele. O desenho do mapa e o provedor são do gerador (em andamento: kunlatek/rapida-code-generator#380).
 */
export interface IFormMapPoint {
  type: "mapPoint";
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
}
