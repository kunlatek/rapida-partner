import type { IStoreOrderPayment } from "./counter.interface";

/** Onde o atendente lança o pedido: mesa ou comanda numerada (Fase 7 do PDV). */
export type TServiceSpotKind = "table" | "tab";

/** Modo da loja: só mesas, só comandas ou as duas. Sem modo, a tela do atendente fica desligada. */
export type TServiceMode = "tables" | "tabs" | "both";

/**
 * Situação da conta de uma mesa ou comanda: aberta (aceita itens), conta pedida (pré-conta impressa, não aceita
 * itens) e fechada (paga por completo; a mesa ou comanda volta a ficar livre).
 */
export type TServiceTabStatus = "open" | "billRequested" | "closed";

/**
 * Conta aberta de uma mesa ou comanda: junta os pedidos enviados à cozinha até o pagamento. Cada pagamento entra no
 * turno de um caixa aberto (cashShiftId), mesmo quando o atendente cobra na mesa com a maquininha. A conta pode ser
 * dividida entre pessoas: vários pagamentos até zerar o total.
 */
export interface IServiceTab {
  kind: TServiceSpotKind;
  label: string;
  status: TServiceTabStatus;
  orderIds: string[];
  total: number;
  paid: number;
  payments: (IStoreOrderPayment & { cashShiftId: string; createdAt: string })[];
  openedBy: string;
  openedAt: string;
  closedAt?: string;
  /** Quantas pessoas dividem a conta, informado pelo atendente ao pedir a conta (valor por pessoa no cupom). */
  people?: number;
  /** % da taxa de serviço guardado ao pedir a conta, para o cupom e a cobrança baterem mesmo se a loja mudar a taxa. */
  serviceFeePercent?: number;
  /** O cliente recusou a taxa de serviço (ela é opcional): a conta passa a cobrar só os itens. */
  serviceFeeWaived?: boolean;
  /** Valor da taxa de serviço cobrada, guardado quando a conta fecha. */
  serviceFee?: number;
}

/** Mesa ou comanda do pedido lançado pelo atendente (aparece no quadro, por exemplo "Mesa 7"). */
export interface IServiceSpot {
  kind: TServiceSpotKind;
  label: string;
}
